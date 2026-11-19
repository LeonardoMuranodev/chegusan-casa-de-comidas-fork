import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ComboCard from '../components/combo/ComboCard';
import { CartProvider } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import type { PublicPromotion, PublicPromotionProduct } from '../types/promotion';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const promoProduct = (
  id: string,
  name: string,
  price: number,
  over: Partial<PublicPromotionProduct> = {},
): PublicPromotionProduct => ({
  id,
  name,
  price,
  imageUrl: null,
  isAvailable: true,
  stock: 5,
  hasOptions: false,
  ...over,
});

const baseCombo = (products: PublicPromotionProduct[]): PublicPromotion => ({
  id: 'combo-1',
  name: 'Combo Clásico',
  type: 'combo',
  description: null,
  discountPercent: 20,
  validDays: [0, 1, 2, 3, 4, 5, 6],
  startTime: '00:00',
  endTime: '23:59',
  imageUrl: null,
  isLive: true,
  products,
});

function renderCard(promotion: PublicPromotion) {
  return render(
    <CartProvider>
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<ComboCard promotion={promotion} />} />
          <Route path="/login" element={<div>login</div>} />
          <Route path="/producto/:id" element={<div>detalle producto</div>} />
        </Routes>
      </MemoryRouter>
    </CartProvider>,
  );
}

describe('ComboCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(useAuth).mockReturnValue({
      user: { id: '1', first_name: 'Juan', email: 'j@mail.com', rol: 'cliente' },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
    });
  });

  it('muestra los productos del combo y el precio con descuento', () => {
    renderCard(
      baseCombo([
        promoProduct('burger', 'Hamburguesa', 1000),
        promoProduct('fries', 'Papas', 500),
      ]),
    );

    expect(screen.getByText('Hamburguesa')).toBeInTheDocument();
    expect(screen.getByText('Papas')).toBeInTheDocument();
    expect(screen.getByText('20% OFF')).toBeInTheDocument();
    expect(screen.getByText('$1.200')).toBeInTheDocument();
    expect(screen.getByText('$1.500')).toBeInTheDocument();
  });

  it('agrega todos los productos al carrito al hacer click', async () => {
    renderCard(
      baseCombo([
        promoProduct('burger', 'Hamburguesa', 1000),
        promoProduct('fries', 'Papas', 500),
      ]),
    );

    await userEvent.click(screen.getByRole('button', { name: /agregar combo/i }));

    const stored = JSON.parse(localStorage.getItem('chegusan_cart') ?? '[]');
    expect(stored).toHaveLength(2);
    expect(stored.map((item: { product: { id: string } }) => item.product.id)).toEqual(
      expect.arrayContaining(['burger', 'fries']),
    );
    expect(screen.getByText('Agregado ✓')).toBeInTheDocument();
  });

  it('deshabilita el alta si algún producto no tiene stock', () => {
    renderCard(
      baseCombo([
        promoProduct('burger', 'Hamburguesa', 1000),
        promoProduct('fries', 'Papas', 500, { stock: 0 }),
      ]),
    );

    const button = screen.getByRole('button', { name: /agregar combo/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Combo temporalmente no disponible');
  });

  it('si un producto tiene personalizaciones, lleva al detalle', async () => {
    renderCard(
      baseCombo([
        promoProduct('burger', 'Hamburguesa', 1000, { hasOptions: true }),
        promoProduct('fries', 'Papas', 500),
      ]),
    );

    await userEvent.click(screen.getByRole('button', { name: /agregar combo/i }));
    expect(screen.getByText('detalle producto')).toBeInTheDocument();
  });

  it('no permite agregar un combo fuera de su día u horario', async () => {
    renderCard({
      ...baseCombo([
        promoProduct('burger', 'Hamburguesa', 1000),
        promoProduct('fries', 'Papas', 500),
      ]),
      isLive: false,
    });

    const button = screen.getByRole('button', { name: /agregar combo/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('Fuera de horario');

    await userEvent.click(button);

    const stored = JSON.parse(localStorage.getItem('chegusan_cart') ?? '[]');
    expect(stored).toHaveLength(0);
  });
});
