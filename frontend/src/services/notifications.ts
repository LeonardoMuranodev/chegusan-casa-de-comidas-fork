import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import type { NotificationsResponse, NotificationItem } from "../types/notification";

export function useNotifications(options: { onlyUnread?: boolean; limit?: number; enabled?: boolean } = {}) {
  const { onlyUnread, limit = 20, enabled = true } = options;

  return useQuery({
    queryKey: ["notifications", onlyUnread, limit],
    queryFn: () =>
      api
        .get<NotificationsResponse>("/notifications", {
          params: {
            limit,
            onlyUnread: onlyUnread ? "true" : undefined,
          },
        })
        .then((res) => res.data),
    enabled,
    staleTime: 10_000,
  });
}

export function useMarkNotificationAsRead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: string) =>
      api
        .patch<{ data: NotificationItem }>(`/notifications/${notificationId}/read`)
        .then((res) => res.data.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkAllNotificationsAsRead() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: () =>
      api
        .patch<{ success: boolean }>("/notifications/read-all")
        .then((res) => res.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
