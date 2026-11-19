import { Archive, ArchiveRestore, Pencil, Plus, ToggleLeft, ToggleRight } from "lucide-react";
import { useState } from "react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import { getErrorMessage } from "../../services/api";
import {
  useAdminOrderStatuses,
  useDeleteOrderStatusConfig,
  useRestoreOrderStatus,
  useSetOrderStatusActive,
} from "../../services/orderStatuses";

export default function AdminEstadosPedidoPage() {
  const { alert } = useModal();
  const { confirmAction } = useConfirm();
  const { data, isLoading, error, refetch } = useAdminOrderStatuses();
  const setStatusActive = useSetOrderStatusActive();
  const archiveStatus = useDeleteOrderStatusConfig();
  const restoreStatus = useRestoreOrderStatus();
  const [showArchived, setShowArchived] = useState(false);

  const visibleStatuses = (data ?? [])
    .filter((status) => showArchived || !status.isArchived)
    .sort(
      (a, b) =>
        Number(a.isArchived) - Number(b.isArchived) ||
        a.sortOrder - b.sortOrder,
    );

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
    const ok = await confirmAction({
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
    const ok = await confirmAction({
      title: "Archivar estado",
      message: `¿Seguro que querés archivar ${target.name}? Deja de ofrecerse en el flujo y en los filtros, pero los pedidos e historiales existentes lo siguen resolviendo. Podés restaurarlo después.`,
      confirmLabel: "Archivar",
    });
    if (!ok) return;
    archiveStatus.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "No se pudo archivar", message: getErrorMessage(err) });
      },
    });
  };

  const handleRestore = (target: { id: string; name: string }) => {
    restoreStatus.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "No se pudo restaurar", message: getErrorMessage(err) });
      },
    });
  };

  const statusBadges = (status: (typeof visibleStatuses)[number]) => {
    const badges: { key: string; label: string; variant: "primary" | "gray" | "secondary" }[] = [];
    if (status.isArchived) badges.push({ key: "archived", label: "Archivado", variant: "gray" });
    else badges.push({ key: "active", label: status.isActive ? "Activo" : "Inactivo", variant: status.isActive ? "primary" : "gray" });
    if (status.isInitial) badges.push({ key: "initial", label: "Inicial", variant: "secondary" });
    if (status.isCompleted) badges.push({ key: "completed", label: "Completado", variant: "secondary" });
    if (status.triggersDeliveryEta) badges.push({ key: "eta", label: "ETA", variant: "secondary" });
    if (status.isSystem) badges.push({ key: "system", label: "Sistema", variant: "gray" });
    return badges;
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Estados de pedido"
        subtitle="Configurá los estados por los que puede pasar un pedido y sus transiciones."
        action={
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 self-start">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setShowArchived((value) => !value)}
            >
              <Archive className="w-4 h-4" aria-hidden="true" />
              {showArchived ? "Ocultar archivados" : "Ver archivados"}
            </Button>
            <Button to="/admin/estados-pedidos/nuevo" variant="primary" size="md">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Nuevo estado
            </Button>
          </div>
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
        ) : !visibleStatuses.length ? (
          <EmptyState
            title={
              showArchived
                ? "No hay estados para mostrar."
                : "No hay estados activos. Activá «Ver archivados» para restaurar uno."
            }
          />
        ) : (
          <div role="table" aria-label="Estados de pedido">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.4fr_0.4fr_1.6fr_0.7fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Estado</span>
              <span role="columnheader">Orden</span>
              <span role="columnheader">Transiciones hacia</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {visibleStatuses.map((status) => {
                const badges = statusBadges(status);
                const stateBadge =
                  badges.find((badge) => badge.key === "active" || badge.key === "archived") ??
                  { key: "active", label: "Activo", variant: "primary" as const };
                const roleBadges = badges.filter(
                  (badge) => badge.key !== "active" && badge.key !== "archived",
                );
                return (
                  <div
                    key={status.id}
                    role="row"
                    className="grid grid-cols-[auto_1fr] md:grid-cols-[1.4fr_0.4fr_1.6fr_0.7fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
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
                        {roleBadges.map((badge) => (
                          <Badge key={badge.key} variant={badge.variant}>
                            {badge.label}
                          </Badge>
                        ))}
                      </span>
                      <span className="md:hidden shrink-0">
                        <Badge variant={stateBadge.variant}>
                          {stateBadge.label}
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
                      {status.usage && (
                        <span className="text-[11px] text-white/40 block">
                          {status.usage.orders} pedido(s) ·{" "}
                          {status.usage.histories} historial(es)
                        </span>
                      )}
                    </div>
                    <div role="cell" className="hidden md:block">
                      <Badge variant={stateBadge.variant}>
                        {stateBadge.label}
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
                          ...(status.isArchived
                            ? [
                                {
                                  label: "Restaurar",
                                  icon: (
                                    <ArchiveRestore
                                      className="w-4 h-4"
                                      aria-hidden="true"
                                    />
                                  ),
                                  onClick: () =>
                                    handleRestore({
                                      id: status.id,
                                      name: status.name,
                                    }),
                                },
                              ]
                            : [
                                status.isActive
                                  ? {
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
                                        handleSetStatus({
                                          id: status.id,
                                          name: status.name,
                                          active: false,
                                        }),
                                    },
                                {
                                  label: "Archivar",
                                  icon: (
                                    <Archive
                                      className="w-4 h-4"
                                      aria-hidden="true"
                                    />
                                  ),
                                  onClick: () =>
                                    handleDelete({
                                      id: status.id,
                                      name: status.name,
                                    }),
                                },
                              ]),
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
