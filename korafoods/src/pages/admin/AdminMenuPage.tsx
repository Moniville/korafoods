import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { KoraImage } from '../../components/shared/KoraImage';
import { useMenuQuery } from '../../hooks/useKoraQueries';
import { koraApi } from '../../services/api';
import type { Product } from '../../types/domain';
import { formatNairaFromKobo, nairaToKobo } from '../../utils/currency';

interface VariantDraft {
  id?: string;
  name: string;
  servingDescription: string;
  priceNaira: number;
  isActive: boolean;
}

export function AdminMenuPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useMenuQuery();
  const categories = data?.categories ?? [];
  const products = data?.products ?? [];
  const addons = data?.addons ?? [];

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [allergensText, setAllergensText] = useState('');
  const [imageUrl, setImageUrl] = useState('/src/assets/images/kora_hero_jollof_1795780992392.jpg');
  const [basePriceNaira, setBasePriceNaira] = useState(5500);
  const [prepMins, setPrepMins] = useState(25);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isSignature, setIsSignature] = useState(false);
  const [badgeLabel, setBadgeLabel] = useState('');
  const [variants, setVariants] = useState<VariantDraft[]>([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingProduct(null);
    setCategoryId(categories[0]?.id ?? '');
    setName('');
    setDescription('');
    setIngredients('');
    setAllergensText('');
    setImageUrl('/src/assets/images/kora_hero_jollof_1795780992392.jpg');
    setBasePriceNaira(5500);
    setPrepMins(25);
    setIsAvailable(true);
    setIsFeatured(false);
    setIsSignature(false);
    setBadgeLabel('');
    setVariants([
      { name: 'Regular', servingDescription: '1 person portion', priceNaira: 5500, isActive: true },
      { name: 'Large', servingDescription: 'Generous 1-2 person bowl', priceNaira: 8500, isActive: true },
    ]);
    setSelectedAddonIds([]);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setCategoryId(product.category_id);
    setName(product.name);
    setDescription(product.description);
    setIngredients(product.ingredients ?? '');
    setAllergensText(product.allergens.join(', '));
    setImageUrl(product.image_url);
    setBasePriceNaira(Math.trunc(product.base_price_kobo / 100));
    setPrepMins(product.preparation_time_mins);
    setIsAvailable(product.is_available);
    setIsFeatured(product.is_featured);
    setIsSignature(product.is_signature);
    setBadgeLabel(product.badge_label ?? '');
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        name: v.name,
        servingDescription: v.serving_description,
        priceNaira: Math.trunc(v.price_kobo / 100),
        isActive: v.is_active,
      }))
    );
    setSelectedAddonIds(product.addons.map((a) => a.id));
    setFormError(null);
    setIsModalOpen(true);
  };

  const refreshMenu = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kora', 'menu'] });
    await queryClient.invalidateQueries({ queryKey: ['kora', 'admin', 'overview'] });
  };

  const handleToggleAvailability = async (product: Product) => {
    await koraApi.updateProduct(product.id, {
      categoryId: product.category_id,
      name: product.name,
      description: product.description,
      ingredients: product.ingredients,
      allergens: product.allergens,
      imageUrl: product.image_url,
      basePriceKobo: product.base_price_kobo,
      isAvailable: !product.is_available,
      isFeatured: product.is_featured,
      isSignature: product.is_signature,
      badgeLabel: product.badge_label,
      preparationTimeMins: product.preparation_time_mins,
      variants: product.variants.map((v) => ({
        id: v.id,
        name: v.name,
        servingDescription: v.serving_description,
        priceKobo: v.price_kobo,
        isActive: v.is_active,
      })),
      addonIds: product.addons.map((a) => a.id),
    });
    await refreshMenu();
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const res = await koraApi.uploadImage(file);
      setImageUrl(res.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveDish = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        categoryId,
        name: name.trim(),
        description: description.trim(),
        ingredients: ingredients.trim() || null,
        allergens: allergensText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: imageUrl.trim(),
        basePriceKobo: nairaToKobo(basePriceNaira),
        isAvailable,
        isFeatured,
        isSignature,
        badgeLabel: badgeLabel.trim() || null,
        preparationTimeMins: Number(prepMins) || 25,
        variants: variants.map((v) => ({
          id: v.id,
          name: v.name.trim(),
          servingDescription: v.servingDescription.trim(),
          priceKobo: nairaToKobo(v.priceNaira),
          isActive: v.isActive,
        })),
        addonIds: selectedAddonIds,
      };
      if (editingProduct) {
        await koraApi.updateProduct(editingProduct.id, payload);
      } else {
        await koraApi.createProduct(payload);
      }
      await refreshMenu();
      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save dish');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDish = async (product: Product) => {
    await koraApi.deleteProduct(product.id);
    await refreshMenu();
  };

  const filteredProducts = products.filter((p) => {
    if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!p.name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-xs">
            <Search
              className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full min-h-[44px] pl-10 pr-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm focus:outline-none focus:border-primary"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="min-h-[44px] px-3 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-sm"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary rounded-lg font-label text-sm font-medium inline-flex items-center gap-2 hover:bg-success self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add New Dish</span>
        </button>
      </div>

      {/* Dish List */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-on-surface-variant">Loading menu...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low border-b border-outline-variant font-label text-xs text-on-surface-variant">
                <tr>
                  <th className="py-3.5 px-4">Dish</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Base Price</th>
                  <th className="py-3.5 px-4">Portions</th>
                  <th className="py-3.5 px-4">Availability</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-surface-container-low/40">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg overflow-hidden border border-outline-variant shrink-0">
                          <KoraImage src={product.image_url} alt={product.name} />
                        </div>
                        <div>
                          <p className="font-medium text-on-surface">{product.name}</p>
                          <p className="text-xs text-on-surface-variant">
                            {product.is_signature ? 'Signature · ' : ''}
                            {product.is_featured ? 'Featured' : 'Standard'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                      {product.category_name}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-medium tabular-nums">
                      {formatNairaFromKobo(product.base_price_kobo)}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                      {product.variants.length} sizes
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleAvailability(product)}
                        className={`px-3 py-1 rounded-full font-label text-xs font-medium ${
                          product.is_available
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-error-container text-on-error-container'
                        }`}
                      >
                        {product.is_available ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-2 rounded-lg border border-outline-variant hover:border-primary"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteDish(product)}
                          aria-label={`Delete ${product.name}`}
                          className="p-2 rounded-lg border border-outline-variant text-error hover:bg-error-container/40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-charcoal/40" onClick={() => setIsModalOpen(false)} />
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface-container-lowest border border-outline-variant rounded-2xl p-6">
            <div className="flex items-center justify-between pb-4 border-b border-outline-variant">
              <h2 className="font-headline text-2xl font-semibold text-on-surface">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add Menu Dish'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-full hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="flex flex-col gap-4 mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label text-xs font-medium mb-1">Dish Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-xs font-medium mb-1">Category *</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-label text-xs font-medium mb-1">Description *</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Ingredients
                  </label>
                  <input
                    type="text"
                    value={ingredients}
                    onChange={(e) => setIngredients(e.target.value)}
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Allergens (comma separated)
                  </label>
                  <input
                    type="text"
                    value={allergensText}
                    onChange={(e) => setAllergensText(e.target.value)}
                    placeholder="Shellfish, Peanuts"
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Base Price (₦) *
                  </label>
                  <input
                    type="number"
                    min={100}
                    required
                    value={basePriceNaira}
                    onChange={(e) => setBasePriceNaira(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Prep Time (mins)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={prepMins}
                    onChange={(e) => setPrepMins(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block font-label text-xs font-medium mb-1">
                    Badge Label
                  </label>
                  <input
                    type="text"
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="House Signature"
                    className="w-full min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm"
                  />
                </div>
              </div>

              {/* Image URL & Upload */}
              <div>
                <label className="block font-label text-xs font-medium mb-1">
                  Dish Photo URL or Upload (JPG/PNG/WebP max 3MB)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="flex-1 min-h-[42px] px-3 bg-surface-container-low border border-outline-variant rounded-lg text-xs font-mono"
                  />
                  <label className="min-h-[42px] px-3.5 py-2 border border-outline-variant rounded-lg font-label text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:border-primary">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadImage}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-5 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>Available</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>Featured</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={isSignature}
                    onChange={(e) => setIsSignature(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>Signature Meal</span>
                </label>
              </div>

              {/* Variants Editor */}
              <div className="border-t border-outline-variant pt-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-title text-sm font-semibold">Portion Variants</span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((v) => [
                        ...v,
                        { name: 'Family Pack', servingDescription: 'Serves 4', priceNaira: 15000, isActive: true },
                      ])
                    }
                    className="font-label text-xs font-medium text-primary hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>
                <div className="space-y-2">
                  {variants.map((variant, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Size name"
                        value={variant.name}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], name: e.target.value };
                          setVariants(next);
                        }}
                        className="col-span-4 min-h-[38px] px-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Serving note"
                        value={variant.servingDescription}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], servingDescription: e.target.value };
                          setVariants(next);
                        }}
                        className="col-span-4 min-h-[38px] px-2.5 bg-surface-container-low border border-outline-variant rounded-lg text-xs"
                      />
                      <input
                        type="number"
                        placeholder="₦ Price"
                        value={variant.priceNaira}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx] = { ...next[idx], priceNaira: Number(e.target.value) };
                          setVariants(next);
                        }}
                        className="col-span-3 min-h-[38px] px-2.5 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-xs"
                      />
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setVariants((v) => v.filter((_, i) => i !== idx))}
                          className="col-span-1 text-error p-1"
                          aria-label="Remove variant"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Add-ons */}
              {addons.length > 0 && (
                <div className="border-t border-outline-variant pt-4">
                  <span className="font-title text-sm font-semibold block mb-2">Linked Add-ons</span>
                  <div className="flex flex-wrap gap-2">
                    {addons.map((addon) => {
                      const active = selectedAddonIds.includes(addon.id);
                      return (
                        <button
                          key={addon.id}
                          type="button"
                          onClick={() =>
                            setSelectedAddonIds((prev) =>
                              prev.includes(addon.id)
                                ? prev.filter((id) => id !== addon.id)
                                : [...prev, addon.id]
                            )
                          }
                          className={`px-3 py-1.5 rounded-full text-xs font-label border ${
                            active
                              ? 'bg-primary text-on-primary border-primary'
                              : 'bg-surface-container-low border-outline-variant'
                          }`}
                        >
                          {addon.name} (+{formatNairaFromKobo(addon.additional_price_kobo)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {formError && (
                <div className="bg-error-container text-on-error-container rounded-xl px-4 py-2.5 text-xs">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 border border-outline-variant rounded-lg font-label text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 bg-primary text-on-primary rounded-lg font-label text-xs font-medium hover:bg-success disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
