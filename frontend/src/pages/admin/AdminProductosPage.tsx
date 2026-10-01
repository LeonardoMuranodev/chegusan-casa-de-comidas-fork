import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2, Utensils } from "lucide-react";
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
  useAdminProducts,
  useDeleteProduct,
  useRestoreProduct,
  useSetProductAvailability,
} from "../../services/adminProducts";
import { useCategories } from "../../services/categories";

const ACTIVE_FILTERS = [
  { value: "", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "true", label: "Disponibles", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "No disponibles",
    dot: "bg-cream/10 border border-cream/25",
  },
];

const DELETED_FILTERS = [
  { value: "", label: "Sin archivados", dot: "bg-cream/25" },
  {
    value: "true",
    label: "Archivados",
    dot: "bg-cream/10 border border-cream/25",
  },
];

function formatPrice(price: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "Ars",
    maximumFractionDigits: 0,
  }).format(price);
}

export default function AdminProductosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirm, alert } = useModal();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const isAvailable = searchParams.get("isAvailable");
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

  const { data, isLoading, error, refetch } = useAdminProducts({
    page,
    limit,
    search: search || undefined,
    categoryId: categoryId || undefined,
    deleted: archived ? true : undefined,
    isAvailable:
      isAvailable !== null && isAvailable !== ""
        ? isAvailable === "true"
        : undefined,
  });

  const { data: categoriesData } = useCategories({ limit: 100 });
  const deleteProduct = useDeleteProduct();
  const setProductAvailability = useSetProductAvailability();
  const restoreProduct = useRestoreProduct();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar producto",
      message: `¿Seguro que querés eliminar ${target.name}? Se archivará y podrás restaurarlo después.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteProduct.mutate(target.id, {
      onError: (err) => {
        void alert({
          title: "No se pudo eliminar",
          message: getErrorMessage(err),
        });
      },
    });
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
    const ok = await confirm({
      title: "Ocultar del menú",
      message: `¿Seguro que querés ocultar ${target.name}? No aparecerá en el catálogo hasta que lo muestres de nuevo.`,
      confirmLabel: "Ocultar",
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

  const handleRestore = (target: { id: string }) => {
    restoreProduct.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
  };

  const getStatusLabel = (available: boolean) =>
    archived ? "Archivado" : available ? "Sí" : "No";

  const getStatusVariant = (available: boolean) =>
    !archived && available ? "primary" : "gray";

  return (
    <>
      <SectionHeader
        level="h1"
        title="Productos"
        subtitle="Gestioná los productos del menú."
        action={
          <Button
            to="/admin/productos/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo producto
          </Button>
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
          value={isAvailable || ""}
          onChange={(value) => updateParam("isAvailable", value)}
          aria-label="Filtrar por disponibilidad"
          options={ACTIVE_FILTERS.map((filter) => ({
            value: filter.value,
            label: filter.label,
            dotClass: filter.dot,
          }))}
          size="sm"
          containerClassName="w-full lg:w-auto lg:min-w-[215px]"
        />

        <InputSelect
          value={deleted || ""}
          onChange={(value) => updateParam("deleted", value)}
          aria-label="Filtrar por archivados"
          options={DELETED_FILTERS.map((filter) => ({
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
          <div
            role="status"
            className="p-8 text-center text-cream/40 text-sm font-bold"
          >
            No hay productos para mostrar.
          </div>
        ) : (
          <div role="table" aria-label="Productos">
            <div
              role="row"
              className="hidden md:grid grid-cols-[3rem_1.4fr_1fr_0.7fr_0.6fr_0.7fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Imagen</span>
              <span role="columnheader">Nombre</span>
              <span role="columnheader">Categoría</span>
              <span role="columnheader">Precio</span>
              <span role="columnheader">Stock</span>
              <span role="columnheader">Disponible</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((product) => (
                <div
                  key={product.id}
                  role="row"
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.4fr_1fr_0.7fr_0.6fr_0.7fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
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
                    {formatPrice(product.price)}
                  </div>
                  <div role="cell" className="col-span-2 md:col-span-1">
                    <span className="md:hidden text-xs font-bold tracking-widest text-white/50 mr-2">
                      Stock
                    </span>
                    <Badge
                      variant={
                        product.stock === 0
                          ? "rose"
                          : product.stock < 5
                            ? "sun"
                            : "gray"
                      }
                    >
                      {product.stock}
                    </Badge>
                    <span className="sr-only">
                      {product.stock === 0
                        ? "Sin stock"
                        : `${product.stock} unidades`}
                    </span>
                  </div>
                  <div role="cell" className="hidden md:block">
                    <Badge variant={getStatusVariant(product.isAvailable)}>
                      {getStatusLabel(product.isAvailable)}
                    </Badge>
                  </div>
                  <div
                    role="cell"
                    className="col-span-2 md:col-span-1 flex items-center justify-end gap-1"
                  >
                    <RowActions
                      label={`Acciones de ${product.name}`}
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
                                onClick: () => handleRestore(product),
                              },
                            ]
                          : [
                              {
                                label: "Editar",
                                icon: (
                                  <Pencil className="w-4 h-4" aria-hidden="true" />
                                ),
                                to: `/admin/productos/${product.id}/editar`,
                              },
                              ...(product.isAvailable
                                ? [
                                    {
                                      label: "Ocultar del menú",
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
                                    },
                                  ]
                                : [
                                    {
                                      label: "Mostrar en el menú",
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
                                  ]),
                              {
                                label: "Eliminar",
                                icon: (
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                ),
                                danger: true,
                                onClick: () =>
                                  handleDelete({
                                    id: product.id,
                                    name: product.name,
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
