# Plan de Diseño: Gestión de Stock por Sucursal y Asignación Inteligente

Documento de planificación y acuerdos técnicos para el Sprint 4 del proyecto **Che Gusán**.

---

## 1. Contexto y Requerimiento
* **Enunciado:**
  > "Cada sucursal administra su propio stock. Debe existir una forma de registrar el stock disponible para cada producto. Cuando un cliente realiza un pedido, la aplicación deberá verificar la disponibilidad correspondiente. No necesariamente todos los productos estarán disponibles en todas las sucursales. La forma en que se reserva, descuenta o libera el stock queda abierta para ser definida por cada grupo. También queda abierta la posibilidad de manejar distintos niveles de stock o alertas."

---

## 2. Decisiones Arquitectónicas y de Negocio Acordadas

### Decisión 1: Modelo de Datos para Stock por Sucursal (Relación N:M)
* **Tabla intermedia:** `branch_products` (Modelo Sequelize: `BranchProduct`).
* **Columnas:**
  * `id`: UUID (Primary Key, default UUIDV4).
  * `branch_id`: UUID (FK -> `branches`, onDelete: CASCADE).
  * `product_id`: UUID (FK -> `products`, onDelete: CASCADE).
  * `stock`: INTEGER (>= 0, default 0).
  * `min_stock_alert`: INTEGER (default 5, umbral editable por el admin para disparar alerta de stock bajo).
  * `is_available`: BOOLEAN (default true, permite pausar temporalmente un producto en una sucursal específica sin darlo de baja globalmente).
  * `created_at` / `updated_at`: TIMESTAMPS.
* **Restricción de unicidad:** Índice único compuesto en `[branch_id, product_id]`.
* **Migración inicial & Seeder:** Se creará una migración con backfill que inicialice el stock de cada producto en todas las sucursales activas actuales para preservar la consistencia del ambiente de pruebas.

---

### Decisión 2: Ciclo de Vida del Stock (Descuento Inmediato y Liberación - Opción B)
* **Al confirmar el pedido (`createOrder`):**
  * La transacción toma un bloqueo explícito de fila (`lock: t.LOCK.UPDATE`) sobre los registros de `BranchProduct` correspondientes a la sucursal asignada.
  * Valida que cada producto esté disponible (`is_available === true`) y que `branchProduct.stock >= item.quantity`.
  * Descuenta inmediatamente la cantidad comprada: `branchProduct.decrement('stock', { by: quantity })`.
* **Al cancelar el pedido (`applyStatusChange` / `cancelOrderByClient`):**
  * Si el pedido pasa a un estado de cancelación (`Cancelado`), la transacción incrementa automáticamente el stock en `BranchProduct` para la sucursal del pedido: `branchProduct.increment('stock', { by: quantity })`.
* **Determinismo:** Sin reservas temporales ni jobs/crons complejos, manteniendo consistencia ACID y soporte ante concurrencia.

---

### Decisión 3: Experiencia del Cliente en el Catálogo y Carrito
* **Solo Delivery:** La aplicación no maneja modalidad de retiro en local (Takeaway).
* **Navegación en el Catálogo:**
  * El cliente no es forzado a elegir sucursal al ingresar a la app.
  * Los productos se muestran normalmente en el menú.
  * Si un producto tiene `stock === 0` (o está pausado) en **todas** las sucursales activas del sistema:
    * Se muestra un badge visual de `"Agotado"`.
    * **Estilo CSS de producto agotado:** Aplicar opacidad reducida (`opacity-60`), escala de grises sutil en la imagen, y cursor no permitido (`cursor-not-allowed`).
    * El botón *"Agregar al carrito"* queda completamente **deshabilitado y no cliqueable**.

---

