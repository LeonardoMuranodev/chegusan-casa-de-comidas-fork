import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import branchIconUrl from "../../assets/branch-location-icon.svg?url";

// Vite no resuelve las imágenes por defecto de Leaflet: fijar URLs explícitas una vez.
export function fixLeafletIcons() {
  delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
  });
}

// Pin propio para sucursales. El pin de entrega sigue usando el default de Leaflet.
export const branchIcon = new L.Icon({
  iconUrl: branchIconUrl,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});
