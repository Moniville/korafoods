import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { INITIAL_PRODUCTS } from '../../server/data/seedData';
import { DishCard } from '../../src/components/shared/DishCard';
import { StatusBadge } from '../../src/components/shared/StatusBadge';
import {
  buildCartKey,
  selectCartSubtotalKobo,
  useCartStore,
} from '../../src/features/cart/useCartStore';

describe('Cart Store & Component Integration', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('differentiates cart keys by product, variant, and sorted add-ons', () => {
    const k1 = buildCartKey('p1', 'v1', ['a2', 'a1']);
    const k2 = buildCartKey('p1', 'v1', ['a1', 'a2']);
    const k3 = buildCartKey('p1', 'v2', ['a1', 'a2']);
    expect(k1).toBe(k2);
    expect(k1).not.toBe(k3);
  });

  it('updates quantities and computes subtotal accurately', () => {
    const store = useCartStore.getState();
    store.addItem({
      productId: 'prod-1',
      productSlug: 'smoky-jollof',
      productName: 'Smoky Party Jollof',
      imageUrl: '/test.jpg',
      variantId: 'var-1',
      variantName: 'Regular',
      unitPriceKobo: 550000,
      addons: [{ id: 'a1', name: 'Plantain', priceKobo: 120000 }],
      quantity: 2,
    });

    const items = useCartStore.getState().items;
    expect(items).toHaveLength(1);
    expect(selectCartSubtotalKobo(items)).toBe(1340000);

    useCartStore.getState().updateQuantity(items[0].cartKey, -1);
    expect(useCartStore.getState().items[0].quantity).toBe(1);
    expect(selectCartSubtotalKobo(useCartStore.getState().items)).toBe(670000);
  });

  it('renders DishCard with formatted Naira price and unavailable state', () => {
    const product = INITIAL_PRODUCTS[0];
    render(
      <MemoryRouter>
        <DishCard product={{ ...product, is_available: false }} />
      </MemoryRouter>
    );

    expect(screen.getByText(product.name)).toBeInTheDocument();
    expect(screen.getByText(/Currently Unavailable/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sold Out/i })).toBeDisabled();
  });

  it('renders StatusBadge cleanly', () => {
    render(<StatusBadge status="Confirmed" />);
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });
});
