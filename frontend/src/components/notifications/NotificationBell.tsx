import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BellOff,
  CheckCheck,
  ShoppingBag,
  Clock,
  XCircle,
  AlertTriangle,
  Tag,
  Monitor,
  BellRing,
} from "lucide-react";
import { useBrowserNotifications } from "../../hooks/useBrowserNotifications";
import { useNotifications, useMarkNotificationAsRead, useMarkAllNotificationsAsRead } from "../../services/notifications";
import type { NotificationItem } from "../../types/notification";

function formatRelativeTime(dateStr: string): string {
  try {
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60) return "Recién";
    if (diff < 3600) return `Hace ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `Hace ${Math.floor(diff / 3600)} h`;
    return `Hace ${Math.floor(diff / 86400)} d`;
  } catch {
    return "";
  }
}

function isStockOut(item: NotificationItem): boolean {
  if (item.type !== "stock_alert") return false;
  if (item.title && (item.title.toLowerCase().includes("agotado") || item.title.toLowerCase().includes("agotada"))) return true;
  if (item.metadata?.remainingStock === 0) return true;
  return false;
}

function getNotificationIcon(item: NotificationItem) {
  if (isStockOut(item)) {
    return <XCircle className="w-4 h-4 text-rose-400" />;
  }

  switch (item.type) {
    case "order_new":
      return <ShoppingBag className="w-4 h-4 text-emerald-400" />;
    case "order_status":
      return <Clock className="w-4 h-4 text-sky-400" />;
    case "order_cancelled":
      return <XCircle className="w-4 h-4 text-rose-400" />;
    case "stock_alert":
      return <AlertTriangle className="w-4 h-4 text-amber-400" />;
    case "promotion":
      return <Tag className="w-4 h-4 text-purple-400" />;
    default:
      return <Bell className="w-4 h-4 text-cream" />;
  }
}

function getNotificationBg(item: NotificationItem) {
  if (isStockOut(item)) {
    return "bg-rose-500/15 border-rose-500/30";
  }

  switch (item.type) {
    case "order_new":
      return "bg-emerald-500/15 border-emerald-500/30";
    case "order_status":
      return "bg-sky-500/15 border-sky-500/30";
    case "order_cancelled":
      return "bg-rose-500/15 border-rose-500/30";
    case "stock_alert":
      return "bg-amber-500/15 border-amber-500/30";
    case "promotion":
      return "bg-purple-500/15 border-purple-500/30";
    default:
      return "bg-cream/10 border-cream/20";
  }
}

type NotificationBellProps = {
  /**
   * Ancla el panel al ancestro posicionado (por ejemplo el contenedor del
   * header) en lugar de a la campana. Necesario cuando hay otros botones a la
   * derecha de la campana, para que el panel no se salga del viewport.
   */
  anchorToParent?: boolean;
};

export default function NotificationBell({
  anchorToParent = false,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filterUnread, setFilterUnread] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const { data, isLoading } = useNotifications({ limit: 30 });
  const markAsReadMutation = useMarkNotificationAsRead();
  const markAllMutation = useMarkAllNotificationsAsRead();
  const { supported, permission, isEnabled, requestPermission, toggle } = useBrowserNotifications();

  const notifications = data?.data || [];
  const unreadCount = data?.unreadCount || 0;

  const filteredNotifications = filterUnread
    ? notifications.filter((n) => !n.isRead)
    : notifications;

  // Cerrar al hacer clic afuera
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  // Manejo de clic en una notificación
  const handleItemClick = (item: NotificationItem) => {
    if (!item.isRead) {
      markAsReadMutation.mutate(item.id);
    }
    setIsOpen(false);
    if (item.link) {
      navigate(item.link);
    }
  };

  const handleMarkAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (unreadCount > 0) {
      markAllMutation.mutate();
    }
  };

  return (
    <div
      className={anchorToParent ? "inline-block" : "relative inline-block"}
      ref={containerRef}
    >
      {/* Botón Campana */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-11 h-11 rounded-full border-1.5 border-cream/13 bg-cream/6 text-cream hover:bg-cream/10 flex items-center justify-center relative cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-brand/40"
        aria-label="Abrir panel de notificaciones"
        aria-expanded={isOpen}
      >
        <Bell className="w-5 h-5 text-cream/90" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-brand text-white text-[10px] font-black rounded-full min-w-[19px] h-[19px] flex items-center justify-center px-1 shadow-md animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div
          className={`absolute mt-3 max-h-[calc(100dvh-6rem)] max-w-96 rounded-2xl bg-surface/95 backdrop-blur-2xl border border-cream/15 text-cream shadow-[0_12px_40px_rgba(0,0,0,0.6)] z-50 overflow-hidden flex flex-col ${
            anchorToParent
              ? "right-4 sm:right-8 w-[calc(100%-2rem)] sm:w-96"
              : "right-0 w-[calc(100vw-2rem)] sm:w-96"
          }`}
        >
          {/* Header del Dropdown */}
          <div className="px-5 py-4 border-b border-cream/10 flex items-center justify-between gap-2 bg-white/[0.02]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-bold text-sm tracking-wide text-cream truncate">Notificaciones</span>
              {unreadCount > 0 && (
                <span className="bg-brand/20 border border-brand/40 text-brand text-[11px] font-black px-2 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                  {unreadCount} nuevas
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={markAllMutation.isPending}
                className="text-xs text-cream/60 hover:text-cream flex items-center gap-1 cursor-pointer transition-colors font-medium disabled:opacity-50 shrink-0 whitespace-nowrap"
                title="Marcar todas como leídas"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Leer todas</span>
              </button>
            )}
          </div>

          {/* Filtros Rápidos (Todas / No leídas) */}
          <div className="px-5 py-2.5 bg-black/20 border-b border-cream/8 flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setFilterUnread(false)}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                !filterUnread ? "bg-cream/15 text-cream" : "text-cream/50 hover:text-cream"
              }`}
            >
              Todas ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterUnread(true)}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                filterUnread ? "bg-cream/15 text-cream" : "text-cream/50 hover:text-cream"
              }`}
            >
              No leídas ({unreadCount})
            </button>
          </div>

          {/* Alertas de Escritorio de Chrome en Segundo Plano */}
          {supported && (
            <div className="px-5 py-2 bg-white/[0.02] border-b border-cream/8 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Monitor className="w-3.5 h-3.5 text-cream/50 shrink-0" />
                <span className="text-[11px] text-cream/70 truncate">
                  Alertas en segundo plano
                </span>
              </div>

              {permission === "denied" ? (
                <span
                  className="text-[10px] text-rose-400 font-medium px-2 py-0.5 rounded bg-rose-500/10 border border-rose-500/20"
                  title="Permiso bloqueado en la configuración de tu navegador"
                >
                  Bloqueadas en Chrome
                </span>
              ) : isEnabled ? (
                <button
                  type="button"
                  onClick={toggle}
                  className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 transition-colors cursor-pointer"
                  title="Clic para silenciar alertas de escritorio"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Activas</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={requestPermission}
                  className="text-[11px] font-bold text-cream/90 hover:text-cream flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-brand/30 hover:bg-brand/50 border border-brand/50 transition-colors cursor-pointer shadow-sm"
                  title="Permite recibir avisos cuando estés trabajando en otra pestaña o ventana"
                >
                  <BellRing className="w-3 h-3 text-brand" />
                  <span>Activar</span>
                </button>
              )}
            </div>
          )}

          {/* Lista de Notificaciones */}
          <div className="max-h-80 min-h-0 overflow-y-auto divide-y divide-cream/8 scroll-area">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-cream/40">Cargando notificaciones...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-2">
                <BellOff className="w-8 h-8 text-cream/25 mx-auto" />
                <p className="text-xs text-cream/50 font-medium">
                  {filterUnread ? "No tenés notificaciones pendientes." : "No tenés notificaciones aún."}
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`p-4 flex items-start gap-3.5 cursor-pointer transition-colors ${
                    !item.isRead
                      ? "bg-cream/[0.04] hover:bg-cream/[0.08]"
                      : "opacity-75 hover:opacity-100 hover:bg-white/[0.02]"
                  }`}
                >
                  {/* Ícono temático */}
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${getNotificationBg(
                      item,
                    )}`}
                  >
                    {getNotificationIcon(item)}
                  </div>

                  {/* Contenido */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <h4 className="text-xs font-bold text-cream truncate">{item.title}</h4>
                      <span className="text-[10px] text-cream/40 shrink-0 tabular-nums">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-cream/70 line-clamp-2 leading-relaxed">{item.message}</p>
                  </div>

                  {/* Dot de No Leída */}
                  {!item.isRead && (
                    <span className="w-2 h-2 rounded-full bg-brand shrink-0 mt-1.5 shadow-sm" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
