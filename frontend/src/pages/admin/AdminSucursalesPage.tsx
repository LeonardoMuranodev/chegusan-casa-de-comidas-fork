import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MapPin, Pencil, Store, Trash2 } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import { useBranches, useDeleteBranch } from "../../services/branches";

const ACTIVE_FILTERS = [
  { value: "", label: "Todas", dot: "bg-cream/25" },
  { value: "true", label: "Activas", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Inactivas",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminSucursalesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirm, alert } = useModal();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const isActive = searchParams.get("isActive");

  const [searchInput, setSearchInput] = useState(search);

  // debounce 300ms
  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("search") || "";
      if (searchInput.trim() !== cur) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set("search", searchInput.trim());
        else next.delete("search");
        next.set("page", "1");
        setSearchParams(next);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  const { data, isLoading, error, refetch } = useBranches({
    page,
    limit,
    search: search || undefined,
    isActive:
      isActive !== null && isActive !== "" ? isActive === "true" : undefined,
  });

  const deleteBranch = useDeleteBranch();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar sucursal",
      message: `¿Seguro que querés eliminar ${target.name}? Se bloqueará si tiene usuarios o pedidos.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteBranch.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Sucursales"
        subtitle="Administrá los puntos de venta."
        action={
          <Button
            to="/admin/sucursales/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <MapPin className="w-4 h-4" />
            Nueva sucursal
          </Button>
        }
      />

      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <InputSearch
          placeholder="Buscar por nombre o dirección..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <InputSelect
          value={isActive || ""}
          onChange={(v) => updateParam("isActive", v)}
          options={ACTIVE_FILTERS.map((f) => ({
            value: f.value,
            label: f.label,
            dotClass: f.dot,
          }))}
          size="sm"
        />
      </div>

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0 mt-4">

        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar sucursales"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <div className="p-8 text-center text-cream/40 text-sm font-bold">
            No hay sucursales para mostrar.
          </div>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-[3rem_1.2fr_1.6fr_1fr_0.9fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10">
              <span>Imagen</span>
              <span>Nombre</span>
              <span>Dirección</span>
              <span>Teléfono</span>
              <span>Estado</span>
              <span className="text-right">Acciones</span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((b) => (
                <div
                  key={b.id}
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.2fr_1.6fr_1fr_0.9fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
                >
                  <div className="row-span-2 md:row-span-1">
                    {b.imageUrl ? (
                      <img
                        src={b.imageUrl}
                        alt={b.name}
                        className="w-10 h-10 rounded-lg object-cover border border-cream/15"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 grid place-items-center">
                        <Store className="w-4 h-4 text-cream/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="font-bold truncate">{b.name}</span>
                    <span className="md:hidden shrink-0">
                      <Badge variant={b.isActive ? "primary" : "gray"}>
                        {b.isActive ? "Activa" : "Inactiva"}
                      </Badge>
                    </span>
                  </div>
                  <div
                    className="text-sm text-cream/70 truncate md:col-auto"
                    title={b.addressText}
                  >
                    {b.addressText}
                  </div>
                  <div className="col-span-2 md:col-span-1 text-sm text-cream/70">
                    <span className="md:hidden text-cream/40 text-xs font-bold tracking-widest uppercase mr-2">
                      Tel
                    </span>
                    {b.phone || "—"}
                  </div>
                  <div className="hidden md:block">
                    <Badge variant={b.isActive ? "primary" : "gray"}>
                      {b.isActive ? "Activa" : "Inactiva"}
                    </Badge>
                  </div>
                  <div className="col-span-2 md:col-span-1 flex items-center justify-end gap-1">
                    <Button
                      to={`/admin/sucursales/${b.id}/editar`}
                      variant="primary"
                      size="iconSm"
                      aria-label="Editar"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      onClick={() =>
                        handleDelete({ id: b.id, name: b.name })
                      }
                      variant="primary"
                      size="iconSm"
                      aria-label="Eliminar"
                      title="Eliminar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {data && data.pagination.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          shown={data.data.length}
          entityLabel="sucursales"
          onPrev={() => updateParam("page", String(page - 1))}
          onNext={() => updateParam("page", String(page + 1))}
        />
      )}
    </>
  );
}


