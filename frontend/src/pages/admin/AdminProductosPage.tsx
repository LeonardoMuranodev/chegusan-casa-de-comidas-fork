import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Boxes, Eye, EyeOff, Pencil, Plus, Utensils } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { getErrorMessage } from "../../services/api";
import {
  useAdminProducts,
  useSetProductAvailability,
} from "../../services/adminProducts";
import { useCategories } from "../../services/categories";
import { formatCurrency } from "../../utils/format";
import { isGlobalAdmin } from "../../utils/roles";

// Por defecto solo se muestran los productos activos; los desactivados se ven
// eligiendo "Desactivados" en el filtro.
const STATUS_FILTERS = [
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Desactivados",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminProductosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const canManage = isGlobalAdmin(user?.rol);
  const { alert } = useModal();
  const { confirmAction } = useConfirm();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const statusParam = searchParams.get("isAvailable");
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

  const { data, isLoading, error, refetch } = useAdminProducts({
    page,
    limit,
    search: search || undefined,
    categoryId: categoryId || undefined,
    isAvailable: statusFilter === "true",
  });

  const { data: categoriesData } = useCategories({ limit: 100, isActive: true });
  const setProductAvailability = useSetProductAvailability();

  // Si la categoría del filtro quedó inactiva, limpiar el parámetro.
  useEffect(() => {
    if (!categoriesData || !categoryId) return;
    if (categoriesData.data.some((category) => category.id === categoryId)) return;

    const next = new URLSearchParams(searchParams);
    next.delete("categoryId");
    next.set("page", "1");
    setSearchParams(next, { replace: true });
  }, [categoriesData, categoryId, searchParams, setSearchParams]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleSetAvailability = async (target: {
    id: string;
    name: string;
    available: boolean;
  }) => {
    if (!target.available) {
      setProductAvailability.mutate(
        { id: target.id, isAvailable: true },
        {
          onError: (err) => {
            void alert({ title: "Atención", message: getErrorMessage(err) });
          },
        },
      );
      return;
    }
    const ok = await confirmAction({
      title: "Desactivar producto",
      message: `¿Seguro que querés desactivar ${target.name}? No aparecerá en el catálogo hasta que lo actives de nuevo.`,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    setProductAvailability.mutate(
      { id: target.id, isAvailable: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const getStatusLabel = (available: boolean) =>
    available ? "Activo" : "Desactivado";

  const getStatusVariant = (available: boolean) =>
    available ? "primary" : "gray";

  return (
    <>
      <SectionHeader
        level="h1"
        title="Productos"
        subtitle={
          canManage
            ? "Gestioná los productos del menú."
            : "Consultá el catálogo global de productos."
        }
        action={
          canManage ? (
            <Button
              to="/admin/productos/nuevo"
              variant="primary"
              size="md"
              className="self-start"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Nuevo producto
            </Button>
          ) : undefined
        }
      />

      <div className="flex flex-col lg:flex-row gap-3">
        <InputSearch
          placeholder="Buscar producto..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Buscar producto"
        />

        <InputSelect
          value={categoryId}
          onChange={(value) => updateParam("categoryId", value)}
          aria-label="Filtrar por categoría"
          options={[
            { value: "", label: "Todas las categorías" },
            ...(categoriesData?.data.map((category) => ({
              value: category.id,
              label: category.name,
            })) || []),
          ]}
          placeholder="Todas las categorías"
          size="sm"
          containerClassName="w-full lg:w-auto lg:min-w-[215px]"
        />

        <InputSelect
          value={statusFilter}
          onChange={(value) => updateParam("isAvailable", value)}
          aria-label="Filtrar por estado"
          options={STATUS_FILTERS.map((filter) => ({
            value: filter.value,
            label: filter.label,
            dotClass: filter.dot,
          }))}
          size="sm"
          containerClassName="w-full lg:w-auto lg:min-w-[215px]"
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
              title="Error al cargar productos"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <EmptyState title="No hay productos para mostrar." />
        ) : (
          <div role="table" aria-label="Productos">
            <div
              role="row"
              className="hidden md:grid grid-cols-[3rem_1.6fr_1.1fr_0.8fr_0.8fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Foto</span>
              <span role="columnheader">Nombre</span>
              <span role="columnheader">Categoría</span>
              <span role="columnheader">Precio</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((product) => (
                <div
                  key={product.id}
                  role="row"
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.6fr_1.1fr_0.8fr_0.8fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
                >
                  <div role="cell" className="row-span-2 md:row-span-1">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-10 h-10 rounded-lg object-cover border border-cream/15"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 grid place-items-center">
                        <Utensils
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
                    <span
                      className="text-sm font-semibold truncate"
                      title={product.name}
                    >
                      {product.name}
                    </span>
                    <span className="md:hidden shrink-0">
                      <Badge variant={getStatusVariant(product.isAvailable)}>
                        {getStatusLabel(product.isAvailable)}
                      </Badge>
                    </span>
                  </div>
                  <div
                    role="cell"
                    className="text-sm text-white font-semibold truncate"
                    title={product.category?.name || undefined}
                  >
                    {product.category?.name || "—"}
                  </div>
                  <div
                    role="cell"
                    className="col-span-2 md:col-span-1 text-sm font-semibold"
                  >
                    {formatCurrency(product.price)}
                  </div>
                  <div role="cell" className="hidden md:block">
                    <Badge variant={getStatusVariant(product.isAvailable)}>
                      {getStatusLabel(product.isAvailable)}
                    </Badge>
                  </div>
                  <div
                    role="cell"
                    className="col-span-2 md:col-span-1 flex items-center justify-end"
                  >
                    <RowActions
                      label={`Acciones de ${product.name}`}
                      items={[
                        {
                          label: "Ver stock",
                          icon: <Boxes className="w-4 h-4" aria-hidden="true" />,
                          to: `/admin/stock?search=${encodeURIComponent(product.name)}`,
                        },
                        ...(canManage
                          ? [
                              {
                                label: "Editar",
                                icon: (
                                  <Pencil
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                to: `/admin/productos/${product.id}/editar`,
                              },
                              product.isAvailable
                                ? {
                                    label: "Desactivar",
                                    icon: (
                                      <EyeOff
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                      />
                                    ),
                                    onClick: () =>
                                      handleSetAvailability({
                                        id: product.id,
                                        name: product.name,
                                        available: true,
                                      }),
                                  }
                                : {
                                    label: "Activar",
                                    icon: (
                                      <Eye
                                        className="w-4 h-4"
                                        aria-hidden="true"
                                      />
                                    ),
                                    onClick: () =>
                                      handleSetAvailability({
                                        id: product.id,
                                        name: product.name,
                                        available: false,
                                      }),
                                  },
                            ]
                          : []),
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
          entityLabel="productos"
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