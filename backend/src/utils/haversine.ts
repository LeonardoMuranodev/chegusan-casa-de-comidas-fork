const R = 6371; // Radio terrestre en km

// Convierte grados a radianes
function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

// Calcula distancia en km entre dos puntos lat/lng (fórmula de Haversine).
// Usado en order.service para asignar la sucursal más cercana al cliente.
export function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Recorre sucursales con coords y devuelve la de menor distancia al cliente.
// Ignora branches sin latitude/longitude.
export function findNearestBranch<T extends { latitude: number | null; longitude: number | null }>(
  clientLat: number,
  clientLon: number,
  branches: T[],
): T | null {
  let nearest: T | null = null;
  let minDist = Infinity;
  for (const b of branches) {
    if (b.latitude == null || b.longitude == null) continue;
    const d = haversine(clientLat, clientLon, Number(b.latitude), Number(b.longitude));
    if (d < minDist) {
      minDist = d;
      nearest = b;
    }
  }
  return nearest;
}
