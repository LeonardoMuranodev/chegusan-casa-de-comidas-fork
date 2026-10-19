import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { Branch } from "../../types/branch";
import type { LatLng } from "../../services/geocode";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useRoutePreview, type RoutePoint } from "../../services/routes";
import { fixLeafletIcons, branchIcon } from "./leafletIcons";
import { FOCUS_ZOOM, TILES_ATTRIBUTION, TILES_URL } from "./mapTiles";

fixLeafletIcons();

// Centro por defecto: CABA (Obelisco) hasta tener ubicación real.
export const DEFAULT_CENTER: LatLng = { latitude: -34.6037, longitude: -58.3816 };
export const DEFAULT_ZOOM = 13;

interface DeliveryMapPickerProps {
  value?: LatLng | null;
  onChange?: (coords: LatLng) => void;
  branches?: Branch[];
  height?: number;
  readOnly?: boolean;
  /** Cambiarlo fuerza un flyTo hacia `value` (selección desde texto/guardadas). */
  focusKey?: number | string;
  /** Pide la ruta de reparto y la dibuja como polyline sobre el mapa. */
  showRoute?: boolean;
}

const ROUTE_COLOR = "#00e5cc";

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

export default function DeliveryMapPicker({
  value,
  onChange,
  branches = [],
  height = 280,
  readOnly = false,
  focusKey,
  showRoute = false,
}: DeliveryMapPickerProps) {
  const [locateError, setLocateError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const mapRef = useRef<L.Map | null>(null);

  // La ruta se pide con delay para no pegarle un request a OSRM en cada
  // movimiento del pin.
  const routeTarget = useDebouncedValue(value, 600);
  const { data: routePreview } = useRoutePreview(
    showRoute ? routeTarget?.latitude : null,
    showRoute ? routeTarget?.longitude : null,
  );

  const center: LatLngExpression = value
    ? [value.latitude, value.longitude]
    : [DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude];

  const handleLocate = () => {
    if (!navigator.geolocation || readOnly) return;
    setLocating(true);
    setLocateError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        mapRef.current?.flyTo([coords.latitude, coords.longitude], FOCUS_ZOOM, { duration: 0.8 });
        onChange?.(coords);
      },
      () => {
        setLocating(false);
        setLocateError("No pudimos obtener tu ubicación.");
      },
      { timeout: 8000 },
    );
  };

  return (
    <div className="grid gap-2">
      <div
        className="relative z-0 overflow-hidden rounded-2xl border border-white/10"
        style={{ height }}
        data-testid="delivery-map"
      >
        <MapContainer
          center={center}
          zoom={value ? FOCUS_ZOOM : DEFAULT_ZOOM}
          style={{ height: "100%", width: "100%" }}
          ref={mapRef}
        >
          <TileLayer attribution={TILES_ATTRIBUTION} url={TILES_URL} />
          <FocusHandler target={value ?? null} focusKey={focusKey} />
          {showRoute && routePreview?.points?.length ? (
            <RouteLayer points={routePreview.points} />
          ) : null}
          <ClickHandler
            disabled={readOnly}
            onPick={(coords) => onChange?.(coords)}
          />
          {branches
            .filter((b) => b.latitude != null && b.longitude != null)
            .map((b) => (
              <Marker
                key={b.id}
                position={[Number(b.latitude), Number(b.longitude)]}
                icon={branchIcon}
                interactive={false}
              >
                <Tooltip>{b.name}</Tooltip>
              </Marker>
            ))}
          {value && (
            <Marker
              position={[value.latitude, value.longitude]}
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
      {!readOnly && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-cream/50">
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
      )}
      {locateError && <p className="text-xs text-red-400">{locateError}</p>}
    </div>
  );
}
