import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { Branch, sequelize } from '../models/index';
import { getRouteGeometry, type OsrmConfig } from '../utils/osrm';
import { getRoutePreview } from '../services/route.service';

const baseConfig: OsrmConfig = {
  baseUrl: 'https://router.project-osrm.org',
  profile: 'driving',
  timeoutMs: 2000,
  enabled: true,
  topCandidates: 5,
  haversineFallbackEnabled: true,
  fallbackSpeedKmh: 30,
};

// El body de un Response se puede leer una sola vez: cada llamada necesita
// su propia instancia.
const geometryResponse = () =>
  new Response(
    JSON.stringify({
      code: 'Ok',
      routes: [
        {
          distance: 4210.5,
          duration: 612,
          geometry: {
            type: 'LineString',
            coordinates: [
              [-58.38, -34.6],
              [-58.39, -34.61],
            ],
          },
        },
      ],
    }),
    { status: 200 },
  );

const tableResponse = () =>
  new Response(
    JSON.stringify({
      code: 'Ok',
      durations: [[0, 612]],
      distances: [[0, 4210.5]],
    }),
    { status: 200 },
  );

describe('getRouteGeometry', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('invierte lng,lat de OSRM a latitude/longitude', async () => {
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(geometryResponse()));
    const geometry = await getRouteGeometry(-34.6, -58.38, -34.61, -58.39, fetchFn, baseConfig);

    expect(geometry.points).toEqual([
      { latitude: -34.6, longitude: -58.38 },
      { latitude: -34.61, longitude: -58.39 },
    ]);
    expect(geometry.distanceMeters).toBe(4210.5);
    expect(geometry.durationSeconds).toBe(612);
  });

  it('pide overview=full con geometría geojson', async () => {
    const fetchFn = vi.fn().mockImplementation(() => Promise.resolve(geometryResponse()));
    await getRouteGeometry(-34.6, -58.38, -34.61, -58.39, fetchFn, baseConfig);

    const url = fetchFn.mock.calls[0][0] as string;
    expect(url).toContain('overview=full');
    expect(url).toContain('geometries=geojson');
    // OSRM espera lng,lat en ese orden.
    expect(url).toContain('-58.38,-34.6;-58.39,-34.61');
  });

  it('lanza si OSRM devuelve un código distinto de Ok', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ code: 'NoRoute' }), { status: 200 }));
    await expect(
      getRouteGeometry(-34.6, -58.38, -34.61, -58.39, fetchFn, baseConfig),
    ).rejects.toThrow(/NoRoute/);
  });
});

describe('getRoutePreview', () => {
  beforeAll(async () => {
    await sequelize.sync({ force: true });
    await Branch.create({
      name: 'Sucursal Ruta Test',
      street: 'Av. Corrientes',
      number: '1000',
      city: 'CABA',
      phone: '1140000000',
      imageUrl: 'http://test.com/sucursal.png',
      latitude: -34.6,
      longitude: -58.38,
      isActive: true,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('devuelve la polyline de la ruta desde la sucursal más cercana', async () => {
    const fetchStub = vi.fn(async (url: string) => {
      if (url.includes('/table/')) return tableResponse();
      return geometryResponse();
    });
    vi.stubGlobal('fetch', fetchStub);

    const preview = await getRoutePreview(-34.61, -58.39);

    expect(preview.points).toEqual([
      { latitude: -34.6, longitude: -58.38 },
      { latitude: -34.61, longitude: -58.39 },
    ]);
    expect(preview.branch?.name).toBe('Sucursal Ruta Test');
    expect(preview.durationSeconds).toBe(612);
  });

  it('devuelve puntos vacíos si OSRM falla, sin inventar una línea recta', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new Error('network down')),
    );

    const preview = await getRoutePreview(-34.7, -58.5);

    expect(preview.points).toEqual([]);
  });

  it('cachea el resultado para no pegarle a OSRM en cada consulta', async () => {
    const fetchStub = vi.fn(async (url: string) => {
      if (url.includes('/table/')) return tableResponse();
      return geometryResponse();
    });
    vi.stubGlobal('fetch', fetchStub);

    await getRoutePreview(-34.62, -58.41);
    const callsAfterFirst = fetchStub.mock.calls.length;
    await getRoutePreview(-34.62, -58.41);

    expect(fetchStub.mock.calls.length).toBe(callsAfterFirst);
  });

  it('traza la ruta desde la sucursal indicada, no desde la más cercana', async () => {
    const other = await Branch.create({
      name: 'Sucursal Lejana',
      street: 'Av. Otra',
      number: '2000',
      city: 'CABA',
      phone: '1140000000',
      imageUrl: 'http://test.com/otra.png',
      latitude: -34.65,
      longitude: -58.45,
      isActive: true,
    });

    const fetchStub = vi.fn(async (url: string) => {
      if (url.includes('/table/')) return tableResponse();
      return geometryResponse();
    });
    vi.stubGlobal('fetch', fetchStub);

    const preview = await getRoutePreview(-34.61, -58.39, other.id);

    expect(preview.branch?.id).toBe(other.id);
    // La ruta se pide a OSRM desde la sucursal indicada (lng,lat).
    const routeCall = fetchStub.mock.calls
      .map((call) => String(call[0]))
      .find((url) => url.includes('/route/v1/'));
    expect(routeCall).toBeDefined();
    expect(routeCall).toContain('-58.45,-34.65');
    expect(routeCall).toContain('-58.39,-34.61');
  });
});
