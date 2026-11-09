import { useCallback, useEffect, useRef, useState } from "react";
import type {
  FieldValues,
  Path,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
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

type AddressFieldName =
  (typeof ADDRESS_FIELDS)[keyof typeof ADDRESS_FIELDS];

export interface AddressMapSyncOptions<T extends FieldValues> {
  setValue: UseFormSetValue<T>;
  watch: UseFormWatch<T>;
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
export function useAddressMapSync<T extends FieldValues>({
  setValue,
  watch,
  geocodeFromText = true,
  fillTextFromMap = true,
  debounceMs = 700,
}: AddressMapSyncOptions<T>): AddressMapSync {
  const [focusKey, setFocusKey] = useState(0);
  const [resolving, setResolving] = useState(false);
  // Texto exacto que el mapa acaba de escribir: sirve para no geocodificar
  // de vuelta lo que el propio mapa puso.
  const lastTextFromMapRef = useRef<string | null>(null);

  // Nombres estables de los campos de dirección; el cast los adapta al
  // formulario concreto que usa el hook.
  const setFieldValue = useCallback(
    (name: AddressFieldName, value: string | number) => {
      setValue(name as Path<T>, value as never, { shouldDirty: true });
    },
    [setValue],
  );

  const street = String(watch(ADDRESS_FIELDS.street as Path<T>) ?? "");
  const number = String(watch(ADDRESS_FIELDS.number as Path<T>) ?? "");
  const city = String(watch(ADDRESS_FIELDS.city as Path<T>) ?? "");
  const latitude = watch(ADDRESS_FIELDS.latitude as Path<T>);
  const longitude = watch(ADDRESS_FIELDS.longitude as Path<T>);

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
        setFieldValue(ADDRESS_FIELDS.latitude, place.latitude);
        setFieldValue(ADDRESS_FIELDS.longitude, place.longitude);
        setFocusKey((k) => k + 1);
      } catch {
        // Sin geocoding no se mueve el pin: la dirección queda como está.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, cityPart, geocodeFromText, setFieldValue]);

  // Mapa -> texto
  const onMapChange = useCallback(
    (next: LatLng) => {
      setFieldValue(ADDRESS_FIELDS.latitude, next.latitude);
      setFieldValue(ADDRESS_FIELDS.longitude, next.longitude);
      if (!fillTextFromMap) return;

      setResolving(true);
      void (async () => {
        try {
          const place = await reversePlace(next.latitude, next.longitude);
          if (place.street) {
            setFieldValue(ADDRESS_FIELDS.street, place.street);
          }
          if (place.number) {
            setFieldValue(ADDRESS_FIELDS.number, place.number);
          }
          if (place.city) {
            setFieldValue(ADDRESS_FIELDS.city, place.city);
          }
          if (place.postalCode) {
            setFieldValue(ADDRESS_FIELDS.postalCode, place.postalCode);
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
    [fillTextFromMap, setFieldValue, street, number, city],
  );

  return { coords, onMapChange, focusKey, resolving };
}
