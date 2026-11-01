#### ¿Dónde está ubicado exactamente el polling?
El polling se encuentra centralizado en [frontend/src/services/products.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/services/products.ts#L6-L45):

```typescript
// Línea 6 de frontend/src/services/products.ts:
// El stock cambia con cada pedido de cualquier cliente: refrescamos periódicamente
// para que las tarjetas reflejen disponibilidad real sin recargar la página.
const STOCK_REFETCH_MS = 10_000;

export function useProducts(...) {
  return useInfiniteQuery<Paginated<Product>>({
    ...
    refetchInterval: STOCK_REFETCH_MS, // <-- Polling cada 10 segundos
    refetchIntervalInBackground: false,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    ...
    refetchInterval: STOCK_REFETCH_MS, // <-- Polling cada 10 segundos
    refetchIntervalInBackground: false,
  });
}
```

#### ¿Por qué se implementó ese polling originalmente?
Porque cuando un cliente realiza una compra (`createOrder` en [order.service.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/services/order.service.ts#L821)):
1. El backend emite `order:created` y `stock_alert` **únicamente a la sala privada de administradores** (`io.to('admins')`).
2. Los clientes y visitantes anónimos que están navegando el catálogo (`CatalogoPage`) o viendo un producto (`ProductDetailPage`) pertenecen a la sala pública `'clients'`, por lo que **nunca se enteraban del descuento de stock**.
3. Como solución provisoria, se colocó ese polling de 10 segundos que bombardea con peticiones `GET /api/products` continuamente.

---

### 2. ¿Qué podemos reutilizar de lo que ya tenemos en WebSockets?

**Prácticamente toda la infraestructura.** No hay que instalar paquetes nuevos ni configurar servidores adicionales:

1. **En el Backend ([backend/src/socket.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/socket.ts)):**
   - El servidor de Socket.IO ya está activo y configurado con CORS, cookies y tokens.
   - **Salas ya existentes:**
     - `'admins'`: Administradores logueados.
     - `'clients'`: Clientes logueados y visitantes anónimos / invitados.
   - **Precedente arquitectónico directo:** Ya existe la función `broadcastPromotionChange(promotionId, action)` que emite a `io.to('clients').to('admins')` para invalidar cachés de forma liviana **sin generar una notificación en la base de datos**. Reutilizaremos exactamente este mismo patrón.

2. **En el Frontend ([frontend/src/context/SocketContext.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/context/SocketContext.tsx)):**
   - El contexto global de sockets ya conecta tanto a usuarios autenticados como a invitados anónimos a nivel raíz de la aplicación.
   - Ya tiene acceso directo a `queryClient = useQueryClient()`.
   - Ya maneja eventos reactivos de invalidación como `promotion:changed`, `order:created` y `order:updated`.

---

### 3. ¿Cómo lo modificaríamos? (Diseño Arquitectónico)

```
[Cliente A confirma compra]
           │
           ▼
1. Backend (order.service.ts):
   • Descuenta stock en BD (branch_products)
   • Emite por WebSocket a todos ('clients' y 'admins'):
     Evento: 'stock:updated'
     Payload: { productIds: ['id1', 'id2'], branchId: '...' }
           │
           ▼
2. Frontend (SocketContext.tsx de todos los clientes conectados):
   • Escucha 'stock:updated'
   • Ejecuta:
     queryClient.invalidateQueries({ queryKey: ['products'] })
     queryClient.invalidateQueries({ queryKey: ['product', id] })
           │
           ▼
3. Catálogo y Fichas de Producto:
   • Se actualizan instantáneamente (en milisegundos)
   • Se elimina el polling cada 10 segundos
```

---

### 4. Plan de Implementación Detallado (Sin tocar código aún)

#### Fase 1: Backend (Evento liviano de actualización de stock)
1. **Definir evento en [backend/src/socket.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/socket.ts):**
   - Crear la interfaz `StockUpdatedPayload`:
     ```typescript
     export interface StockUpdatedPayload {
       productIds: string[];
       branchId?: string;
       reason: 'order_created' | 'order_cancelled' | 'stock_manual_update';
     }
     ```
   - Crear la función broadcast:
     ```typescript
     export const broadcastStockUpdate = (payload: StockUpdatedPayload): void => {
       if (!io) return;
       io.to('clients').to('admins').emit('stock:updated', payload);
     };
     ```
2. **Disparar en [backend/src/services/order.service.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/services/order.service.ts):**
   - **Al comprar (`createOrder`):** Inmediatamente después del commit de la transacción donde se descontó stock, emitir `broadcastStockUpdate` con los `productIds` del pedido.
   - **Al cancelar (`updateOrderStatus` a 'Cancelado' o `cancelOrderByClient`):** Como la cancelación devuelve stock a las sucursales, también emitir `broadcastStockUpdate` para reflejar la reposición.
3. **Disparar en [backend/src/services/branchStock.service.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/services/branchStock.service.ts) (Plus de consistencia):**
   - Si un administrador modifica manualmente el stock de un producto desde el panel (`updateBranchProductStock`), emitir también el evento para que los clientes vean el nuevo stock en vivo.

---

#### Fase 2: Frontend (Receptor y Eliminación del Polling)
1. **Escuchar el evento en [frontend/src/context/SocketContext.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/context/SocketContext.tsx):**
   - Suscribirse a `stock:updated`:
     ```typescript
     s.on("stock:updated", (data: { productIds: string[] }) => {
       // Invalida el catálogo público para que recalcule badges de "Agotado" y stock
       queryClient.invalidateQueries({ queryKey: ["products"] });
       // Invalida la vista individual si el usuario está viendo el detalle de ese producto
       if (data?.productIds) {
         data.productIds.forEach((id) => {
           queryClient.invalidateQueries({ queryKey: ["product", id] });
         });
       }
       // Refresca también vistas admin activas
       queryClient.refetchQueries({ queryKey: ["branch-stock"], type: "active" });
       queryClient.refetchQueries({ queryKey: ["admin-products"], type: "active" });
     });
     ```
2. **Eliminar el polling en [frontend/src/services/products.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/services/products.ts):**
   - Eliminar `const STOCK_REFETCH_MS = 10_000;`.
   - Eliminar `refetchInterval` y `refetchIntervalInBackground` de `useProducts`.
   - Eliminar `refetchInterval` y `refetchIntervalInBackground` de `useProduct`.

---

#### Fase 3: Pruebas y Validación
1. **Pruebas de Red:** Verificar en las herramientas de desarrollo del navegador que ya no existen peticiones HTTP cada 10 segundos a `/api/products` mientras el usuario navega el catálogo.
2. **Prueba en Vivo:** Abrir dos pestañas (una con un cliente en el catálogo y otra haciendo un pedido). Confirmar que al confirmarse la compra, el stock o badge "Agotado" en la primera pestaña se actualiza en tiempo real vía WebSocket.
3. **Pruebas Automatizadas:** Ejecutar suites de tests de backend y frontend para asegurar 100% de compatibilidad.

---

#### Fase 4: Optimización de Promociones y Limpieza de Logs

1. **Eliminación del polling residual en [frontend/src/services/promotions.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/services/promotions.ts):**
   - Eliminar `refetchInterval: 15_000` y `staleTime: 0` de `usePublicPromotions`.
   - Las promociones ya reciben el evento reactivo `promotion:changed` cuando son creadas, editadas o eliminadas.
   - En `stock:updated`, agregar la invalidación de `queryKey: ["public-promotions"]` para que si un producto integrante de una promoción o combo agota stock, las promociones públicas se refresquen en tiempo real.

2. **Seguridad y Limpieza de Logs en [frontend/src/context/SocketContext.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/context/SocketContext.tsx):**
   - Condicionar todos los `console.log` de autenticación e IDs de sockets a `import.meta.env.DEV` para evitar fugar correos de usuarios o ensuciar la consola en producción o presentaciones.
