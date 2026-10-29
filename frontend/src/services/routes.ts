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
  /** Sucursal de la que sale la ruta. Si no, se usa la más cercana. */
  branchId?: string | null,
) {
  return useQuery({
    queryKey: ["routePreview", latitude, longitude, branchId ?? null],
    queryFn: () =>
      api
        .get<{ data: RoutePreview }>("/routes/preview", {
          params: { lat: latitude, lon: longitude, branchId: branchId ?? undefined },
        })
        .then((response) => response.data.data),
    enabled: latitude != null && longitude != null,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}
