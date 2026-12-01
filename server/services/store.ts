import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminDashboardSummary,
  BusinessSettings,
  Category,
  CateringEnquiry,
  CateringQuotation,
  ContactMessage,
  DeliveryZone,
  EnquiryStatus,
  Order,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  Product,
  ProductAddon,
  Testimonial,
} from '../../src/types/domain';
import {
  INITIAL_ADDONS,
  INITIAL_CATEGORIES,
  INITIAL_CATERING_ENQUIRIES,
  INITIAL_DELIVERY_ZONES,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SETTINGS,
  INITIAL_TESTIMONIALS,
} from '../data/seedData.js';
import { getSupabaseAdminClient } from '../lib/supabaseAdmin.js';
import { calculateDepositBreakdownKobo } from '../../src/utils/currency.js';
import {
  isValidEnquiryTransition,
  isValidOrderTransition,
  validateAndComputeOrderPricing,
  type OrderPricingInput,
} from '../utils/pricing.js';

interface StoreState {
  adminCredentialHash: string | null;
  adminRecoveryHash: string | null;
  categories: Category[];
  addons: ProductAddon[];
  products: Product[];
  deliveryZones: DeliveryZone[];
  settings: BusinessSettings;
  orders: Order[];
  cateringEnquiries: CateringEnquiry[];
  testimonials: Testimonial[];
  contactMessages: ContactMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'kora-store.json');

function createInitialState(): StoreState {
  return {
    adminCredentialHash: null,
    adminRecoveryHash: null,
    categories: structuredClone(INITIAL_CATEGORIES),
    addons: structuredClone(INITIAL_ADDONS),
    products: structuredClone(INITIAL_PRODUCTS),
    deliveryZones: structuredClone(INITIAL_DELIVERY_ZONES),
    settings: structuredClone(INITIAL_SETTINGS),
    orders: structuredClone(INITIAL_ORDERS),
    cateringEnquiries: structuredClone(INITIAL_CATERING_ENQUIRIES),
    testimonials: structuredClone(INITIAL_TESTIMONIALS),
    contactMessages: [],
  };
}

let memoryState: StoreState | null = null;

function loadStore(): StoreState {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as StoreState;
      memoryState = {
        ...createInitialState(),
        ...parsed,
      };
      return memoryState;
    }
  } catch {
    // Fall back to fresh seed state if file is unreadable
  }
  memoryState = createInitialState();
  persistStore(memoryState);
  return memoryState;
}

function persistStore(state: StoreState): void {
  memoryState = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch (err) {
    console.warn('Unable to persist local store snapshot:', err);
  }
}

export function normalizePhone(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('234') && digits.length >= 13) {
    return '0' + digits.slice(3);
  }
  return digits;
}

