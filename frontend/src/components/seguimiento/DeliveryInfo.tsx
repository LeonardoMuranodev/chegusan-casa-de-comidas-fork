import { Suspense, lazy, useMemo } from "react";
import { MapPin, Store, User } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../ui/Card";
import { formatBranchAddress } from "../../utils/format";

const DeliveryMapPicker = lazy(() => import("../map/DeliveryMapPicker"));

type Props = {
  deliveryAddress?: string | null;
  deliveryLatitude?: number | null;
  deliveryLongitude?: number | null;
  branch?: {
    id: string;
    name: string;
    street?: string | null;
    number?: string | null;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  } | null;
  userName?: string | null;
};

export default function DeliveryInfo({
  deliveryAddress,
  deliveryLatitude,
  deliveryLongitude,
  branch,
  userName,
}: Props) {
  const hasDelivery = Boolean(deliveryAddress?.trim());
  const hasBranch = Boolean(branch && formatBranchAddress(branch) !== "—");

  const deliveryCoords = useMemo(() => {
    if (deliveryLatitude == null || deliveryLongitude == null) return null;
    return {
      latitude: Number(deliveryLatitude),
      longitude: Number(deliveryLongitude),
    };
  }, [deliveryLatitude, deliveryLongitude]);

  const branchMarkers = useMemo(() => {
    if (!branch || branch.latitude == null || branch.longitude == null) return [];
    return [
      {
        id: branch.id,
        name: branch.name,
        latitude: Number(branch.latitude),
        longitude: Number(branch.longitude),
      },
    ];
  }, [branch]);

  const hasMapData = Boolean(deliveryCoords) || branchMarkers.length > 0;

  return (
    <Card>
      <div className="font-display font-bold flex items-center gap-2">
        <MapPin className="w-5 h-5" aria-hidden="true" />
        Entrega
      </div>

      <div className="mt-3 grid gap-3">
        <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wide uppercase text-white">
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            Dirección de entrega {userName ? `- ${userName}` : ""}
          </div>
          {hasDelivery ? (
            <address className="text-sm text-white mt-1 not-italic">
              {deliveryAddress}
            </address>
          ) : (
            <p className="text-sm text-white/70 mt-1">
              Sin dirección registrada.{" "}
              <Link
                to="/perfil"
                className="underline text-brand-200 hover:text-white"
              >
                Completá tu dirección en Perfil
              </Link>
              .
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white/5 border border-white/10 p-3">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wide uppercase text-white">
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            Sucursal asignada
          </div>
          {hasBranch ? (
            <address className="not-italic">
              <p className="text-sm font-bold text-white mt-1">
                {branch!.name}
              </p>
              <p className="text-sm text-white/85">
                {formatBranchAddress(branch!)}
              </p>
            </address>
          ) : (
            <p className="text-sm text-white/70 mt-1">No asignada aún.</p>
          )}
        </div>
      </div>

      {hasMapData ? (
        <div className="mt-3">
          <Suspense
            fallback={
              <div className="h-48 rounded-2xl bg-white/5 grid place-items-center text-sm text-white/70">
                Cargando mapa...
              </div>
            }
          >
            <DeliveryMapPicker
              value={deliveryCoords}
              branches={branchMarkers}
              showRoute
              routeBranchId={branch?.id ?? null}
              readOnly
              height={220}
            />
          </Suspense>
          <p className="mt-2 text-xs text-white/60">
            {deliveryCoords
              ? "Ruta estimada desde la sucursal hasta tu dirección."
              : "Ubicación de la sucursal asignada."}
          </p>
        </div>
      ) : (
        <p className="mt-3 rounded-2xl bg-white/5 border border-dashed border-white/10 p-4 text-center text-sm text-white/70">
          Este pedido no tiene datos de ubicación.
        </p>
      )}
    </Card>
  );
}
