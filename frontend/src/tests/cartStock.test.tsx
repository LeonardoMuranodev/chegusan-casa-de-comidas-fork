import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CartProvider, useCart } from '../context/CartContext';
import type { Product, ProductOption } from '../types/product';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  categoryId: 'c1',
  name: 'Producto',
  description: null,
  price: 1000,
  imageUrl: '',
  stock: 3,
  isAvailable: true,
  isFeatured: false,
  createdAt: '',
  updatedAt: '',
  ...overrides,
});

const makeOption = (id: string): ProductOption => ({
  id,
  type: 'extra',
  name: `Extra ${id}`,
  priceDelta: 100,
  isAvailable: true,
  sortOrder: 1,
});

function Probe({ product }: { product: Product }) {
  const { items, addItem, updateQuantity, getProductQuantity } = useCart();
  return (
    <div>
      <span data-testid="total">{getProductQuantity(product.id)}</span>
      <span data-testid="lines">{items.length}</span>
      <button onClick={() => addItem(product)}>add</button>
      <button onClick={() => addItem(product, 5)}>add5</button>
      <button onClick={() => addItem(product, 2, [makeOption('o2')])}>
        add-other-line
      </button>
      {items.map((item, index) => (
        <div key={item.lineId}>
          <span data-testid={`line-${index}`}>{item.quantity}</span>
          <button onClick={() => updateQuantity(item.lineId, 1)}>
            plus-{index}
          </button>
          <button onClick={() => updateQuantity(item.lineId, -1)}>
            minus-{index}
          </button>
        </div>
      ))}
    </div>
  );
}

function renderProbe(product: Product) {
  render(
    <CartProvider>
      <Probe product={product} />
    </CartProvider>
  );
}

describe('CartContext límite por stock', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('recorta la cantidad agregada al stock disponible', () => {
    renderProbe(makeProduct({ stock: 3 }));

    fireEvent.click(screen.getByText('add5'));

    expect(screen.getByTestId('total')).toHaveTextContent('3');
  });

  it('no agrega más unidades cuando ya se alcanzó el stock', () => {
    renderProbe(makeProduct({ stock: 2 }));

    fireEvent.click(screen.getByText('add5'));
    fireEvent.click(screen.getByText('add'));

    expect(screen.getByTestId('total')).toHaveTextContent('2');
  });

  it('no agrega nada si el producto no tiene stock', () => {
    renderProbe(makeProduct({ stock: 0 }));

    fireEvent.click(screen.getByText('add'));

    expect(screen.getByTestId('lines')).toHaveTextContent('0');
  });

  it('comparte el tope entre líneas con distintas personalizaciones', () => {
    renderProbe(makeProduct({ stock: 3 }));

    fireEvent.click(screen.getByText('add'));
    fireEvent.click(screen.getByText('add'));
    fireEvent.click(screen.getByText('add-other-line'));

    expect(screen.getByTestId('lines')).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('3');
    expect(screen.getByTestId('line-1')).toHaveTextContent('1');
  });

  it('permite bajar y volver a subir hasta el tope, pero no superarlo', () => {
    renderProbe(makeProduct({ stock: 2 }));

    fireEvent.click(screen.getByText('add5'));
    expect(screen.getByTestId('total')).toHaveTextContent('2');

    fireEvent.click(screen.getByText('minus-0'));
    expect(screen.getByTestId('total')).toHaveTextContent('1');

    fireEvent.click(screen.getByText('plus-0'));
    expect(screen.getByTestId('total')).toHaveTextContent('2');

    fireEvent.click(screen.getByText('plus-0'));
    expect(screen.getByTestId('total')).toHaveTextContent('2');
  });
});