### Decisión 4: Manejo de Combos y Promociones con Productos sin Stock
En el sistema, los combos están formados por múltiples productos independientes (ej: 1 Pizza + 1 Gaseosa) que reciben un descuento global cuando ambos están presentes en el carrito.
* **En el Catálogo / Sugerencias de Combo (`ComboSuggestion`):**
  * Si al menos uno de los productos requeridos por el combo está **agotado en todas las sucursales**:
    * El botón *"Agregar todo el combo"* se **deshabilita** (`disabled`, `cursor-not-allowed`).
    * Se muestra un mensaje/badge: `"Combo temporalmente no disponible"`.
    * El producto faltante dentro de la card del combo muestra el badge `"Agotado"`.
    * En el carrito (`getComboHints`), **no se sugiere** completar un combo si el producto faltante está agotado globalmente (evita frustrar al cliente).
* **En el Enrutamiento Inteligente y Checkout:**
  * Para que la orden sea asignada a una sucursal, **esa sucursal debe tener stock de todos los componentes del combo**.
  * Si la sucursal más cercana no tiene stock de la bebida del combo, el sistema salta a la siguiente sucursal más cercana que sí tenga ambos productos.
  * Si **ninguna** sucursal tiene todos los componentes del combo:
    * El backend frena el pedido e indica qué producto específico no tiene stock suficiente o está agotado (según las reglas de la Decisión 5).
    * Si el cliente quita del carrito el producto agotado, el combo se desarma limpiamente en el carrito y los productos restantes se cobran a su precio normal (o con sus promociones individuales aplicables), sin romper la orden.

---

### Decisión 5: Algoritmo de Asignación Inteligente de Sucursal por Stock y Distancia
Al momento de calcular el checkout o confirmar el pedido con la dirección de entrega:
1. **Ordenamiento por cercanía:** El backend ordena las sucursales activas por tiempo de viaje hacia el cliente (usando el servicio OSRM con fallback a Haversine).
2. **Evaluación secuencial de stock:**
   * **Sucursal más cercana (A):** Se valida si cuenta con stock suficiente de **todos** los productos y cantidades solicitadas en el carrito.
   * **Si A tiene todo:** Se asigna la Sucursal A. Tiempo estimado = Tiempo de cocina + tiempo de viaje a A.
   * **Si a A le falta stock de 1 o más productos:** El sistema evalúa automáticamente la siguiente sucursal más cercana en rango (**Sucursal B**).
   * **Si B tiene todo:** Se asigna la Sucursal B. El pedido se despacha desde allí, recalculando el tiempo de viaje correspondiente. En el frontend se muestra con claridad:
     > *"Tu pedido será despachado desde [Nombre Sucursal B] para garantizar todos tus productos seleccionados."*
3. **Manejo de Stock Insuficiente Global (Ninguna sucursal puede cubrir el pedido completo):**
   * El backend identifica el ítem en conflicto y calcula el stock máximo disponible en cualquier sucursal candidata (`maxAvailable`):
     * **Si `maxAvailable > 0`:**
       > *"El producto '[Nombre]' sólo cuenta con [maxAvailable] unidades disponibles en tu zona. Por favor reduce la cantidad solicitada."*
     * **Si `maxAvailable === 0`:**
       > *"El producto '[Nombre]' está agotado en todas las sucursales. Por favor quítalo del carrito para continuar."*

---

### Decisión 6: Gestión de Stock y Alertas en el Panel de Administración
* **Modelo de Permisos:** Todos los administradores tienen acceso global para gestionar cualquier sucursal.
* **Flujo en la Vista `/admin/stock`:**
  1. **Selector de Sucursal:** El admin selecciona qué sucursal quiere gestionar mediante un dropdown.
  2. **Tabla de Productos de la Sucursal:**
     * Nombre del producto e imagen.
     * Categoría.
     * Stock actual (con edición rápida in-line o botones `+` / `-`).
     * Umbral de alerta editable (`min_stock_alert`) por producto.
     * Toggle de disponibilidad en la sucursal (`is_available`).
  3. **Niveles visuales de alerta:**
     * 🟢 **Normal:** `stock > min_stock_alert` (Badge verde).
     * 🟡 **Stock Bajo / Alerta:** `0 < stock <= min_stock_alert` (Badge amarillo, filtrable con botón rápido *"Requieren reposición"*).
     * 🔴 **Agotado:** `stock === 0` (Badge rojo).

