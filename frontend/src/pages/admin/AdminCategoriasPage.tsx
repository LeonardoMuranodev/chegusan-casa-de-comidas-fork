import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LayoutGrid, Pencil, Plus, ToggleLeft, ToggleRight } from "lucide-react";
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
  useCategories,
  useSetCategoryActive,
} from "../../services/categories";

// Por defecto solo se muestran las categorías activas; las desactivadas se ven
// eligiendo "Desactivados" en el filtro.
const STATUS_FILTERS = [
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Desactivados",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminCategoriasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { alert } = useModal();
  const { confirmAction } = useConfirm();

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

  const { data, isLoading, error, refetch } = useCategories({
    page,
    limit,
    search: search || undefined,
    isActive: statusFilter === "true",
  });

  const setCategoryActive = useSetCategoryActive();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleSetStatus = async (target: {
    id: string;
    name: string;
    active: boolean;
  }) => {
    if (!target.active) {
      setCategoryActive.mutate(
        { id: target.id, isActive: true },
        {
          onError: (err) => {
            void alert({ title: "Atención", message: getErrorMessage(err) });
          },
        },
      );
      return;
    }
    const ok = await confirmAction({
      title: "Desactivar categoría",
      message: `¿Seguro que querés desactivar ${target.name}? Se ocultará del catálogo, sus productos quedarán ocultos y no se podrán crear productos en ella.`,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    setCategoryActive.mutate(
      { id: target.id, isActive: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const getStatusLabel = (active: boolean) =>
    active ? "Activa" : "Desactivada";

  const getStatusVariant = (active: boolean) => (active ? "primary" : "gray");

  return (
    <>
      <SectionHeader
        level="h1"
        title="Categorías"
        subtitle="Organizá las categorías del menú."
        action={
          <Button
            to="/admin/categorias/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nueva categoría
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <InputSearch
          placeholder="Buscar categoría..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Buscar categoría"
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
              title="Error al cargar categorías"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <EmptyState title="No hay categorías para mostrar." />
        ) : (
          <div role="table" aria-label="Categorías">
            <div
              role="row"
              className="hidden md:grid grid-cols-[3rem_1.4fr_0.6fr_0.8fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Foto</span>
              <span role="columnheader">Nombre</span>
              <span role="columnheader">Productos</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((category) => (
                <div
                  key={category.id}
                  role="row"
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.4fr_0.6fr_0.8fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
                >
                  <div role="cell" className="row-span-2 md:row-span-1">
                    {category.imageUrl ? (
                      <img
                        src={category.imageUrl}
                        alt={category.name}
                        className="w-10 h-10 rounded-lg object-cover border border-cream/15"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 grid place-items-center">
                        <LayoutGrid
                          className="w-4 h-4 text-cream/30"
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                  <div
                    role="cell"
                    className="flex items-center justify-between gap-2 min-w-0"
                  >
                    <span className="text-sm font-semibold truncate">
                      {category.name}
                    </span>
                    <span className="md:hidden shrink-0">
                      <Badge variant={getStatusVariant(category.isActive)}>
                        {getStatusLabel(category.isActive)}
                      </Badge>
                    </span>
                  </div>
                  <div role="cell" className="min-w-0">
                    <span className="text-sm text-white font-semibold tabular-nums">
                      {category.productCount ?? 0}
                    </span>
                  </div>
                  <div role="cell" className="hidden md:block">
                    <Badge variant={getStatusVariant(category.isActive)}>
                      {getStatusLabel(category.isActive)}
                    </Badge>
                  </div>
                  <div
                    role="cell"
                    className="col-span-2 md:col-span-1 flex items-center justify-end gap-1"
                  >
                    <RowActions
                      label={`Acciones de ${category.name}`}
                      items={[
                        {
                          label: "Editar",
                          icon: (
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          ),
                          to: `/admin/categorias/${category.id}/editar`,
                        },
                        ...(category.isActive
                          ? [
                              {
                                label: "Desactivar",
                                icon: (
                                  <ToggleLeft
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                onClick: () =>
                                  handleSetStatus({
                                    id: category.id,
                                    name: category.name,
                                    active: true,
                                  }),
                              },
                            ]
                          : [
                              {
                                label: "Activar",
                                icon: (
                                  <ToggleRight
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                onClick: () =>
                                  handleSetStatus({
                                    id: category.id,
                                    name: category.name,
                                    active: false,
                                  }),
                              },
                            ]),
                      ]}
                    />
                  </div>
                </div>
              ))}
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
          entityLabel="categorías"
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
