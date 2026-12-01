import { describe, expect, it } from 'vitest';
import {
  INITIAL_DELIVERY_ZONES,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
} from '../../server/data/seedData';
import {
  generateRecoveryCode,
  hashPasscode,
  verifyPasscodeHash,
} from '../../server/middleware/auth';
import {
  isValidEnquiryTransition,
  isValidOrderTransition,
  validateAndComputeOrderPricing,
} from '../../server/utils/pricing';
import {
  calculateDepositBreakdownKobo,
  calculateLineTotalKobo,
  formatNairaFromKobo,
  nairaToKobo,
} from '../../src/utils/currency';

describe('Currency & Deposit Arithmetic (Integer Kobo)', () => {
  it('converts Naira to kobo and formats Nigerian Naira cleanly', () => {
    expect(nairaToKobo(5500)).toBe(550000);
    expect(formatNairaFromKobo(550000)).toBe('₦5,500');
    expect(formatNairaFromKobo(125050)).toBe('₦1,250.50');
  });

  it('computes exact line totals without floating-point drift', () => {
    expect(calculateLineTotalKobo(550000, 120000, 2)).toBe(1340000);
  });

  it('computes 50% deposit + 50% remainder accurately', () => {
    const res = calculateDepositBreakdownKobo(1500000, 'partial', 50);
    expect(res.amountDueUpfrontKobo).toBe(750000);
    expect(res.outstandingBalanceKobo).toBe(750000);
    expect(res.amountDueUpfrontKobo + res.outstandingBalanceKobo).toBe(1500000);
  });

  it('computes full and on_delivery payment arrangements accurately', () => {
    expect(calculateDepositBreakdownKobo(1200000, 'full', 50)).toEqual({
      amountDueUpfrontKobo: 1200000,
      outstandingBalanceKobo: 0,
    });
    expect(calculateDepositBreakdownKobo(1200000, 'on_delivery', 50)).toEqual({
      amountDueUpfrontKobo: 0,
      outstandingBalanceKobo: 1200000,
    });
  });
});

describe('Server-Side Order Pricing Validator', () => {
  const jollof = INITIAL_PRODUCTS[0];
  const zone = INITIAL_DELIVERY_ZONES[0];

  it('computes authoritative prices from product variants, add-ons, and delivery zone', () => {
    const regularVariant = jollof.variants[0];
    const addon = jollof.addons[0];
    const result = validateAndComputeOrderPricing({
      input: {
        items: [
          {
            productId: jollof.id,
            variantId: regularVariant.id,
            addonIds: addon ? [addon.id] : [],
            quantity: 2,
          },
        ],
        fulfilmentType: 'delivery',
        deliveryZoneId: zone.id,
        paymentArrangement: 'partial',
      },
      products: INITIAL_PRODUCTS,
      deliveryZones: INITIAL_DELIVERY_ZONES,
      settings: INITIAL_SETTINGS,
    });

    const expectedSubtotal = (regularVariant.price_kobo + (addon?.additional_price_kobo ?? 0)) * 2;
    expect(result.subtotalKobo).toBe(expectedSubtotal);
    expect(result.deliveryFeeKobo).toBe(zone.fee_kobo);
    expect(result.totalKobo).toBe(expectedSubtotal + zone.fee_kobo);
    expect(result.amountDueUpfrontKobo + result.outstandingBalanceKobo).toBe(result.totalKobo);
  });

  it('applies zero delivery fee for kitchen pickup', () => {
    const result = validateAndComputeOrderPricing({
      input: {
        items: [
          {
            productId: jollof.id,
            variantId: jollof.variants[0].id,
            addonIds: [],
            quantity: 1,
          },
        ],
        fulfilmentType: 'pickup',
        paymentArrangement: 'full',
      },
      products: INITIAL_PRODUCTS,
      deliveryZones: INITIAL_DELIVERY_ZONES,
      settings: INITIAL_SETTINGS,
    });
    expect(result.deliveryFeeKobo).toBe(0);
    expect(result.totalKobo).toBe(jollof.variants[0].price_kobo);
  });

  it('rejects unavailable products and enforces kitchen open state', () => {
    const unavailableProducts = INITIAL_PRODUCTS.map((p, i) =>
      i === 0 ? { ...p, is_available: false } : p
    );
    expect(() =>
      validateAndComputeOrderPricing({
        input: {
          items: [
            {
              productId: jollof.id,
              variantId: jollof.variants[0].id,
              addonIds: [],
              quantity: 1,
            },
          ],
          fulfilmentType: 'pickup',
          paymentArrangement: 'full',
        },
        products: unavailableProducts,
        deliveryZones: INITIAL_DELIVERY_ZONES,
        settings: INITIAL_SETTINGS,
      })
    ).toThrow(/unavailable/i);

    expect(() =>
      validateAndComputeOrderPricing({
        input: {
          items: [
            {
              productId: jollof.id,
              variantId: jollof.variants[0].id,
              addonIds: [],
              quantity: 1,
            },
          ],
          fulfilmentType: 'pickup',
          paymentArrangement: 'full',
        },
        products: INITIAL_PRODUCTS,
        deliveryZones: INITIAL_DELIVERY_ZONES,
        settings: { ...INITIAL_SETTINGS, is_accepting_orders: false },
      })
    ).toThrow(/closed/i);
  });
});

describe('Order & Catering State Machine Transitions', () => {
  it('allows valid order progression and blocks backwards transitions', () => {
    expect(isValidOrderTransition('Pending', 'Confirmed')).toBe(true);
    expect(isValidOrderTransition('Preparing', 'Out for Delivery')).toBe(true);
    expect(isValidOrderTransition('Completed', 'Pending')).toBe(false);
    expect(isValidOrderTransition('Cancelled', 'Confirmed')).toBe(false);
  });

  it('allows valid catering enquiry transitions and blocks completed->new', () => {
    expect(isValidEnquiryTransition('New', 'Under Review')).toBe(true);
    expect(isValidEnquiryTransition('Quotation Prepared', 'Quotation Sent')).toBe(true);
    expect(isValidEnquiryTransition('Completed', 'New')).toBe(false);
  });
});

describe('Admin Password & Recovery Passcode Security', () => {
  it('hashes and verifies primary passwords and recovery passcodes via scrypt', () => {
    const hash = hashPasscode('kora-admin-secret');
    expect(verifyPasscodeHash('kora-admin-secret', hash)).toBe(true);
    expect(verifyPasscodeHash('wrong-secret', hash)).toBe(false);
  });

  it('generates formatted high-entropy KORA recovery passcodes', () => {
    const codeA = generateRecoveryCode();
    const codeB = generateRecoveryCode();
    expect(codeA).toMatch(/^KORA-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(codeA).not.toBe(codeB);
  });
});
