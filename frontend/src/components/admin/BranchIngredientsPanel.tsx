import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Minus,
  Plus,
  Power,
  RotateCcw,
  XCircle,
} from "lucide-react";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import ErrorState from "../ui/ErrorState";
import { InputSearch } from "../ui/InputSearch";
import { InputSelect } from "../ui/InputSelect";
import Pagination from "../ui/Pagination";
import { useModal } from "../../context/ModalContext";
import {
  useBranchIngredients,
  useUpdateBranchIngredient,
} from "../../services/branchStock";
import { getErrorMessage } from "../../services/api";
import type { BranchIngredientItem } from "../../types/branchStock";

const ALERT_FILTERS = [
  { value: "all", label: "Todos los niveles" },
  { value: "optimal", label: "Stock óptimo", dot: "bg-emerald-400" },
  { value: "low", label: "Stock bajo (Alerta)", dot: "bg-amber-400" },
  { value: "out", label: "Agotados", dot: "bg-rose-500" },
];

interface BranchIngredientsPanelProps {
  branchId: string;
}

export default function BranchIngredientsPanel({
  branchId,
}: BranchIngredientsPanelProps) {
  const { alert } = useModal();
  const [searchParams, setSearchParams] = useSearchParams();

  const page = Number(searchParams.get("ipage")) || 1;
  const limit = 10;
  const search = searchParams.get("isearch") || "";
  const alertFilter = searchParams.get("ialert") || "all";

  const [searchInput, setSearchInput] = useState(search);
  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [tempStockValue, setTempStockValue] = useState(0);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);
  const [tempAlertValue, setTempAlertValue] = useState(5);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "ipage") next.set("ipage", "1");
    setSearchParams(next);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("isearch") || "";
      if (searchInput.trim() !== cur) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set("isearch", searchInput.trim());
        else next.delete("isearch");
        next.set("ipage", "1");
        setSearchParams(next);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  const { data, isLoading, error, refetch, isFetching } = useBranchIngredients(
    branchId,
    {
      page,
      limit,
      search: search || undefined,
      lowStock: alertFilter === "low",
      outOfStock: alertFilter === "out",
      optimalStock: alertFilter === "optimal",
    },
  );

  const updateIngredient = useUpdateBranchIngredient(branchId);

  useEffect(() => {
    if (
      data?.pagination &&
      data.pagination.totalPages > 0 &&
      page > data.pagination.totalPages
    ) {
      const next = new URLSearchParams(searchParams);
      next.set("ipage", "1");
      setSearchParams(next, { replace: true });
    }
  }, [data?.pagination?.totalPages, page, searchParams, setSearchParams]);

  const stats = useMemo(
    () => data?.summary ?? { total: 0, optimal: 0, lowStock: 0, outOfStock: 0 },
    [data?.summary],
  );

  const handleQuickStockChange = (
    item: BranchIngredientItem,
    delta: number,
  ) => {
    updateIngredient.mutate(
      {
        ingredientId: item.ingredientId,
        payload: { stock: Math.max(0, item.stock + delta) },
      },
      {
        onError: (err) => {
          void alert({
            title: "Error al actualizar stock",
            message: getErrorMessage(err),
          });
        },
      },
    );
  };

  const handleSaveStockInput = (item: BranchIngredientItem) => {
    setEditingStockId(null);
    if (tempStockValue === item.stock) return;
    updateIngredient.mutate(
      {
        ingredientId: item.ingredientId,
        payload: { stock: Math.max(0, tempStockValue) },
      },
      {
        onError: (err) => {
          void alert({ title: "Error", message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleSaveAlertThreshold = (item: BranchIngredientItem) => {
    setEditingAlertId(null);
    if (tempAlertValue === item.minStockAlert) return;
    updateIngredient.mutate(
      {
        ingredientId: item.ingredientId,
        payload: { minStockAlert: Math.max(0, tempAlertValue) },
      },
      {
        onError: (err) => {
          void alert({ title: "Error", message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleToggleAvailability = (item: BranchIngredientItem) => {
    updateIngredient.mutate(
      {
        ingredientId: item.ingredientId,
        payload: { isAvailable: !item.isAvailable },
      },
      {
        onError: (err) => {
          void alert({
            title: "Error al cambiar disponibilidad",
            message: getErrorMessage(err),
          });
        },
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            updateParam("ialert", "all");
          }}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "all"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-cream mb-1">
            <span className="text-xs font-bold tracking-widest">
              Total Ingredientes
            </span>
            <Boxes className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-white tabular-nums">
            {stats.total}
          </div>
          <span className="text-[11px] text-cream/50">
            Asignados a esta sucursal
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            updateParam(
              "ialert",
              alertFilter === "optimal" ? "all" : "optimal",
            );
          }}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "optimal"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-emerald-400 mb-1">
            <span className="text-xs font-bold tracking-widest">
              Stock Óptimo
            </span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-emerald-400 tabular-nums">
            {stats.optimal}
          </div>
          <span className="text-[11px] text-cream/50">
            Por encima de la alerta
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            updateParam("ialert", alertFilter === "low" ? "all" : "low");
          }}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "low"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-amber-400 mb-1">
            <span className="text-xs font-bold tracking-widest">
              Stock Bajo (Alerta)
            </span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-amber-400 tabular-nums">
            {stats.lowStock}
          </div>
          <span className="text-[11px] text-amber-400/70 font-semibold">
            Requieren reposición
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            updateParam("ialert", alertFilter === "out" ? "all" : "out");
          }}
          className={`rounded-20 border-1.5 px-5 py-4 text-left transition-all cursor-pointer ${
            alertFilter === "out"
              ? "bg-cream/10 border-brand/60 ring-2 ring-brand/40"
              : "bg-surface/40 border-cream/15 hover:bg-cream/5"
          }`}
        >
          <div className="flex items-center justify-between text-rose-400 mb-1">
            <span className="text-xs font-bold tracking-widest">
              Agotados
            </span>
            <XCircle className="w-4 h-4" />
          </div>
          <div className="font-body font-extrabold text-2xl mt-1 text-rose-400 tabular-nums">
            {stats.outOfStock}
          </div>
          <span className="text-[11px] text-rose-400/70 font-semibold">
            0 unidades disponibles
          </span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="flex-1 max-w-md">
          <InputSearch
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Buscar por nombre de ingrediente..."
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <InputSelect
            value={alertFilter}
            onChange={(value) => {
              updateParam("ialert", value);
            }}
            options={ALERT_FILTERS.map((filter) => ({
              value: filter.value,
              label: filter.label,
              dotClass: filter.dot,
            }))}
            size="sm"
            containerClassName="w-full sm:w-auto sm:min-w-[190px]"
          />

          {(search || alertFilter !== "all") && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete("isearch");
                next.delete("ialert");
                next.set("ipage", "1");
                setSearchParams(next);
                setSearchInput("");
              }}
              className="text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Limpiar filtros
            </Button>
          )}
        </div>
      </div>

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">
        {isFetching && !isLoading && (
          <p role="status" className="sr-only">
            Actualizando stock de ingredientes…
          </p>
        )}
        {isLoading ? (
          <div className="p-12 text-center text-cream/40">
            <div
              role="status"
              aria-label="Cargando ingredientes..."
              className="animate-pulse space-y-4"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-14 bg-cream/5 rounded-2xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar el stock de ingredientes"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.data.length ? (
          <div
            role="status"
            className="p-12 text-center text-cream/40 text-sm font-bold"
          >
            No se encontraron ingredientes para los filtros seleccionados.
          </div>
        ) : (
          <div role="table" aria-label="Stock de Ingredientes">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.8fr_0.7fr_1.3fr_1.1fr_1fr_7rem] gap-3 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Ingrediente</span>
              <span role="columnheader">Unidad</span>
              <span role="columnheader" className="text-center">
                Stock Disponible
              </span>
              <span role="columnheader" className="text-center">
                Alerta Mínima
              </span>
              <span role="columnheader" className="text-center">
                Nivel
              </span>
              <span role="columnheader" className="text-right">
                Sucursal
              </span>
            </div>

            <div className="divide-y divide-white/10">
              {data.data.map((item) => {
                const isOutOfStock = item.stock === 0;
                const isLowStock =
                  !isOutOfStock && item.stock <= item.minStockAlert;

                return (
                  <div
                    key={item.id}
                    role="row"
                    className={`px-5 py-4 flex flex-col md:grid md:grid-cols-[1.8fr_0.7fr_1.3fr_1.1fr_1fr_7rem] gap-3 items-start md:items-center text-white transition-colors ${
                      !item.isAvailable
                        ? "opacity-60 bg-white/[0.02]"
                        : isOutOfStock
                          ? "bg-rose-500/[0.04] hover:bg-rose-500/[0.07]"
                          : isLowStock
                            ? "bg-amber-500/[0.04] hover:bg-amber-500/[0.07]"
                            : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {item.ingredient.name}
                      </p>
                      {!item.isAvailable && (
                        <span className="text-[11px] font-semibold text-amber-300">
                          Pausado en esta sucursal
                        </span>
                      )}
                    </div>

                    <div className="text-sm text-white font-semibold truncate">
                      {item.ingredient.unit}
                    </div>

                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickStockChange(item, -1)}
                        disabled={
                          item.stock <= 0 || updateIngredient.isPending
                        }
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
                          onChange={(event) =>
                            setTempStockValue(Number(event.target.value))
                          }
                          onBlur={() => handleSaveStockInput(item)}
                          onKeyDown={(event) =>
                            event.key === "Enter" &&
                            handleSaveStockInput(item)
                          }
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
                        disabled={updateIngredient.isPending}
                        className="w-8 h-8 rounded-lg border border-cream/20 bg-cream/5 hover:bg-cream/15 text-cream flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                        title="Sumar 1 unidad"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-center">
                      {editingAlertId === item.id ? (
                        <input
                          type="number"
                          autoFocus
                          min="0"
                          value={tempAlertValue}
                          onChange={(event) =>
                            setTempAlertValue(Number(event.target.value))
                          }
                          onBlur={() => handleSaveAlertThreshold(item)}
                          onKeyDown={(event) =>
                            event.key === "Enter" &&
                            handleSaveAlertThreshold(item)
                          }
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

                    <div className="flex items-center justify-center">
                      {!item.isAvailable ? (
                        <Badge variant="gray">Pausado</Badge>
                      ) : isOutOfStock ? (
                        <Badge
                          variant="rose"
                          className="font-extrabold"
                        >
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

                    <div className="flex items-center justify-end w-full md:w-auto">
                      <Button
                        variant={item.isAvailable ? "secondary" : "primary"}
                        size="sm"
                        onClick={() => handleToggleAvailability(item)}
                        disabled={updateIngredient.isPending}
                        className="text-xs font-bold"
                        title={
                          item.isAvailable
                            ? "Pausar en esta sucursal"
                            : "Habilitar en esta sucursal"
                        }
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

      {data && data.pagination.total > 0 && (
        <div className="pt-2">
          <Pagination
            page={page}
            totalPages={data.pagination.totalPages}
            total={data.pagination.total}
            shown={data.data.length}
            entityLabel="ingredientes"
            hrefForPage={(p) => {
              const next = new URLSearchParams(searchParams);
              if (p <= 1) next.delete("ipage");
              else next.set("ipage", String(p));
              const qs = next.toString();
              return qs ? `?${qs}` : "?";
            }}
          />
        </div>
      )}
    </div>
  );
}
