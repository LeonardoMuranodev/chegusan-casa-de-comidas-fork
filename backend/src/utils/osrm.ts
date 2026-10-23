import { logger } from './logger';

// Config centralizada para no hardcodear el servidor OSRM.
// Con el servidor público de demo no se toca infra; para self-hosted
// alcanza con cambiar OSRM_BASE_URL (p.ej. http://osrm:5000).
export interface OsrmConfig {
  baseUrl: string;
  profile: string;
  timeoutMs: number;
  enabled: boolean;
  topCandidates: number;
  haversineFallbackEnabled: boolean;
  fallbackSpeedKmh: number;
}

export function getOsrmConfig(): OsrmConfig {
  const timeoutRaw = Number.parseInt(process.env.OSRM_TIMEOUT_MS ?? '2000', 10);
  const topRaw = Number.parseInt(process.env.OSRM_TOP_CANDIDATES ?? '5', 10);
  const speedRaw = Number.parseFloat(process.env.OSRM_FALLBACK_SPEED_KMH ?? '30');
  return {
    baseUrl: (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, ''),
    profile: process.env.OSRM_PROFILE || 'driving',
    timeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 2000,
    enabled: (process.env.OSRM_ENABLED ?? 'true').toLowerCase() !== 'false',
    topCandidates:
      Number.isFinite(topRaw) && topRaw >= 2 ? topRaw : 5,
    haversineFallbackEnabled:
      (process.env.OSRM_HAVERSINE_FALLBACK ?? 'true').toLowerCase() !== 'false',
    fallbackSpeedKmh:
      Number.isFinite(speedRaw) && speedRaw > 0 ? speedRaw : 30,
  };
}

interface TableResponse {
  code: string;
  durations?: (number | null)[][];
  distances?: (number | null)[][];
}

