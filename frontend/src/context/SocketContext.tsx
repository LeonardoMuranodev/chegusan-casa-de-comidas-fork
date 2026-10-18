import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./AuthContext";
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
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const backendUrl = import.meta.env.VITE_API_URL
      ? new URL(import.meta.env.VITE_API_URL).origin
      : "http://localhost:3000";

    const s = io(backendUrl, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    s.on("connect", () => {
      setIsConnected(true);
    });

    s.on("disconnect", () => {
      setIsConnected(false);
    });

    // Escuchar nuevas notificaciones en tiempo real
    s.on("notification:new", (notification: NotificationItem) => {
      setLastNotification(notification);

      // Reproducir sonido sutil de aviso
      playNotificationChime();

      // Agregar a toasts flotantes en pantalla
      const newToast: ToastItem = {
        id: notification.id || `${Date.now()}-${Math.random()}`,
        title: notification.title,
        message: notification.message,
        type: notification.type,
        link: notification.link,
        createdAt: Date.now(),
      };
      setToasts((prev) => [newToast, ...prev.slice(0, 4)]);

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
      }

      if (notification.type === "stock_alert") {
        queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
      }

      if (notification.type === "promotion") {
        queryClient.refetchQueries({ queryKey: ["promotions"], type: "active" });
        queryClient.refetchQueries({ queryKey: ["admin-promociones"], type: "active" });
      }
    });

    // Eventos directos de actualización reactiva de pedidos
    s.on("order:created", () => {
      queryClient.refetchQueries({ queryKey: ["admin-orders"], type: "active" });
      queryClient.refetchQueries({ queryKey: ["orders"], type: "active" });
    });

    s.on("order:updated", () => {
      queryClient.refetchQueries({ queryKey: ["admin-orders"], type: "active" });
      queryClient.refetchQueries({ queryKey: ["orders"], type: "active" });
      queryClient.refetchQueries({ queryKey: ["order"], type: "active" });
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [isAuthenticated, queryClient]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, lastNotification, toasts, removeToast }}>
      {children}
    </SocketContext.Provider>
  );
};
