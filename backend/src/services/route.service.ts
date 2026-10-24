import { Branch } from '../models';
import { findNearestBranch } from '../utils/haversine';
import { findNearestBranchWithDuration, getOsrmConfig, getNearestRoad, getRouteGeometry } from '../utils/osrm';
import { logger } from '../utils/logger';

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface RoutePreview {
  /** Sucursal de la que sale el reparto. */
  branch: { id: string; name: string } | null;
  /** Polyline de la ruta. Vacío si OSRM no está disponible: no se dibuja nada. */
  points: RoutePoint[];
  distanceMeters: number | null;
  durationSeconds: number | null;
}

interface PreviewBranch {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { expires: number; value: RoutePreview }>();

const EMPTY_PREVIEW: RoutePreview = {
  branch: null,
  points: [],
  distanceMeters: null,
  durationSeconds: null,
};

const getCached = (key: string): RoutePreview | null => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.value;
};

const setCached = (key: string, value: RoutePreview): void => {
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, value });
};

// Sucursal desde la que saldría el reparto: la más cercana por tiempo de viaje
// (OSRM) y, si no hay routing, la más cercana en línea recta. Es una vista
// previa: la asignación final del pedido también considera stock disponible.
const selectPreviewBranch = async (
  latitude: number,
  longitude: number,
  branches: PreviewBranch[],
): Promise<PreviewBranch | null> => {
  const { enabled } = getOsrmConfig();
  if (enabled && branches.length > 1) {
    try {
      const routed = await findNearestBranchWithDuration(latitude, longitude, branches);
      if (routed) return routed.branch as PreviewBranch;
      logger.warn('OSRM returned no routable branch for route preview');
    } catch (error) {
      logger.warn({ error }, 'OSRM branch selection failed for route preview');
    }
  }
  return findNearestBranch(latitude, longitude, branches) as PreviewBranch | null;
};

// Vista previa de la ruta de reparto: polyline desde la sucursal más cercana
// hasta el punto de entrega. Si se indica branchId, la ruta sale de esa
// sucursal (seguimiento de un pedido ya asignado). Si OSRM falla, devuelve la
// lista de puntos vacía para que la UI no dibuje nada (nunca una línea recta
// inventada).
export const getRoutePreview = async (
  latitude: number,
  longitude: number,
  branchId?: string,
): Promise<RoutePreview> => {
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}|${branchId ?? 'nearest'}`;
  const cached = getCached(key);
  if (cached) return cached;

  const { enabled } = getOsrmConfig();
  if (!enabled) return EMPTY_PREVIEW;

  const branches = (await Branch.findAll({
    where: { isActive: true },
    attributes: ['id', 'name', 'latitude', 'longitude'],
  })) as unknown as PreviewBranch[];

  const withCoords = branches.filter(
    (b) => b.latitude != null && b.longitude != null,
  );
  if (withCoords.length === 0) return EMPTY_PREVIEW;

  // Sucursal indicada (pedido ya asignado) o la más cercana por tiempo de viaje.
  // Si se pidió una sucursal concreta pero no está activa/disponible, no se
  // dibuja una ruta alternativa: se devuelve vacío para no inducir a error.
  if (branchId && !withCoords.some((b) => b.id === branchId)) {
    return EMPTY_PREVIEW;
  }
  const assigned = branchId
    ? withCoords.find((b) => b.id === branchId) ?? null
    : null;
  const branch = assigned ?? (await selectPreviewBranch(latitude, longitude, withCoords));
  if (!branch || branch.latitude == null || branch.longitude == null) {
    return EMPTY_PREVIEW;
  }

  // Intento principal: ruta directa sucursal -> dirección del usuario.
  // Si OSRM no encuentra ruta (p.ej. el pin cae fuera de la red vial), se
  // ajusta el destino a la vía más cercana (10-50 m) y se reintenta, sin
  // cambiar la sucursal seleccionada.
  let geometry;
  try {
    geometry = await getRouteGeometry(
      Number(branch.latitude),
      Number(branch.longitude),
      latitude,
      longitude,
    );
  } catch (primaryError) {
    const snapped = await getNearestRoad(latitude, longitude);
    if (!snapped) {
      logger.warn({ error: primaryError }, 'OSRM route geometry unavailable for route preview');
      return EMPTY_PREVIEW;
    }
    try {
      geometry = await getRouteGeometry(
        Number(branch.latitude),
        Number(branch.longitude),
        snapped.latitude,
        snapped.longitude,
      );
    } catch (secondaryError) {
      logger.warn({ error: secondaryError }, 'OSRM route geometry unavailable for route preview after snapping destination');
      return EMPTY_PREVIEW;
    }
  }

  const value: RoutePreview = {
    branch: { id: branch.id, name: branch.name },
    points: geometry.points,
    distanceMeters: geometry.distanceMeters,
    durationSeconds: geometry.durationSeconds,
  };
  setCached(key, value);
  return value;
};
