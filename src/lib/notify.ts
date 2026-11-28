/**
 * Notificaciones locales. Solo funcionan con permiso concedido y mientras el navegador mantenga
 * la página activa; en iOS requieren la app instalada en la pantalla de inicio (iOS 16.4+).
 * No se promete ejecución en segundo plano.
 */
export function notificationsSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notificationsSupported()) return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

export async function showLocalNotification(title: string, body: string): Promise<void> {
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, { body, icon: '/pwa-192.png', badge: '/pwa-192.png', tag: 'athera-rest' });
    else new Notification(title, { body, icon: '/pwa-192.png' });
  } catch {
    /* sin soporte */
  }
}
