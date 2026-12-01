export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Partially Paid' | 'Paid' | 'Failed' | 'Refunded';

export type PaymentArrangement = 'full' | 'partial' | 'on_delivery';

export type FulfilmentType = 'delivery' | 'pickup';

export type CateringEventType =
  | 'Corporate Catering'
  | 'Celebration Catering'
  | 'Weddings & Large Events'
  | 'Private Dining';

export type GuestCountBand =
  | 'Intimate (10-25)'
  | 'Gathering (26-75)'
  | 'Grand Event (76-150+)';

export type EnquiryStatus =
  | 'New'
  | 'Under Review'
  | 'Contacted'
  | 'Quotation Prepared'
  | 'Quotation Sent'
  | 'Accepted'
  | 'Declined'
  | 'Completed';

export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Declined' | 'Expired';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  serving_description: string;
  price_kobo: number;
  display_order: number;
  is_active: boolean;
}

export interface ProductAddon {
  id: string;
  name: string;
  description: string | null;
  additional_price_kobo: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  category_id: string;
  category_name?: string;
  name: string;
  slug: string;
  description: string;
  ingredients: string | null;
  allergens: string[];
  image_url: string;
  gallery_urls: string[];
  base_price_kobo: number;
  is_available: boolean;
  is_featured: boolean;
  is_signature: boolean;
  badge_label: string | null;
  preparation_time_mins: number;
  popularity_score: number;
  is_demo: boolean;
  variants: ProductVariant[];
  addons: ProductAddon[];
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  productSlug: string;
  productName: string;
  imageUrl: string;
  variantId: string;
  variantName: string;
  unitPriceKobo: number;
  addons: {
    id: string;
    name: string;
    priceKobo: number;
  }[];
  quantity: number;
}

export interface OrderItemSnapshot {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  selected_variant_snapshot: string;
  quantity: number;
  unit_price_kobo: number;
  selected_addons_snapshot: { id: string; name: string; price_kobo: number }[];
  addons_total_kobo: number;
  line_total_kobo: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  changed_by: string;
  created_at: string;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  transaction_reference: string;
  amount_kobo: number;
  payment_method: string;
  payment_type: 'full_upfront' | 'partial_deposit' | 'balance_on_delivery' | 'refund';
  payment_status: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  is_simulated: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  order_reference: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  fulfilment_type: FulfilmentType;
  delivery_zone_id: string | null;
  delivery_zone_name: string | null;
  delivery_address: string | null;
  delivery_instructions: string | null;
  scheduled_for: string;
  customer_notes: string | null;
  payment_arrangement: PaymentArrangement;
  subtotal_kobo: number;
  delivery_fee_kobo: number;
  total_kobo: number;
  amount_paid_kobo: number;
  outstanding_balance_kobo: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  operational_notes: string | null;
  is_demo: boolean;
  items: OrderItemSnapshot[];
  status_history: OrderStatusHistoryEntry[];
  payments: PaymentRecord[];
  created_at: string;
  updated_at: string;
}

export interface CateringQuotationItem {
  id: string;
  quotation_id: string;
  item_name: string;
  quantity: number;
  unit_price_kobo: number;
  line_total_kobo: number;
}

export interface CateringQuotation {
  id: string;
  enquiry_id: string;
  quotation_reference: string;
  subtotal_kobo: number;
  service_charge_kobo: number;
  proposed_amount_kobo: number;
  quotation_description: string;
  quotation_status: QuotationStatus;
  valid_until: string;
  items: CateringQuotationItem[];
  created_at: string;
  updated_at: string;
}

export interface CateringEnquiry {
  id: string;
  enquiry_reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  event_type: CateringEventType;
  event_date: string;
  event_location: string;
  guest_count_band: GuestCountBand;
  estimated_guests: number;
  preferred_service_style: string;
  food_preferences: string;
  budget_range: string | null;
  additional_requirements: string | null;
  enquiry_status: EnquiryStatus;
  internal_notes: string | null;
  is_demo: boolean;
  quotation: CateringQuotation | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  city: string;
  fee_kobo: number;
  estimated_time: string;
  is_active: boolean;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  tagline: string;
  supporting_message: string;
  contact_phone: string;
  whatsapp_number: string;
  email: string;
  address: string;
  city: string;
  state: string;
  opening_hours: string;
  is_accepting_orders: boolean;
  deposit_percentage: number;
  minimum_order_kobo: number;
  default_delivery_fee_kobo: number;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  author_name: string;
  author_role: string;
  quote: string;
  is_featured: boolean;
  is_demo: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  created_at: string;
}

export interface AdminDashboardSummary {
  total_orders: number;
  pending_orders: number;
  completed_orders: number;
  simulated_revenue_kobo: number;
  outstanding_balances_kobo: number;
  catering_enquiries_count: number;
  new_catering_enquiries: number;
  orders_by_status: { status: string; count: number }[];
  revenue_by_category: { category: string; revenue_naira: number; orders: number }[];
  popular_dishes: { name: string; count: number; revenue_kobo: number }[];
  recent_activities: {
    id: string;
    type: 'order' | 'catering' | 'payment';
    title: string;
    subtitle: string;
    timestamp: string;
    is_demo: boolean;
  }[];
}