// Construye la URL del servicio table: 1 origen (cliente) x N destinos.
// OSRM espera coordenadas como lng,lat (no lat,lng).
export function buildTableUrl(
  clientLat: number,
  clientLon: number,
  branches: { latitude: number | null; longitude: number | null }[],
  config?: OsrmConfig,
): string {
  const cfg = config ?? getOsrmConfig();
  const coords = [
    `${clientLon},${clientLat}`,
    ...branches.map((b) => `${Number(b.longitude)},${Number(b.latitude)}`),
  ].join(';');
  return `${cfg.baseUrl}/table/v1/${cfg.profile}/${coords}?sources=0&annotations=duration,distance`;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

interface RouteGeometryResponse {
  code: string;
  routes?: {
    distance?: number;
    duration?: number;
    geometry?: { type?: string; coordinates?: [number, number][] };
  }[];
}

export interface RouteGeometry {
  /** Puntos en orden {latitude, longitude} (OSRM devuelve lng,lat: se invierte acá). */
  points: { latitude: number; longitude: number }[];
  distanceMeters: number | null;
  durationSeconds: number | null;
}

// Geometría de la ruta (polyline) entre dos puntos, en formato GeoJSON.
// A diferencia de getRouteDurationSeconds (que usa overview=false y no trae
// geometría), esta pide overview=full para poder dibujar el recorrido.
export async function getRouteGeometry(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
  fetchFn: FetchFn = fetch,
  config?: OsrmConfig,
): Promise<RouteGeometry> {
  const cfg = config ?? getOsrmConfig();
  // OSRM espera coordenadas como lng,lat (no lat,lng).
  const url =
    `${cfg.baseUrl}/route/v1/${cfg.profile}/` +
    `${fromLon},${fromLat};${toLon},${toLat}?overview=full&geometries=geojson`;
  let res: Response;
  try {
    res = await fetchFn(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
  } catch (error) {
    logger.warn({ error }, 'OSRM route geometry request failed');
    throw error;
  }
  if (!res.ok) {
    throw new Error(`OSRM route request failed with status ${res.status}`);
  }
  const data = (await res.json()) as RouteGeometryResponse;
  if (data.code !== 'Ok') {
    throw new Error(`OSRM route returned code ${data.code}`);
  }
  const route = data.routes?.[0];
  const coordinates = route?.geometry?.coordinates ?? [];
  const points = coordinates
    .filter((c) => Array.isArray(c) && c.length >= 2)
    .map(([lon, lat]) => ({ latitude: Number(lat), longitude: Number(lon) }));
  return {
    points,
    distanceMeters: typeof route?.distance === 'number' ? route.distance : null,
    durationSeconds: typeof route?.duration === 'number' ? route.duration : null,
  };
}

// Duración OSRM en segundos para un par cliente -> sucursal (route/v1).
// Retorna null si no hay ruta. Lanza error ante fallas de red/protocolo.
export async function getRouteDurationSeconds(
  clientLat: number,
  clientLon: number,
  branchLat: number,
  branchLon: number,
  fetchFn: FetchFn = fetch,
  config?: OsrmConfig,
): Promise<number | null> {
  const cfg = config ?? getOsrmConfig();
  const url =
    `${cfg.baseUrl}/route/v1/${cfg.profile}/` +
    `${clientLon},${clientLat};${branchLon},${branchLat}?overview=false`;
  let res: Response;
  try {
    res = await fetchFn(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
  } catch (error) {
    logger.warn({ error }, 'OSRM request failed');
    throw error;
  }
  if (!res.ok) {
    throw new Error(`OSRM route request failed with status ${res.status}`);
  }
  const data = (await res.json()) as { code: string; routes?: { duration?: number | null }[] };
  if (data.code !== 'Ok') {
    throw new Error(`OSRM route returned code ${data.code}`);
  }
  const duration = data.routes?.[0]?.duration;
  return typeof duration === 'number' && Number.isFinite(duration) ? duration : null;
}

// Ajusta un punto (lat,lon) al punto más cercano de la red vial OSRM
// (snap a la calle) dentro de un radio razonable. Devuelve null si OSRM
// no encuentra una vía cercana o falla. Útil para no inventar líneas rectas
// cuando el destino original cae fuera de la red ruteable.
export async function getNearestRoad(
  latitude: number,
  longitude: number,
  fetchFn: FetchFn = fetch,
  config?: OsrmConfig,
): Promise<{ latitude: number; longitude: number } | null> {
  const cfg = config ?? getOsrmConfig();
  const url = `${cfg.baseUrl}/nearest/v1/${cfg.profile}/${longitude},${latitude}?number=1`;
  let res: Response;
  try {
    res = await fetchFn(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
  } catch (error) {
    logger.warn({ error }, 'OSRM nearest request failed');
    return null;
  }
  if (!res.ok) return null;
  let data: {
    code?: string;
    waypoints?: { location?: [number, number]; distance?: number }[];
  };
  try {
    data = (await res.json()) as typeof data;
  } catch {
    return null;
  }
  if (data.code !== 'Ok') return null;
  const waypoint = data.waypoints?.[0];
  const location = waypoint?.location;
  if (!Array.isArray(location) || location.length < 2) return null;
  // Limitar el ajuste a ~50 m para no alejar el destino del pin del usuario.
  if (typeof waypoint?.distance === 'number' && waypoint.distance > 50) return null;
  const [lon, lat] = location;
  const latitudeNum = Number(lat);
  const longitudeNum = Number(lon);
  if (!Number.isFinite(latitudeNum) || !Number.isFinite(longitudeNum)) return null;
  return { latitude: latitudeNum, longitude: longitudeNum };
}

// Devuelve la sucursal con menor duración de viaje según OSRM.
// Retorna null si ninguna es ruteable (para que el caller aplique fallback
// a Haversine). Lanza error ante fallas de red/protocolo para diferenciar
// "sin ruta" de "servicio caído".
export async function findNearestBranchByRoute<
  T extends { latitude: number | null; longitude: number | null },
>(
  clientLat: number,
  clientLon: number,
  branches: T[],
  fetchFn: FetchFn = fetch,
  config?: OsrmConfig,
): Promise<T | null> {
  const found = await findNearestBranchWithDuration(clientLat, clientLon, branches, fetchFn, config);
  return found?.branch ?? null;
}

// Variante que además devuelve la duración OSRM en segundos del ganador.
// Necesaria para estimar el tiempo de entrega (prep + viaje) sin una
// segunda llamada a la red.
export async function findNearestBranchWithDuration<
  T extends { latitude: number | null; longitude: number | null },
>(
  clientLat: number,
  clientLon: number,
  branches: T[],
  fetchFn: FetchFn = fetch,
  config?: OsrmConfig,
): Promise<{ branch: T; durationSeconds: number | null } | null> {
  const cfg = config ?? getOsrmConfig();
  const candidates = branches.filter((b) => b.latitude != null && b.longitude != null);
  if (candidates.length === 0) return null;
  // Con 0-1 candidatas no vale la pena el roundtrip de red.
  if (candidates.length === 1) return { branch: candidates[0], durationSeconds: null };

  const url = buildTableUrl(clientLat, clientLon, candidates, cfg);
  let res: Response;
  try {
    res = await fetchFn(url, { signal: AbortSignal.timeout(cfg.timeoutMs) });
  } catch (error) {
    logger.warn({ error }, 'OSRM request failed');
    throw error;
  }
  if (!res.ok) {
    throw new Error(`OSRM table request failed with status ${res.status}`);
  }
  const data = (await res.json()) as TableResponse;
  if (data.code !== 'Ok') {
    throw new Error(`OSRM table returned code ${data.code}`);
  }

  const row = data.durations?.[0];
  if (row) {
    let best: T | null = null;
    let bestValue = Infinity;
    for (let i = 1; i < row.length; i += 1) {
      const value = row[i];
      if (value == null) continue;
      if (value < bestValue) {
        bestValue = value;
        best = candidates[i - 1];
      }
    }
    if (best) return { branch: best, durationSeconds: bestValue };
  }

  // Sin duraciones válidas, intentar con distancias de ruta antes de rendirse.
  const distRow = data.distances?.[0];
  if (distRow) {
    let best: T | null = null;
    let bestValue = Infinity;
    for (let i = 1; i < distRow.length; i += 1) {
      const value = distRow[i];
      if (value == null) continue;
      if (value < bestValue) {
        bestValue = value;
        best = candidates[i - 1];
      }
    }
    // Con distancias no hay duración: el caller aplica fallback Haversine.
    if (best) return { branch: best, durationSeconds: null };
  }

  return null;
}
