### 1. ¿Cómo funciona conceptualmente?

Aprovechando que **la conexión WebSocket ya se mantiene viva mientras la pestaña de la pizzería esté abierta en segundo plano o minimizada**, no necesitamos montar una infraestructura compleja de Push Server (VAPID/Service Workers pesados en backend). 

Podemos utilizar la **API nativa del navegador (`window.Notification`)**:
- **Si el usuario está usando la aplicación** (pestaña activa y con foco): Se muestran los **toasts internos** que acabamos de diseñar.
- **Si el usuario está en otra ventana o pestaña** (ej: revisando su correo o navegando en otra cosa): Se dispara la **notificación flotante del sistema operativo / Chrome**, que aparece en la esquina de la pantalla por encima de cualquier ventana activa.

---

### 2. Puntos Clave de la Arquitectura

#### A. Detección del estado de la ventana (Page Visibility API)
El navegador nos provee nativamente:
- `document.hidden` (indica si la pestaña no es la activa).
- `!document.hasFocus()` (indica si el usuario tiene el cursor/foco en otra ventana o programa).

Con esta comprobación simple decidimos la vía de notificación:
```text
¿Llega notificación por WebSocket?
       │
       ├─► Actualizar siempre la campanita y badge (no cambia)
       │
       ▼
¿document.hidden || !document.hasFocus()?
       │
       ├─► [NO (está en la app)]: Mostrar Toast interno (el actual)
       │
       └─► [SÍ (está en otra ventana)]: 
             ¿Tiene permiso de notificaciones?
                ├─► SÍ: Disparar new Notification(title, { body, icon, tag })
                └─► NO: Caer a Toast interno para cuando regrese a la pestaña
```

#### B. Gestión de Permisos (Buenas Prácticas UX)
Los navegadores modernos penalizan a los sitios que piden permiso de notificación apenas carga la página (`Notification.requestPermission()`).
- **Propuesta:** Agregar un switch o botón claro dentro de la campanita de notificaciones (o un aviso sutil):
  > *"🔔 Activar alertas de escritorio cuando estés en otra pestaña"*
- Al hacer clic, el navegador despliega el diálogo nativo de Chrome: *"¿Permitir que chegusan envíe notificaciones?"*.
- Guardamos la preferencia en el estado / `localStorage`.

#### C. Interacción al hacer Clic en la Notificación Nativa
Cuando el usuario ve la notificación de Chrome sobre su correo y hace clic en ella:
1. El evento `notification.onclick` enfoca automáticamente la ventana del navegador (`window.focus()`).
2. El enrutador (`navigate(link)`) redirige directamente al recurso (por ejemplo, a `/admin/pedidos` o `/admin/stock` según el tipo).
3. La notificación se cierra limpiamente (`notification.close()`).

#### D. Personalización y Evitar Spam / Duplicados
- **Ícono del aviso:** Usar el logo / favicon de la marca (`icon: '/favicon.ico'`).
- **Tag anti-duplicados (`tag: notification.id`):** Si el usuario tiene dos pestañas de la app abiertas, el atributo `tag` asegura que Chrome muestre solo una única alerta nativa y no dos repetidas.
- **Auto-cierre:** Configurar un `setTimeout` de 5 a 6 segundos para cerrar la notificación si el sistema operativo no la descarta solo.

---

### 3. Pasos de Implementación (Cuando des el visto bueno)

1. **Crear Helper de Notificaciones Nativas:**
   - Crear una utilidad liviana (`browserNotification.ts`) que encapsule:
     - Comprobación de compatibilidad con el navegador.
     - Función para solicitar permiso (`requestNotificationPermission`).
     - Función de emisión (`sendBrowserNotification(title, options, onClick)`).
2. **Modificar el Listener de WebSockets:**
   - En el manejador `notification:new` de [SocketContext.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/context/SocketContext.tsx), incorporar la condición de visibilidad (`document.hidden`).
   - Mantener intacto el flujo hacia la campanita y el cache de React Query.
3. **Agregar el Botón de Activación en la Campanita:**
   - En [NotificationBell.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/components/notifications/NotificationBell.tsx), sumar un botón discreto para que el administrador/usuario pueda habilitar o deshabilitar las alertas de escritorio con un solo clic.