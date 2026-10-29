import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

// Leaflet no es confiable bajo jsdom: se stubbean las primitivas del mapa.
vi.mock('react-leaflet', async () => {
  const React = await import('react');
  return {
    MapContainer: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('div', { 'data-testid': 'map-container' }, children),
    TileLayer: () => null,
    Marker: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('div', { 'data-testid': 'marker' }, children),
    Tooltip: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('div', null, children),
    Polyline: () => React.createElement('div', { 'data-testid': 'polyline' }),
    useMap: () => ({
      setView: vi.fn(),
      flyTo: vi.fn(),
      getZoom: () => 13,
      invalidateSize: vi.fn(),
      fitBounds: vi.fn(),
    }),
    useMapEvents: () => null,
  };
});

import DeliveryMapPicker from '../components/map/DeliveryMapPicker';

function renderPicker() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(<DeliveryMapPicker />, { wrapper });
}

describe('DeliveryMapPicker — ampliar mapa', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('muestra el botón para ampliar el mapa', () => {
    renderPicker();

    expect(
      screen.getByRole('button', { name: /ampliar el mapa/i }),
    ).toBeInTheDocument();
  });

  it('abre el mapa en un diálogo con una segunda instancia del mapa', () => {
    renderPicker();

    expect(screen.queryByTestId('delivery-map-expanded')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ampliar el mapa/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(screen.getByTestId('delivery-map-expanded')).toBeInTheDocument();
    // El mini mapa sigue montado: son dos instancias del mismo componente.
    expect(screen.getByTestId('delivery-map')).toBeInTheDocument();
  });

  it('cierra el mapa ampliado con la tecla Escape', () => {
    renderPicker();

    fireEvent.click(screen.getByRole('button', { name: /ampliar el mapa/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByTestId('delivery-map-expanded')).not.toBeInTheDocument();
  });

  it('cierra el mapa ampliado con el botón de cerrar', () => {
    renderPicker();

    fireEvent.click(screen.getByRole('button', { name: /ampliar el mapa/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /cerrar el mapa ampliado/i }),
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('no muestra el botón si allowExpand está desactivado', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={queryClient}>
        <DeliveryMapPicker allowExpand={false} />
      </QueryClientProvider>,
    );

    expect(
      screen.queryByRole('button', { name: /ampliar el mapa/i }),
    ).not.toBeInTheDocument();
  });

  it('monta el overlay en document.body para escapar de cualquier ancestro con backdrop-filter', () => {
    renderPicker();

    fireEvent.click(screen.getByRole('button', { name: /ampliar el mapa/i }));

    const dialog = screen.getByRole('dialog');
    // El overlay vive en un portal sobre body: si quedara dentro del panel
    // del checkout (backdrop-filter) quedaría encerrado y no mediría el
    // viewport.
    expect(dialog.parentElement?.parentElement).toBe(document.body);
  });

  it('bloquea el scroll del documento mientras está abierto y lo restaura al cerrar', () => {
    renderPicker();

    fireEvent.click(screen.getByRole('button', { name: /ampliar el mapa/i }));

    expect(document.documentElement.style.overflow).toBe("hidden");
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.click(
      screen.getByRole('button', { name: /cerrar el mapa ampliado/i }),
    );

    expect(document.documentElement.style.overflow).not.toBe("hidden");
    expect(document.body.style.overflow).not.toBe("hidden");
  });
});
