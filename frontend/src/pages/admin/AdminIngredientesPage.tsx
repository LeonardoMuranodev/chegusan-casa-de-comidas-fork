import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Boxes,
  Pencil,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { getErrorMessage } from "../../services/api";
import {
  getIngredientProducts,
  useDeleteIngredient,
  useIngredients,
  useUpdateIngredient,
} from "../../services/ingredients";

const STATUS_FILTERS = [
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Desactivados",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminIngredientesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { alert } = useModal();
  const { confirmAction, confirmDelete } = useConfirm();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const statusParam = searchParams.get("isActive");
  const statusFilter = statusParam === "false" ? "false" : "true";

  const [searchInput, setSearchInput] = useState(search);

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

  const { data, isLoading, error, refetch } = useIngredients({
    page,
    limit,
    search: search || undefined,
    isActive: statusFilter === "true",
  });

  const updateIngredient = useUpdateIngredient();
  const deleteIngredient = useDeleteIngredient();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleToggleStatus = async (target: {
    id: string;
    name: string;
    active: boolean;
  }) => {
    if (!target.active) {
      updateIngredient.mutate(
        { id: target.id, isActive: true },
        {
          onError: (err) => {
            void alert({ title: "Atención", message: getErrorMessage(err) });
          },
        },
      );
      return;
    }
    const products = await getIngredientProducts(target.id).catch(() => []);
    const ok = await confirmAction({
      title: "Desactivar ingrediente",
      message: products.length
        ? products.length === 1
          ? `¿Seguro que querés desactivar ${target.name}? Se desactivará en todas las sucursales y se desactivará el producto que lo usa.`
          : `¿Seguro que querés desactivar ${target.name}? Se desactivará en todas las sucursales y se desactivarán los ${products.length} productos que lo usan.`
        : `¿Seguro que querés desactivar ${target.name}? Se desactivará en todas las sucursales.`,
      children: products.length ? (
        <ul className="list-disc pl-5 space-y-1 max-h-48 overflow-y-auto text-sm text-cream/80">
          {products.map((product) => (
            <li key={product.id}>{product.name}</li>
          ))}
        </ul>
      ) : undefined,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    updateIngredient.mutate(
      { id: target.id, isActive: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirmDelete({
      title: "Eliminar ingrediente",
      message: `¿Seguro que querés eliminar ${target.name}? Si no está en ninguna receta se desactivará del catálogo.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteIngredient.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Ingredientes"
        subtitle="Catálogo global de ingredientes y su disponibilidad por sucursal."
        action={
          <Button
            to="/admin/ingredientes/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo ingrediente
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <InputSearch
          placeholder="Buscar ingrediente..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Buscar ingrediente"
        />
        <InputSelect
          value={statusFilter}
          onChange={(value) => updateParam("isActive", value)}
          aria-label="Filtrar por estado"
          options={STATUS_FILTERS.map((filter) => ({
            value: filter.value,
            label: filter.label,
            dotClass: filter.dot,
          }))}
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[215px]"
        />
      </div>

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">
        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div
              role="status"
              aria-label="Cargando…"
              className="animate-pulse motion-reduce:animate-none space-y-3"
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar ingredientes"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <EmptyState title="No hay ingredientes para mostrar." />
        ) : (
          <div role="table" aria-label="Ingredientes">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.6fr_0.7fr_0.7fr_0.8fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Ingrediente</span>
              <span role="columnheader">Unidad</span>
              <span role="columnheader">Sucursales</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((ingredient) => {
                const assigned =
                  ingredient.branchStocks?.filter((row) => row.isAvailable)
                    .length ?? 0;
                return (
                  <div
                    key={ingredient.id}
                    role="row"
                    className="grid grid-cols-[1fr_auto] md:grid-cols-[1.6fr_0.7fr_0.7fr_0.8fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
                  >
                    <div
                      role="cell"
                      className="flex items-center gap-2 min-w-0"
                    >
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold truncate">
                          {ingredient.name}
                        </span>
                        <span className="md:hidden block text-xs text-white/60">
                          {ingredient.unit}
                        </span>
                      </span>
                      <span className="md:hidden ml-auto shrink-0">
                        <Badge
                          variant={ingredient.isActive ? "primary" : "gray"}
                        >
                          {ingredient.isActive ? "Activo" : "Desactivado"}
                        </Badge>
                      </span>
                    </div>
                    <div role="cell" className="hidden md:block text-sm">
                      {ingredient.unit}
                    </div>
                    <div
                      role="cell"
                      className="hidden md:block text-sm tabular-nums"
                    >
                      {assigned}
                    </div>
                    <div role="cell" className="hidden md:block">
                      <Badge variant={ingredient.isActive ? "primary" : "gray"}>
                        {ingredient.isActive ? "Activo" : "Desactivado"}
                      </Badge>
                    </div>
                    <div
                      role="cell"
                      className="col-span-2 md:col-span-1 flex items-center justify-end gap-1"
                    >
                      <RowActions
                        label={`Acciones de ${ingredient.name}`}
                        items={[
                          {
                            label: "Editar",
                            icon: (
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            ),
                            to: `/admin/ingredientes/${ingredient.id}/editar`,
                          },
                          {
                            label: "Ver stock",
                            icon: (
                              <Boxes className="w-4 h-4" aria-hidden="true" />
                            ),
                            to: `/admin/stock?tab=ingredientes&isearch=${encodeURIComponent(ingredient.name)}`,
                          },
                          ingredient.isActive
                            ? {
                                label: "Desactivar",
                                icon: (
                                  <ToggleLeft
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                onClick: () =>
                                  handleToggleStatus({
                                    id: ingredient.id,
                                    name: ingredient.name,
                                    active: true,
                                  }),
                              }
                            : {
                                label: "Activar",
                                icon: (
                                  <ToggleRight
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                onClick: () =>
                                  handleToggleStatus({
                                    id: ingredient.id,
                                    name: ingredient.name,
                                    active: false,
                                  }),
                              },
                          {
                            label: "Eliminar",
                            icon: (
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            ),
                            danger: true,
                            onClick: () =>
                              handleDelete({
                                id: ingredient.id,
                                name: ingredient.name,
                              }),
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

      {data && data.pagination.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          shown={data.data.length}
          entityLabel="ingredientes"
          hrefForPage={(page) => {
            const next = new URLSearchParams(searchParams);
            if (page <= 1) next.delete("page");
            else next.set("page", String(page));
            const qs = next.toString();
            return qs ? `?${qs}` : "?";
          }}
        />
      )}
    </>
  );
}
