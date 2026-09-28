import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  MessageSquareWarning,
  RefreshCw,
  XCircle,
} from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import RowActions from "../../components/ui/RowActions";
import { ClaimItem } from "../../services/claims";
import * as claimsService from "../../services/claims";
import { getErrorMessage } from "../../services/api";

export const STATUS_CONFIG: Record<
  string,
  { label: string; variant: "sun" | "blue" | "emerald" | "gray"; icon: any }
> = {
  PENDIENTE: {
    label: "Pendiente",
    variant: "sun",
    icon: Clock,
  },
  EN_REVISION: {
    label: "En revisión",
    variant: "blue",
    icon: AlertTriangle,
  },
  RESUELTO: {
    label: "Resuelto",
    variant: "emerald",
    icon: CheckCircle2,
  },
  DESESTIMADO: {
    label: "Desestimado",
    variant: "gray",
    icon: XCircle,
  },
};

export const TYPE_LABELS: Record<string, string> = {
  PEDIDO_DEMORADO: "Demora en la entrega",
  PRODUCTO_ERRONEO: "Pedido incorrecto / incompleto",
  CALIDAD_ALIMENTOS: "Calidad de comida",
  ATENCION_AL_CLIENTE: "Atención al cliente",
  PROBLEMA_PAGO: "Problema con el pago",
  SUGERENCIA: "Sugerencia / Mejora",
  OTRO: "Otro motivo",
};

const STATUS_OPTIONS = [
  { value: "TODOS", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "PENDIENTE", label: "Pendientes", dot: "bg-amber-400" },
  { value: "EN_REVISION", label: "En revisión", dot: "bg-sky-400" },
  { value: "RESUELTO", label: "Resueltos", dot: "bg-emerald-400" },
  { value: "DESESTIMADO", label: "Desestimados", dot: "bg-zinc-400" },
];

const TYPE_OPTIONS = [
  { value: "TODOS", label: "Todos los tipos", dot: "bg-cream/25" },
  { value: "PEDIDO_DEMORADO", label: "Demora en entrega", dot: "bg-brand" },
  {
    value: "PRODUCTO_ERRONEO",
    label: "Pedido incorrecto / incompleto",
    dot: "bg-brand",
  },
  { value: "CALIDAD_ALIMENTOS", label: "Calidad de comida", dot: "bg-brand" },
  {
    value: "ATENCION_AL_CLIENTE",
    label: "Atención al cliente",
    dot: "bg-brand",
  },
  { value: "PROBLEMA_PAGO", label: "Problema con el pago", dot: "bg-brand" },
  { value: "SUGERENCIA", label: "Sugerencia", dot: "bg-brand" },
  { value: "OTRO", label: "Otro motivo", dot: "bg-brand" },
];

export const EDIT_STATUS_OPTIONS = [
  { value: "PENDIENTE", label: "PENDIENTE", dot: "bg-amber-400" },
  { value: "EN_REVISION", label: "EN REVISIÓN", dot: "bg-sky-400" },
  { value: "RESUELTO", label: "RESUELTO", dot: "bg-emerald-400" },
  { value: "DESESTIMADO", label: "DESESTIMADO", dot: "bg-zinc-400" },
];