---

## 3. Plan de Implementación Paso a Paso

* [x] **Paso 1: Base de Datos & Modelos**
  * Crear migración para la tabla `branch_products`.
  * Crear modelo Sequelize `BranchProduct.ts` y configurar asociaciones N:M en `models/index.ts`.
  * Script/Seeder de backfill de stock inicial por sucursal a partir del stock actual de `products`.
* [x] **Paso 2: Endpoints Backend de Gestión de Stock**
  * `GET /api/branches/:branchId/stock` (listar con filtros por categoría y alerta de stock).
  * `PUT /api/branches/:branchId/stock/:productId` (actualizar stock, umbral de alerta o disponibilidad).
  * Schemas de validación Zod correspondientes.
* [x] **Paso 3: Lógica de Asignación y Descuento en Pedidos**
  * Refactorizar `resolveOrderBranch` en `order.service.ts` para evaluar el stock completo de los ítems del carrito según ranking de cercanía OSRM.
  * Formatear los errores de stock insuficiente (`PRODUCT_OUT_OF_STOCK`) distinguiendo entre unidades máximas disponibles y producto agotado.
  * Actualizar `createOrder` y `applyStatusChange` para bloquear y descontar/restituir sobre `BranchProduct`.
* [x] **Paso 4: Testing Automatizado Backend (Vitest)**
  * Test: Sucursal más cercana con stock completo es asignada.
  * Test: Salto automático a la segunda sucursal más cercana si la primera no tiene stock de algún ítem.
  * Test: Error descriptivo cuando ninguna sucursal tiene stock (stock parcial vs stock 0).
  * Test: Descuento seguro ante compras concurrentes y restitución al cancelar pedido.
* [x] **Paso 5: Frontend - Panel de Administración de Stock**
  * Crear la página `/admin/stock` con selector de sucursal, tabla interactiva, badges de alerta y filtro de productos críticos.
* [x] **Paso 6: Frontend - Feedback en Catálogo, Combos y Checkout**
  * Badge "Agotado", opacidad reducida y botón bloqueado en catálogo si ninguna sucursal lo tiene.
  * Bloqueo de botón "Agregar todo el combo" en combos con componentes agotados.
  * Mensajes claros en carrito si se reasigna sucursal o si se debe reducir/quitar un ítem.

---

## 4. Restricciones, Casos Borde y Lecciones Aprendidas (Protocolo de Memoria)

* **Firma estricta de `buildPaginatedResponse`:**
  * En `backend/src/utils/pagination.ts`, la función espera: `buildPaginatedResponse(data, page, limit, total)`.
  * *Advertencia:* Nunca pasar `(data, count, page, limit)`. Al ser todos parámetros numéricos en TypeScript, no arroja error de compilación pero invierte `page` con `total`, causando que la paginación muestre inconsistencias graves como "Página 12 de 4" en el cliente.
* **Filtros de Nivel de Stock (Consistencia Frontend y Backend):**
  * El filtro de niveles incluye **Stock Óptimo** (`optimalStock=true` en API, `alert=optimal` en query params de frontend).
  * Backend evalúa `BranchProduct.stock > BranchProduct.min_stock_alert`.
  * Al hacer clic en la tarjeta verde de métrica "Stock Óptimo", el frontend debe alternar entre `alert=optimal` y `alert=all` con su correspondiente estilo activo esmeralda (`border-emerald-500/40 bg-emerald-500/15`).
  * En el selector de filtros (`ALERT_FILTERS`), la opción "Stock óptimo" debe estar presente junto a "Stock bajo" y "Agotados".
