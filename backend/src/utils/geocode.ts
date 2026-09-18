import { ApiError } from './ApiError';

// Respuesta mínima de Nominatim OSM
interface NominatimResult {
  lat: string;
  lon: string;
  display_name: string;
}

// Convierte una dirección de texto en coordenadas usando Nominatim (sin API key).
// Usado en branch.service para auto-completar lat/lng al crear una sucursal.
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number }> {
  // Nominatim exige User-Agent; limit=1 para traer solo el mejor match
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'CheGusan/1.0 (des-app-grupo6)' },
  });
  if (!res.ok) {
    throw new ApiError('GEOCODE_FAILED', 'No se pudo geocodificar la dirección (Nominatim).', 502);
  }
  const data = (await res.json()) as NominatimResult[];
  if (!data[0]) {
    throw new ApiError('GEOCODE_NOT_FOUND', 'No se encontraron coordenadas para la dirección.', 400);
  }
  return { latitude: Number(data[0].lat), longitude: Number(data[0].lon) };
}
