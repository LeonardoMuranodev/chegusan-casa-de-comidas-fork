import { MapPin, Store, User } from "lucide-react";
import { Link } from "react-router-dom";
import Card from "../ui/Card";
import { formatBranchAddress } from "../../utils/format";

type Props = {
  deliveryAddress?: string | null;
  branch?: {
    id: string;
    name: string;
    street?: string | null;
    number?: string | null;
    city?: string | null;
  } | null;
  userName?: string | null;
};

export default function DeliveryInfo({
  deliveryAddress,
  branch,
  userName,
}: Props) {
  const hasDelivery = Boolean(deliveryAddress?.trim());
  const hasBranch = Boolean(branch && formatBranchAddress(branch) !== "—");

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

      <div
        role="img"
        aria-label="Mapa no disponible"
        className="mt-3 h-32 rounded-2xl bg-white/5 border border-dashed border-white/10 grid place-items-center text-sm text-white/70"
      >
        Mapa — Próximamente
      </div>
    </Card>
  );
}
