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
}

export function getOsrmConfig(): OsrmConfig {
  const timeoutRaw = Number.parseInt(process.env.OSRM_TIMEOUT_MS ?? '2000', 10);
  const topRaw = Number.parseInt(process.env.OSRM_TOP_CANDIDATES ?? '5', 10);
  return {
    baseUrl: (process.env.OSRM_BASE_URL || 'https://router.project-osrm.org').replace(/\/+$/, ''),
    profile: process.env.OSRM_PROFILE || 'driving',
    timeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw > 0 ? timeoutRaw : 2000,
    enabled: (process.env.OSRM_ENABLED ?? 'true').toLowerCase() !== 'false',
    topCandidates:
      Number.isFinite(topRaw) && topRaw >= 2 ? topRaw : 5,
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
  const cfg = config ?? getOsrmConfig();
  const candidates = branches.filter((b) => b.latitude != null && b.longitude != null);
  if (candidates.length === 0) return null;
  // Con 0-1 candidatas no vale la pena el roundtrip de red.
  if (candidates.length === 1) return candidates[0];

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
    if (best) return best;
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
    if (best) return best;
  }

  return null;
}
