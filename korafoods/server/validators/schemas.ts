import { z } from 'zod';

export const createOrderSchema = z
  .object({
    idempotencyKey: z.string().min(6).max(120).optional(),
    customerName: z.string().trim().min(2, 'Please enter your full name').max(120),
    customerPhone: z
      .string()
      .trim()
      .min(7, 'Please enter a valid Nigerian phone number')
      .max(25),
    customerEmail: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
    fulfilmentType: z.enum(['delivery', 'pickup']),
    deliveryZoneId: z.string().optional().nullable(),
    deliveryAddress: z.string().trim().max(240).optional().nullable(),
    deliveryInstructions: z.string().trim().max(300).optional().nullable(),
    scheduledFor: z.string().trim().min(2).max(80).default('ASAP'),
    customerNotes: z.string().trim().max(400).optional().nullable(),
    paymentArrangement: z.enum(['full', 'partial', 'on_delivery']),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().min(1),
          addonIds: z.array(z.string()).default([]),
          quantity: z.number().int().min(1).max(50),
        })
      )
      .min(1, 'Cart cannot be empty'),
  })
  .superRefine((data, ctx) => {
    if (data.fulfilmentType === 'delivery' && (!data.deliveryAddress || data.deliveryAddress.length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deliveryAddress'],
        message: 'Please provide your delivery street address in Port Harcourt',
      });
    }
  });

export const simulatePaymentSchema = z.object({
  orderReference: z.string().trim().min(5),
  customerPhone: z.string().trim().min(4),
  outcome: z.enum(['success', 'failed']),
});

export const orderLookupSchema = z.object({
  reference: z.string().trim().min(5, 'Enter an order reference like KORA-2026-0418'),
  phone: z.string().trim().min(4, 'Enter the phone number used at checkout'),
});

export const cateringEnquirySchema = z.object({
  customerName: z.string().trim().min(2, 'Please enter your name').max(120),
  customerPhone: z.string().trim().min(7, 'Please enter a valid phone number').max(25),
  customerEmail: z.string().trim().email('Please enter a valid email address'),
  eventType: z.enum([
    'Corporate Catering',
    'Celebration Catering',
    'Weddings & Large Events',
    'Private Dining',
  ]),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please choose an event date'),
  eventLocation: z.string().trim().min(3, 'Please specify event location').max(200),
  guestCountBand: z.enum([
    'Intimate (10-25)',
    'Gathering (26-75)',
    'Grand Event (76-150+)',
  ]),
  estimatedGuests: z.number().int().min(10, 'Minimum 10 guests for catering').max(2000),
  preferredServiceStyle: z.string().trim().min(2).max(80).default('Buffet Setup'),
  foodPreferences: z.string().trim().min(5, 'Tell us about your preferred dishes').max(800),
  budgetRange: z.string().trim().max(100).optional().nullable(),
  additionalRequirements: z.string().trim().max(800).optional().nullable(),
});

export const quotationUpsertSchema = z.object({
  quotationDescription: z.string().trim().min(5).max(1500),
  serviceChargeKobo: z.number().int().min(0),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quotationStatus: z.enum(['Draft', 'Sent', 'Accepted', 'Declined', 'Expired']),
  items: z
    .array(
      z.object({
        itemName: z.string().trim().min(2).max(150),
        quantity: z.number().int().min(1).max(5000),
        unitPriceKobo: z.number().int().min(0),
      })
    )
    .min(1, 'Add at least one line item to the quotation'),
});

export const orderStatusUpdateSchema = z.object({
  orderStatus: z.enum([
    'Pending',
    'Confirmed',
    'Preparing',
    'Ready for Pickup',
    'Out for Delivery',
    'Delivered',
    'Completed',
    'Cancelled',
  ]),
  operationalNotes: z.string().trim().max(600).optional().nullable(),
});

export const adminPaymentActionSchema = z.object({
  action: z.enum(['mark_paid', 'mark_refunded']),
  note: z.string().trim().max(200).optional(),
});

export const productUpsertSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(800),
  ingredients: z.string().trim().max(500).optional().nullable(),
  allergens: z.array(z.string().trim().max(50)).default([]),
  imageUrl: z.string().trim().min(1),
  basePriceKobo: z.number().int().min(100),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isSignature: z.boolean().default(false),
  badgeLabel: z.string().trim().max(40).optional().nullable(),
  preparationTimeMins: z.number().int().min(5).max(240).default(25),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1).max(60),
        servingDescription: z.string().trim().min(1).max(80),
        priceKobo: z.number().int().min(100),
        isActive: z.boolean().default(true),
      })
    )
    .min(1, 'Provide at least one portion option'),
  addonIds: z.array(z.string()).default([]),
});

export const businessSettingsUpdateSchema = z.object({
  business_name: z.string().trim().min(2).max(80),
  tagline: z.string().trim().min(4).max(160),
  supporting_message: z.string().trim().min(4).max(160),
  contact_phone: z.string().trim().min(7).max(30),
  whatsapp_number: z.string().trim().min(7).max(25),
  email: z.string().trim().email(),
  address: z.string().trim().min(5).max(200),
  opening_hours: z.string().trim().min(4).max(120),
  is_accepting_orders: z.boolean(),
  deposit_percentage: z.number().int().min(1).max(99),
  minimum_order_kobo: z.number().int().min(0),
  default_delivery_fee_kobo: z.number().int().min(0),
});

export const deliveryZoneSchema = z.object({
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(60).default('Port Harcourt'),
  fee_kobo: z.number().int().min(0),
  estimated_time: z.string().trim().min(3).max(40),
  is_active: z.boolean().default(true),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z.string().trim().max(25).optional().nullable(),
  subject: z.string().trim().min(2, 'Please enter a subject').max(120),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(1200),
});