export default function AdminReclamosPage() {
  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();

  // Filtros sincronizados con la URL (compartibles y con back/forward)
  const statusFilter = searchParams.get("status") || "TODOS";
  const typeFilter = searchParams.get("type") || "TODOS";
  const appliedSearch = searchParams.get("search") || "";
  const [searchInput, setSearchInput] = useState(appliedSearch);
  const page = Number(searchParams.get("page")) || 1;
  const limit = 20;

  useEffect(() => {
    setSearchInput(appliedSearch);
  }, [appliedSearch]);

  // Debounce 300ms: filtra mientras se escribe (el Enter aplica al instante).
  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("search") || "";
      if (searchInput.trim() !== cur) {
        updateParam("search", searchInput.trim());
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsService.getAdminClaims({
        status: statusFilter,
        type: typeFilter,
        search: appliedSearch,
        limit,
        offset: (page - 1) * limit,
      });
      setClaims(data.claims);
      setTotal(data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, appliedSearch, page, limit]);

  useEffect(() => {
    fetchClaims();
  }, [fetchClaims]);

  return (
    <div className="space-y-6">
      <SectionHeader
        level="h1"
        title="Reclamos y Sugerencias"
        subtitle={`Cantidad de reportes (${total})`}
        action={
          <Button onClick={fetchClaims} disabled={loading} variant="primary">
            <RefreshCw
              className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Actualizar
          </Button>
        }
      />

      {/* Barra de Filtros y Búsqueda */}
      <div className="flex flex-col lg:flex-row gap-3">
        {/* Buscador */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            updateParam("search", searchInput.trim());
          }}
          className="flex-1 flex gap-2"
        >
          <InputSearch
            placeholder="Buscar por cliente, pedido, asunto..."
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            containerClassName="w-full"
            aria-label="Buscar por cliente, pedido, asunto"
          />
        </form>

        <div className="w-full lg:w-auto lg:min-w-[215px]">
          <InputSelect
            value={statusFilter}
            onChange={(value) => updateParam("status", value)}
            aria-label="Filtrar por estado"
            options={STATUS_OPTIONS.map((filter) => ({
              value: filter.value,
              label: filter.label,
              dotClass: filter.dot,
            }))}
            size="sm"
          />
        </div>

        <div className="w-full lg:w-auto lg:min-w-[215px]">
          <InputSelect
            value={typeFilter}
            onChange={(value) => updateParam("type", value)}
            aria-label="Filtrar por tipo"
            options={TYPE_OPTIONS.map((filter) => ({
              value: filter.value,
              label: filter.label,
              dotClass: filter.dot,
            }))}
            size="sm"
          />
        </div>
      </div>

      {/* Tabla de Reclamos */}
      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">
        {loading ? (
          <div
            role="status"
            className="p-12 text-center text-xs font-bold uppercase tracking-wider text-cream/50 flex flex-col items-center gap-2"
          >
            <RefreshCw className="w-5 h-5 animate-spin motion-reduce:animate-none text-brand" aria-hidden="true" />
            Cargando reclamos...
          </div>
        ) : error ? (
          <div role="alert" className="p-8 text-center text-xs text-red-400 font-bold">
            {error}
          </div>
        ) : claims.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquareWarning className="w-8 h-8 text-cream/20 mx-auto mb-2" aria-hidden="true" />
            <p className="text-xs font-bold uppercase tracking-wider text-cream/50">
              No se encontraron reclamos con los filtros seleccionados
            </p>
          </div>
        ) : (
          <div role="table" aria-label="Reclamos">
            <div
              role="row"
              className="hidden md:grid grid-cols-[0.9fr_1fr_1.4fr_1.1fr_0.8fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Fecha</span>
              <span role="columnheader">Tipo</span>
              <span role="columnheader">Asunto</span>
              <span role="columnheader">Cliente</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acción
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {claims.map((claim) => {
                const statusInfo =
                  STATUS_CONFIG[claim.status] || STATUS_CONFIG.PENDIENTE;
                const clientName = claim.user
                  ? `${claim.user.first_name} ${claim.user.last_name || ""}`.trim()
                  : claim.guestName || "Anónimo";
                const clientEmail = claim.user
                  ? claim.user.email
                  : claim.guestEmail;

                return (
                  <div
                    key={claim.id}
                    role="row"
                    className="grid grid-cols-[auto_1fr] md:grid-cols-[0.9fr_1fr_1.4fr_1.1fr_0.8fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
                  >
                    <div role="cell" className="flex items-center justify-between gap-2 min-w-0 col-span-2 md:col-span-1">
                      <span className="text-sm text-white font-semibold whitespace-nowrap">
                        <time dateTime={claim.createdAt}>
                          {new Date(claim.createdAt).toLocaleDateString("es-AR", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </time>
                      </span>
                      <span className="md:hidden shrink-0">
                        <Badge
                          variant={statusInfo.variant}
                          className="inline-flex items-center gap-1.5"
                        >
                          {statusInfo.label}
                        </Badge>
                      </span>
                    </div>

                    <div role="cell" className="md:col-auto">
                      <Badge
                        variant="secondary"
                        className="whitespace-nowrap"
                      >
                        {TYPE_LABELS[claim.type] || claim.type}
                      </Badge>
                    </div>

                    <div role="cell" className="min-w-0 col-span-2 md:col-span-1">
                      <div className="text-sm text-white font-semibold truncate" title={claim.subject}>
                        {claim.subject}
                      </div>
                    </div>

                    <div role="cell" className="min-w-0">
                      <div className="text-sm text-white font-semibold truncate" title={clientName}>
                        {clientName}
                      </div>
                      {clientEmail && (
                        <div className="text-sm text-white font-semibold mt-0.5 truncate" title={clientEmail}>
                          {clientEmail}
                        </div>
                      )}
                    </div>

                    <div role="cell" className="hidden md:block">
                      <Badge
                        variant={statusInfo.variant}
                        className="inline-flex items-center gap-1.5"
                      >
                        {statusInfo.label}
                      </Badge>
                    </div>

                    <div role="cell" className="col-span-2 md:col-span-1 flex items-center justify-end gap-1">
                      <RowActions
                        label="Acciones del reclamo"
                        items={[
                          {
                            label: "Gestionar",
                            icon: <Eye className="w-4 h-4" aria-hidden="true" />,
                            to: `/admin/reclamos/${claim.id}`,
                          },
                        ]}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {total > 0 && (
        <Pagination
          page={page}
          totalPages={Math.max(1, Math.ceil(total / limit))}
          total={total}
          shown={claims.length}
          entityLabel="reclamos"
          hrefForPage={(page) => {
            const next = new URLSearchParams(searchParams);
            if (page <= 1) next.delete("page");
            else next.set("page", String(page));
            const qs = next.toString();
            return qs ? `?${qs}` : "?";
          }}
        />
      )}
    </div>
  );
}


