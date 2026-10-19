import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { UseFormWatch } from 'react-hook-form';
import { useAddressMapSync } from '../components/map/useAddressMapSync';
import { searchPlaces, reversePlace } from '../services/geocode';

vi.mock('../services/geocode', () => ({
  searchPlaces: vi.fn(),
  reversePlace: vi.fn(),
}));

const mockSearchPlaces = vi.mocked(searchPlaces);
const mockReversePlace = vi.mocked(reversePlace);

function createFormStub(values: Record<string, unknown> = {}) {
  const state: Record<string, unknown> = { ...values };
  const setValue = vi.fn((field: string, value: unknown) => {
    state[field] = value;
  });
  const watch = vi.fn((field?: string) =>
    field ? state[field] : state,
  ) as unknown as UseFormWatch<any>;
  return { state, setValue, watch };
}

describe('useAddressMapSync', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('deriva las coordenadas de los valores del formulario', () => {
    const { setValue, watch } = createFormStub({
      latitude: -34.6,
      longitude: -58.38,
    });

    const { result } = renderHook(() => useAddressMapSync({ setValue, watch }));

    expect(result.current.coords).toEqual({ latitude: -34.6, longitude: -58.38 });
  });

  it('no hay coordenadas si el formulario no las tiene', () => {
    const { setValue, watch } = createFormStub();

    const { result } = renderHook(() => useAddressMapSync({ setValue, watch }));

    expect(result.current.coords).toBeNull();
  });

  it('al mover el pin guarda las coordenadas y completa los campos de texto', async () => {
    const { setValue, watch } = createFormStub();
    mockReversePlace.mockResolvedValue({
      latitude: -34.61,
      longitude: -58.39,
      displayName: "Av. Corrientes 1234, CABA",
      street: "Av. Corrientes",
      number: "1234",
      city: "CABA",
      postalCode: "C1043AAZ",
    });

    const { result } = renderHook(() => useAddressMapSync({ setValue, watch }));

    await act(async () => {
      result.current.onMapChange({ latitude: -34.61, longitude: -58.39 });
    });

    await waitFor(() => expect(mockReversePlace).toHaveBeenCalled());

    const fields = setValue.mock.calls.map((call) => call[0]);
    expect(fields).toContain("latitude");
    expect(fields).toContain("longitude");
    expect(fields).toContain("street");
    expect(fields).toContain("number");
    expect(fields).toContain("city");
    expect(fields).toContain("postalCode");

    const streetCall = setValue.mock.calls.find((call) => call[0] === "street");
    expect(streetCall?.[1]).toBe("Av. Corrientes");
  });

  it('no toca los campos de texto si el pin se mueve sin reverse geocoding', async () => {
    const { setValue, watch } = createFormStub();
    mockReversePlace.mockRejectedValue(new Error("sin servicio"));

    const { result } = renderHook(() => useAddressMapSync({ setValue, watch }));

    await act(async () => {
      result.current.onMapChange({ latitude: -34.61, longitude: -58.39 });
    });

    await waitFor(() => expect(mockReversePlace).toHaveBeenCalled());

    const fields = setValue.mock.calls.map((call) => call[0]);
    expect(fields).toContain("latitude");
    expect(fields).not.toContain("street");
    expect(fields).not.toContain("city");
  });

  it("no geocodifica el texto si el cambio vino del mapa", async () => {
    const { setValue, watch } = createFormStub();
    mockReversePlace.mockResolvedValue({
      latitude: -34.61,
      longitude: -58.39,
      displayName: "Av. Corrientes 1234, CABA",
      street: "Av. Corrientes",
      number: "1234",
      city: "CABA",
    });

    const { result } = renderHook(() => useAddressMapSync({ setValue, watch }));

    await act(async () => {
      result.current.onMapChange({ latitude: -34.61, longitude: -58.39 });
    });
    await waitFor(() => expect(mockReversePlace).toHaveBeenCalled());

    // El efecto de texto se dispara por los setValue del mapa: no debe
    // volver a geocodificar.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 800));
    });

    expect(mockSearchPlaces).not.toHaveBeenCalled();
  });

  it("no geocodifica si la ciudad está vacía o sólo tiene espacios", async () => {
    const { setValue, watch } = createFormStub({
      street: "Monroe",
      number: "2556",
      city: "   ",
    });

    renderHook(() => useAddressMapSync({ setValue, watch }));

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });

    expect(mockSearchPlaces).not.toHaveBeenCalled();
  });

  it("no manda una coma suelta cuando falta la ciudad", async () => {
    const { setValue, watch } = createFormStub({
      street: "Monroe",
      number: "2556",
      city: "",
    });

    renderHook(() => useAddressMapSync({ setValue, watch }));

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 900));
    });

    expect(mockSearchPlaces).not.toHaveBeenCalled();
  });
});
