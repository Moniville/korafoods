import { CheckCircle2, Clock, MessageCircle, Search, UtensilsCrossed } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Reveal } from '../../components/shared/MotionPrimitives';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { Order, OrderStatus } from '../../types/domain';
import { formatNairaFromKobo } from '../../utils/currency';
import { buildOrderWhatsAppMessage, buildWhatsAppUrl } from '../../utils/whatsapp';

const DELIVERY_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
];

const PICKUP_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Completed',
];

export function OrderStatusPage() {
  const [searchParams] = useSearchParams();
  const { data: settingsData } = usePublicSettingsQuery();
  const settings = settingsData?.settings;

  const [reference, setReference] = useState(searchParams.get('ref') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLookup = async (refVal: string, phoneVal: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await koraApi.lookupOrder({
        reference: refVal.trim(),
        phone: phoneVal.trim(),
      });
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(
        err instanceof Error
          ? err.message
          : 'No matching order found. Verify your order reference and phone number.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const refParam = searchParams.get('ref');
    const phoneParam = searchParams.get('phone');
    if (refParam && phoneParam) {
      performLookup(refParam, phoneParam);
    }
  }, [searchParams]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || !phone.trim()) {
      setError('Please enter both your order reference and phone number.');
      return;
    }
    performLookup(reference, phone);
  };

  const trySampleOrder = (sampleRef: string, samplePhone: string) => {
    setReference(sampleRef);
    setPhone(samplePhone);
    performLookup(sampleRef, samplePhone);
  };

  const timelineSteps =
    order?.fulfilment_type === 'pickup' ? PICKUP_STEPS : DELIVERY_STEPS;
  const activeStepIndex = order ? timelineSteps.indexOf(order.order_status) : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 lg:py-12">
      <Reveal className="text-center max-w-2xl mx-auto mb-8">
        <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
          Live Kitchen Tracking
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface mt-1">
          Track Your KORA Order
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-2">
          Enter your order reference and the phone number used at checkout to verify and view live preparation progress.
        </p>
      </Reveal>

      {/* Lookup Form */}
      <Reveal delay={0.05}>
      <form
        onSubmit={handleSubmit}
        className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="track-ref" className="block font-label text-xs font-medium text-on-surface mb-1.5">
              Order Reference
            </label>
            <input
              id="track-ref"
              type="text"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. KORA-2026-0418"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm uppercase focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="track-phone" className="block font-label text-xs font-medium text-on-surface mb-1.5">
              Checkout Phone Number
            </label>
            <input
              id="track-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08034567890"
              className="w-full min-h-[44px] px-3.5 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
            <span>Recent order references:</span>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => trySampleOrder('KORA-2026-0418', '08034567890')}
              className="font-mono text-primary hover:underline px-2 py-1 rounded bg-surface-container-low border border-outline-variant"
            >
              KORA-2026-0418
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => trySampleOrder('KORA-2026-0419', '08098887766')}
              className="font-mono text-primary hover:underline px-2 py-1 rounded bg-surface-container-low border border-outline-variant"
            >
              KORA-2026-0419
            </motion.button>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success disabled:opacity-60 transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
          </motion.button>
        </div>

        {error && (
          <div className="bg-error-container text-on-error-container rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}
      </form>
      </Reveal>

      {/* Order Status Result */}
      <AnimatePresence mode="wait">
      {order && (
        <motion.div
          key={order.order_reference}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="mt-8 bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 sm:p-8 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-outline-variant pb-5">
            <div>
              <p className="font-mono text-xl font-semibold text-primary">
                {order.order_reference}
              </p>
              <p className="font-body text-sm text-on-surface-variant mt-0.5">
                {order.customer_name} ·{' '}
                {order.fulfilment_type === 'delivery'
                  ? `Delivery to ${order.delivery_zone_name ?? 'Port Harcourt'}`
                  : 'Kitchen Pickup (GRA Phase 2)'}
              </p>
              <p className="font-body text-xs text-on-surface-variant mt-0.5">
                Scheduled: {order.scheduled_for}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={order.order_status} />
              <StatusBadge status={order.payment_status} />
            </div>
          </div>

          {/* Stepper Timeline */}
          {order.order_status === 'Cancelled' ? (
            <div className="bg-error-container text-on-error-container rounded-xl p-4 text-sm">
              This order was marked as Cancelled. Contact KORA support on WhatsApp if you need assistance.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {timelineSteps.map((step, index) => {
                const reached = activeStepIndex >= index;
                return (
                  <div
                    key={step}
                    className={`rounded-xl p-3 border flex flex-col gap-1.5 ${
                      reached
                        ? 'bg-primary-container/50 border-primary'
                        : 'bg-surface-container-low border-outline-variant opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {reached ? (
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      ) : (
                        <Clock className="w-4 h-4 text-outline shrink-0" />
                      )}
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        0{index + 1}
                      </span>
                    </div>
                    <p className="font-title text-xs font-semibold text-on-surface">
                      {step}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Items & Payment Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-outline-variant">
            <div>
              <h2 className="font-title text-sm font-semibold text-on-surface mb-3 flex items-center gap-1.5">
                <UtensilsCrossed className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Items Ordered</span>
              </h2>
              <ul className="divide-y divide-outline-variant text-sm">
                {order.items.map((item) => (
                  <li key={item.id} className="py-2 flex justify-between gap-2">
                    <div>
                      <span className="font-medium">
                        {item.quantity}x {item.product_name_snapshot}
                      </span>
                      <span className="text-xs text-on-surface-variant block">
                        {item.selected_variant_snapshot}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums">
                      {formatNairaFromKobo(item.line_total_kobo)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col gap-2 text-sm">
              <h2 className="font-title text-sm font-semibold text-on-surface mb-1">
                Payment Summary
              </h2>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Subtotal</span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(order.subtotal_kobo)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Delivery Fee</span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(order.delivery_fee_kobo)}</span>
              </div>
              <div className="flex justify-between font-semibold border-t border-outline-variant pt-2">
                <span>Order Total</span>
                <span className="font-mono text-primary tabular-nums">{formatNairaFromKobo(order.total_kobo)}</span>
              </div>
              <div className="flex justify-between text-xs text-on-surface-variant">
                <span>Amount Paid</span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(order.amount_paid_kobo)}</span>
              </div>
              <div className="flex justify-between text-xs font-semibold text-secondary">
                <span>Balance Remaining</span>
                <span className="font-mono tabular-nums">{formatNairaFromKobo(order.outstanding_balance_kobo)}</span>
              </div>
            </div>
          </div>

          {/* Recent History & WhatsApp Follow-Up */}
          <div className="border-t border-outline-variant pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-on-surface-variant space-y-1">
              {order.status_history.slice(-2).map((h) => (
                <p key={h.id}>
                  <strong className="text-on-surface">{h.status}:</strong> {h.note || 'Updated'}
                </p>
              ))}
            </div>

            <a
              href={buildWhatsAppUrl(
                settings?.whatsapp_number ?? '2348005672026',
                buildOrderWhatsAppMessage({
                  orderReference: order.order_reference,
                  orderStatus: order.order_status,
                  totalKobo: order.total_kobo,
                  outstandingKobo: order.outstanding_balance_kobo,
                  fulfilmentType: order.fulfilment_type,
                })
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 shrink-0 hover:bg-success"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Order Follow-up on WhatsApp</span>
            </a>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
}
