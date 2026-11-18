import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import type {
  Map as LeafletMap,
  LatLngExpression,
} from "leaflet";
import type { LatLng } from "../../services/geocode";
import L from "leaflet";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useRoutePreview, type RoutePreview, type RoutePoint } from "../../services/routes";
import { Maximize2 } from "lucide-react";
import { fixLeafletIcons, branchIcon, branchIconActive, type MarkerIcon } from "./leafletIcons";
import MapExpandOverlay from "./MapExpandOverlay";
import { FOCUS_ZOOM, TILES_ATTRIBUTION, TILES_URL } from "./mapTiles";

fixLeafletIcons();

// Centro por defecto: CABA (Obelisco) hasta tener ubicación real.
export const DEFAULT_CENTER: LatLng = { latitude: -34.6037, longitude: -58.3816 };
export const DEFAULT_ZOOM = 13;

/** Datos mínimos de una sucursal para poder dibujarla en el mapa. */
export interface MapBranch {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  /** Sucursales inactivas/deshabilitadas no se dibujan por defecto. */
  isActive?: boolean;
}

interface DeliveryMapPickerProps {
  value?: LatLng | null;
  onChange?: (coords: LatLng) => void;
  branches?: MapBranch[];
  height?: number;
  readOnly?: boolean;
  /** Cambiarlo fuerza un flyTo hacia `value` (selección desde texto/guardadas). */
  focusKey?: number | string;
  /** Pide la ruta de reparto y la dibuja como polyline sobre el mapa. */
  showRoute?: boolean;
  /** Sucursal de la que sale la ruta (seguimiento). Si no, la más cercana. */
  routeBranchId?: string | null;
  /** Permite abrir el mapa en pantalla completa / panel grande. */
  allowExpand?: boolean;
  /** Icono del marcador arrastrable (por defecto, el de Leaflet). */
  valueIcon?: MarkerIcon;
  /** Si es true, también dibuja sucursales inactivas/deshabilitadas. Por defecto false (cliente). */
  showInactiveBranches?: boolean;
  /** Id de la sucursal cuyo pin se resalta (como en el mapa de edición admin). */
  highlightedBranchId?: string | null;
}

const ROUTE_COLOR = "var(--color-cyan)";

/** Polyline de la ruta. Sin puntos suficientes no dibuja nada. */
function RouteLayer({ points }: { points: RoutePoint[] }) {
  const map = useMap();
  const positions = useMemo(
    () => points.map((p) => [p.latitude, p.longitude] as [number, number]),
    [points],
  );

  useEffect(() => {
    if (positions.length < 2) return;
    // Encuadra el recorrido completo (sucursal -> entrega) sin alejarse más
    // que el zoom de foco cuando la ruta es muy corta.
    map.fitBounds(positions, { padding: [30, 30], maxZoom: FOCUS_ZOOM });
  }, [map, positions]);

  if (positions.length < 2) return null;
  return (
    <Polyline
      positions={positions}
      pathOptions={{ color: ROUTE_COLOR, weight: 4, opacity: 0.9 }}
    />
  );
}

function BranchBoundsHandler({
  branches,
  enabled,
  showInactiveBranches,
}: {
  branches: MapBranch[];
  enabled: boolean;
  showInactiveBranches: boolean;
}) {
  const map = useMap();
  useEffect(() => {
    if (!enabled) return;
    const coords = branches.filter(
      (b) =>
        b.latitude != null &&
        b.longitude != null &&
        (showInactiveBranches || b.isActive !== false),
    );
    if (coords.length === 0) return;
    const bounds = L.latLngBounds(
      coords.map((b) => [Number(b.latitude), Number(b.longitude)] as [number, number]),
    );
    map.fitBounds(bounds, { padding: [30, 30] });
  }, [map, branches, enabled, showInactiveBranches]);
  return null;
}

function FocusHandler({ target, focusKey }: { target: LatLng | null; focusKey?: number | string }) {
  const map = useMap();
  const first = useRef(true);
  const lastKey = useRef(focusKey);

  useEffect(() => {
    // Invalida el tamaño tras el montaje lazy para evitar tiles grises.
    const t = setTimeout(() => map.invalidateSize(), 200);
    return () => clearTimeout(t);
  }, [map]);

  useEffect(() => {
    if (!target) return;
    const keyChanged = focusKey !== undefined && focusKey !== lastKey.current;
    lastKey.current = focusKey;
    // Primer valor o foco explícito: volar hacia la dirección elegida.
    if (first.current || keyChanged) {
      first.current = false;
      map.flyTo([target.latitude, target.longitude], FOCUS_ZOOM, { duration: 0.8 });
    }
  }, [map, target?.latitude, target?.longitude, focusKey]);

  return null;
}

