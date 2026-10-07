import { haversine } from './haversine';
import { getOsrmConfig } from './osrm';

// Cocina en paralelo: el pedido sale cuando termina el item más lento.
export function maxPrepMinutes(prepTimes: (number | null | undefined)[]): number {
  const valid = prepTimes.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return 10;
  return Math.max(...valid);
}

// Viaje estimado por distancia lineal y velocidad configurable.
export function haversineTripMinutes(
  clientLat: number,
  clientLon: number,
  branchLat: number,
  branchLon: number,
  speedKmh?: number,
): number {
  const speed =
    speedKmh ?? getOsrmConfig().fallbackSpeedKmh;
  const km = haversine(clientLat, clientLon, Number(branchLat), Number(branchLon));
  return Math.max(1, Math.ceil((km / speed) * 60));
}

export function secondsToMinutes(seconds: number): number {
  return Math.max(1, Math.ceil(seconds / 60));
}

export function buildEstimatedDeliveryAt(base: Date, prepMin: number, tripMin: number | null): Date {
  const trip = tripMin ?? 0;
  return new Date(base.getTime() + (prepMin + trip) * 60_000);
}
