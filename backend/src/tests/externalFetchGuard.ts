type Coordinates = { latitude: number; longitude: number };

const DEFAULT_COORDS: Coordinates = { latitude: -34.6037, longitude: -58.3816 };

const ADDRESS_COORDS: { pattern: RegExp; coords: Coordinates }[] = [
  { pattern: /corrientes\s+1050/i, coords: { latitude: -34.6037, longitude: -58.3816 } },
  { pattern: /corrientes\s+1300/i, coords: { latitude: -34.6037, longitude: -58.3816 } },
  { pattern: /santa fe\s+3100/i, coords: { latitude: -34.5886, longitude: -58.4105 } },
  { pattern: /santa fe\s+2000/i, coords: { latitude: -34.5955, longitude: -58.3946 } },
];

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const toRadians = (value: number): number => (value * Math.PI) / 180;

const haversineMeters = (from: Coordinates, to: Coordinates): number => {
  const earthRadius = 6_371_000;
  const deltaLat = toRadians(to.latitude - from.latitude);
  const deltaLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(deltaLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const parseCoordinates = (value: string): Coordinates | null => {
  const [lon, lat] = value.split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { latitude: lat, longitude: lon };
};

const coordsForAddress = (address: string): Coordinates => {
  const normalized = address.trim().toLowerCase();
  return ADDRESS_COORDS.find(({ pattern }) => pattern.test(normalized))?.coords ?? DEFAULT_COORDS;
};

const getUrl = (input: RequestInfo | URL): URL =>
  new URL(typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url);

const handleNominatim = (url: URL): Response => {
  if (url.pathname.endsWith('/search')) {
    const query = url.searchParams.get('q') ?? '';
    const coords = coordsForAddress(query);
    return json([
      {
        lat: String(coords.latitude),
        lon: String(coords.longitude),
        display_name: query,
      },
    ]);
  }

  const latitude = Number(url.searchParams.get('lat'));
  const longitude = Number(url.searchParams.get('lon'));
  return json({
    lat: String(latitude),
    lon: String(longitude),
    display_name: 'Dirección de prueba',
    address: {
      road: 'Av. Corrientes',
      house_number: '1300',
      city: 'CABA',
      state: 'Ciudad Autónoma de Buenos Aires',
      country: 'Argentina',
    },
  });
};

const parseOsrmPoints = (url: URL): Coordinates[] => {
  const raw = decodeURIComponent(url.pathname.split('/').pop() ?? '');
  return raw
    .split(';')
    .map(parseCoordinates)
    .filter((point): point is Coordinates => point !== null);
};

const handleOsrm = (url: URL): Response => {
  const points = parseOsrmPoints(url);

  if (url.pathname.includes('/table/v1/')) {
    if (points.length === 0) return json({ code: 'Ok', durations: [], distances: [] });
    const origin = points[0];
    const distances = points.map((point) => haversineMeters(origin, point));
    const durations = distances.map((distance) => distance / (30_000 / 3_600));
    return json({ code: 'Ok', durations: [durations], distances: [distances] });
  }

  if (url.pathname.includes('/route/v1/')) {
    const from = points[0] ?? DEFAULT_COORDS;
    const to = points[1] ?? DEFAULT_COORDS;
    const distance = haversineMeters(from, to);
    return json({
      code: 'Ok',
      routes: [
        {
          distance,
          duration: distance / (30_000 / 3_600),
          geometry: {
            type: 'LineString',
            coordinates: [
              [from.longitude, from.latitude],
              [to.longitude, to.latitude],
            ],
          },
        },
      ],
    });
  }

  const point = points[0] ?? DEFAULT_COORDS;
  return json({
    code: 'Ok',
    waypoints: [{ location: [point.longitude, point.latitude], distance: 0 }],
  });
};

export const installExternalFetchGuard = (): (() => void) => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (input: RequestInfo | URL): Promise<Response> => {
    const url = getUrl(input);

    if (url.hostname === 'nominatim.openstreetmap.org') return handleNominatim(url);
    if (url.hostname === 'router.project-osrm.org') return handleOsrm(url);

    throw new Error(`Unexpected external fetch during tests: ${url.toString()}`);
  };

  return () => {
    globalThis.fetch = originalFetch;
  };
};
