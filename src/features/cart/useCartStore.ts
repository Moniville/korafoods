import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '../../types/domain';
import { calculateLineTotalKobo } from '../../utils/currency';

interface CartState {
  items: CartItem[];
  isDrawerOpen: boolean;
  toastMessage: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  clearToast: () => void;
  addItem: (item: Omit<CartItem, 'cartKey'>) => void;
  updateQuantity: (cartKey: string, delta: number) => void;
  setQuantity: (cartKey: string, quantity: number) => void;
  removeItem: (cartKey: string) => void;
  clearCart: () => void;
}

export function buildCartKey(productId: string, variantId: string, addonIds: string[]): string {
  const sortedAddons = [...addonIds].sort().join(',');
  return `${productId}::${variantId}::${sortedAddons}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isDrawerOpen: false,
      toastMessage: null,

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      clearToast: () => set({ toastMessage: null }),

      addItem: (incoming) =>
        set((state) => {
          const cartKey = buildCartKey(
            incoming.productId,
            incoming.variantId,
            incoming.addons.map((a) => a.id)
          );
          const existing = state.items.find((i) => i.cartKey === cartKey);
          const nextItems = existing
            ? state.items.map((i) =>
                i.cartKey === cartKey
                  ? { ...i, quantity: Math.min(50, i.quantity + incoming.quantity) }
                  : i
              )
            : [...state.items, { ...incoming, cartKey }];

          return {
            items: nextItems,
            toastMessage: `${incoming.productName} added to your cart`,
          };
        }),

      updateQuantity: (cartKey, delta) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.cartKey === cartKey
                ? { ...item, quantity: item.quantity + delta }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),

      setQuantity: (cartKey, quantity) =>
        set((state) => ({
          items: state.items
            .map((item) =>
              item.cartKey === cartKey
                ? { ...item, quantity: Math.min(50, Math.max(1, Math.trunc(quantity))) }
                : item
            )
            .filter((item) => item.quantity > 0),
        })),

      removeItem: (cartKey) =>
        set((state) => ({
          items: state.items.filter((item) => item.cartKey !== cartKey),
        })),

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'kora-cart-v1',
      partialize: (state) => ({ items: state.items }),
    }
  )
);

export function selectCartCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function selectCartSubtotalKobo(items: CartItem[]): number {
  return items.reduce((sum, item) => {
    const addonsTotal = item.addons.reduce((aSum, a) => aSum + a.priceKobo, 0);
    return sum + calculateLineTotalKobo(item.unitPriceKobo, addonsTotal, item.quantity);
  }, 0);
}
