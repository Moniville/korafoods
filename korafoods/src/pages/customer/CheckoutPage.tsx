import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
  Truck,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Reveal } from '../../components/shared/MotionPrimitives';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { selectCartSubtotalKobo, useCartStore } from '../../features/cart/useCartStore';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { Order } from '../../types/domain';
import {
  calculateDepositBreakdownKobo,
  calculateLineTotalKobo,
  formatNairaFromKobo,
} from '../../utils/currency';
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

const checkoutFormSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Please enter your full name').max(120),
    customerPhone: z
      .string()
      .trim()
      .min(7, 'Please enter a valid Nigerian phone number')
      .max(25),
    customerEmail: z
      .string()
      .trim()
      .email('Please enter a valid email address')
      .optional()
      .or(z.literal('')),
    fulfilmentType: z.enum(['delivery', 'pickup']),
    deliveryZoneId: z.string().optional(),
    deliveryAddress: z.string().trim().max(240).optional(),
    deliveryInstructions: z.string().trim().max(300).optional(),
    scheduledFor: z.string().trim().min(2),
    customerNotes: z.string().trim().max(400).optional(),
    paymentArrangement: z.enum(['full', 'partial', 'on_delivery']),
  })
  .superRefine((data, ctx) => {
    if (
      data.fulfilmentType === 'delivery' &&
      (!data.deliveryAddress || data.deliveryAddress.trim().length < 5)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deliveryAddress'],
        message: 'Please provide your street address in Port Harcourt',
      });
    }
  });

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function CheckoutPage() {
  const { items, clearCart } = useCartStore();
  const { data: settingsData } = usePublicSettingsQuery();
  const settings = settingsData?.settings;
  const activeZones = (settingsData?.deliveryZones ?? []).filter((z) => z.is_active);

  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [simulatingPayment, setSimulatingPayment] = useState(false);
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `idem-${Date.now()}`
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      fulfilmentType: 'delivery',
      deliveryZoneId: '',
      deliveryAddress: '',
      deliveryInstructions: '',
      scheduledFor: 'ASAP (40-55 mins)',
      customerNotes: '',
      paymentArrangement: 'full',
    },
  });

  useEffect(() => {
    if (activeZones.length > 0 && !watch('deliveryZoneId')) {
      setValue('deliveryZoneId', activeZones[0].id);
    }
  }, [activeZones, setValue, watch]);

  const fulfilmentType = watch('fulfilmentType');
  const deliveryZoneId = watch('deliveryZoneId');
  const paymentArrangement = watch('paymentArrangement');

  const subtotalKobo = selectCartSubtotalKobo(items);
  const selectedZone = activeZones.find((z) => z.id === deliveryZoneId) ?? activeZones[0];
  const deliveryFeeKobo =
    fulfilmentType === 'pickup'
      ? 0
      : selectedZone?.fee_kobo ?? settings?.default_delivery_fee_kobo ?? 200000;
  const totalKobo = subtotalKobo + deliveryFeeKobo;
  const depositPct = settings?.deposit_percentage ?? 50;
  const breakdown = calculateDepositBreakdownKobo(totalKobo, paymentArrangement, depositPct);

  const isAcceptingOrders = settings?.is_accepting_orders ?? true;
  const minOrderKobo = settings?.minimum_order_kobo ?? 0;
  const belowMinimum = minOrderKobo > 0 && subtotalKobo < minOrderKobo;

  const onSubmit = async (values: CheckoutFormValues) => {
    setServerError(null);
    setPaymentFeedback(null);
    try {
      const { order } = await koraApi.createOrder({
        ...values,
        idempotencyKey,
        deliveryZoneId: values.fulfilmentType === 'delivery' ? values.deliveryZoneId : null,
        items: items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          addonIds: item.addons.map((a) => a.id),
          quantity: item.quantity,
        })),
      });
      setCreatedOrder(order);
      if (order.payment_arrangement === 'on_delivery') {
        clearCart();
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to place order');
    }
  };

  const handleSimulatePayment = async (outcome: 'success' | 'failed') => {
    if (!createdOrder) return;
    setSimulatingPayment(true);
    setPaymentFeedback(null);
    setServerError(null);
    try {
      const { order } = await koraApi.simulatePayment({
        orderReference: createdOrder.order_reference,
        customerPhone: createdOrder.customer_phone,
        outcome,
      });
      setCreatedOrder(order);
      if (outcome === 'success') {
        clearCart();
        setPaymentFeedback('Payment confirmed. Your kitchen ticket is now active.');
      } else {
        setPaymentFeedback(
          'Payment was declined. Retry below or place a Pay on Delivery order.'
        );
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to process payment confirmation');
    } finally {
      setSimulatingPayment(false);
    }
  };

  // Post-order / Online Payment Confirmation View
  if (createdOrder) {
    const needsUpfrontPayment =
      createdOrder.payment_arrangement !== 'on_delivery' &&
      createdOrder.payment_status !== 'Paid' &&
      createdOrder.payment_status !== 'Partially Paid';

    const whatsappUrl = buildWhatsAppUrl(
      settings?.whatsapp_number ?? '2348005672026',
      buildOrderWhatsAppMessage({
        orderReference: createdOrder.order_reference,
        orderStatus: createdOrder.order_status,
        totalKobo: createdOrder.total_kobo,
        outstandingKobo: createdOrder.outstanding_balance_kobo,
        fulfilmentType: createdOrder.fulfilment_type,
      })
    );

    const trackUrl = `/track-order?ref=${encodeURIComponent(
      createdOrder.order_reference
    )}&phone=${encodeURIComponent(createdOrder.customer_phone)}`;

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5">
            <div>
              <p className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
                Order Reference
              </p>
              <h1 className="font-mono text-2xl sm:text-3xl font-semibold text-primary mt-1">
                {createdOrder.order_reference}
              </h1>
              <p className="font-body text-sm text-on-surface-variant mt-1">
                For {createdOrder.customer_name} ({createdOrder.customer_phone})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={createdOrder.order_status} />
              <StatusBadge status={createdOrder.payment_status} />
            </div>
          </div>

          {needsUpfrontPayment ? (
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="font-title text-base font-semibold text-on-surface">
                    Complete Order Payment
                  </h2>
                  <p className="font-body text-xs text-on-surface-variant mt-1 leading-relaxed">
                    Confirm your server-verified Naira payment below to send your ticket straight
                    to KORA Kitchen. No debit card number or PIN is stored here.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 text-sm">
                <div>
                  <span className="font-body text-xs text-on-surface-variant">
                    Amount Due Upfront (
                    {createdOrder.payment_arrangement === 'full'
                      ? '100%'
                      : `${depositPct}% Deposit`}
                    )
                  </span>
                  <p className="font-mono text-xl font-semibold text-primary tabular-nums mt-0.5">
                    {formatNairaFromKobo(
                      calculateDepositBreakdownKobo(
                        createdOrder.total_kobo,
                        createdOrder.payment_arrangement,
                        depositPct
                      ).amountDueUpfrontKobo
                    )}
                  </p>
                </div>
                <div>
                  <span className="font-body text-xs text-on-surface-variant">
                    Remaining on Delivery
                  </span>
                  <p className="font-mono text-xl font-semibold text-on-surface tabular-nums mt-0.5">
                    {formatNairaFromKobo(
                      calculateDepositBreakdownKobo(
                        createdOrder.total_kobo,
                        createdOrder.payment_arrangement,
                        depositPct
                      ).outstandingBalanceKobo
                    )}
                  </p>
                </div>
              </div>

              {paymentFeedback && (
                <div
                  role="status"
                  className="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-xs font-body flex items-center gap-2"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{paymentFeedback}</span>
                </div>
              )}

              {serverError && (
                <div className="bg-error-container text-on-error-container rounded-lg px-4 py-3 text-xs font-body">
                  {serverError}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={simulatingPayment}
                  onClick={() => handleSimulatePayment('success')}
                  className="min-h-[46px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium hover:bg-success disabled:opacity-60 transition-colors"
                >
                  {simulatingPayment ? 'Processing...' : 'Complete Payment'}
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={simulatingPayment}
                  onClick={() => handleSimulatePayment('failed')}
                  className="min-h-[46px] px-5 py-2.5 border border-outline-variant bg-surface-container-lowest text-error rounded-lg font-label text-sm font-medium hover:bg-error-container/40 disabled:opacity-60 transition-colors"
                >
                  Report Declined Payment
                </motion.button>
              </div>
            </div>
          ) : (
            <div className="bg-primary-container/60 border border-primary/20 rounded-xl p-5 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-title text-base font-semibold text-on-primary-container">
                  Order Received by KORA Kitchen
                </h2>
                <p className="font-body text-sm text-on-primary-container/90 mt-1">
                  {paymentFeedback ??
                    (createdOrder.payment_arrangement === 'on_delivery'
                      ? 'Your pay-on-delivery order is queued for confirmation.'
                      : 'Your order is confirmed and scheduled for preparation.')}
                </p>
              </div>
            </div>
          )}

          {/* Order Summary Snapshot */}
          <div className="flex flex-col gap-3 border-t border-outline-variant pt-5">
            <h3 className="font-title text-sm font-semibold text-on-surface">
              Order Items &amp; Totals
            </h3>
            <ul className="divide-y divide-outline-variant text-sm">
              {createdOrder.items.map((item) => (
                <li key={item.id} className="py-2.5 flex justify-between gap-4">
                  <div>
                    <span className="font-medium text-on-surface">
                      {item.quantity}x {item.product_name_snapshot}
                    </span>
                    <span className="text-on-surface-variant ml-1.5">
                      ({item.selected_variant_snapshot})
                    </span>
                    {item.selected_addons_snapshot.length > 0 && (
                      <p className="text-xs text-secondary">
                        + {item.selected_addons_snapshot.map((a) => a.name).join(', ')}
                      </p>
                    )}
                  </div>
                  <span className="font-mono font-medium tabular-nums shrink-0">
                    {formatNairaFromKobo(item.line_total_kobo)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="border-t border-outline-variant pt-3 flex flex-col gap-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatNairaFromKobo(createdOrder.subtotal_kobo)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">
                  {createdOrder.fulfilment_type === 'pickup'
                    ? 'Kitchen Pickup'
                    : `Delivery (${createdOrder.delivery_zone_name ?? 'Port Harcourt'})`}
                </span>
                <span className="font-mono tabular-nums">
                  {formatNairaFromKobo(createdOrder.delivery_fee_kobo)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-outline-variant">
                <span>Total</span>
                <span className="font-mono text-primary tabular-nums">
                  {formatNairaFromKobo(createdOrder.total_kobo)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-on-surface-variant">
                <span>Amount Paid</span>
                <span className="font-mono tabular-nums">
                  {formatNairaFromKobo(createdOrder.amount_paid_kobo)}
                </span>
              </div>
              <div className="flex justify-between text-xs font-medium text-secondary">
                <span>Balance Due</span>
                <span className="font-mono tabular-nums">
                  {formatNairaFromKobo(createdOrder.outstanding_balance_kobo)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={trackUrl}
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center justify-center hover:bg-success transition-colors"
            >
              Track Order Status
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 border border-outline-variant bg-surface-container-lowest text-on-surface rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:border-primary transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Follow up on WhatsApp</span>
            </a>
          </div>
        </motion.div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-headline text-3xl font-semibold text-on-surface">
          Nothing to Check Out Yet
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-2">
          Add dishes from the KORA menu before proceeding to checkout.
        </p>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium mt-6"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
      <Link
        to="/cart"
        className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-primary hover:underline mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Return to Cart</span>
      </Link>

      <Reveal>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
          Guest Checkout
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-1">
          No account needed. Server-verified Naira totals and flexible Naira payment options.
        </p>
      </Reveal>

      {!isAcceptingOrders && (
        <div className="mt-6 bg-error-container text-on-error-container rounded-xl p-4 flex items-center gap-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>KORA Kitchen is currently paused for incoming orders. Please check back shortly.</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8"
      >
        {/* Left Form Steps */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* Customer Info */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              1. Customer Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="customerName" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                  Full Name *
                </label>
                <input
                  id="customerName"
                  type="text"
                  {...register('customerName')}
                  placeholder="e.g. Chinedu Okafor"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                {errors.customerName && (
                  <p className="text-xs text-error mt-1">{errors.customerName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="customerPhone" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                  Phone Number (for order tracking) *
                </label>
                <input
                  id="customerPhone"
                  type="tel"
                  {...register('customerPhone')}
                  placeholder="+234 803 555 0192"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
                {errors.customerPhone && (
                  <p className="text-xs text-error mt-1">{errors.customerPhone.message}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="customerEmail" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                Email Address (optional)
              </label>
              <input
                id="customerEmail"
                type="email"
                {...register('customerEmail')}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
              />
              {errors.customerEmail && (
                <p className="text-xs text-error mt-1">{errors.customerEmail.message}</p>
              )}
            </div>
          </section>

          {/* Fulfilment & Zone */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
            <h2 className="font-headline text-xl font-semibold text-on-surface">
              2. Delivery or Pickup
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <label
                className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-colors ${
                  fulfilmentType === 'delivery'
                    ? 'bg-primary-container/50 border-primary'
                    : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  value="delivery"
                  {...register('fulfilmentType')}
                  className="sr-only"
                />
                <Truck className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-title text-sm font-semibold">Delivery</p>
                  <p className="font-body text-xs text-on-surface-variant">Port Harcourt zones</p>
                </div>
              </label>

              <label
                className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition-colors ${
                  fulfilmentType === 'pickup'
                    ? 'bg-primary-container/50 border-primary'
                    : 'bg-surface-container-low border-outline-variant'
                }`}
              >
                <input
                  type="radio"
                  value="pickup"
                  {...register('fulfilmentType')}
                  className="sr-only"
                />
                <Store className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-title text-sm font-semibold">Kitchen Pickup</p>
                  <p className="font-body text-xs text-on-surface-variant">GRA Phase 2 · ₦0 fee</p>
                </div>
              </label>
            </div>

            {fulfilmentType === 'delivery' ? (
              <div className="flex flex-col gap-4 pt-2">
                <div>
                  <label htmlFor="deliveryZoneId" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                    Port Harcourt Delivery Zone *
                  </label>
                  <select
                    id="deliveryZoneId"
                    {...register('deliveryZoneId')}
                    className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                  >
                    {activeZones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.name} · {formatNairaFromKobo(zone.fee_kobo)} ({zone.estimated_time})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="deliveryAddress" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                    Street Address / Landmark *
                  </label>
                  <input
                    id="deliveryAddress"
                    type="text"
                    {...register('deliveryAddress')}
                    placeholder="e.g. 22 Sani Abacha Road, GRA Phase 3"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                  />
                  {errors.deliveryAddress && (
                    <p className="text-xs text-error mt-1">{errors.deliveryAddress.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="deliveryInstructions" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                    Gate / Rider Instructions (optional)
                  </label>
                  <input
                    id="deliveryInstructions"
                    type="text"
                    {...register('deliveryInstructions')}
                    placeholder="Call at the security gate"
                    className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-start gap-3 text-sm">
                <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-title font-semibold text-on-surface">
                    Pickup at KORA Kitchen
                  </p>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">
                    {settings?.address ?? '14 Tombia Extension, GRA Phase 2, Port Harcourt'} ·{' '}
                    {settings?.opening_hours ?? 'Mon – Sun: 10:00 AM – 10:00 PM'}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="scheduledFor" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                  Preferred Time
                </label>
                <select
                  id="scheduledFor"
                  {...register('scheduledFor')}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                >
                  <option value="ASAP (40-55 mins)">ASAP (40 – 55 mins)</option>
                  <option value="Today 1:00 PM">Today 1:00 PM</option>
                  <option value="Today 3:30 PM">Today 3:30 PM</option>
                  <option value="Today 6:30 PM">Today 6:30 PM</option>
                  <option value="Tomorrow Lunch (12:30 PM)">Tomorrow Lunch (12:30 PM)</option>
                </select>
              </div>
              <div>
                <label htmlFor="customerNotes" className="block font-label text-xs font-medium text-on-surface mb-1.5">
                  Kitchen Notes (optional)
                </label>
                <input
                  id="customerNotes"
                  type="text"
                  {...register('customerNotes')}
                  placeholder="Less pepper, pack stew separately..."
                  className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </section>

          {/* Payment Arrangement */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-xl font-semibold text-on-surface">
                3. Payment Option
              </h2>
              <span className="font-label text-xs text-secondary">Instant Checkout</span>
            </div>

            <div className="flex flex-col gap-3">
              {[
                {
                  value: 'full' as const,
                  title: 'Full Payment Upfront (100%)',
                  desc: `Pay ${formatNairaFromKobo(totalKobo)} now at checkout.`,
                },
                {
                  value: 'partial' as const,
                  title: `${depositPct}% Deposit Now + ${100 - depositPct}% on Delivery`,
                  desc: `Pay ${depositPct}% upfront (${formatNairaFromKobo(
                    calculateDepositBreakdownKobo(totalKobo, 'partial', depositPct).amountDueUpfrontKobo
                  )}) and settle the balance on arrival.`,
                },
                {
                  value: 'on_delivery' as const,
                  title: 'Pay on Delivery / Pickup',
                  desc: 'Confirm your order now and settle the full amount upon arrival or pickup.',
                },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`p-4 rounded-xl border cursor-pointer flex items-start gap-3 transition-colors ${
                    paymentArrangement === opt.value
                      ? 'bg-primary-container/50 border-primary'
                      : 'bg-surface-container-low border-outline-variant'
                  }`}
                >
                  <input
                    type="radio"
                    value={opt.value}
                    {...register('paymentArrangement')}
                    className="mt-1 accent-primary"
                  />
                  <div>
                    <p className="font-title text-sm font-semibold text-on-surface">
                      {opt.title}
                    </p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5">
                      {opt.desc}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>

        {/* Right Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5 sticky top-24">
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Review &amp; Place Order
            </h2>

            <ul className="divide-y divide-outline-variant max-h-64 overflow-y-auto text-sm">
              {items.map((item) => {
                const addonsUnit = item.addons.reduce((s, a) => s + a.priceKobo, 0);
                const lineTotal = calculateLineTotalKobo(
                  item.unitPriceKobo,
                  addonsUnit,
                  item.quantity
                );
                return (
                  <li key={item.cartKey} className="py-3 flex justify-between gap-3">
                    <div>
                      <p className="font-medium text-on-surface">
                        {item.quantity}x {item.productName}
                      </p>
                      <p className="text-xs text-on-surface-variant">{item.variantName}</p>
                    </div>
                    <span className="font-mono font-medium tabular-nums shrink-0">
                      {formatNairaFromKobo(lineTotal)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(subtotalKobo)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">
                  {fulfilmentType === 'pickup' ? 'Pickup Fee' : `Delivery (${selectedZone?.name ?? 'PH'})`}
                </span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(deliveryFeeKobo)}</span>
              </div>
              <div className="flex justify-between font-semibold text-lg pt-2 border-t border-outline-variant">
                <span>Total</span>
                <span className="font-mono text-primary tabular-nums">
                  {formatNairaFromKobo(totalKobo)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-secondary pt-1">
                <span>Due at checkout step</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatNairaFromKobo(breakdown.amountDueUpfrontKobo)}
                </span>
              </div>
              {breakdown.outstandingBalanceKobo > 0 && (
                <div className="flex justify-between text-xs text-on-surface-variant">
                  <span>Payable on delivery/pickup</span>
                  <span className="font-mono tabular-nums">
                    {formatNairaFromKobo(breakdown.outstandingBalanceKobo)}
                  </span>
                </div>
              )}
            </div>

            {belowMinimum && (
              <div className="bg-warning-container text-on-warning-container rounded-xl p-3 text-xs">
                Minimum order is {formatNairaFromKobo(minOrderKobo)}.
              </div>
            )}

            {serverError && (
              <div className="bg-error-container text-on-error-container rounded-xl p-3 text-xs">
                {serverError}
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isSubmitting || !isAcceptingOrders || belowMinimum}
              className="min-h-[48px] px-6 py-3 bg-primary text-on-primary rounded-lg font-label text-sm font-medium flex items-center justify-center gap-2 hover:bg-success disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed transition-colors"
            >
              <CreditCard className="w-4 h-4" aria-hidden="true" />
              <span>
                {isSubmitting
                  ? 'Creating Order...'
                  : paymentArrangement === 'on_delivery'
                    ? 'Confirm Pay-on-Delivery Order'
                    : 'Proceed to Payment'}
              </span>
            </motion.button>
          </div>
        </aside>
      </form>
      <AnimatePresence>{null}</AnimatePresence>
    </div>
  );
}
