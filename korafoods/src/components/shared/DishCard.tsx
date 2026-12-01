import { Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { useCartStore } from '../../features/cart/useCartStore';
import type { Product } from '../../types/domain';
import { formatNairaFromKobo } from '../../utils/currency';
import { KoraImage } from './KoraImage';

interface DishCardProps {
  product: Product;
  showCategory?: boolean;
}

export function DishCard({ product, showCategory = true }: DishCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const defaultVariant =
    product.variants.find((v) => v.is_active) ?? product.variants[0];
  const displayPriceKobo = defaultVariant
    ? defaultVariant.price_kobo
    : product.base_price_kobo;

  const handleQuickAdd = () => {
    if (!product.is_available || !defaultVariant) return;
    addItem({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      imageUrl: product.image_url,
      variantId: defaultVariant.id,
      variantName: defaultVariant.name,
      unitPriceKobo: defaultVariant.price_kobo,
      addons: [],
      quantity: 1,
    });
  };

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-primary/40 hover:shadow-md"
    >
      <div>
        <Link
          to={`/menu/${product.slug}`}
          className="group block relative aspect-[4/3] overflow-hidden bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <KoraImage
            src={product.image_url}
            alt={product.name}
            className={`w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 ${
              !product.is_available ? 'opacity-65 grayscale-[30%]' : ''
            }`}
          />
          {!product.is_available ? (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-charcoal/90 text-soft-cream font-label text-xs font-medium">
              Currently Unavailable
            </span>
          ) : product.badge_label ? (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-tertiary-container text-on-tertiary-container font-label text-xs font-medium">
              {product.badge_label}
            </span>
          ) : null}
        </Link>

        <div className="p-5 pb-3">
          {showCategory && (
            <p className="font-body text-xs text-on-surface-variant mb-1.5">
              {product.category_name || 'KORA Kitchen'} · {product.preparation_time_mins} mins
            </p>
          )}
          <div className="flex items-start justify-between gap-3">
            <Link
              to={`/menu/${product.slug}`}
              className="font-title text-base font-semibold text-on-surface hover:text-primary leading-snug"
            >
              {product.name}
            </Link>
            <span className="font-mono text-base font-semibold text-primary tabular-nums shrink-0">
              {formatNairaFromKobo(displayPriceKobo)}
            </span>
          </div>
          <p className="font-body text-sm text-on-surface-variant mt-2 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>
      </div>

      <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3 border-t border-outline-variant/50 mt-2">
        <Link
          to={`/menu/${product.slug}`}
          className="font-label text-xs font-medium text-primary hover:underline py-2"
        >
          {product.variants.length > 1 || product.addons.length > 0
            ? 'Customise portions'
            : 'View details'}
        </Link>

        <motion.button
          type="button"
          whileHover={product.is_available ? { scale: 1.03 } : undefined}
          whileTap={product.is_available ? { scale: 0.96 } : undefined}
          onClick={handleQuickAdd}
          disabled={!product.is_available || !defaultVariant}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg font-label text-xs font-medium bg-primary text-on-primary hover:bg-success disabled:bg-surface-container disabled:text-on-surface-variant disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{product.is_available ? 'Add' : 'Sold Out'}</span>
        </motion.button>
      </div>
    </motion.article>
  );
}
