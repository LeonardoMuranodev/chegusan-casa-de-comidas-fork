import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Clock,
  ShoppingBag,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import { useSocket, ToastItem } from "../../context/SocketContext";

function isStockOutToast(toast: ToastItem): boolean {
  if (toast.type !== "stock_alert") return false;
  if (toast.title && (toast.title.toLowerCase().includes("agotado") || toast.title.toLowerCase().includes("agotada"))) return true;
  return false;
}

function getToastIcon(toast: ToastItem) {
  if (isStockOutToast(toast)) {
    return <XCircle className="w-4 h-4 text-rose-400" />;
  }

  switch (toast.type) {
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

function getToastBadgeColor(toast: ToastItem) {
  if (isStockOutToast(toast)) {
    return "border-rose-500/40 bg-rose-500/10 text-rose-300";
  }

  switch (toast.type) {
    case "order_new":
      return "border-emerald-500/40 bg-emerald-500/10 text-emerald-300";
    case "order_status":
      return "border-sky-500/40 bg-sky-500/10 text-sky-300";
    case "order_cancelled":
      return "border-rose-500/40 bg-rose-500/10 text-rose-300";
    case "stock_alert":
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
    case "promotion":
      return "border-purple-500/40 bg-purple-500/10 text-purple-300";
    default:
      return "border-cream/20 bg-cream/10 text-cream";
  }
}

const ToastCard: React.FC<{
  toast: ToastItem;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const handleClick = () => {
    onDismiss(toast.id);
    if (toast.link) {
      navigate(toast.link);
    }
  };

  return (
    <div
      onClick={handleClick}
      className={`pointer-events-auto w-84 sm:w-96 rounded-2xl p-4 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-2xl border transition-all duration-300 cursor-pointer hover:scale-[1.02] flex items-start gap-3.5 relative overflow-hidden bg-surface/95 ${getToastBadgeColor(
        toast,
      )}`}
      style={{ animation: "slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)" }}
      role="alert"
    >
      {/* Icono temático */}
      <div className="w-9 h-9 rounded-xl border border-cream/15 bg-black/30 flex items-center justify-center shrink-0 mt-0.5">
        {getToastIcon(toast)}
      </div>

      {/* Contenido */}
      <div className="flex-1 min-w-0 pr-4">
        <h4 className="text-xs font-bold text-cream truncate mb-0.5">{toast.title}</h4>
        <p className="text-xs text-cream/80 line-clamp-2 leading-relaxed">{toast.message}</p>
      </div>

      {/* Botón cerrar */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss(toast.id);
        }}
        className="w-6 h-6 rounded-lg text-cream/50 hover:text-cream hover:bg-cream/10 flex items-center justify-center transition-colors shrink-0"
        aria-label="Cerrar notificación"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Barra de progreso de auto-dismiss */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-cream/10 overflow-hidden">
        <div
          className="h-full bg-current opacity-60"
          style={{
            animation: "shrinkWidth 4.5s linear forwards",
          }}
        />
      </div>
    </div>
  );
};

export default function NotificationToastContainer() {
  const { toasts, removeToast } = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    const handleAppNavigate = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        navigate(customEvent.detail);
      }
    };
    window.addEventListener("app:navigate", handleAppNavigate);
    return () => window.removeEventListener("app:navigate", handleAppNavigate);
  }, [navigate]);

  if (toasts.length === 0) return null;

  return (
    <aside
      className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={removeToast} />
      ))}
    </aside>
  );
}
