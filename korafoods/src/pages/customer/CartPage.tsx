import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KoraImage } from '../../components/shared/KoraImage';
import { Reveal } from '../../components/shared/MotionPrimitives';
import { selectCartCount, selectCartSubtotalKobo, useCartStore } from '../../features/cart/useCartStore';
import { usePublicSettingsQuery } from '../../hooks/useKoraQueries';
import { calculateLineTotalKobo, formatNairaFromKobo } from '../../utils/currency';

export function CartPage() {
  const { items, updateQuantity, removeItem, clearCart } = useCartStore();
  const { data: settingsData } = usePublicSettingsQuery();
  const settings = settingsData?.settings;
  const activeZones = (settingsData?.deliveryZones ?? []).filter((z) => z.is_active);

  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const selectedZone =
    activeZones.find((z) => z.id === selectedZoneId) ?? activeZones[0];

  const cartCount = selectCartCount(items);
  const subtotalKobo = selectCartSubtotalKobo(items);
  const estimatedDeliveryFeeKobo = selectedZone
    ? selectedZone.fee_kobo
    : settings?.default_delivery_fee_kobo ?? 200000;
  const estimatedTotalKobo = subtotalKobo + estimatedDeliveryFeeKobo;
  const minOrderKobo = settings?.minimum_order_kobo ?? 0;
  const belowMinOrder = minOrderKobo > 0 && subtotalKobo < minOrderKobo;

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-10 sm:p-14 flex flex-col items-center gap-4"
        >
          <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-primary">
            <ShoppingBag className="w-8 h-8" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-3xl font-semibold text-on-surface">
            Your Cart Is Empty
          </h1>
          <p className="font-body text-sm text-on-surface-variant max-w-md">
            Add freshly prepared Jollof, Rivers seafood soups, grills, or small chops
            to begin your Port Harcourt order.
          </p>
          <div className="flex flex-wrap gap-3 mt-2">
            <Link
              to="/menu"
              className="min-h-[44px] px-6 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success"
            >
              <span>Browse Menu</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/catering"
              className="min-h-[44px] px-6 py-2.5 border border-outline-variant bg-surface-container-lowest text-on-surface rounded-lg font-label text-sm font-medium inline-flex items-center hover:border-primary"
            >
              Planning an Event?
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
      <Reveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-outline-variant">
        <div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 font-label text-xs font-medium text-primary hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Continue browsing menu</span>
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
            Your Order Bag ({cartCount})
          </h1>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="self-start sm:self-auto font-label text-xs font-medium text-error hover:underline"
        >
          Clear cart
        </button>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Line Items */}
        <div className="lg:col-span-8 flex flex-col divide-y divide-outline-variant bg-surface-container-lowest border border-outline-variant rounded-2xl px-5 sm:px-6">
          {items.map((item) => {
            const addonsUnitKobo = item.addons.reduce((s, a) => s + a.priceKobo, 0);
            const lineTotalKobo = calculateLineTotalKobo(
              item.unitPriceKobo,
              addonsUnitKobo,
              item.quantity
            );
            return (
              <div key={item.cartKey} className="py-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                <div className="w-24 h-24 rounded-xl overflow-hidden border border-outline-variant shrink-0 bg-surface-container">
                  <KoraImage src={item.imageUrl} alt={item.productName} />
                </div>

                <div className="flex-1 min-w-0">
                  <Link
                    to={`/menu/${item.productSlug}`}
                    className="font-title text-base font-semibold text-on-surface hover:text-primary"
                  >
                    {item.productName}
                  </Link>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">
                    Portion: {item.variantName} ·{' '}
                    <span className="font-mono tabular-nums">
                      {formatNairaFromKobo(item.unitPriceKobo)}
                    </span>
                  </p>
                  {item.addons.length > 0 && (
                    <p className="font-body text-xs text-secondary mt-1">
                      Add-ons:{' '}
                      {item.addons
                        .map((a) => `${a.name} (+${formatNairaFromKobo(a.priceKobo)})`)
                        .join(', ')}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5">
                  <div className="inline-flex items-center border border-outline-variant rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, -1)}
                      aria-label={`Decrease quantity of ${item.productName}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-surface-container"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-mono text-sm px-3 tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.cartKey, 1)}
                      aria-label={`Increase quantity of ${item.productName}`}
                      className="w-9 h-9 inline-flex items-center justify-center hover:bg-surface-container"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="text-right min-w-[96px]">
                    <p className="font-mono text-base font-semibold text-primary tabular-nums">
                      {formatNairaFromKobo(lineTotalKobo)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.cartKey)}
                    aria-label={`Remove ${item.productName} from cart`}
                    className="p-2 text-on-surface-variant hover:text-error"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 flex flex-col gap-5 sticky top-24">
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              Order Summary
            </h2>

            {activeZones.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="cart-zone-preview"
                  className="font-label text-xs font-medium text-on-surface-variant"
                >
                  Preview Port Harcourt Delivery Zone
                </label>
                <select
                  id="cart-zone-preview"
                  value={selectedZone?.id ?? ''}
                  onChange={(e) => setSelectedZoneId(e.target.value)}
                  className="min-h-[44px] px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-body text-sm text-on-surface focus:outline-none focus:border-primary"
                >
                  {activeZones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name} ({formatNairaFromKobo(zone.fee_kobo)} · {zone.estimated_time})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col gap-2.5 pt-3 border-t border-outline-variant text-sm">
              <div className="flex items-center justify-between">
                <span className="font-body text-on-surface-variant">Items Subtotal</span>
                <span className="font-mono font-medium text-on-surface tabular-nums">
                  {formatNairaFromKobo(subtotalKobo)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-body text-on-surface-variant">
                  Est. Delivery ({selectedZone?.name ?? 'Standard'})
                </span>
                <span className="font-mono font-medium text-on-surface tabular-nums">
                  {formatNairaFromKobo(estimatedDeliveryFeeKobo)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                <span className="font-title text-base font-semibold text-on-surface">
                  Estimated Total
                </span>
                <span className="font-mono text-xl font-semibold text-primary tabular-nums">
                  {formatNairaFromKobo(estimatedTotalKobo)}
                </span>
              </div>
              <p className="font-body text-xs text-on-surface-variant">
                Pickup orders carry ₦0 delivery fee. Final pricing is verified at checkout.
              </p>
            </div>

            {belowMinOrder && (
              <div className="bg-warning-container text-on-warning-container rounded-xl p-3 text-xs font-body">
                Minimum order amount is {formatNairaFromKobo(minOrderKobo)}. Add{' '}
                {formatNairaFromKobo(minOrderKobo - subtotalKobo)} more to proceed.
              </div>
            )}

            <Link
              to="/checkout"
              aria-disabled={belowMinOrder}
              className={`min-h-[48px] px-6 py-3 rounded-lg font-label text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                belowMinOrder
                  ? 'bg-surface-container text-on-surface-variant pointer-events-none'
                  : 'bg-primary text-on-primary hover:bg-success'
              }`}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
