// Utilidad para gestion de Notificaciones Nativas del Navegador (Chrome Desktop Notifications)
export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

const DISABLED_KEY = 'browser_notifications_disabled';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): BrowserNotificationPermission {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export function isBrowserNotificationEnabled(): boolean {
  if (!isBrowserNotificationSupported()) return false;
  if (Notification.permission !== 'granted') return false;
  return localStorage.getItem(DISABLED_KEY) !== 'true';
}

export async function requestBrowserNotificationPermission(): Promise<boolean> {
  if (!isBrowserNotificationSupported()) return false;
  try {
    const res = await Notification.requestPermission();
    if (res === 'granted') {
      localStorage.removeItem(DISABLED_KEY);
      return true;
    }
    return false;
  } catch (err) {
    console.warn('[Notification] Error solicitando permiso:', err);
    return false;
  }
}

export async function toggleBrowserNotifications(): Promise<boolean> {
  if (!isBrowserNotificationSupported()) return false;

  const currentPermission = Notification.permission;
  if (currentPermission !== 'granted') {
    return await requestBrowserNotificationPermission();
  }

  // Si ya tiene permiso granted, alternar entre activado y silenciado
  const currentlyDisabled = localStorage.getItem(DISABLED_KEY) === 'true';
  if (currentlyDisabled) {
    localStorage.removeItem(DISABLED_KEY);
    return true;
  } else {
    localStorage.setItem(DISABLED_KEY, 'true');
    return false;
  }
}

export function isWindowActive(): boolean {
  if (typeof document === 'undefined') return true;
  return !document.hidden && document.hasFocus();
}

export interface DesktopNotificationPayload {
  id?: string;
  title: string;
  message: string;
  link?: string | null;
  type?: string;
}

export function showDesktopNotification(payload: DesktopNotificationPayload): Notification | null {
  if (!isBrowserNotificationEnabled()) return null;

  try {
    const notification = new Notification(payload.title, {
      body: payload.message,
      icon: '/logo-solid-small.svg',
      tag: payload.id || 'chegusan-notification',
    });

    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // En algunos entornos el navegador previene window.focus()
      }

      if (payload.link) {
        // Notificar al enrutador SPA para navegar suavemente
        window.dispatchEvent(new CustomEvent('app:navigate', { detail: payload.link }));

        // Fallback por si la pestana no reacciona al evento
        setTimeout(() => {
          if (!window.location.pathname.startsWith(payload.link!.split('?')[0])) {
            window.location.href = payload.link!;
          }
        }, 150);
      }

      notification.close();
    };

    // Auto-cierre de seguridad tras 6 segundos
    setTimeout(() => {
      try {
        notification.close();
      } catch {
        // La notificación pudo haberse cerrado sola antes del timeout.
      }
    }, 6000);

    return notification;
  } catch (err) {
    console.warn('[Notification] No se pudo emitir la notificacion nativa:', err);
    return null;
  }
}
