import { describe, it, expect, beforeEach, vi } from 'vitest';
import {render, screen} from '@testing-library/react';
import HeroVideo from '../components/home/HeroVideo';
import { MemoryRouter } from 'react-router-dom';
import Header from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

vi.mock('../context/AuthContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/AuthContext')>();
  return {
    ...actual,
    useAuth: vi.fn(),
  };
});

describe('componentes de homepage', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('Verifica que el navbar contenga los links escenciales', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CartProvider>
          <Header />
        </CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {name: /inicio/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /menú/i})).toBeVisible();
    expect(screen.getByRole('link', {name: /nosotros/i})).toBeVisible();

    expect(screen.getByRole('link', {name: /ingresar/i})).toBeVisible();

  });

  it('Verifica que el CTA del hero renderiza de forma correcta', () => {
    render(<MemoryRouter><HeroVideo/></MemoryRouter>)

    expect(screen.getByRole('link', {name: /pedir ahora/i })).toBeVisible();
    expect(screen.getByRole('link', {name: /sobre nosotros/i})).toBeVisible();

  });
});

describe('links con auth del navbar', () => {

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('verifica que la opcion de admin no sea accesible por un usuario cliente', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: '1',
        first_name: 'Juan',
        email: 'juan@mail.com',
        rol: 'cliente',
      },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CartProvider>
          <Header />
        </CartProvider>
      </MemoryRouter>
    );

    expect(screen.queryByRole('link', {name: /dashboard/i })).not.toBeInTheDocument();    
  });

  it('verifica que la opcion de admin sea accesible por un usuario administrador', () => {
    vi.mocked(useAuth).mockReturnValue({
      user: {
        id: '1',
        first_name: 'Juan',
        email: 'juan@mail.com',
        rol: 'administrador',
      },
      isAuthenticated: true,
      loading: false,
      login: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CartProvider>
          <Header />
        </CartProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('link', {name: /dashboard/i })).toBeInTheDocument();    
    expect(screen.getByRole('link', {name: /dashboard/i})).toBeVisible();
  });
  
});