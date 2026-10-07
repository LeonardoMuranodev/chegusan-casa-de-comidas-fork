import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  buildTableUrl,
  findNearestBranchByRoute,
  getOsrmConfig,
  type OsrmConfig,
} from '../utils/osrm';

const baseConfig: OsrmConfig = {
  baseUrl: 'https://router.project-osrm.org',
  profile: 'driving',
  timeoutMs: 2000,
  enabled: true,
  topCandidates: 5,
  haversineFallbackEnabled: true,
  fallbackSpeedKmh: 30,
};

const branches = [
  { id: 'a', latitude: -34.6, longitude: -58.4 },
  { id: 'b', latitude: -34.61, longitude: -58.41 },
];

const tableOk = (durations: (number | null)[]) =>
  new Response(JSON.stringify({ code: 'Ok', durations: [durations], distances: [durations] }), {
    status: 200,
  });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getOsrmConfig', () => {
  it('usa defaults del servidor público de demo', () => {
    vi.stubEnv('OSRM_BASE_URL', '');
    const cfg = getOsrmConfig();
    expect(cfg.baseUrl).toBe('https://router.project-osrm.org');
    expect(cfg.profile).toBe('driving');
    expect(cfg.enabled).toBe(true);
  });

  it('respeta OSRM_ENABLED=false y self-hosted', () => {
    vi.stubEnv('OSRM_ENABLED', 'false');
    vi.stubEnv('OSRM_BASE_URL', 'http://osrm:5000/');
    const cfg = getOsrmConfig();
    expect(cfg.enabled).toBe(false);
    // sin trailing slash para reuso en compose
    expect(cfg.baseUrl).toBe('http://osrm:5000');
  });
});

describe('buildTableUrl', () => {
  it('ordena coordenadas como lng,lat con sources=0', () => {
    const url = buildTableUrl(-34.6, -58.38, branches, baseConfig);
    expect(url).toBe(
      'https://router.project-osrm.org/table/v1/driving/-58.38,-34.6;-58.4,-34.6;-58.41,-34.61?sources=0&annotations=duration,distance',
    );
  });
});

describe('findNearestBranchByRoute', () => {
  it('elige por duración OSRM aunque no sea la más cercana en línea recta', async () => {
    // durations[0] = cliente->cliente, luego rama a, rama b.
    // b gana por ruta aunque esté más lejos en haversine.
    const fetchFn = vi.fn().mockResolvedValue(tableOk([0, 900, 300]));
    const nearest = await findNearestBranchByRoute(-34.6, -58.38, branches, fetchFn, baseConfig);
    expect(nearest?.id).toBe('b');
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('devuelve null si ninguna es ruteable para que el caller use Haversine', async () => {
    const fetchFn = vi.fn().mockResolvedValue(tableOk([0, null, null]));
    const nearest = await findNearestBranchByRoute(-34.6, -58.38, branches, fetchFn, baseConfig);
    expect(nearest).toBeNull();
  });

  it('no llama a la red con 0-1 candidatas', async () => {
    const fetchFn = vi.fn();
    expect(await findNearestBranchByRoute(0, 0, [], fetchFn, baseConfig)).toBeNull();
    expect(
      await findNearestBranchByRoute(0, 0, [branches[0]], fetchFn, baseConfig),
    ).toEqual(branches[0]);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('lanza error ante falla de red o código no-Ok para forzar fallback', async () => {
    const netFail = vi.fn().mockRejectedValue(new Error('timeout'));
    await expect(findNearestBranchByRoute(0, 0, branches, netFail, baseConfig)).rejects.toThrow();

    const badCode = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ code: 'NoTable' }), { status: 200 }));
    await expect(findNearestBranchByRoute(0, 0, branches, badCode, baseConfig)).rejects.toThrow(
      /NoTable/,
    );

    const http500 = vi.fn().mockResolvedValue(new Response('err', { status: 500 }));
    await expect(findNearestBranchByRoute(0, 0, branches, http500, baseConfig)).rejects.toThrow(
      /500/,
    );
  });
});
