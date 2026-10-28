import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import CardCart from '../components/carrito/CardCart';
import type { Product } from '../types/product';
import type { TwoForOneHintInfo } from '../utils/promotion';

const product: Product = {
  id: 'burger',
  categoryId: 'food',
  name: 'Burger',
  description: 'Con queso',
  price: 6800,
  imageUrl: '',
  stock: 5,
  isAvailable: true,
  isFeatured: false,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const hint: TwoForOneHintInfo = {
  missingUnits: 1,
  discountPercent: 50,
  extraDiscount: 6800,
};

function renderCard(promoHint: TwoForOneHintInfo | null = null) {
  return render(
    <CardCart
      product={product}
      options={[]}
      lineId="line-1"
      quantity={1}
      promo={{ amount: 0, label: null }}
      promoHint={promoHint}
      lineTotal={6800}
      onRemove={vi.fn()}
      onUpdateQuantity={vi.fn()}
    />,
  );
}

describe('CardCart 2x1 hint', () => {
  it('muestra el aviso cuando falta una unidad para el 2x1', () => {
    renderCard(hint);

    expect(screen.getByRole('status')).toHaveTextContent(/agregá 1 más/i);
    expect(screen.getByRole('status')).toHaveTextContent(/50% de descuento/i);
    expect(screen.getByRole('status')).toHaveTextContent(/2x1/i);
  });

  it('no muestra el aviso cuando no corresponde', () => {
    renderCard();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
