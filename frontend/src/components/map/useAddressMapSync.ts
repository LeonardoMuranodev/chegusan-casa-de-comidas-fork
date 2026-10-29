import { useCallback, useEffect, useRef, useState } from "react";
import type { UseFormSetValue, UseFormWatch } from "react-hook-form";
import { reversePlace, searchPlaces, type LatLng } from "../../services/geocode";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";

/** Campos del formulario que describen la dirección. */
export const ADDRESS_FIELDS = {
  street: "street",
  number: "number",
  city: "city",
  postalCode: "postalCode",
  latitude: "latitude",
  longitude: "longitude",
} as const;

export interface AddressMapSyncOptions {
  setValue: UseFormSetValue<any>;
  watch: UseFormWatch<any>;
  /** Geocodifica el texto mientras se escribe. */
  geocodeFromText?: boolean;
  /** Rellena los campos de texto al mover el pin. */
  fillTextFromMap?: boolean;
  debounceMs?: number;
}

export interface AddressMapSync {
  /** Coordenadas actuales, derivadas de los valores del formulario. */
  coords: LatLng | null;
  /** Se llama cuando el usuario mueve el pin en el mapa. */
  onMapChange: (coords: LatLng) => void;
  /** Cambia para forzar que el mapa vuele a las coordenadas actuales. */
  focusKey: number;
  /** true mientras se está resolviendo la dirección. */
  resolving: boolean;
}

/**
 * Sincroniza un formulario de dirección con el mapa:
 * - texto -> mapa: al escribir calle/número/localidad se geocodifica y el pin
 *   se mueve a ese punto.
 * - mapa -> texto: al mover el pin se hace reverse geocoding y se completan
 *   los campos de texto.
 *
 * El `origin` evita que las dos direcciones se alimenten entre sí en loop.
 */
export function useAddressMapSync({
  setValue,
  watch,
  geocodeFromText = true,
  fillTextFromMap = true,
  debounceMs = 700,
}: AddressMapSyncOptions): AddressMapSync {
  const [focusKey, setFocusKey] = useState(0);
  const [resolving, setResolving] = useState(false);
  // Texto exacto que el mapa acaba de escribir: sirve para no geocodificar
  // de vuelta lo que el propio mapa puso.
  const lastTextFromMapRef = useRef<string | null>(null);

  const street = watch(ADDRESS_FIELDS.street) ?? "";
  const number = watch(ADDRESS_FIELDS.number) ?? "";
  const city = watch(ADDRESS_FIELDS.city) ?? "";
  const latitude = watch(ADDRESS_FIELDS.latitude);
  const longitude = watch(ADDRESS_FIELDS.longitude);

  const coords: LatLng | null =
    typeof latitude === "number" && typeof longitude === "number"
      ? { latitude, longitude }
      : null;

  // Texto -> mapa
  const streetPart = [street.trim(), number.trim()].filter(Boolean).join(" ");
  const cityPart = city.trim();
  // Sin partes vacías: una coma suelta ("Monroe 2556,") no matchea nada.
  const addressQuery = cityPart
    ? `${streetPart}, ${cityPart}`
    : streetPart;
  const debouncedQuery = useDebouncedValue(addressQuery, debounceMs);

  useEffect(() => {
    if (!geocodeFromText) return;
    const text = debouncedQuery.trim();
    if (text.length < 8) return;
    if (!cityPart) return;
    if (lastTextFromMapRef.current === text) {
      // El texto actual es el que acaba de escribir el mapa: no geocodificar
      // de vuelta lo mismo.
      lastTextFromMapRef.current = null;
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const results = await searchPlaces(text, 1);
        const place = results[0];
        if (cancelled || !place) return;
        setValue(ADDRESS_FIELDS.latitude, place.latitude, { shouldDirty: true });
        setValue(ADDRESS_FIELDS.longitude, place.longitude, { shouldDirty: true });
        setFocusKey((k) => k + 1);
      } catch {
        // Sin geocoding no se mueve el pin: la dirección queda como está.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, cityPart, geocodeFromText, setValue]);

  // Mapa -> texto
  const onMapChange = useCallback(
    (next: LatLng) => {
      setValue(ADDRESS_FIELDS.latitude, next.latitude, { shouldDirty: true });
      setValue(ADDRESS_FIELDS.longitude, next.longitude, { shouldDirty: true });
      if (!fillTextFromMap) return;

      setResolving(true);
      void (async () => {
        try {
          const place = await reversePlace(next.latitude, next.longitude);
          if (place.street) {
            setValue(ADDRESS_FIELDS.street, place.street, { shouldDirty: true });
          }
          if (place.number) {
            setValue(ADDRESS_FIELDS.number, place.number, { shouldDirty: true });
          }
          if (place.city) {
            setValue(ADDRESS_FIELDS.city, place.city, { shouldDirty: true });
          }
          if (place.postalCode) {
            setValue(ADDRESS_FIELDS.postalCode, place.postalCode, { shouldDirty: true });
          }
          // Se guarda el texto compuesto que queda en el formulario para
          // recognize el próximo ciclo y no geocodificarlo de vuelta.
          const writtenStreet = [place.street ?? street, place.number ?? number]
            .map((part) => part.trim())
            .filter(Boolean)
            .join(" ");
          const writtenCity = (place.city ?? city).trim();
          lastTextFromMapRef.current = writtenCity
            ? `${writtenStreet}, ${writtenCity}`
            : writtenStreet;
        } catch {
          // Sin reverse geocoding se conservan los textos que ya había.
        } finally {
          setResolving(false);
        }
      })();
    },
    [fillTextFromMap, setValue, street, number, city],
  );

  return { coords, onMapChange, focusKey, resolving };
}
