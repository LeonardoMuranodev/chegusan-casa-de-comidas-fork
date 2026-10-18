import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./AuthContext";
import type { NotificationItem } from "../types/notification";

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  lastNotification: NotificationItem | null;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  lastNotification: null,
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [lastNotification, setLastNotification] = useState<NotificationItem | null>(null);
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    // URL base del backend WebSocket (por defecto localhost:3000 o configurable vía VITE_API_URL)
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

      // Invalida la lista de notificaciones para refrescar badge y dropdown
      queryClient.invalidateQueries({ queryKey: ["notifications"] });

      // Si es una notificación de nuevo pedido o cambio de estado, refresca también las listas de pedidos
      if (notification.type === "order_new" || notification.type === "order_status" || notification.type === "order_cancelled") {
        queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
        queryClient.invalidateQueries({ queryKey: ["orders"] });
        queryClient.invalidateQueries({ queryKey: ["order"] });
      }

      // Si es una alerta de stock, refresca los datos de stock
      if (notification.type === "stock_alert") {
        queryClient.invalidateQueries({ queryKey: ["branch-stock"] });
      }

      // Si es promoción, refresca el catálogo y promociones
      if (notification.type === "promotion") {
        queryClient.invalidateQueries({ queryKey: ["promotions"] });
        queryClient.invalidateQueries({ queryKey: ["admin-promociones"] });
      }
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [isAuthenticated, queryClient]);

  return (
    <SocketContext.Provider value={{ socket, isConnected, lastNotification }}>
      {children}
    </SocketContext.Provider>
  );
};
