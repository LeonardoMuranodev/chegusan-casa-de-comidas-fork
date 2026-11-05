import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Minus,
  Plus,
  Power,
  RotateCcw,
  Store,
  XCircle,
} from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import BranchIngredientsPanel from "../../components/admin/BranchIngredientsPanel";
import { useModal } from "../../context/ModalContext";
import { useBranches } from "../../services/branches";
import { useCategories } from "../../services/categories";
import { useBranchStock, useUpdateBranchStock } from "../../services/branchStock";
import { getErrorMessage } from "../../services/api";
import type { BranchProductItem } from "../../types/branchStock";

const ALERT_FILTERS = [
  { value: "all", label: "Todos los niveles" },
  { value: "optimal", label: "Stock óptimo", dot: "bg-emerald-400" },
  { value: "low", label: "Stock bajo (Alerta)", dot: "bg-amber-400" },
  { value: "out", label: "Agotados", dot: "bg-rose-500" },
];

export default function AdminStockPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { alert } = useModal();

  const selectedBranchId = searchParams.get("branchId") || "";
  const tab = searchParams.get("tab") === "ingredientes" ? "ingredientes" : "productos";
  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 10;
  const search = searchParams.get("search") || "";
  const categoryId = searchParams.get("categoryId") || "";
  const alertFilter = searchParams.get("alert") || "all";

  const [searchInput, setSearchInput] = useState(search);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [tempStockValue, setTempStockValue] = useState<number>(0);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [tempAlertValue, setTempAlertValue] = useState<number>(5);

  // Cargar sucursales activas
  const { data: branchesData, isLoading: isLoadingBranches } = useBranches({ limit: 100, isActive: true });
  const branches = branchesData?.data || [];

  const isValidBranch = useMemo(
    () => Boolean(selectedBranchId && branches.some((b) => b.id === selectedBranchId)),
    [branches, selectedBranchId],
  );

  // Si la sucursal seleccionada no es válida o está inactiva, auto-seleccionar la primera activa
  useEffect(() => {
    if (!isLoadingBranches && branches.length > 0) {
      if (!selectedBranchId || !isValidBranch) {
        const next = new URLSearchParams(searchParams);
        next.set("branchId", branches[0].id);
        next.set("page", "1");
        setSearchParams(next, { replace: true });
      }
    }
  }, [selectedBranchId, isValidBranch, branches, isLoadingBranches, searchParams, setSearchParams]);

  // Debounce para búsqueda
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

  // Query de stock para la sucursal activa
  const effectiveBranchId = isValidBranch ? selectedBranchId : "";
  const { data, isLoading, error, refetch, isFetching } = useBranchStock(effectiveBranchId, {
    page,
    limit,
    search: search || undefined,
    categoryId: categoryId || undefined,
    lowStock: alertFilter === "low",
    outOfStock: alertFilter === "out",
    optimalStock: alertFilter === "optimal",
  });

  // Guard de paginación: si la página actual excede el total devuelto, corregir a la página 1
  useEffect(() => {
    if (data?.pagination && data.pagination.totalPages > 0 && page > data.pagination.totalPages) {
      const next = new URLSearchParams(searchParams);
      next.set("page", "1");
      setSearchParams(next, { replace: true });
    }
  }, [data?.pagination?.totalPages, page, searchParams, setSearchParams]);

  const { data: categoriesData } = useCategories({ limit: 100, isActive: true });
  const updateStockMutation = useUpdateBranchStock(effectiveBranchId);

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

  const hrefForPage = (p: number) => {
    const next = new URLSearchParams(searchParams);
    if (p <= 1) next.delete("page");
    else next.set("page", String(p));
    return `?${next.toString()}`;
  };

  // Sucursal actual
  const currentBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId),
    [branches, selectedBranchId],
  );

  // Manejo de cambio rápido de stock (+1 / -1)
  const handleQuickStockChange = (item: BranchProductItem, delta: number) => {
    if (item.stockSource === "recipe") return;
    const newStock = Math.max(0, item.stock + delta);
    updateStockMutation.mutate(
      { productId: item.productId, payload: { stock: newStock } },
      {
        onError: (err) => {
          void alert({ title: "Error al actualizar stock", message: getErrorMessage(err) });
        },
      },
    );
  };

  // Guardar edición manual de stock
  const handleSaveStockInput = (item: BranchProductItem) => {
    setEditingStockId(null);
    if (item.stockSource === "recipe") return;
    if (tempStockValue === item.stock) return;
    updateStockMutation.mutate(
      { productId: item.productId, payload: { stock: Math.max(0, tempStockValue) } },
      {
        onError: (err) => {
          void alert({ title: "Error", message: getErrorMessage(err) });
        },
      },
    );
  };

  // Guardar edición de umbral de alerta
  const handleSaveAlertThreshold = (item: BranchProductItem) => {
    setEditingAlertId(null);
    if (tempAlertValue === item.minStockAlert) return;
    updateStockMutation.mutate(
      { productId: item.productId, payload: { minStockAlert: Math.max(1, tempAlertValue) } },
      {
        onError: (err) => {
          void alert({ title: "Error", message: getErrorMessage(err) });
        },
      },
    );
  };

  // Toggle de disponibilidad en la sucursal
  const handleToggleAvailability = (item: BranchProductItem) => {
    updateStockMutation.mutate(
      { productId: item.productId, payload: { isAvailable: !item.isAvailable } },
      {
        onError: (err) => {
          void alert({ title: "Error al cambiar disponibilidad", message: getErrorMessage(err) });
        },
      },
    );
  };

  // Métricas globales del backend (no se descalabran al filtrar la tabla)
  const stats = useMemo(() => {
    if (data?.summary) {
      return data.summary;
    }
    return { total: 0, optimal: 0, lowStock: 0, outOfStock: 0 };
  }, [data?.summary]);

  // Si no hay sucursales activas en el sistema
  if (!isLoadingBranches && branches.length === 0) {
    return (
      <>
        <SectionHeader
          level="h1"
          title="Control de Stock por Sucursal"
          subtitle="Administrá existencias, umbrales de alerta y disponibilidad por cada punto de despacho."
        />
        <div className="bg-surface/60 backdrop-blur-xl border border-cream/13 rounded-28 p-12 text-center shadow-xl space-y-4">
          <Store className="w-12 h-12 text-cream/30 mx-auto" />
          <h2 className="text-xl font-bold text-cream">No hay sucursales activas</h2>
          <p className="text-sm text-cream/60 max-w-md mx-auto">
            Para gestionar el stock de productos, primero debés tener al menos una sucursal activa en el sistema.
          </p>
          <div className="pt-2">
            <Button to="/admin/sucursales" variant="primary">
              Ir a Gestión de Sucursales
            </Button>
          </div>
        </div>
      </>
    );
  }

  // Barra única de filtros: el selector de pestaña vive acá (y no en una fila
  // aparte) para que todos los desplegables queden alineados. Se reutiliza en
  // ambas pestañas, así siempre se puede volver de "Ingredientes".
  const filtersBar = (
    <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
      {tab === "productos" && (
        <div className="flex-1 max-w-md">
          <InputSearch
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Buscar por nombre de producto..."
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <InputSelect
          value={tab}
          onChange={(value) => updateParam("tab", value)}
          options={[
            { value: "productos", label: "Productos" },
            { value: "ingredientes", label: "Ingredientes" },
          ]}
          aria-label="Tipo de stock"
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[190px]"
        />

        {tab === "productos" && (
          <>
            <InputSelect
              value={categoryId}
              onChange={(value) => updateParam("categoryId", value)}
              options={[
                { value: "", label: "Todas las categorías" },
                ...(categoriesData?.data.map((category) => ({
                  value: category.id,
                  label: category.name,
                })) || []),
              ]}
              placeholder="Todas las categorías"
              size="sm"
              containerClassName="w-full sm:w-auto sm:min-w-[190px]"
            />

            <InputSelect
              value={alertFilter}
              onChange={(value) => updateParam("alert", value)}
              options={ALERT_FILTERS.map((f) => ({
                value: f.value,
                label: f.label,
                dotClass: f.dot,
              }))}
              size="sm"
              containerClassName="w-full sm:w-auto sm:min-w-[190px]"
            />

            {(search || categoryId || alertFilter !== "all") && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const next = new URLSearchParams();
                  if (selectedBranchId) next.set("branchId", selectedBranchId);
                  setSearchParams(next);
                  setSearchInput("");
                }}
                className="text-xs font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1" />
                Limpiar filtros
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      <SectionHeader
        level="h1"
        title="Control de Stock por Sucursal"
        subtitle="Administrá existencias, umbrales de alerta y disponibilidad por cada punto de despacho."
      />

      {/* Selector de Sucursal y Tarjeta de Ubicación */}
      <div className="bg-surface/60 backdrop-blur-xl border border-cream/13 rounded-28 p-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-6 shadow-[2px_4px_16px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cream/50 block mb-1">
              Sucursal Activa
            </span>
            <InputSelect
              value={selectedBranchId}
              onChange={(value) => updateParam("branchId", value)}
              options={branches.map((b) => ({
                value: b.id,
                label: b.name,
              }))}
              placeholder={isLoadingBranches ? "Cargando sucursales..." : "Seleccioná una sucursal"}
              size="md"
              containerClassName="min-w-[260px]"
            />
          </div>
        </div>

        {currentBranch && (
          <div className="flex flex-wrap items-center gap-4 text-xs text-cream/70 border-t md:border-t-0 md:border-l border-cream/10 pt-4 md:pt-0 md:pl-6">
            <div>
              <span className="text-cream/40 block">Dirección:</span>
              <span className="font-semibold text-cream">
                {currentBranch.street} {currentBranch.number}, {currentBranch.city}
              </span>
            </div>
            {currentBranch.phone && (
              <div>
                <span className="text-cream/40 block">Teléfono:</span>
                <span className="font-semibold text-cream">{currentBranch.phone}</span>
              </div>
            )}
            <Badge variant="emerald" className="self-center">
              Sucursal Operativa
            </Badge>
          </div>
        )}
      </div>

      {/* Mini Dashboard de Métricas Globales de la Sucursal */}
      {tab === "productos" && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => updateParam("alert", "all")}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "all"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-cream mb-1">
            <span className="text-xs font-bold tracking-widest">Total Productos</span>
            <Boxes className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-white tabular-nums">
            {stats.total}
          </div>
          <span className="text-[11px] text-cream/50">En catálogo de sucursal</span>
        </button>

        <button
          type="button"
          onClick={() => updateParam("alert", alertFilter === "optimal" ? "all" : "optimal")}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "optimal"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-emerald-400 mb-1">
            <span className="text-xs font-bold tracking-widest">Stock Óptimo</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-emerald-400 tabular-nums">
            {stats.optimal}
          </div>
          <span className="text-[11px] text-cream/50">Por encima de la alerta</span>
        </button>

        <button
          type="button"
          onClick={() => updateParam("alert", alertFilter === "low" ? "all" : "low")}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "low"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-amber-400 mb-1">
            <span className="text-xs font-bold tracking-widest">Stock Bajo (Alerta)</span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-amber-400 tabular-nums">
            {stats.lowStock}
          </div>
          <span className="text-[11px] text-amber-400/70 font-semibold">Requieren reposición</span>
        </button>

        <button
          type="button"
          onClick={() => updateParam("alert", alertFilter === "out" ? "all" : "out")}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "out"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-rose-400 mb-1">
            <span className="text-xs font-bold tracking-widest">Agotados</span>
            <XCircle className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-rose-400 tabular-nums">
            {stats.outOfStock}
          </div>
          <span className="text-[11px] text-rose-400/70 font-semibold">0 unidades disponibles</span>
        </button>
      </div>
      )}

      {/* Barra de Filtros — misma posición y espaciado en ambas pestañas */}
      {filtersBar}

      {tab === "productos" ? (
        <>
      {/* Tabla Interactiva de Stock */}
      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">
        {isFetching && !isLoading && (
          <p role="status" className="sr-only">
            Actualizando stock…
          </p>
        )}
        {isLoading ? (
          <div className="p-12 text-center text-cream/40">
            <div role="status" aria-label="Cargando stock..." className="animate-pulse space-y-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-14 bg-cream/5 rounded-2xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar el stock"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <div role="status" className="p-12 text-center text-cream/40 text-sm font-bold">
            No se encontraron productos para los filtros seleccionados.
          </div>
        ) : (
          <div role="table" aria-label="Control de Stock">
            <div
              role="row"
              className="hidden md:grid grid-cols-[3rem_1.6fr_1fr_1.3fr_1.1fr_1fr_7rem] gap-3 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Foto</span>
              <span role="columnheader">Producto</span>
              <span role="columnheader">Categoría</span>
              <span role="columnheader" className="text-center">Stock Disponible</span>
              <span role="columnheader" className="text-center">Alerta Mínima</span>
              <span role="columnheader" className="text-center">Nivel</span>
              <span role="columnheader" className="text-right">Sucursal</span>
            </div>

            <div className="divide-y divide-white/10">
              {data.data.map((item) => {
                const isOutOfStock = item.stock === 0;
                const isLowStock = !isOutOfStock && item.stock <= item.minStockAlert;
                const isRecipe = item.stockSource === "recipe";

                return (
                  <div
                    key={item.id}
                    role="row"
                    className={`px-5 py-4 flex flex-col md:grid md:grid-cols-[3rem_1.6fr_1fr_1.3fr_1.1fr_1fr_7rem] gap-3 items-start md:items-center text-white transition-colors ${
                      !item.isAvailable
                        ? "opacity-60 bg-white/[0.02]"
                        : isOutOfStock
                          ? "bg-rose-500/[0.04] hover:bg-rose-500/[0.07]"
                          : isLowStock
                            ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.07]"
                            : "hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Imagen */}
                    <div className="shrink-0">
                      {item.product?.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-10 h-10 object-cover rounded-lg border border-cream/15"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-cream/10 border border-cream/15 flex items-center justify-center text-cream/40">
                          <Boxes className="w-5 h-5" />
                        </div>
                      )}
                    </div>

                    {/* Nombre */}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {item.product?.name ?? "Producto desconocido"}
                      </p>
                      {!item.isAvailable && (
                        <span className="text-[11px] font-semibold text-amber-300">
                          Pausado en esta sucursal
                        </span>
                      )}
                      {isRecipe && (
                        <span className="block text-[11px] text-cream/50 truncate">
                          {item.limitingIngredient
                            ? `Limita: ${item.limitingIngredient.ingredientName} (${item.limitingIngredient.stock} ${item.limitingIngredient.unit})`
                            : "Se calcula desde la receta"}
                        </span>
                      )}
                    </div>

                    {/* Categoría */}
                    <div className="text-sm text-white font-semibold truncate">
                      {item.product?.category?.name || "Sin categoría"}
                    </div>

                    {/* Control de Stock +/- y Click to edit */}
                    {isRecipe ? (
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span
                          className="w-16 h-8 rounded-lg bg-cream/10 border border-dashed border-cream/25 font-black text-sm flex items-center justify-center text-cream"
                          title="El stock se calcula desde la receta y los ingredientes"
                        >
                          {item.stock}
                        </span>
                        <span className="text-[10px] text-cream/45 font-semibold">
                          unidades
                        </span>
                      </div>
                    ) : (
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickStockChange(item, -1)}
                        disabled={item.stock <= 0 || updateStockMutation.isPending}
                        className="w-8 h-8 rounded-lg border border-cream/20 bg-cream/5 hover:bg-cream/15 text-cream flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Restar 1 unidad"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      {editingStockId === item.id ? (
                        <input
                          type="number"
                          autoFocus
                          min="0"
                          value={tempStockValue}
                          onChange={(e) => setTempStockValue(Number(e.target.value))}
                          onBlur={() => handleSaveStockInput(item)}
                          onKeyDown={(e) => e.key === "Enter" && handleSaveStockInput(item)}
                          className="w-16 h-8 text-center text-sm font-black bg-black border-1.5 border-brand rounded-full text-white focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStockId(item.id);
                            setTempStockValue(item.stock);
                          }}
                          className="w-16 h-8 rounded-lg bg-cream/10 hover:bg-cream/15 border border-cream/15 font-black text-sm flex items-center justify-center cursor-pointer transition-colors text-white"
                          title="Hacé clic para escribir cantidad exacta"
                        >
                          {item.stock}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleQuickStockChange(item, 1)}
                        disabled={updateStockMutation.isPending}
                        className="w-8 h-8 rounded-lg border border-cream/20 bg-cream/5 hover:bg-cream/15 text-cream flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Sumar 1 unidad"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    )}

                    {/* Umbral de Alerta */}
                    <div className="flex items-center justify-center">
                      {editingAlertId === item.id ? (
                        <input
                          type="number"
                          autoFocus
                          min="1"
                          value={tempAlertValue}
                          onChange={(e) => setTempAlertValue(Number(e.target.value))}
                          onBlur={() => handleSaveAlertThreshold(item)}
                          onKeyDown={(e) => e.key === "Enter" && handleSaveAlertThreshold(item)}
                          className="w-16 h-8 text-center text-xs font-bold bg-black border-1.5 border-amber-400 rounded-full text-white focus:outline-none"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAlertId(item.id);
                            setTempAlertValue(item.minStockAlert);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-cream/5 border border-dashed border-cream/20 hover:border-amber-400 text-xs text-cream/80 hover:text-cream cursor-pointer transition-colors"
                          title="Hacé clic para modificar umbral de alerta"
                        >
                          ≤ {item.minStockAlert} u.
                        </button>
                      )}
                    </div>

                    {/* Badge de Nivel de Stock */}
                    <div className="flex items-center justify-center">
                      {!item.isAvailable ? (
                        <Badge variant="gray">Pausado</Badge>
                      ) : isOutOfStock ? (
                        <Badge variant="rose" className="font-extrabold">
                          Agotado
                        </Badge>
                      ) : isLowStock ? (
                        <Badge variant="sun" className="font-bold">
                          Stock Bajo
                        </Badge>
                      ) : (
                        <Badge variant="emerald" className="font-bold">
                          Normal
                        </Badge>
                      )}
                    </div>

                    {/* Toggle de Disponibilidad en Sucursal */}
                    <div className="flex items-center justify-end w-full md:w-auto">
                      <Button
                        variant={item.isAvailable ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleToggleAvailability(item)}
                        disabled={updateStockMutation.isPending}
                        className="text-xs font-bold"
                        title={item.isAvailable ? "Pausar en esta sucursal" : "Habilitar en esta sucursal"}
                      >
                        <Power className="w-3.5 h-3.5 mr-1" />
                        {item.isAvailable ? "Pausar" : "Activar"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Paginación */}
      {data && data.pagination.total > 0 && (
        <div className="pt-2">
          <Pagination
            page={page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            shown={data.data.length}
            entityLabel="productos"
            hrefForPage={hrefForPage}
          />
        </div>
      )}
        </>
      ) : (
        <BranchIngredientsPanel branchId={effectiveBranchId} />
      )}
    </>
  );
}
