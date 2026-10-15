import { Pencil, Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import {
  useAdminOrderStatuses,
  useDeleteOrderStatusConfig,
  useSetOrderStatusActive,
  type AdminOrderStatusDto,
} from "../../services/orderStatuses";

// Señales de comportamiento que definen los flags del catálogo. Si un estado
// no tiene ninguna, la celda muestra "—" (sigue siendo configurable después).
const SIGNAL_BADGES: {
  key: keyof AdminOrderStatusDto;
  label: string;
  variant: "blue" | "rose" | "violet" | "sun";
}[] = [
  { key: "isTerminal", label: "Terminal", variant: "blue" },
  { key: "isCancellation", label: "Cancelación", variant: "rose" },
  { key: "countsAsSale", label: "Es venta", variant: "violet" },
  { key: "clientCancellable", label: "Cliente cancela", variant: "sun" },
];

export default function AdminEstadosPedidoPage() {
  const { confirm, alert } = useModal();
  const { data, isLoading, error, refetch } = useAdminOrderStatuses();
  const setStatusActive = useSetOrderStatusActive();
  const deleteStatus = useDeleteOrderStatusConfig();

  const handleSetStatus = async (target: {
    id: string;
    name: string;
    active: boolean;
  }) => {
    if (!target.active) {
      setStatusActive.mutate(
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
      title: "Desactivar estado",
      message: `¿Seguro que querés desactivar ${target.name}? Deja de ofrecerse en el flujo de pedidos y en los filtros, pero se conserva en los pedidos existentes.`,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    setStatusActive.mutate(
      { id: target.id, isActive: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar estado",
      message: `¿Seguro que querés eliminar ${target.name}? Solo se puede si ningún pedido lo usa; si está en uso, desactivalo en su lugar.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteStatus.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "No se pudo eliminar", message: getErrorMessage(err) });
      },
    });
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Estados de pedido"
        subtitle="Configurá los estados por los que puede pasar un pedido y sus transiciones."
        action={
          <Button
            to="/admin/estados-pedidos/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Nuevo estado
          </Button>
        }
      />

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
              title="Error al cargar los estados"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !data?.length ? (
          <div
            role="status"
            className="p-8 text-center text-cream/40 text-sm font-bold"
          >
            No hay estados para mostrar.
          </div>
        ) : (
          <div role="table" aria-label="Estados de pedido">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.4fr_0.4fr_1.6fr_1.3fr_0.7fr_auto] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Estado</span>
              <span role="columnheader">Orden</span>
              <span role="columnheader">Transiciones hacia</span>
              <span role="columnheader">Señales</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.map((status) => {
                const signals = SIGNAL_BADGES.filter((signal) =>
                  status[signal.key],
                );
                return (
                  <div
                    key={status.id}
                    role="row"
                    className="grid grid-cols-[auto_1fr] md:grid-cols-[1.4fr_0.4fr_1.6fr_1.3fr_0.7fr_auto] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center bg-white/10 backdrop-blur-sm hover:bg-white/15 text-white transition-colors"
                  >
                    <div
                      role="cell"
                      className="flex items-center justify-between gap-2 min-w-0"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rounded-full shrink-0 border border-white/25"
                          style={
                            status.color
                              ? { backgroundColor: status.color }
                              : undefined
                          }
                        />
                        <span className="text-sm font-semibold truncate">
                          {status.name}
                        </span>
                        {status.isSystem && (
                          <Badge variant="gray">Sistema</Badge>
                        )}
                      </span>
                      <span className="md:hidden shrink-0">
                        <Badge variant={status.isActive ? "primary" : "gray"}>
                          {status.isActive ? "Activo" : "Inactivo"}
                        </Badge>
                      </span>
                    </div>
                    <div role="cell" className="min-w-0">
                      <span className="text-sm text-white font-semibold tabular-nums">
                        {status.sortOrder}
                      </span>
                    </div>
                    <div role="cell" className="min-w-0">
                      <span className="text-xs text-white/70 truncate block">
                        {status.transitions?.length
                          ? status.transitions.join(", ")
                          : "—"}
                      </span>
                    </div>
                    <div role="cell" className="hidden md:flex flex-wrap gap-1">
                      {signals.length ? (
                        signals.map((signal) => (
                          <Badge key={signal.key} variant={signal.variant}>
                            {signal.label}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-white/50">—</span>
                      )}
                    </div>
                    <div role="cell" className="hidden md:block">
                      <Badge variant={status.isActive ? "primary" : "gray"}>
                        {status.isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                    <div
                      role="cell"
                      className="col-span-2 md:col-span-1 flex items-center justify-end gap-1"
                    >
                      <RowActions
                        label={`Acciones de ${status.name}`}
                        items={[
                          {
                            label: "Editar",
                            icon: (
                              <Pencil className="w-4 h-4" aria-hidden="true" />
                            ),
                            to: `/admin/estados-pedidos/${status.id}/editar`,
                          },
                          ...(status.isActive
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
                                      id: status.id,
                                      name: status.name,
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
                                      id: status.id,
                                      name: status.name,
                                      active: false,
                                    }),
                                },
                              ]),
                          {
                            label: "Eliminar",
                            icon: (
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            ),
                            onClick: () =>
                              handleDelete({ id: status.id, name: status.name }),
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
    </>
  );
}
