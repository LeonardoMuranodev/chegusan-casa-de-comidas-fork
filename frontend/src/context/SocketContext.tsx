import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { isWindowActive, showDesktopNotification } from "../utils/browserNotification";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./AuthContext";
import { api } from "../services/api";
import { invalidatePromotionQueries } from "../services/promotions";
import type { NotificationItem, NotificationType } from "../types/notification";

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string | null;
  createdAt: number;
}

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  lastNotification: NotificationItem | null;
  toasts: ToastItem[];
  removeToast: (id: string) => void;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  lastNotification: null,
  toasts: [],
  removeToast: () => {},
});

export const useSocket = () => useContext(SocketContext);

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Si el navegador bloquea audio antes de la primera interacción del usuario, silenciar
  }
}

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastNotification, setLastNotification] = useState<NotificationItem | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const { user, isAuthenticated, loading } = useAuth();
  const queryClient = useQueryClient();

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    if (loading) return;

    let socketInstance: Socket | null = null;
    let isCancelled = false;

    const setupSocket = async () => {
      // 1. Obtener socketToken si el usuario está autenticado
      let socketToken: string | undefined = undefined;
      if (isAuthenticated) {
        try {
          const res = await api.get<{ token: string }>("/auth/socket-token");
          socketToken = res.data.token;
        } catch (err) {
          console.warn("[Socket] No se pudo obtener socket-token previo:", err);
        }
      }

      if (isCancelled) return;

      const backendUrl = import.meta.env.VITE_API_URL
        ? new URL(import.meta.env.VITE_API_URL).origin
        : "http://localhost:3000";

      const s = io(backendUrl, {
        auth: socketToken ? { token: socketToken } : undefined,
        withCredentials: true,
        transports: ["websocket", "polling"],
        autoConnect: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 1000,
      });

      socketInstance = s;

      s.on("connect", () => {
        setIsConnected(true);
        console.log("[Socket] Conectado exitosamente con ID:", s.id, "Usuario:", user?.email ?? "Invitado");

        if (socketToken) {
          s.emit("authenticate", { token: socketToken });
        }
      });

      s.on("authenticated", (info) => {
        console.log("[Socket] Confirmación de autenticación del backend recibida:", info);
      });

      // Si se perdió la conexión (por ejemplo, al reiniciar el backend),
      // resincronizamos promociones y productos al reconectar.
      s.io.on("reconnect", (attempt) => {
        console.log(`[Socket] Reconectado tras ${attempt} intento(s); resincronizando datos.`);
        invalidatePromotionQueries(queryClient);
        queryClient.invalidateQueries({ queryKey: ["products"] });
      });

      s.on("disconnect", (reason) => {
        setIsConnected(false);
        console.warn("[Socket] Desconectado del servidor:", reason);
      });

      s.on("connect_error", (error) => {
        console.error("[Socket] Error de conexión:", error.message);
      });

      // Escuchar nuevas notificaciones en tiempo real
      s.on("notification:new", (notification: NotificationItem) => {
        console.log("[Socket] NOTIFICACIÓN RECIBIDA EN TIEMPO REAL:", notification);
        setLastNotification(notification);

        // Reproducir sonido sutil de aviso
        playNotificationChime();

        // Si la pestana esta activa y con foco, mostramos Toast interno.
        // Si esta en segundo plano o minimizada, emitimos notificacion de escritorio de Chrome.
        const isAppFocused = isWindowActive();

        if (isAppFocused) {
          const newToast: ToastItem = {
            id: notification.id || `${Date.now()}-${Math.random()}`,
            title: notification.title,
            message: notification.message,
            type: notification.type,
            link: notification.link,
            createdAt: Date.now(),
          };
          setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
        } else {
          const shown = showDesktopNotification({
            id: notification.id,
            title: notification.title,
            message: notification.message,
            link: notification.link,
            type: notification.type,
          });

          // Si las notificaciones de escritorio no estan permitidas o habilitadas, caemos en Toast interno
          if (!shown) {
            const newToast: ToastItem = {
              id: notification.id || `${Date.now()}-${Math.random()}`,
              title: notification.title,
              message: notification.message,
              type: notification.type,
              link: notification.link,
              createdAt: Date.now(),
            };
            setToasts((prev) => [newToast, ...prev.slice(0, 4)]);
          }
        }

        // 1. Inyección INMEDIATA en cache de React Query (0 ms de delay para la campana)
        queryClient.setQueriesData({ queryKey: ["notifications"] }, (old: any) => {
          if (!old) return old;
          const currentData = Array.isArray(old.data) ? old.data : [];
          if (currentData.some((n: any) => n.id === notification.id)) return old;
          return {
            ...old,
            unreadCount: (old.unreadCount || 0) + 1,
            data: [notification, ...currentData],
          };
        });

        // Refresco en background para asegurar sincronización con la BD
        queryClient.invalidateQueries({ queryKey: ["notifications"] });

        // 2. Refresco INMEDIATO y forzado de queries activas de pedidos y stock
        if (
          notification.type === "order_new" ||
          notification.type === "order_status" ||
          notification.type === "order_cancelled"
        ) {
          queryClient.refetchQueries({ queryKey: ["admin-orders"], type: "active" });
          queryClient.refetchQueries({ queryKey: ["orders"], type: "active" });
          queryClient.refetchQueries({ queryKey: ["order"], type: "active" });
          // Cada pedido descuenta stock (y una cancelación lo restituye): el panel
          // de stock por sucursal y los widgets del dashboard deben reflejarlo
          // sin que el administrador recargue la página.
          queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
          queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
        }

        if (notification.type === "stock_alert") {
          queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
          queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
        }

        if (notification.type === "promotion") {
          invalidatePromotionQueries(queryClient);
        }
      });

      // Cambios de promociones desde el panel: refresca Home, Catálogo y
      // tarjetas de producto sin esperar al polling ni recargar la página.
      s.on("promotion:changed", (data) => {
        console.log("[Socket] Evento promotion:changed recibido:", data);
        invalidatePromotionQueries(queryClient);
      });

      // Actualizaciones de stock en tiempo real vía WebSocket (reemplaza polling en catálogo y productos)
      s.on("stock:updated", (data: { productIds?: string[]; branchId?: string; reason?: string }) => {
        console.log("[Socket] Evento stock:updated recibido:", data);
        queryClient.invalidateQueries({ queryKey: ["products"] });
        if (data?.productIds && Array.isArray(data.productIds)) {
          data.productIds.forEach((id) => {
            queryClient.invalidateQueries({ queryKey: ["product", id] });
          });
        }
        queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
      });

      // Eventos directos de actualización reactiva de pedidos
      s.on("order:created", (data) => {
        console.log("[Socket] Evento order:created recibido:", data);
        queryClient.refetchQueries({ queryKey: ["admin-orders"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["orders"], type: "active" });
        // El pedido ya reservó stock: refrescamos la vista de stock de inmediato.
        queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
      });

      s.on("order:updated", (data) => {
        console.log("[Socket] Evento order:updated recibido:", data);
        queryClient.refetchQueries({ queryKey: ["admin-orders"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["orders"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["order"], type: "active" });
        // Una cancelación restituye stock: el panel debe reflejarlo al instante.
        queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
      });

      setSocket(s);
    };

    setupSocket();

    return () => {
      isCancelled = true;
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, [isAuthenticated, user?.id, loading, queryClient]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, lastNotification, toasts, removeToast }}>
      {children}
    </SocketContext.Provider>
  );
};
