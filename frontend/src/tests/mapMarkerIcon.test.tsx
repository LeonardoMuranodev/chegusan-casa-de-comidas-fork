import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

// Leaflet no es confiable bajo jsdom: se stubbean las primitivas del mapa.
const markerProps: Record<string, unknown>[] = [];

vi.mock('react-leaflet', async () => {
  const React = await import('react');
  return {
    MapContainer: ({ children }: { children?: React.ReactNode }) =>
      React.createElement('div', { 'data-testid': 'map-container' }, children),
    TileLayer: () => null,
    Marker: (props: Record<string, unknown>) => {
      markerProps.push(props);
      return React.createElement('div', { 'data-testid': 'marker' });
    },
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

function renderPicker(props: Record<string, unknown> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(<DeliveryMapPicker {...props} />, { wrapper });
}

describe('DeliveryMapPicker — icono del marcador', () => {
  beforeEach(() => {
    markerProps.length = 0;
  });

  it('no le pasa un icono undefined al marcador (hace explota Leaflet)', () => {
    renderPicker({ value: { latitude: -34.6, longitude: -58.38 } });

    expect(markerProps.length).toBeGreaterThan(0);
    // Si la prop `icon` viene presente con undefined, Leaflet pisa su
    // Icon.Default y el marker revienta al agregarse al mapa.
    expect(markerProps.every((props) => !("icon" in props))).toBe(true);
  });

  it('le pasa el icono cuando se indica uno', () => {
    const icon = { createIcon: () => document.createElement("div") };
    renderPicker({
      value: { latitude: -34.6, longitude: -58.38 },
      valueIcon: icon,
    });

    expect(markerProps.some((props) => props.icon === icon)).toBe(true);
  });
});
