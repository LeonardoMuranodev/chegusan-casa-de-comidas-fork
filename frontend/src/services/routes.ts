import { useQuery } from "@tanstack/react-query";
import { api } from "./api";

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface RoutePreview {
  branch: { id: string; name: string } | null;
  /** Polyline de la ruta. Vacía si el backend no pudo obtenerla. */
  points: RoutePoint[];
  distanceMeters: number | null;
  durationSeconds: number | null;
}

export function useRoutePreview(
  latitude?: number | null,
  longitude?: number | null,
) {
  return useQuery({
    queryKey: ["routePreview", latitude, longitude],
    queryFn: () =>
      api
        .get<{ data: RoutePreview }>("/routes/preview", {
          params: { lat: latitude, lon: longitude },
        })
        .then((response) => response.data.data),
    enabled: latitude != null && longitude != null,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
