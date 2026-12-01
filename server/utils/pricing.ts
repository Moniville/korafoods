import type {
  BusinessSettings,
  DeliveryZone,
  EnquiryStatus,
  FulfilmentType,
  OrderStatus,
  PaymentArrangement,
  Product,
} from '../../src/types/domain';
import { calculateDepositBreakdownKobo, calculateLineTotalKobo } from '../../src/utils/currency.js';

export interface ValidatedOrderLine {
  productId: string;
  productNameSnapshot: string;
  variantId: string;
  selectedVariantSnapshot: string;
  quantity: number;
  unitPriceKobo: number;
  selectedAddonsSnapshot: { id: string; name: string; price_kobo: number }[];
  addonsTotalKobo: number;
  lineTotalKobo: number;
}

export interface OrderPricingInput {
  items: {
    productId: string;
    variantId: string;
    addonIds: string[];
    quantity: number;
  }[];
  fulfilmentType: FulfilmentType;
  deliveryZoneId?: string | null;
  paymentArrangement: PaymentArrangement;
}

export interface OrderPricingResult {
  validatedLines: ValidatedOrderLine[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  deliveryZoneName: string | null;
  totalKobo: number;
  amountDueUpfrontKobo: number;
  outstandingBalanceKobo: number;
}

export function validateAndComputeOrderPricing(params: {
  input: OrderPricingInput;
  products: Product[];
  deliveryZones: DeliveryZone[];
  settings: BusinessSettings;
}): OrderPricingResult {
  const { input, products, deliveryZones, settings } = params;

  if (!settings.is_accepting_orders) {
    throw new Error('KORA Kitchen is currently marked as closed and not accepting new orders.');
  }

  if (!input.items || input.items.length === 0) {
    throw new Error('Your cart is empty. Add at least one dish before checking out.');
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const validatedLines: ValidatedOrderLine[] = [];
  let subtotalKobo = 0;

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new Error('One or more selected dishes no longer exist on the menu.');
    }
    if (!product.is_available) {
      throw new Error(`"${product.name}" is currently unavailable. Please remove it from your cart.`);
    }

    const quantity = Math.trunc(item.quantity);
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 50) {
      throw new Error(`Invalid quantity for "${product.name}". Quantity must be between 1 and 50.`);
    }

    const variant = product.variants.find((v) => v.id === item.variantId && v.is_active);
    if (!variant) {
      throw new Error(`Selected portion for "${product.name}" is no longer available.`);
    }

    const addonMap = new Map(product.addons.filter((a) => a.is_active).map((a) => [a.id, a]));
    const uniqueAddonIds = Array.from(new Set(item.addonIds || []));
    const selectedAddonsSnapshot: { id: string; name: string; price_kobo: number }[] = [];
    let addonsTotalKobo = 0;

    for (const addonId of uniqueAddonIds) {
      const addon = addonMap.get(addonId);
      if (!addon) {
        throw new Error(`One of the selected add-ons for "${product.name}" is unavailable.`);
      }
      selectedAddonsSnapshot.push({
        id: addon.id,
        name: addon.name,
        price_kobo: addon.additional_price_kobo,
      });
      addonsTotalKobo += addon.additional_price_kobo;
    }

    const lineTotalKobo = calculateLineTotalKobo(variant.price_kobo, addonsTotalKobo, quantity);
    subtotalKobo += lineTotalKobo;

    validatedLines.push({
      productId: product.id,
      productNameSnapshot: product.name,
      variantId: variant.id,
      selectedVariantSnapshot: `${variant.name} (${variant.serving_description})`,
      quantity,
      unitPriceKobo: variant.price_kobo,
      selectedAddonsSnapshot,
      addonsTotalKobo,
      lineTotalKobo,
    });
  }

  if (subtotalKobo < settings.minimum_order_kobo) {
    const minNaira = Math.trunc(settings.minimum_order_kobo / 100).toLocaleString('en-NG');
    throw new Error(`Minimum order amount is ₦${minNaira}. Please add another item.`);
  }

  let deliveryFeeKobo = 0;
  let deliveryZoneName: string | null = null;

  if (input.fulfilmentType === 'delivery') {
    if (input.deliveryZoneId) {
      const zone = deliveryZones.find((z) => z.id === input.deliveryZoneId && z.is_active);
      if (!zone) {
        throw new Error('Selected delivery zone is invalid or inactive.');
      }
      deliveryFeeKobo = zone.fee_kobo;
      deliveryZoneName = zone.name;
    } else {
      deliveryFeeKobo = settings.default_delivery_fee_kobo;
      deliveryZoneName = 'Port Harcourt Standard';
    }
  }

  const totalKobo = subtotalKobo + deliveryFeeKobo;
  const { amountDueUpfrontKobo, outstandingBalanceKobo } = calculateDepositBreakdownKobo(
    totalKobo,
    input.paymentArrangement,
    settings.deposit_percentage
  );

  return {
    validatedLines,
    subtotalKobo,
    deliveryFeeKobo,
    deliveryZoneName,
    totalKobo,
    amountDueUpfrontKobo,
    outstandingBalanceKobo,
  };
}

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Preparing', 'Cancelled'],
  Preparing: ['Ready for Pickup', 'Out for Delivery', 'Cancelled'],
  'Ready for Pickup': ['Delivered', 'Completed', 'Cancelled'],
  'Out for Delivery': ['Delivered', 'Completed', 'Cancelled'],
  Delivered: ['Completed'],
  Completed: [],
  Cancelled: [],
};

export function isValidOrderTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ALLOWED_ORDER_TRANSITIONS[from]?.includes(to) ?? false;
}

const ALLOWED_ENQUIRY_TRANSITIONS: Record<EnquiryStatus, EnquiryStatus[]> = {
  New: ['Under Review', 'Contacted', 'Declined'],
  'Under Review': ['Contacted', 'Quotation Prepared', 'Declined'],
  Contacted: ['Quotation Prepared', 'Declined'],
  'Quotation Prepared': ['Quotation Sent', 'Accepted', 'Declined'],
  'Quotation Sent': ['Accepted', 'Declined', 'Completed'],
  Accepted: ['Completed', 'Declined'],
  Declined: ['Under Review'],
  Completed: [],
};

export function isValidEnquiryTransition(from: EnquiryStatus, to: EnquiryStatus): boolean {
  if (from === to) return true;
  return ALLOWED_ENQUIRY_TRANSITIONS[from]?.includes(to) ?? false;
}
