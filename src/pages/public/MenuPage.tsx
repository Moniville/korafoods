import { Search, SlidersHorizontal, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DishCard } from '../../components/shared/DishCard';
import { Reveal, StaggerGrid, StaggerItem } from '../../components/shared/MotionPrimitives';
import { useMenuQuery } from '../../hooks/useKoraQueries';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'name-asc';

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'all';

  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(initialCategory);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [availableOnly, setAvailableOnly] = useState(false);

  const { data, isLoading, isError } = useMenuQuery();
  const categories = data?.categories ?? [];
  const products = data?.products ?? [];

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat) {
      setSelectedCategorySlug(paramCat);
    }
  }, [searchParams]);

  const handleCategoryChange = (slug: string) => {
    setSelectedCategorySlug(slug);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const activeCategory = categories.find((c) => c.slug === selectedCategorySlug);

    const list = products.filter((p) => {
      if (activeCategory && p.category_id !== activeCategory.id) return false;
      if (availableOnly && !p.is_available) return false;
      if (q) {
        const haystack = [
          p.name,
          p.description,
          p.category_name || '',
          p.ingredients || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const priceOf = (item: (typeof list)[number]) =>
      item.variants.find((v) => v.is_active)?.price_kobo ?? item.base_price_kobo;

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return priceOf(a) - priceOf(b);
      if (sortBy === 'price-desc') return priceOf(b) - priceOf(a);
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      return b.popularity_score - a.popularity_score;
    });
  }, [categories, products, selectedCategorySlug, searchTerm, sortBy, availableOnly]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 py-8 lg:py-12">
      {/* Header */}
      <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-outline-variant">
        <div>
          <span className="font-label text-xs font-medium uppercase tracking-widest text-secondary">
            Port Harcourt Kitchen
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-on-surface mt-1">
            Explore the KORA Menu
          </h1>
          <p className="font-body text-sm text-on-surface-variant mt-1.5 max-w-2xl">
            Freshly cooked everyday Nigerian and African meals, smoky grills, coastal soups,
            family packs, and artisanal drinks.
          </p>
        </div>
        <p className="font-mono text-xs text-on-surface-variant tabular-nums">
          {filteredProducts.length} {filteredProducts.length === 1 ? 'dish' : 'dishes'} shown
        </p>
      </Reveal>

      {/* Controls: Search, Availability Toggle, Sort */}
      <div className="py-6 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search jollof, seafood, suya, egusi..."
            aria-label="Search menu dishes"
            className="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-lg font-body text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-on-surface-variant hover:text-on-surface"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg cursor-pointer select-none">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="font-label text-xs font-medium text-on-surface">
              Available now only
            </span>
          </label>

          <div className="inline-flex items-center gap-2 bg-surface-container-lowest border border-outline-variant rounded-lg px-3 min-h-[44px]">
            <SlidersHorizontal className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            <label htmlFor="menu-sort" className="sr-only">
              Sort dishes
            </label>
            <select
              id="menu-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent font-label text-xs font-medium text-on-surface focus:outline-none py-2"
            >
              <option value="popular">Sort: Most Popular</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        role="tablist"
        aria-label="Menu categories"
        className="flex items-center gap-2 overflow-x-auto pb-4 mb-6 border-b border-outline-variant"
      >
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          role="tab"
          aria-selected={selectedCategorySlug === 'all'}
          onClick={() => handleCategoryChange('all')}
          className={`min-h-[40px] px-4 py-2 rounded-full font-label text-xs font-medium whitespace-nowrap transition-colors ${
            selectedCategorySlug === 'all'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
          }`}
        >
          All Dishes ({products.length})
        </motion.button>

        {categories.map((cat) => {
          const isSelected = selectedCategorySlug === cat.slug;
          return (
            <motion.button
              whileTap={{ scale: 0.96 }}
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleCategoryChange(cat.slug)}
              className={`min-h-[40px] px-4 py-2 rounded-full font-label text-xs font-medium whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest border border-outline-variant text-on-surface hover:border-primary'
              }`}
            >
              {cat.name}
            </motion.button>
          );
        })}
      </div>

      {/* Dish Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              className="h-96 rounded-2xl bg-surface-container animate-pulse border border-outline-variant"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-error-container text-on-error-container rounded-2xl p-6 text-center">
          <p className="font-title text-base font-semibold">Unable to load menu</p>
          <p className="font-body text-sm mt-1">
            Please refresh the page or check your connection.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-12 text-center flex flex-col items-center gap-3">
          <p className="font-title text-lg font-semibold text-on-surface">
            No matching dishes found
          </p>
          <p className="font-body text-sm text-on-surface-variant max-w-md">
            Try clearing your search filter or switching to another KORA kitchen category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('');
              setAvailableOnly(false);
              handleCategoryChange('all');
            }}
            className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium mt-2"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <StaggerGrid
          key={`${selectedCategorySlug}-${sortBy}-${availableOnly}-${searchTerm}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredProducts.map((dish) => (
            <StaggerItem key={dish.id}>
              <DishCard product={dish} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}
    </div>
  );
}
