import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil, Plus, Trash2, Utensils } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import {
  useAdminProducts,
  useDeleteProduct,
} from "../../services/adminProducts";
import { useCategories } from "../../services/categories";

const ACTIVE_FILTERS = [
  { value: "", label: "Todos", dot: "bg-cream/25" },
  { value: "true", label: "Disponibles", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "No disponibles",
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
    isAvailable:
      isAvailable !== null && isAvailable !== ""
        ? isAvailable === "true"
        : undefined,
  });

  const { data: categoriesData } = useCategories({ limit: 100 });
  const deleteProduct = useDeleteProduct();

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
      message: `¿Seguro que querés eliminar ${target.name}?`,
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
            <Plus className="w-4 h-4" />
            Nuevo producto
          </Button>
        }
      />

      <div className="mt-6 flex flex-col lg:flex-row gap-3">
        <InputSearch
          placeholder="Buscar producto..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <InputSelect
          value={categoryId}
          onChange={(v) => updateParam("categoryId", v)}
          options={[
            { value: "", label: "Todas las categorías" },
            ...(categoriesData?.data.map((c) => ({
              value: c.id,
              label: c.name,
            })) || []),
          ]}
          placeholder="Todas las categorías"
          size="sm"
        />

        <InputSelect
          value={isAvailable || ""}
          onChange={(v) => updateParam("isAvailable", v)}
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
              title="Error al cargar productos"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <div className="p-8 text-center text-cream/40 text-sm font-bold">
            No hay productos para mostrar.
          </div>
        ) : (
          <>
            <div className="hidden md:grid grid-cols-[3rem_1.4fr_1fr_0.9fr_0.8fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10">
              <span>Imagen</span>
              <span>Nombre</span>
              <span>Categoría</span>
              <span>Precio</span>
              <span>Disponible</span>
              <span className="text-right">Acciones</span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[3rem_1.4fr_1fr_0.9fr_0.8fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
                >
                  <div className="row-span-2 md:row-span-1">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="w-10 h-10 rounded-lg object-cover border border-cream/15"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 grid place-items-center">
                        <Utensils className="w-4 h-4 text-cream/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span className="font-bold truncate" title={p.name}>
                      {p.name}
                    </span>
                    <span className="md:hidden shrink-0">
                      <Badge variant={p.isAvailable ? "primary" : "gray"}>
                        {p.isAvailable ? "Sí" : "No"}
                      </Badge>
                    </span>
                  </div>
                  <div className="text-sm text-cream/70 truncate">
                    {p.category?.name || "—"}
                  </div>
                  <div className="col-span-2 md:col-span-1 font-bold">
                    {formatPrice(p.price)}
                  </div>
                  <div className="hidden md:block">
                    <Badge variant={p.isAvailable ? "primary" : "gray"}>
                      {p.isAvailable ? "Sí" : "No"}
                    </Badge>
                  </div>
                  <div className="col-span-2 md:col-span-1 flex items-center justify-end gap-1">
                    <Button
                      to={`/admin/productos/${p.id}/editar`}
                      variant="primary"
                      size="iconSm"
                      aria-label="Editar"
                      title="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      onClick={() =>
                        handleDelete({ id: p.id, name: p.name })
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
          entityLabel="productos"
          onPrev={() => updateParam("page", String(page - 1))}
          onNext={() => updateParam("page", String(page + 1))}
        />
      )}
    </>
  );
}


