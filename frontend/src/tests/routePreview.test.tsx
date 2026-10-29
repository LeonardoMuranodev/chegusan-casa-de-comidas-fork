import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useRoutePreview } from '../services/routes';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('../services/api', () => ({
  api: {
    get: (...args: unknown[]) => get(...args),
  },
  ApiError: class ApiError extends Error {},
  getErrorMessage: (error: unknown) => String(error),
}));

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useRoutePreview', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('no pide la ruta sin coordenadas', () => {
    const { result } = renderHook(() => useRoutePreview(null, null), { wrapper });

    expect(result.current.fetchStatus).toBe('idle');
    expect(get).not.toHaveBeenCalled();
  });

  it('pide la ruta con lat/lon y expone los puntos', async () => {
    get.mockResolvedValue({
      data: {
        data: {
          branch: { id: 'b1', name: 'Casa Central' },
          points: [
            { latitude: -34.6, longitude: -58.38 },
            { latitude: -34.61, longitude: -58.39 },
          ],
          distanceMeters: 4210.5,
          durationSeconds: 612,
        },
      },
    });

    const { result } = renderHook(() => useRoutePreview(-34.61, -58.39), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith(
      '/routes/preview',
      expect.objectContaining({ params: { lat: -34.61, lon: -58.39 } }),
    );
    expect(result.current.data?.points).toHaveLength(2);
    expect(result.current.data?.branch?.name).toBe('Casa Central');
  });

  it('deja los puntos vacíos si el backend no pudo trazar la ruta', async () => {
    get.mockResolvedValue({
      data: {
        data: {
          branch: null,
          points: [],
          distanceMeters: null,
          durationSeconds: null,
        },
      },
    });

    const { result } = renderHook(() => useRoutePreview(-34.62, -58.41), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.points).toEqual([]);
  });
});
