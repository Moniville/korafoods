import { AlertTriangle, ArrowLeft, Check, Clock, Minus, Plus, ShoppingBag } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DishCard } from '../../components/shared/DishCard';
import { KoraImage } from '../../components/shared/KoraImage';
import { Reveal, StaggerGrid, StaggerItem } from '../../components/shared/MotionPrimitives';
import { useCartStore } from '../../features/cart/useCartStore';
import { useMenuQuery, useProductDetailQuery } from '../../hooks/useKoraQueries';
import { calculateLineTotalKobo, formatNairaFromKobo } from '../../utils/currency';

export function FoodDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useProductDetailQuery(slug);
  const { data: menuData } = useMenuQuery();

  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);

  const product = data?.product;

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [activeImageUrl, setActiveImageUrl] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    const firstActive = product.variants.find((v) => v.is_active) ?? product.variants[0];
    setSelectedVariantId(firstActive?.id ?? '');
    setSelectedAddonIds([]);
    setQuantity(1);
    setActiveImageUrl(product.image_url);
  }, [product?.id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-surface-container animate-pulse" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-2/3 bg-surface-container rounded animate-pulse" />
            <div className="h-24 w-full bg-surface-container rounded animate-pulse" />
            <div className="h-40 w-full bg-surface-container rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-headline text-3xl font-semibold text-on-surface">
          Dish Not Found
        </h1>
        <p className="font-body text-sm text-on-surface-variant mt-2">
          This dish may have moved or is no longer on today&apos;s menu.
        </p>
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium mt-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Menu</span>
        </Link>
      </div>
    );
  }

  const activeVariants = product.variants.filter((v) => v.is_active);
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? activeVariants[0];
  const selectedAddons = product.addons.filter(
    (a) => a.is_active && selectedAddonIds.includes(a.id)
  );

  const unitPriceKobo = selectedVariant?.price_kobo ?? product.base_price_kobo;
  const addonsUnitTotalKobo = selectedAddons.reduce(
    (sum, a) => sum + a.additional_price_kobo,
    0
  );
  const calculatedTotalKobo = calculateLineTotalKobo(
    unitPriceKobo,
    addonsUnitTotalKobo,
    quantity
  );

  const gallery = Array.from(
    new Set([product.image_url, ...(product.gallery_urls ?? [])].filter(Boolean))
  );

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddToCart = () => {
    if (!product.is_available || !selectedVariant) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: product.image_url,
      variantId: selectedVariant.id,
      variantName: selectedVariant.name,
      unitPriceKobo: selectedVariant.price_kobo,
      addons: selectedAddons.map((a) => ({
        id: a.id,
        name: a.name,
        priceKobo: a.additional_price_kobo,
      })),
      quantity,
    });
    openDrawer();
  };

  const relatedDishes = (menuData?.products ?? [])
    .filter((p) => p.category_id === product.category_id && p.id !== product.id)
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
      <Link
        to="/menu"
        className="inline-flex items-center gap-2 font-label text-sm font-medium text-primary hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Menu</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Photo & Gallery */}
        <Reveal className="lg:col-span-6 flex flex-col gap-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-outline-variant bg-surface-container relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeImageUrl || product.image_url}
                initial={{ opacity: 0.4, scale: 1.02 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.4 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full"
              >
                <KoraImage
                  src={activeImageUrl || product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </motion.div>
            </AnimatePresence>
          </div>

          {gallery.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {gallery.map((imgUrl, idx) => (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  key={imgUrl + idx}
                  type="button"
                  onClick={() => setActiveImageUrl(imgUrl)}
                  aria-label={`View photo ${idx + 1} of ${product.name}`}
                  className={`aspect-square rounded-xl overflow-hidden border-2 transition-colors ${
                    activeImageUrl === imgUrl
                      ? 'border-primary'
                      : 'border-outline-variant hover:border-primary/50'
                  }`}
                >
                  <KoraImage src={imgUrl} alt={`${product.name} preview ${idx + 1}`} />
                </motion.button>
              ))}
            </div>
          )}

          {/* Ingredients & Allergens */}
          <div className="bg-surface-container-low border border-outline-variant rounded-2xl p-5 flex flex-col gap-3 mt-2">
            {product.ingredients && (
              <div>
                <h2 className="font-title text-sm font-semibold text-on-surface">
                  Key Ingredients
                </h2>
                <p className="font-body text-sm text-on-surface-variant mt-1">
                  {product.ingredients}
                </p>
              </div>
            )}
            <div className="pt-2 border-t border-outline-variant/60">
              <h2 className="font-title text-sm font-semibold text-on-surface flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-secondary" aria-hidden="true" />
                <span>Allergen Information</span>
              </h2>
              <p className="font-body text-xs text-on-surface-variant mt-1">
                {product.allergens.length > 0
                  ? `Contains: ${product.allergens.join(', ')}. Prepared in a kitchen that handles nuts, shellfish, and sesame.`
                  : 'No primary declared allergens; prepared in a kitchen handling shellfish, fish, and spices.'}
              </p>
            </div>
          </div>
        </Reveal>

        {/* Right: Configurator */}
        <Reveal delay={0.08} className="lg:col-span-6 flex flex-col gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-body text-on-surface-variant mb-2">
              <span>{product.category_name || 'KORA Dish'}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                Prep ~{product.preparation_time_mins} mins
              </span>
              {!product.is_available && (
                <>
                  <span>·</span>
                  <span className="text-error font-semibold">Currently Sold Out</span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface">
              {product.name}
            </h1>
            <p className="font-mono text-2xl font-semibold text-primary tabular-nums mt-2">
              {formatNairaFromKobo(unitPriceKobo)}
            </p>
            <p className="font-body text-sm sm:text-base text-on-surface-variant mt-3 leading-relaxed">
              {product.description}
            </p>
          </div>

          {/* Portion / Size Selection */}
          {activeVariants.length > 0 && (
            <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
              <h2 className="font-title text-sm font-semibold text-on-surface">
                Choose Portion Size
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeVariants.map((variant) => {
                  const isSelected = selectedVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`text-left p-4 rounded-xl border transition-colors flex flex-col justify-between gap-1 ${
                        isSelected
                          ? 'bg-primary-container/50 border-primary'
                          : 'bg-surface-container-lowest border-outline-variant hover:border-primary/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-sm font-semibold text-on-surface">
                          {variant.name}
                        </span>
                        <span className="font-mono text-sm font-semibold text-primary tabular-nums">
                          {formatNairaFromKobo(variant.price_kobo)}
                        </span>
                      </div>
                      <span className="font-body text-xs text-on-surface-variant">
                        {variant.serving_description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Add-ons */}
          {product.addons.filter((a) => a.is_active).length > 0 && (
            <div className="flex flex-col gap-3 pt-4 border-t border-outline-variant">
              <h2 className="font-title text-sm font-semibold text-on-surface">
                Optional Sides &amp; Add-ons
              </h2>
              <div className="flex flex-col gap-2.5">
                {product.addons
                  .filter((a) => a.is_active)
                  .map((addon) => {
                    const checked = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddon(addon.id)}
                        className={`w-full text-left px-4 py-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                          checked
                            ? 'bg-primary-container/40 border-primary'
                            : 'bg-surface-container-lowest border-outline-variant hover:border-primary/50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-primary border-primary text-on-primary'
                                : 'border-outline bg-surface-container-lowest'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <p className="font-title text-sm font-medium text-on-surface">
                              {addon.name}
                            </p>
                            {addon.description && (
                              <p className="font-body text-xs text-on-surface-variant">
                                {addon.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-medium text-primary tabular-nums shrink-0">
                          +{formatNairaFromKobo(addon.additional_price_kobo)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart */}
          <div className="pt-5 border-t border-outline-variant flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="inline-flex items-center justify-between sm:justify-start border border-outline-variant bg-surface-container-lowest rounded-lg px-2 min-h-[48px]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-10 h-10 inline-flex items-center justify-center rounded hover:bg-surface-container"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-base font-medium px-4 tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                aria-label="Increase quantity"
                className="w-10 h-10 inline-flex items-center justify-center rounded hover:bg-surface-container"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={handleAddToCart}
              disabled={!product.is_available || !selectedVariant}
              className="flex-1 min-h-[48px] px-6 py-3 bg-primary text-on-primary rounded-lg font-label text-sm font-medium flex items-center justify-center gap-2 hover:bg-success disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed transition-colors"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>
                {product.is_available
                  ? `Add to Cart · ${formatNairaFromKobo(calculatedTotalKobo)}`
                  : 'Currently Unavailable'}
              </span>
            </motion.button>
          </div>
        </Reveal>
      </div>

      {/* Related Dishes */}
      {relatedDishes.length > 0 && (
        <section className="mt-16 pt-10 border-t border-outline-variant">
          <Reveal>
            <h2 className="font-headline text-2xl font-semibold text-on-surface mb-6">
              More from {product.category_name || 'KORA Kitchen'}
            </h2>
          </Reveal>
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedDishes.map((dish) => (
              <StaggerItem key={dish.id}>
                <DishCard product={dish} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>
      )}
    </div>
  );
}
