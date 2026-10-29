# Plan: Notificaciones en Tiempo Real con WebSockets (Sprint 4)

### 1. Diagnóstico del Estado Actual: ¿Hay WebSockets hoy?
* **No hay WebSockets actualmente** en el proyecto (no están instaladas dependencias como `socket.io` ni `ws`).
* **Cómo funcionan los pedidos hoy:** Tanto la página de seguimiento (`SeguimientoPage.tsx`) como el panel de pedidos (`AdminPedidosPage.tsx`) utilizan **HTTP Polling** con React Query (`refetchInterval: 2000` en [orders.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/services/orders.ts#L161)), disparando peticiones al backend cada 2 segundos.
* **Oportunidad clave:** La implementación de WebSockets no solo resolverá el centro de notificaciones en el navbar, sino que a futuro permitirá reemplazar ese polling continuo por eventos reactivos directos.

---

### 2. Análisis de las Notificaciones para el Negocio

Coincido plenamente contigo: **las notificaciones deben tener valor operativo real y no saturar al usuario**. Analicemos cada una de las tareas de la ficha:

| Evento | Destinatario | Valor para el Negocio | Dudas / Aclaraciones a Definir |
| :--- | :--- | :--- | :--- |
| **Nuevo Pedido** | 👨‍🍳 **Admin / Cocina** | **Crítico:** La sucursal debe enterarse al instante de que entró una comanda para empezar a cocinarla sin tener que refrescar. | ¿Se notifica a todos los admins o a los de la sucursal del pedido? *(Dado que el admin actual gestiona todo, se envía a la sala global de admins).* |
| **Avisar Stock (Alerta)** | 📦 **Admin** | **Alto:** Si tras una venta o ajuste un producto llega a `stock <= min_stock_alert` o `0`, el encargado debe saber que requiere reposición antes de quedarse sin producto. | Solo se dispara cuando el producto **cruza el umbral** hacia stock bajo o agotado (no en cada venta si ya estaba bajo), para no spamear. |
| **Cambio de Estado** | 🛵 **Cliente** | **Muy Alto:** El cliente ve en tiempo real que su pizza pasó a *"En preparación"*, *"En camino"* o *"Entregado"*. | Se envía **exclusivamente** al cliente dueño del pedido (`room: user_{id}`). |
| **Pedido Cancelado** | ❌ **Cliente y Admin** | **Alto:** Si el admin cancela el pedido, el cliente debe enterarse de inmediato. Si el cliente cancela (`PATCH /orders/:id/cancel`), la cocina debe detener la preparación. | **Propuesta:** Notificar a ambas partes según quién origine la cancelación. |
| **Promociones** | 🏷️ **Cliente** | **Comercial:** Notifica cuando se publica una nueva promoción activa. | **Duda:** ¿Se notifica únicamente cuando el admin da de alta una nueva promo? Proponemos que sea un broadcast general a todos los clientes conectados. |

---

### 3. ¿Cómo lo implementaremos? (Arquitectura Técnica)

```mermaid
flowchart TD
    subgraph Backend [Express + Socket.io Server]
        AuthWS[Auth Middleware WS - Valida Cookie JWT]
        Rooms[Gestor de Salas: room:admins / room:user_id]
        Triggers[Triggers en Servicios: order.service / branchStock.service]
        DB[(PostgreSQL - Tabla Notifications)]
    end

    subgraph Frontend [React SPA]
        SocketCtx[SocketContext / useSocket]
        AdminNav[AdminHeader -> NotificationBell Admin]
        ClientNav[Header -> NotificationBell Cliente]
    end

    Triggers -->|Persiste| DB
    Triggers -->|Emite evento| Rooms
    AuthWS --> Rooms
    Rooms -->|WS Event| SocketCtx
    SocketCtx --> AdminNav
    SocketCtx --> ClientNav
```

#### A. Backend (`socket.io`)
1. **Creación del servidor Socket.io:**
   - Envolver Express con `http.createServer(app)` en `backend/src/index.ts`.
   - Crear un singleton `backend/src/socket.ts` que exporte la instancia de Socket.io y funciones de emisión tipadas (`emitToAdmins`, `emitToUser`).
2. **Persistencia (Tabla `notifications`):**
   - **Pregunta clave de diseño:** Si el usuario no tiene la pestaña abierta justo en el segundo en que cambia el estado, ¿pierde la notificación?
   - **Recomendación profesional:** Crear una tabla liviana `notifications` (`id`, `user_id`, `role`, `title`, `message`, `type`, `link`, `is_read`, `created_at`). Así, cuando el admin o el cliente abren la página o navegan entre secciones, la campanita muestra su historial y contador de no leídas (`GET /api/notifications`, `PATCH /api/notifications/:id/read`).
3. **Triggers en los servicios existentes:**
   - `order.service.ts` -> Al crear pedido (`createOrder`), emitir a `room:admins` y guardar notificación.
   - `order.service.ts` -> Al cambiar estado (`applyStatusChange`), emitir a `room:user_${userId}`.
   - `order.service.ts` -> Al cancelar pedido, notificar al afectado.
   - `branchStock.service.ts` -> Al detectar que el stock restante cae a `<= min_stock_alert`, emitir alerta de stock a `room:admins`.
   - `promotion.service.ts` -> Al crear o activar una promo, emitir a `room:clients`.

#### B. Frontend (`socket.io-client`)
1. **`SocketContext`:**
   - Conecta el socket cuando el usuario está autenticado (`withCredentials: true` para enviar las cookies seguras).
   - Maneja reconexión automática y desconexión limpia al cerrar sesión (`logout`).
2. **Componente `NotificationBell` (Campana de Notificaciones):**
   - Se integra tanto en el [Header.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/components/Header.tsx) de clientes como en el [AdminHeader.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/components/admin/AdminHeader.tsx) de administración.
   - Badge numérico en tiempo real con las no leídas (ej. `3`).
   - Popover/Dropdown flotante con diseño moderno:
     - Ícono temático según el tipo (pizza/reloj para pedido, alerta amarilla para stock, etiqueta verde para promo).
     - Botón "Marcar todas como leídas".
     - Al hacer clic en una notificación, redirige a la pantalla correspondiente (ej. a `/admin/pedidos` o `/seguimiento/:orderId`).

---

### 4. Medidas de Seguridad Indispensables
1. **Autenticación en Handshake:**
   - Socket.io validará el token JWT alojado en la cookie HTTP-only `accessToken` (`socket.handshake.headers.cookie`).
   - Conexiones anónimas solo podrán escuchar avisos públicos (como nuevas promociones), mientras que eventos de pedidos y stock exigen autenticación válida.
2. **Aislamiento Estricto por Salas (Rooms):**
   - Un cliente regular **nunca** puede unirse a la sala `room:admins` ni recibir eventos ajenos.
   - La suscripción a salas se realiza del lado del servidor inmediatamente tras validar el rol y el `user.id` del JWT.
3. **Protección contra Cross-Site WebSocket Hijacking (CSWSH):**
   - El servidor de Socket.io se configurará restringiendo el origen `origin: [process.env.FRONTEND_URL, 'http://localhost:5173']` con `credentials: true`. No se usará comodín `*`.
4. **Validación de Payloads en Triggers:**
   - Solo los servicios del backend disparan eventos de notificación. Los clientes no pueden emitir eventos de notificación hacia el servidor (evita inyecciones o suplantación de eventos).

---

### 5. Buenas Prácticas con WebSockets
1. **Payloads mínimos:** La notificación envía solo metadatos esenciales (`id`, `orderId`, `title`, `message`, `type`, `createdAt`). La carga pesada de datos la hace React Query al abrir la pantalla correspondiente.
2. **Manejo de Desconexión / Reconexión:** Si el usuario pierde conexión Wi-Fi, Socket.io reconecta automáticamente y el frontend pide `GET /api/notifications` para sincronizar las notificaciones que hayan ocurrido mientras estuvo offline.
3. **Tolerancia en Tests:** Las suites de prueba de backend (`vitest`) no deben depender de puertos de WebSocket abiertos ni quedar colgadas. El servidor HTTP se cerrará limpiamente en hooks de test.

---

### 6. Restricciones, Casos Borde y Aprendizajes (Memoria Viva)
- **Nota sobre cálculo de stock restante en Sequelize:**
  * *No hacer:* `await bp.decrement('stock', { by: quantity }); const remaining = bp.stock - quantity;`
  * *Porque causa el error:* En Sequelize, `instance.decrement()` resta atómicamente en base de datos y **también muta la propiedad en memoria** (`instance.stock -= quantity`). Si luego se resta manualmente `item.quantity` otra vez, se descuenta dos veces (por ejemplo, si el stock era 1 y se pide 1, el cálculo daba `0 - 1 = -1`).
  * *En su lugar:* Usar `const remainingStock = Math.max(0, bp.stock);` inmediatamente después del decremento, asegurando además que `remainingStock <= 0` clasifique como "Stock Agotado" en lugar de "Stock Bajo".
- **Nota sobre agregación de items en el carrito antes de validar stock:**
  * *No hacer:* Validar `item.quantity` individualmente sin agrupar por `productId`.
  * *Porque causa el error:* Si el usuario agrega dos líneas del mismo producto (ej: con distintas observaciones o extras), cada validación individual pasaría contra el stock total, pero la suma total excedería el stock real disponible.
  * *En su lugar:* Consolidar previamente las cantidades requeridas por `productId` con un `Map<string, number>` y validar `totalRequired`.
- **Nota sobre reactividad y percepción de tiempo real frente a Polling:**
  * *No hacer:* Depender únicamente de `queryClient.invalidateQueries({ queryKey: ["notifications"] })` para mostrar avisos al usuario mientras el panel de pedidos realiza HTTP polling continuo cada 2 segundos.
  * *Porque causa el error:* `invalidateQueries` agenda una petición HTTP asíncrona en segundo plano, por lo que el polling periódico de 2 segundos actualizaba la tabla antes de que el usuario notara la campana o terminara el fetch de notificaciones.
  * *En su lugar:*
    1. Inyectar directamente el nuevo ítem en la cache de React Query (`queryClient.setQueriesData`) para actualización inmediata (0 ms) del badge y dropdown.
    2. Forzar un refetch activo instantáneo (`refetchQueries({ type: 'active' })`) en tablas de pedidos y stock al recibir el socket.
    3. Renderizar Toasts flotantes automáticos con animación y aviso sonoro sutil (Web Audio API) para que el evento sea visible al instante en cualquier pantalla.
- **Nota sobre autenticación de WebSockets entre orígenes/puertos distintos (5173 -> 3000):**
  * *No hacer:* Depender exclusivamente de cookies HTTP con `SameSite=Strict` para la autenticación en el handshake de Socket.IO.
  * *Porque causa el error:* En conexiones WebSocket entre puertos diferentes (`http://localhost:5173` hacia `ws://localhost:3000`), los navegadores omiten cookies con `SameSite=Strict` en el upgrade HTTP de WebSocket. El backend no recibía la cookie, clasificaba la conexión como "invitado" y la asignaba a la sala `clients` en lugar de `admins`. Como resultado, los eventos dirigidos a `admins` nunca llegaban al cliente en tiempo real y solo se veían tras recargar la página (vía HTTP GET).
  * *En su lugar:*
    1. Utilizar `SameSite=Lax` en las cookies de autenticación de desarrollo.
    2. Proporcionar un endpoint autenticado `GET /api/auth/socket-token` para que el frontend envíe un token explícito en `auth: { token }` al conectar con `io()`.
    3. Habilitar un listener `socket.on('authenticate', ...)` en el backend para permitir autenticación dinámica tras el inicio de sesión.
- **Nota sobre iconografía y consistencia visual en alertas de stock:**
  * *No hacer:* Utilizar el mismo icono de advertencia amarillo (`AlertTriangle`) para Stock Bajo y Stock Agotado.
  * *Porque causa el error:* El usuario espera que Stock Agotado comparta la misma identidad visual que la tarjeta de control de stock (rojo con cruz / `XCircle`), reservando el amarillo exclusivamente para Stock Bajo.
  * *En su lugar:* Discriminar en la UI: `isStockOut` -> rojo con `XCircle`; Stock Bajo -> amarillo con `AlertTriangle`. Evitar textos técnicos como `(alerta: 5)` en los mensajes al usuario.
