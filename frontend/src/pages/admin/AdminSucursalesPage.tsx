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

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="p-4 border-b border-cream/10 flex flex-col sm:flex-row gap-3">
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
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream/10 text-cream/50 text-xs tracking-wider uppercase">
                  <th className="text-left px-4 py-3 font-bold">Imagen</th>
                  <th className="text-left px-4 py-3 font-bold">Nombre</th>
                  <th className="text-left px-4 py-3 font-bold">Dirección</th>
                  <th className="text-left px-4 py-3 font-bold hidden sm:table-cell">
                    Teléfono
                  </th>
                  <th className="text-left px-4 py-3 font-bold hidden md:table-cell">
                    Estado
                  </th>
                  <th className="text-right px-4 py-3 font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((b) => (
                  <tr
                    key={b.id}
                    className="border-b border-cream/5 hover:bg-cream/5 transition-colors"
                  >
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 text-cream font-bold whitespace-nowrap">
                      {b.name}
                    </td>
                    <td
                      className="px-4 py-3 text-cream/70 max-w-45 truncate"
                      title={b.addressText}
                    >
                      {b.addressText}
                    </td>
                    <td className="px-4 py-3 text-cream/70 hidden sm:table-cell">
                      {b.phone || "—"}
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <Badge variant={b.isActive ? "primary" : "gray"}>
                        {b.isActive ? "Activa" : "Inactiva"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
