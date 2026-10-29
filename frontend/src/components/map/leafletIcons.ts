import L from "leaflet";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import branchSvgRaw from "../../assets/branch-location-icon.svg?raw";

/** Iconos aceptados por un Marker de Leaflet. */
export type MarkerIcon = L.Icon | L.DivIcon;

// Vite no resuelve las imágenes por defecto de Leaflet: fijar URLs explícitas una vez.
export function fixLeafletIcons() {
  delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconRetinaUrl: markerIcon2x,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
  });
}

/** Color de marca para la sucursal en edición. */
export const BRANCH_ACTIVE_COLOR = "var(--color-brand)";
/** Color por defecto del pin de sucursal. */
export const BRANCH_COLOR = "var(--color-ink)";

const PIN_SIZE = 32;

// El SVG viene con width/height fijos en 800px: se reescalan para que el pin
// entre en el tamaño del icono. El fill del cuerpo del pin es currentColor,
// así el color lo define el wrapper del divIcon.
const branchSvgMarkup = branchSvgRaw
  .replace(/width="[^"]*"/, 'width="100%"')
  .replace(/height="[^"]*"/, 'height="100%"');

/**
 * Pin propio de sucursal, coloreable. Se usa un divIcon (HTML) en vez de un
 * Icon con URL para que el SVG inline herede el `color` del contenedor.
 */
export const createBranchIcon = (color: string) =>
  new L.DivIcon({
    html: `<span style="color:${color};display:block;width:${PIN_SIZE}px;height:${PIN_SIZE}px;line-height:0">${branchSvgMarkup}</span>`,
    className: "",
    iconSize: [PIN_SIZE, PIN_SIZE],
    iconAnchor: [PIN_SIZE / 2, PIN_SIZE],
    popupAnchor: [0, -PIN_SIZE],
  });

/** Pin de sucursal (contexto). */
export const branchIcon = createBranchIcon(BRANCH_COLOR);
/** Pin de la sucursal que se está editando/posicionando. */
export const branchIconActive = createBranchIcon(BRANCH_ACTIVE_COLOR);