function generateReference(prefix: string): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${year}-${num}${suffix.slice(0, 2)}`;
}

// ============================================================================
// STORE SERVICE (Supports Supabase when configured + atomic local persistence)
// ============================================================================

export const KoraStore = {
  isSupabaseActive(): boolean {
    return getSupabaseAdminClient() !== null;
  },

  // --- Admin Auth State ---
  getAdminCredentialHash(): string | null {
    return loadStore().adminCredentialHash;
  },

  setAdminCredentialHash(hash: string): void {
    const state = loadStore();
    state.adminCredentialHash = hash;
    persistStore(state);
  },

  getAdminRecoveryHash(): string | null {
    return loadStore().adminRecoveryHash;
  },

  setAdminRecoveryHash(hash: string): void {
    const state = loadStore();
    state.adminRecoveryHash = hash;
    persistStore(state);
  },

  setAdminCredentials(passwordHash: string, recoveryHash?: string): void {
    const state = loadStore();
    state.adminCredentialHash = passwordHash;
    if (recoveryHash !== undefined) {
      state.adminRecoveryHash = recoveryHash;
    }
    persistStore(state);
  },

  // --- Public Catalog & Settings ---
  async getMenuData(): Promise<{
    categories: Category[];
    products: Product[];
    addons: ProductAddon[];
  }> {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const [{ data: cats }, { data: prods }, { data: addons }] = await Promise.all([
        supabase.from('categories').select('*').eq('is_active', true).order('display_order'),
        supabase.from('products').select('*, product_variants(*)').order('popularity_score', { ascending: false }),
        supabase.from('product_addons').select('*').eq('is_active', true),
      ]);
      if (cats && prods && prods.length > 0) {
        const mappedProducts: Product[] = prods.map((p: Record<string, unknown>) => ({
          ...(p as unknown as Product),
          variants: Array.isArray(p.product_variants) ? (p.product_variants as Product['variants']) : [],
          addons: (addons as ProductAddon[]) || [],
        }));
        return {
          categories: cats as Category[],
          products: mappedProducts,
          addons: (addons as ProductAddon[]) || [],
        };
      }
    }

    const state = loadStore();
    const catMap = new Map(state.categories.map((c) => [c.id, c.name]));
    return {
      categories: state.categories.filter((c) => c.is_active).sort((a, b) => a.display_order - b.display_order),
      products: state.products.map((p) => ({
        ...p,
        category_name: catMap.get(p.category_id) ?? 'Menu',
      })),
      addons: state.addons.filter((a) => a.is_active),
    };
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const { products } = await this.getMenuData();
    return products.find((p) => p.slug === slug || p.id === slug) ?? null;
  },

  async getPublicSettings(): Promise<{
    settings: BusinessSettings;
    deliveryZones: DeliveryZone[];
    testimonials: Testimonial[];
  }> {
    const state = loadStore();
    return {
      settings: state.settings,
      deliveryZones: state.deliveryZones.filter((z) => z.is_active),
      testimonials: state.testimonials.filter((t) => t.is_featured),
    };
  },

  // --- Orders & Payment Simulation ---
  async createOrder(params: {
    idempotencyKey?: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    fulfilmentType: 'delivery' | 'pickup';
    deliveryZoneId?: string | null;
    deliveryAddress?: string | null;
    deliveryInstructions?: string | null;
    scheduledFor: string;
    customerNotes?: string | null;
    paymentArrangement: 'full' | 'partial' | 'on_delivery';
    items: OrderPricingInput['items'];
  }): Promise<Order> {
    const state = loadStore();

    // Prevent duplicate submissions
    if (params.idempotencyKey) {
      const existing = state.orders.find(
        (o) => o.operational_notes?.includes(`[idem:${params.idempotencyKey}]`)
      );
      if (existing) {
        return existing;
      }
    }

    const pricing = validateAndComputeOrderPricing({
      input: {
        items: params.items,
        fulfilmentType: params.fulfilmentType,
        deliveryZoneId: params.deliveryZoneId,
        paymentArrangement: params.paymentArrangement,
      },
      products: state.products,
      deliveryZones: state.deliveryZones,
      settings: state.settings,
    });

    const orderId = crypto.randomUUID();
    const orderReference = generateReference('KORA');
    const now = new Date().toISOString();

    const order: Order = {
      id: orderId,
      order_reference: orderReference,
      customer_name: params.customerName,
      customer_email: params.customerEmail || null,
      customer_phone: params.customerPhone,
      fulfilment_type: params.fulfilmentType,
      delivery_zone_id: params.fulfilmentType === 'delivery' ? params.deliveryZoneId || null : null,
      delivery_zone_name: pricing.deliveryZoneName,
      delivery_address: params.fulfilmentType === 'delivery' ? params.deliveryAddress || null : null,
      delivery_instructions: params.fulfilmentType === 'delivery' ? params.deliveryInstructions || null : null,
      scheduled_for: params.scheduledFor || 'ASAP',
      customer_notes: params.customerNotes || null,
      payment_arrangement: params.paymentArrangement,
      subtotal_kobo: pricing.subtotalKobo,
      delivery_fee_kobo: pricing.deliveryFeeKobo,
      total_kobo: pricing.totalKobo,
      amount_paid_kobo: 0,
      outstanding_balance_kobo: pricing.totalKobo,
      payment_status: 'Unpaid',
      order_status: 'Pending',
      operational_notes: params.idempotencyKey ? `[idem:${params.idempotencyKey}]` : null,
      is_demo: false,
      items: pricing.validatedLines.map((line) => ({
        id: crypto.randomUUID(),
        order_id: orderId,
        product_id: line.productId,
        product_name_snapshot: line.productNameSnapshot,
        selected_variant_snapshot: line.selectedVariantSnapshot,
        quantity: line.quantity,
        unit_price_kobo: line.unitPriceKobo,
        selected_addons_snapshot: line.selectedAddonsSnapshot,
        addons_total_kobo: line.addonsTotalKobo,
        line_total_kobo: line.lineTotalKobo,
      })),
      status_history: [
        {
          id: crypto.randomUUID(),
          order_id: orderId,
          status: 'Pending',
          note:
            params.paymentArrangement === 'on_delivery'
              ? 'Order placed for payment on delivery.'
              : 'Order created awaiting payment confirmation.',
          changed_by: 'customer',
          created_at: now,
        },
      ],
      payments: [],
      created_at: now,
      updated_at: now,
    };

    state.orders.unshift(order);
    persistStore(state);
    return order;
  },

  async simulateOrderPayment(params: {
    orderReference: string;
    customerPhone: string;
    outcome: 'success' | 'failed';
  }): Promise<Order> {
    const state = loadStore();
    const order = state.orders.find(
      (o) =>
        o.order_reference.toUpperCase() === params.orderReference.toUpperCase() &&
        normalizePhone(o.customer_phone) === normalizePhone(params.customerPhone)
    );

    if (!order) {
      throw new Error('Order not found or phone number does not match.');
    }

    if (order.payment_arrangement === 'on_delivery') {
      throw new Error('Pay-on-delivery orders do not require upfront online payment.');
    }

    if (order.payment_status === 'Paid') {
      return order;
    }

    const { amountDueUpfrontKobo } = calculateDepositBreakdownKobo(
      order.total_kobo,
      order.payment_arrangement,
      state.settings.deposit_percentage
    );

    const now = new Date().toISOString();
    const txRef = `KORA-TXN-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    const paymentRecord: PaymentRecord = {
      id: crypto.randomUUID(),
      order_id: order.id,
      transaction_reference: txRef,
      amount_kobo: amountDueUpfrontKobo,
      payment_method: 'online_checkout',
      payment_type: order.payment_arrangement === 'full' ? 'full_upfront' : 'partial_deposit',
      payment_status: params.outcome === 'success' ? 'Paid' : 'Failed',
      is_simulated: true,
      created_at: now,
    };

    order.payments.push(paymentRecord);
    order.updated_at = now;

    if (params.outcome === 'success') {
      order.amount_paid_kobo = amountDueUpfrontKobo;
      order.outstanding_balance_kobo = order.total_kobo - amountDueUpfrontKobo;
      order.payment_status =
        order.outstanding_balance_kobo === 0 ? 'Paid' : 'Partially Paid';
      if (order.order_status === 'Pending') {
        order.order_status = 'Confirmed';
        order.status_history.push({
          id: crypto.randomUUID(),
          order_id: order.id,
          status: 'Confirmed',
          note: `${order.payment_arrangement === 'full' ? 'Full payment' : `${state.settings.deposit_percentage}% deposit`} confirmed (${txRef}).`,
          changed_by: 'payment_gateway',
          created_at: now,
        });
      }
    } else {
      order.payment_status = 'Failed';
      order.status_history.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        status: order.order_status,
        note: `Payment attempt declined (${txRef}). Please retry checkout confirmation.`,
        changed_by: 'payment_gateway',
        created_at: now,
      });
    }

    persistStore(state);
    return order;
  },

  async lookupOrder(reference: string, phone: string): Promise<Order | null> {
    const state = loadStore();
    const normalizedInput = normalizePhone(phone);
    const match = state.orders.find(
      (o) =>
        o.order_reference.toUpperCase() === reference.trim().toUpperCase() &&
        (normalizePhone(o.customer_phone) === normalizedInput ||
          normalizePhone(o.customer_phone).slice(-6) === normalizedInput.slice(-6))
    );
    return match ?? null;
  },

  // --- Catering Enquiries ---
  async createCateringEnquiry(input: {
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    eventType: CateringEnquiry['event_type'];
    eventDate: string;
    eventLocation: string;
    guestCountBand: CateringEnquiry['guest_count_band'];
    estimatedGuests: number;
    preferredServiceStyle: string;
    foodPreferences: string;
    budgetRange?: string | null;
    additionalRequirements?: string | null;
  }): Promise<CateringEnquiry> {
    const state = loadStore();
    const now = new Date().toISOString();
    const enquiry: CateringEnquiry = {
      id: crypto.randomUUID(),
      enquiry_reference: generateReference('KORA-CAT'),
      customer_name: input.customerName,
      customer_email: input.customerEmail,
      customer_phone: input.customerPhone,
      event_type: input.eventType,
      event_date: input.eventDate,
      event_location: input.eventLocation,
      guest_count_band: input.guestCountBand,
      estimated_guests: input.estimatedGuests,
      preferred_service_style: input.preferredServiceStyle,
      food_preferences: input.foodPreferences,
      budget_range: input.budgetRange || null,
      additional_requirements: input.additionalRequirements || null,
      enquiry_status: 'New',
      internal_notes: null,
      is_demo: false,
      quotation: null,
      created_at: now,
      updated_at: now,
    };

    state.cateringEnquiries.unshift(enquiry);
    persistStore(state);
    return enquiry;
  },

  async createContactMessage(input: {
    name: string;
    email: string;
    phone?: string | null;
    subject: string;
    message: string;
  }): Promise<ContactMessage> {
    const state = loadStore();
    const msg: ContactMessage = {
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      subject: input.subject,
      message: input.message,
      created_at: new Date().toISOString(),
    };
    state.contactMessages.unshift(msg);
    persistStore(state);
    return msg;
  },

  // --- Admin Operations ---
  async getAdminDashboardSummary(): Promise<AdminDashboardSummary> {
    const state = loadStore();
    const orders = state.orders;

    let simulatedRevenueKobo = 0;
    let outstandingBalancesKobo = 0;
    let pendingOrders = 0;
    let completedOrders = 0;
    const statusMap = new Map<string, number>();
    const dishCounts = new Map<string, { count: number; revenue_kobo: number }>();
    const categoryRevenue = new Map<string, { revenue_kobo: number; orders: number }>();
    const productCatMap = new Map(
      state.products.map((p) => [
        p.id,
        state.categories.find((c) => c.id === p.category_id)?.name ?? 'Other',
      ])
    );

    for (const o of orders) {
      statusMap.set(o.order_status, (statusMap.get(o.order_status) ?? 0) + 1);
      if (['Pending', 'Confirmed', 'Preparing', 'Ready for Pickup', 'Out for Delivery'].includes(o.order_status)) {
        pendingOrders += 1;
      }
      if (['Delivered', 'Completed'].includes(o.order_status)) {
        completedOrders += 1;
      }
      if (o.payment_status === 'Paid' || o.payment_status === 'Partially Paid') {
        simulatedRevenueKobo += o.amount_paid_kobo;
      }
      if (o.order_status !== 'Cancelled' && o.payment_status !== 'Refunded') {
        outstandingBalancesKobo += o.outstanding_balance_kobo;
      }

      for (const item of o.items) {
        const prev = dishCounts.get(item.product_name_snapshot) ?? { count: 0, revenue_kobo: 0 };
        dishCounts.set(item.product_name_snapshot, {
          count: prev.count + item.quantity,
          revenue_kobo: prev.revenue_kobo + item.line_total_kobo,
        });
        const catName = (item.product_id && productCatMap.get(item.product_id)) || 'Menu';
        const catPrev = categoryRevenue.get(catName) ?? { revenue_kobo: 0, orders: 0 };
        categoryRevenue.set(catName, {
          revenue_kobo: catPrev.revenue_kobo + item.line_total_kobo,
          orders: catPrev.orders + item.quantity,
        });
      }
    }

    const recentActivities: AdminDashboardSummary['recent_activities'] = [
      ...orders.slice(0, 5).map((o) => ({
        id: `act-ord-${o.id}`,
        type: 'order' as const,
        title: `Order ${o.order_reference} · ${o.order_status}`,
        subtitle: `${o.customer_name} · ${o.payment_status}`,
        timestamp: o.updated_at,
        is_demo: false,
      })),
      ...state.cateringEnquiries.slice(0, 4).map((e) => ({
        id: `act-cat-${e.id}`,
        type: 'catering' as const,
        title: `${e.enquiry_reference} · ${e.event_type}`,
        subtitle: `${e.customer_name} · ${e.estimated_guests} guests (${e.enquiry_status})`,
        timestamp: e.updated_at,
        is_demo: false,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 8);

    return {
      total_orders: orders.length,
      pending_orders: pendingOrders,
      completed_orders: completedOrders,
      simulated_revenue_kobo: simulatedRevenueKobo,
      outstanding_balances_kobo: outstandingBalancesKobo,
      catering_enquiries_count: state.cateringEnquiries.length,
      new_catering_enquiries: state.cateringEnquiries.filter((e) => e.enquiry_status === 'New').length,
      orders_by_status: Array.from(statusMap.entries()).map(([status, count]) => ({ status, count })),
      revenue_by_category: Array.from(categoryRevenue.entries()).map(([category, v]) => ({
        category,
        revenue_naira: Math.trunc(v.revenue_kobo / 100),
        orders: v.orders,
      })),
      popular_dishes: Array.from(dishCounts.entries())
        .map(([name, v]) => ({ name, count: v.count, revenue_kobo: v.revenue_kobo }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      recent_activities: recentActivities,
    };
  },

  async listOrders(filters?: { status?: string; search?: string }): Promise<Order[]> {
    const state = loadStore();
    return state.orders.filter((o) => {
      if (filters?.status && filters.status !== 'All' && o.order_status !== filters.status) {
        return false;
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        const match =
          o.order_reference.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.customer_phone.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  },

  async updateOrderStatus(orderId: string, nextStatus: OrderStatus, operationalNotes?: string | null): Promise<Order> {
    const state = loadStore();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');

    if (!isValidOrderTransition(order.order_status, nextStatus)) {
      throw new Error(`Invalid status transition from "${order.order_status}" to "${nextStatus}".`);
    }

    const now = new Date().toISOString();
    if (order.order_status !== nextStatus) {
      order.order_status = nextStatus;
      order.status_history.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        status: nextStatus,
        note: operationalNotes || `Order updated to ${nextStatus} by administrator.`,
        changed_by: 'admin',
        created_at: now,
      });
    }
    if (operationalNotes !== undefined) {
      order.operational_notes = operationalNotes;
    }
    order.updated_at = now;
    persistStore(state);
    return order;
  },

  async recordAdminPaymentAction(orderId: string, action: 'mark_paid' | 'mark_refunded', note?: string): Promise<Order> {
    const state = loadStore();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found.');

    const now = new Date().toISOString();
    const txRef = `KORA-ADM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    if (action === 'mark_paid') {
      const remaining = order.outstanding_balance_kobo;
      if (remaining > 0) {
        order.payments.push({
          id: crypto.randomUUID(),
          order_id: order.id,
          transaction_reference: txRef,
          amount_kobo: remaining,
          payment_method: 'admin_verified',
          payment_type: 'balance_on_delivery',
          payment_status: 'Paid',
          is_simulated: true,
          created_at: now,
        });
        order.amount_paid_kobo = order.total_kobo;
        order.outstanding_balance_kobo = 0;
        order.payment_status = 'Paid';
        order.status_history.push({
          id: crypto.randomUUID(),
          order_id: order.id,
          status: order.order_status,
          note: note || `Remaining balance settled (${txRef}).`,
          changed_by: 'admin',
          created_at: now,
        });
      }
    } else {
      order.payments.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        transaction_reference: txRef,
        amount_kobo: order.amount_paid_kobo,
        payment_method: 'admin_refund',
        payment_type: 'refund',
        payment_status: 'Refunded',
        is_simulated: true,
        created_at: now,
      });
      order.payment_status = 'Refunded';
      order.amount_paid_kobo = 0;
      order.outstanding_balance_kobo = 0;
      order.status_history.push({
        id: crypto.randomUUID(),
        order_id: order.id,
        status: order.order_status,
        note: note || `Payment refunded by operations (${txRef}).`,
        changed_by: 'admin',
        created_at: now,
      });
    }

    order.updated_at = now;
    persistStore(state);
    return order;
  },

  // --- Admin Products CRUD ---
  async upsertProduct(
    productId: string | null,
    input: {
      categoryId: string;
      name: string;
      description: string;
      ingredients?: string | null;
      allergens: string[];
      imageUrl: string;
      basePriceKobo: number;
      isAvailable: boolean;
      isFeatured: boolean;
      isSignature: boolean;
      badgeLabel?: string | null;
      preparationTimeMins: number;
      variants: {
        id?: string;
        name: string;
        servingDescription: string;
        priceKobo: number;
        isActive: boolean;
      }[];
      addonIds: string[];
    }
  ): Promise<Product> {
    const state = loadStore();
    const category = state.categories.find((c) => c.id === input.categoryId);
    if (!category) throw new Error('Selected category does not exist.');

    const now = new Date().toISOString();
    const id = productId || crypto.randomUUID();
    const slugBase = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const variants = input.variants.map((v, idx) => ({
      id: v.id || `${id}-v${idx + 1}`,
      product_id: id,
      name: v.name,
      serving_description: v.servingDescription,
      price_kobo: v.priceKobo,
      display_order: idx + 1,
      is_active: v.isActive,
    }));

    const addons = state.addons.filter((a) => input.addonIds.includes(a.id));

    if (productId) {
      const idx = state.products.findIndex((p) => p.id === productId);
      if (idx === -1) throw new Error('Dish not found.');
      const existing = state.products[idx];
      const updated: Product = {
        ...existing,
        category_id: input.categoryId,
        category_name: category.name,
        name: input.name,
        description: input.description,
        ingredients: input.ingredients ?? null,
        allergens: input.allergens,
        image_url: input.imageUrl,
        gallery_urls: [input.imageUrl],
        base_price_kobo: input.basePriceKobo,
        is_available: input.isAvailable,
        is_featured: input.isFeatured,
        is_signature: input.isSignature,
        badge_label: input.badgeLabel ?? null,
        preparation_time_mins: input.preparationTimeMins,
        variants,
        addons,
        updated_at: now,
      };
      state.products[idx] = updated;
      persistStore(state);
      return updated;
    }

    const created: Product = {
      id,
      category_id: input.categoryId,
      category_name: category.name,
      name: input.name,
      slug: `${slugBase}-${id.slice(0, 4)}`,
      description: input.description,
      ingredients: input.ingredients ?? null,
      allergens: input.allergens,
      image_url: input.imageUrl,
      gallery_urls: [input.imageUrl],
      base_price_kobo: input.basePriceKobo,
      is_available: input.isAvailable,
      is_featured: input.isFeatured,
      is_signature: input.isSignature,
      badge_label: input.badgeLabel ?? null,
      preparation_time_mins: input.preparationTimeMins,
      popularity_score: 75,
      is_demo: false,
      variants,
      addons,
      created_at: now,
      updated_at: now,
    };

    state.products.unshift(created);
    persistStore(state);
    return created;
  },

  async deleteProduct(productId: string): Promise<void> {
    const state = loadStore();
    const before = state.products.length;
    state.products = state.products.filter((p) => p.id !== productId);
    if (state.products.length === before) {
      throw new Error('Dish not found.');
    }
    persistStore(state);
  },

  // --- Admin Catering & Quotations ---
  async listCateringEnquiries(): Promise<CateringEnquiry[]> {
    return loadStore().cateringEnquiries;
  },

  async updateCateringEnquiry(
    enquiryId: string,
    updates: { enquiryStatus?: EnquiryStatus; internalNotes?: string | null }
  ): Promise<CateringEnquiry> {
    const state = loadStore();
    const enquiry = state.cateringEnquiries.find((e) => e.id === enquiryId);
    if (!enquiry) throw new Error('Catering enquiry not found.');

    if (updates.enquiryStatus && !isValidEnquiryTransition(enquiry.enquiry_status, updates.enquiryStatus)) {
      throw new Error(`Invalid enquiry transition from "${enquiry.enquiry_status}" to "${updates.enquiryStatus}".`);
    }

    if (updates.enquiryStatus) enquiry.enquiry_status = updates.enquiryStatus;
    if (updates.internalNotes !== undefined) enquiry.internal_notes = updates.internalNotes;
    enquiry.updated_at = new Date().toISOString();
    persistStore(state);
    return enquiry;
  },

  async upsertCateringQuotation(
    enquiryId: string,
    input: {
      quotationDescription: string;
      serviceChargeKobo: number;
      validUntil: string;
      quotationStatus: CateringQuotation['quotation_status'];
      items: { itemName: string; quantity: number; unitPriceKobo: number }[];
    }
  ): Promise<CateringEnquiry> {
    const state = loadStore();
    const enquiry = state.cateringEnquiries.find((e) => e.id === enquiryId);
    if (!enquiry) throw new Error('Catering enquiry not found.');

    const now = new Date().toISOString();
    const quotationId = enquiry.quotation?.id || crypto.randomUUID();
    let subtotalKobo = 0;
    const items = input.items.map((item) => {
      const lineTotalKobo = item.quantity * item.unitPriceKobo;
      subtotalKobo += lineTotalKobo;
      return {
        id: crypto.randomUUID(),
        quotation_id: quotationId,
        item_name: item.itemName,
        quantity: item.quantity,
        unit_price_kobo: item.unitPriceKobo,
        line_total_kobo: lineTotalKobo,
      };
    });

    const proposedAmountKobo = subtotalKobo + input.serviceChargeKobo;

    enquiry.quotation = {
      id: quotationId,
      enquiry_id: enquiry.id,
      quotation_reference: enquiry.quotation?.quotation_reference || generateReference('KORA-QT'),
      subtotal_kobo: subtotalKobo,
      service_charge_kobo: input.serviceChargeKobo,
      proposed_amount_kobo: proposedAmountKobo,
      quotation_description: input.quotationDescription,
      quotation_status: input.quotationStatus,
      valid_until: input.validUntil,
      items,
      created_at: enquiry.quotation?.created_at || now,
      updated_at: now,
    };

    if (input.quotationStatus === 'Draft') enquiry.enquiry_status = 'Quotation Prepared';
    if (input.quotationStatus === 'Sent') enquiry.enquiry_status = 'Quotation Sent';
    if (input.quotationStatus === 'Accepted') enquiry.enquiry_status = 'Accepted';
    if (input.quotationStatus === 'Declined') enquiry.enquiry_status = 'Declined';

    enquiry.updated_at = now;
    persistStore(state);
    return enquiry;
  },

  // --- Admin Settings & Delivery Zones ---
  async getAdminSettingsFull(): Promise<{
    settings: BusinessSettings;
    deliveryZones: DeliveryZone[];
    categories: Category[];
    testimonials: Testimonial[];
    contactMessages: ContactMessage[];
  }> {
    const state = loadStore();
    return {
      settings: state.settings,
      deliveryZones: state.deliveryZones,
      categories: state.categories,
      testimonials: state.testimonials,
      contactMessages: state.contactMessages,
    };
  },

  async updateBusinessSettings(updates: Partial<BusinessSettings>): Promise<BusinessSettings> {
    const state = loadStore();
    state.settings = {
      ...state.settings,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    persistStore(state);
    return state.settings;
  },

  async upsertDeliveryZone(
    zoneId: string | null,
    input: { name: string; city: string; fee_kobo: number; estimated_time: string; is_active: boolean }
  ): Promise<DeliveryZone> {
    const state = loadStore();
    if (zoneId) {
      const idx = state.deliveryZones.findIndex((z) => z.id === zoneId);
      if (idx === -1) throw new Error('Delivery zone not found.');
      state.deliveryZones[idx] = { ...state.deliveryZones[idx], ...input };
      persistStore(state);
      return state.deliveryZones[idx];
    }
    const created: DeliveryZone = { id: crypto.randomUUID(), ...input };
    state.deliveryZones.push(created);
    persistStore(state);
    return created;
  },
};
