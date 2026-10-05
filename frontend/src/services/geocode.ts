import { api } from "./api";

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface GeocodedPlace extends LatLng {
  displayName: string;
}

export interface ReverseGeocodedPlace extends GeocodedPlace {
  street?: string;
  number?: string;
  city?: string;
  postalCode?: string;
}

export async function searchPlaces(query: string, limit = 5): Promise<GeocodedPlace[]> {
  if (query.trim().length < 3) return [];
  const { data } = await api.get<{ data: GeocodedPlace[] }>("/geocode/search", {
    params: { q: query, limit },
  });
  return data.data;
}

export async function reversePlace(latitude: number, longitude: number): Promise<ReverseGeocodedPlace> {
  const { data } = await api.get<{ data: ReverseGeocodedPlace }>("/geocode/reverse", {
    params: { lat: latitude, lon: longitude },
  });
  return data.data;
}
