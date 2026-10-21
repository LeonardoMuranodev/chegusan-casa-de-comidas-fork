import { useState, useEffect, useCallback } from 'react';
import {
  isBrowserNotificationSupported,
  getBrowserNotificationPermission,
  isBrowserNotificationEnabled,
  requestBrowserNotificationPermission,
  toggleBrowserNotifications,
  BrowserNotificationPermission,
} from '../utils/browserNotification';

export function useBrowserNotifications() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<BrowserNotificationPermission>('unsupported');
  const [isEnabled, setIsEnabled] = useState(false);

  const refreshState = useCallback(() => {
    const isSupp = isBrowserNotificationSupported();
    setSupported(isSupp);
    if (isSupp) {
      setPermission(getBrowserNotificationPermission());
      setIsEnabled(isBrowserNotificationEnabled());
    } else {
      setPermission('unsupported');
      setIsEnabled(false);
    }
  }, []);

  useEffect(() => {
    refreshState();
  }, [refreshState]);

  const requestPermission = useCallback(async () => {
    const granted = await requestBrowserNotificationPermission();
    refreshState();
    return granted;
  }, [refreshState]);

  const toggle = useCallback(async () => {
    const active = await toggleBrowserNotifications();
    refreshState();
    return active;
  }, [refreshState]);

  return {
    supported,
    permission,
    isEnabled,
    requestPermission,
    toggle,
    refreshState,
  };
}
