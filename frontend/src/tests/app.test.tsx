import { describe, it, expect } from 'vitest';
import {render, screen} from '@testing-library/react';
import HeroVideo from '../components/home/HeroVideo';
import { MemoryRouter } from 'react-router-dom';
import Header from '../components/Header';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

describe('test', () => {
  it('Verifica que el CTA del hero renderiza de forma correcta', () => {
    render(<MemoryRouter><HeroVideo/></MemoryRouter>)

    expect(screen.getByRole('link', {name: /pedir ahora/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /sobre nosotros/i})).toBeVisible();

  });
});

describe('test', () => {
  it('Verifica que el navbar contenga los links escenciales', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <CartProvider>
            <Header />
          </CartProvider>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {name: /inicio/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /menú/i})).toBeVisible();
    expect(screen.getByRole('link', {name: /nosotros/i})).toBeVisible();

    expect(screen.getByRole('link', {name: /ingresar/i})).toBeVisible();

  });
});