function ClickHandler({
  onPick,
  disabled,
}: {
  onPick: (coords: LatLng) => void;
  disabled?: boolean;
}) {
  useMapEvents({
    click(event) {
      if (disabled) return;
      onPick({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

interface MapSurfaceProps {
  value?: LatLng | null;
  onChange?: (coords: LatLng) => void;
  branches?: MapBranch[];
  height: number | string;
  readOnly?: boolean;
  focusKey?: number | string;
  showRoute?: boolean;
  routePreview?: RoutePreview | null;
  mapRef?: MutableRefObject<LeafletMap | null>;
  valueIcon?: MarkerIcon;
  testId?: string;
  showInactiveBranches?: boolean;
  highlightedBranchId?: string | null;
}

/**
 * Superficie del mapa. Se renderiza dos veces cuando el mapa se amplía
 * (mini + panel grande)sharing estado controlado por el padre.
 */
function MapSurface({
  value,
  onChange,
  branches = [],
  height,
  readOnly = false,
  focusKey,
  showRoute = false,
  routePreview,
  mapRef,
  valueIcon,
  testId,
  showInactiveBranches = false,
  highlightedBranchId = null,
}: MapSurfaceProps) {
  const center: LatLngExpression = value
    ? [value.latitude, value.longitude]
    : [DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude];

  return (
    <div
      className="relative z-0 overflow-hidden rounded-2xl border border-white/10"
      style={{ height, width: "100%" }}
      data-testid={testId}
    >
      <MapContainer
        center={center}
        zoom={value ? FOCUS_ZOOM : DEFAULT_ZOOM}
        style={{ height: "100%", width: "100%" }}
        ref={mapRef}
      >
        <TileLayer attribution={TILES_ATTRIBUTION} url={TILES_URL} />
        <BranchBoundsHandler
          branches={branches}
          enabled={!value}
          showInactiveBranches={showInactiveBranches}
        />
        <FocusHandler target={value ?? null} focusKey={focusKey} />
        {showRoute && routePreview?.points?.length ? (
          <RouteLayer points={routePreview.points} />
        ) : null}
        <ClickHandler
          disabled={readOnly}
          onPick={(coords) => onChange?.(coords)}
        />
        {branches
          .filter(
            (b) =>
              b.latitude != null &&
              b.longitude != null &&
              (showInactiveBranches || b.isActive !== false),
          )
          .map((b) => (
            <Marker
              key={b.id}
              position={[Number(b.latitude), Number(b.longitude)]}
              icon={b.id === highlightedBranchId ? branchIconActive : branchIcon}
              interactive={false}
            >
              <Tooltip>{b.name}</Tooltip>
            </Marker>
          ))}
        {value && (
          <Marker
            position={[value.latitude, value.longitude]}
            // Sólo se pasa el icono si hay uno: si llega `undefined`, Leaflet
            // pisa su Icon.Default y el marker explota al agregarse al mapa.
            {...(valueIcon ? { icon: valueIcon } : {})}
            draggable={!readOnly}
            eventHandlers={{
              dragend: (e) => {
                if (readOnly) return;
                const marker = e.target;
                const pos = marker.getLatLng();
                onChange?.({ latitude: pos.lat, longitude: pos.lng });
              },
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}

export default function DeliveryMapPicker({
  value,
  onChange,
  branches = [],
  height = 280,
  readOnly = false,
  focusKey,
  showRoute = false,
  routeBranchId = null,
  allowExpand = true,
  valueIcon,
  showInactiveBranches = false,
  highlightedBranchId = null,
}: DeliveryMapPickerProps) {
  const [locateError, setLocateError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const smallMapRef = useRef<LeafletMap | null>(null);
  const largeMapRef = useRef<LeafletMap | null>(null);

  // La ruta se pide con delay para no pegarle un request a OSRM en cada
  // movimiento del pin.
  const routeTarget = useDebouncedValue(value, 600);
  const { data: routePreview } = useRoutePreview(
    showRoute ? routeTarget?.latitude : null,
    showRoute ? routeTarget?.longitude : null,
    showRoute ? routeBranchId : null,
  );

  const handleLocate = () => {
    if (!navigator.geolocation || readOnly) return;
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        const target = expanded ? largeMapRef.current : smallMapRef.current;
        target?.flyTo([coords.latitude, coords.longitude], FOCUS_ZOOM, { duration: 0.8 });
        onChange?.(coords);
      },
      () => {
        setLocating(false);
        setLocateError("No pudimos obtener tu ubicación.");
      },
      { timeout: 8000 },
    );
  };

  const locateRow = !readOnly && (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="min-w-0 text-xs text-cream/50">
        Tocá el mapa o arrastrá el pin para marcar tu entrega.
      </p>
      <button
        type="button"
        onClick={handleLocate}
        disabled={locating}
        className="shrink-0 text-xs font-bold text-cream/80 underline hover:text-white disabled:opacity-50"
      >
        {locating ? "Ubicando..." : "Usar mi ubicación"}
      </button>
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <div className="relative min-w-0">
        <MapSurface
          value={value}
          onChange={onChange}
          branches={branches}
          height={height}
          readOnly={readOnly}
          focusKey={focusKey}
          showRoute={showRoute}
          routePreview={routePreview}
          mapRef={smallMapRef}
          valueIcon={valueIcon}
          testId="delivery-map"
          showInactiveBranches={showInactiveBranches}
          highlightedBranchId={highlightedBranchId}
        />
        {allowExpand && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Ampliar el mapa"
            title="Ampliar el mapa"
            className="absolute right-2 top-2 z-[1001] grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-ink/80 text-cream transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      {locateRow}
      {locateError && <p className="text-xs text-red-400">{locateError}</p>}

      {expanded && (
        <MapExpandOverlay onClose={() => setExpanded(false)}>
          <div className="flex h-full flex-col gap-2 p-3">
            <div className="relative min-h-0 flex-1">
              <MapSurface
                value={value}
                onChange={onChange}
                branches={branches}
                height="100%"
                readOnly={readOnly}
                focusKey={focusKey}
                showRoute={showRoute}
                routePreview={routePreview}
                mapRef={largeMapRef}
                valueIcon={valueIcon}
                testId="delivery-map-expanded"
                showInactiveBranches={showInactiveBranches}
                highlightedBranchId={highlightedBranchId}
              />
            </div>
            {locateRow}
          </div>
        </MapExpandOverlay>
      )}
    </div>
  );
}
