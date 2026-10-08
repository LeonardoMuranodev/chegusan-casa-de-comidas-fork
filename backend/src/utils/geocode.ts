import { ApiError } from './ApiError';

// Respuesta mínima de Nominatim OSM
interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

export interface GeocodedPlace {
  latitude: number;
  longitude: number;
  displayName: string;
}

interface ReverseResult {
  lat?: string;
  lon?: string;
  display_name?: string;
  address?: {
    road?: string;
    house_number?: string;
    city?: string;
    town?: string;
    village?: string;
    postcode?: string;
    state?: string;
    country?: string;
  };
}

export interface ReverseGeocodedPlace extends GeocodedPlace {
  street?: string;
  number?: string;
  city?: string;
  postalCode?: string;
}

const USER_AGENT = 'CheGusan/1.0 (des-app-grupo6)';
const CACHE_TTL_MS = 60 * 60 * 1000;

const searchCache = new Map<string, { expires: number; value: GeocodedPlace[] }>();
const reverseCache = new Map<string, { expires: number; value: ReverseGeocodedPlace }>();

function getCached<T>(cache: Map<string, { expires: number; value: T }>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

// Convierte una dirección de texto en coordenadas usando Nominatim (sin API key).
// Usado en branch.service para auto-completar lat/lng al crear una sucursal.
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number }> {
  const results = await searchAddress(address, 1);
  return { latitude: results[0].latitude, longitude: results[0].longitude };
}

export async function searchAddress(query: string, limit = 5): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  const key = `${trimmed.toLowerCase()}|${limit}`;
  const cached = getCached(searchCache, key);
  if (cached) return cached;

  // Nominatim exige User-Agent; limit para sugerencias de autocompletado
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&limit=${limit}&countrycodes=ar&addressdetails=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new ApiError('GEOCODE_FAILED', 'No se pudo geocodificar la dirección (Nominatim).', 502);
  }
  const data = (await res.json()) as NominatimResult[];
  if (!data[0]) {
    throw new ApiError('GEOCODE_NOT_FOUND', 'No se encontraron coordenadas para la dirección.', 404);
  }
  const value = data.map((r) => ({
    latitude: Number(r.lat),
    longitude: Number(r.lon),
    displayName: r.display_name,
  }));
  searchCache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
  return value;
}

export async function reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodedPlace> {
  const key = `${latitude.toFixed(5)},${longitude.toFixed(5)}`;
  const cached = getCached(reverseCache, key);
  if (cached) return cached;

  const url = `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&addressdetails=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) {
    throw new ApiError('GEOCODE_FAILED', 'No se pudo resolver la ubicación (Nominatim).', 502);
  }
  const data = (await res.json()) as ReverseResult;
  if (!data.display_name) {
    throw new ApiError('GEOCODE_NOT_FOUND', 'No se encontró dirección para esas coordenadas.', 404);
  }
  const value: ReverseGeocodedPlace = {
    latitude,
    longitude,
    displayName: data.display_name,
    street: data.address?.road,
    number: data.address?.house_number,
    city: data.address?.city ?? data.address?.town ?? data.address?.village ?? data.address?.state,
    postalCode: data.address?.postcode,
  };
  reverseCache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
  return value;
}
