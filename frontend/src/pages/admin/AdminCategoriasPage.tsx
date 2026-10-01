import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LayoutGrid, Pencil, Plus, RotateCcw, ToggleLeft, ToggleRight, Trash2 } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import {
  useCategories,
  useDeleteCategory,
  useRestoreCategory,
  useSetCategoryActive,
} from "../../services/categories";

const ACTIVE_FILTERS = [
  { value: "", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "true", label: "Activas", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Inactivas",
    dot: "bg-cream/10 border border-cream/25",
  },
];

const DELETED_FILTERS = [
  { value: "", label: "Sin archivados", dot: "bg-cream/25" },
  {
    value: "true",
    label: "Archivadas",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminCategoriasPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirm, alert } = useModal();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const isActive = searchParams.get("isActive");
  const deleted = searchParams.get("deleted");
  const archived = deleted === "true";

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
    deleted: archived ? true : undefined,
    isActive:
      isActive !== null && isActive !== "" ? isActive === "true" : undefined,
  });

  const deleteCategory = useDeleteCategory();
  const setCategoryActive = useSetCategoryActive();
  const restoreCategory = useRestoreCategory();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar categoría",
      message: `¿Seguro que querés eliminar ${target.name}? Se archivará, sus productos quedarán ocultos y podrás restaurarla después.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteCategory.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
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
    const ok = await confirm({
      title: "Desactivar categoría",
      message: `¿Seguro que querés desactivar ${target.name}? Se ocultará del catálogo y no se podrán crear productos en ella.`,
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

  const handleRestore = (target: { id: string }) => {
    restoreCategory.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
  };

  const getStatusLabel = (active: boolean) =>
    archived ? "Archivada" : active ? "Activa" : "Inactiva";

  const getStatusVariant = (active: boolean) =>
    !archived && active ? "primary" : "gray";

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
          value={isActive || ""}
          onChange={(value) => updateParam("isActive", value)}
          aria-label="Filtrar por estado"
          options={ACTIVE_FILTERS.map((filter) => ({
            value: filter.value,
            label: filter.label,
            dotClass: filter.dot,
          }))}
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[215px]"
        />
        <InputSelect
          value={deleted || ""}
          onChange={(value) => updateParam("deleted", value)}
          aria-label="Filtrar por archivadas"
          options={DELETED_FILTERS.map((filter) => ({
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
          <div
            role="status"
            className="p-8 text-center text-cream/40 text-sm font-bold"
          >
            No hay categorías para mostrar.
          </div>
        ) : (
          <div role="table" aria-label="Categorías">
            <div
              role="row"
              className="hidden md:grid grid-cols-[3rem_1.4fr_0.6fr_0.8fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Imagen</span>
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
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.4fr_0.6fr_0.8fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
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
                      items={
                        archived
                          ? [
                              {
                                label: "Restaurar",
                                icon: (
                                  <RotateCcw
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                onClick: () => handleRestore(category),
                              },
                            ]
                          : [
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
                              {
                                label: "Eliminar",
                                icon: (
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                ),
                                danger: true,
                                onClick: () =>
                                  handleDelete({
                                    id: category.id,
                                    name: category.name,
                                  }),
                              },
                            ]
                      }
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
