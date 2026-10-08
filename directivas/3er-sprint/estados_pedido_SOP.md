# Procedimiento Operativo Estándar (SOP): Estados Avanzados del Pedido

## 1. Objetivo

Modelar el pedido como una **máquina de estados** en lugar de un atributo estático, para que el recorrido de un pedido desde que se registra hasta que se entrega sea explícito, validado y auditable.

Hoy `orders.current_status` es un `STRING(50)` libre: el servicio de creación escribe `Pendiente` y enseguida `Confirmado` dentro de la misma transacción, con un `dateTime` sintético (`now + 1000ms`) para que pareciera que el cambio ocurrió después. Ese registro miente sobre su propio instante, y no existe ninguna forma de mover un pedido más allá de `Confirmado`.

## 2. Alcance

**Entra en esta fase:**

- Catálogo de 8 estados y tabla de transiciones válidas, como fuente única de verdad.
- Endpoint de administración para avanzar y cancelar un pedido.
- Registro de una fila de historial por cada cambio de estado, con fecha y hora **reales**.
- Badge, timeline y filtro de estados alineados con el catálogo.
- Corrección de dos defectos que el requerimiento destapa: el filtro no aceptaba `Cancelado` y el historial no venía ordenado.

**No entra en esta fase:**

- **Tiempo estimado de entrega.** Es el objetivo siguiente y depende de este trabajo: sin `Despachado` no hay forma de medir el tiempo entre que la cocina termina y que el repartidor sale. El badge `⏱ 18–25 min` que estaba hardcodeado en el timeline se elimina, porque un dato falso en pantalla impide verificar el cálculo real.
- Cancelación por parte del cliente (queda para una fase posterior).
- Motivo de cancelación (`cancelReason`).
- Bloqueo optimista ante ediciones concurrentes.

## 3. Estados y transiciones

### 3.1 Catálogo

| Estado | Significado | Visible para el cliente | Naturaleza |
|---|---|---|---|
| `Pendiente` | Instante de creación; el sistema lo confirma en la misma transacción | Sí, como primer paso del timeline | Transitorio automático |
| `Confirmado` | Aceptado automáticamente al crearse, entra a la cola de cocina | Sí | Activo |
| `En preparación` | En cocina | Sí | Activo |
| `Listo para entregar` | Empacado, esperando que salga el reparto | Sí | Activo, frontera |
| `Despachado` | Salió con el repartidor | Sí | Activo, frontera |
| `En camino` | En tránsito | Sí | Activo, irreversible |
| `Entregado` | Entregado | Sí | **Terminal** |
| `Cancelado` | Abortado, no llegará | Sí | **Terminal** |

**Por qué `Pendiente` es visible.** `OrderStatusTimeline` recorre la cadena canónica completa, así que `Pendiente` aparece como primer paso ya cumplido. Es el estado más breve del ciclo y la mayoría de los pedidos se crean con él ya superado, de modo que se ve al instante y casi nunca como paso pendiente. Ocultarlo exigiría una regla especial en el componente y dejaría al cliente sin el primer peldaño de la cadena.

**Por qué existe `Despachado`.** El requerimiento de tiempo de despacho necesita un instante medible que marque el fin de la responsabilidad de la cocina. Sin un estado intermedio, el salto `Listo para entregar → En camino` deja un hueco temporal sin representar. `Despachado` es el evento que hace calculable el tiempo de envío.

### 3.2 Tabla de transiciones

| Desde | Puede ir a |
|---|---|
| `Pendiente` | `Confirmado`, `Cancelado` |
| `Confirmado` | `En preparación`, `Cancelado` |
| `En preparación` | `Listo para entregar`, `Cancelado` |
| `Listo para entregar` | `Despachado`, `Cancelado` |
| `Despachado` | `En camino`, `Cancelado` |
| `En camino` | `Entregado` |
| `Entregado` | — (terminal) |
| `Cancelado` | — (terminal) |

```
Pendiente → Confirmado → En preparación → Listo para entregar → Despachado → En camino → Entregado
  (auto)     (admin)       (admin)            (admin)             (admin)      (admin)

Salida lateral:  ──► Cancelado   desde Pendiente, Confirmado, En preparación,
                                  Listo para entregar y Despachado
Terminales:       Entregado, Cancelado
```

## 4. Requerimientos funcionales

### RF48 — Actualizar el estado de un pedido

- **RF48.1** El sistema sólo admite transiciones incluidas en la tabla de transiciones del estado actual del pedido.
- **RF48.2** El sistema rechaza con error de transición inválida cualquier salto de estado, hacia adelante o hacia atrás, no contemplado en la tabla.
- **RF48.3** El sistema registra en el historial una entrada por cada cambio de estado, con la fecha y hora reales del cambio.
- **RF48.4** El sistema actualiza el estado actual del pedido y su historial en una misma transacción.
- **RF48.5** Los estados `Entregado` y `Cancelado` son terminales: no admiten transiciones de salida.
- **RF48.6** El sistema rechaza un estado no contemplado en el catálogo de estados del pedido.
- **RF48.7** La actualización del estado de un pedido sólo puede realizarla un usuario con rol administrador.

### RF49 — Cancelar un pedido

- **RF49.1** El sistema permite cancelar un pedido en estado `Pendiente`, `Confirmado`, `En preparación`, `Listo para entregar` o `Despachado`.
- **RF49.2** El sistema rechaza la cancelación de un pedido en estado `En camino`, `Entregado` o `Cancelado`.
- **RF49.3** La cancelación de un pedido sólo puede realizarla un usuario con rol administrador.
- **RF49.4** El sistema deja de mostrar el pedido como activo una vez cancelado. Un pedido cancelado se distingue del activo por su badge `rose`, por un timeline que se corta en los estados realmente alcanzados más `Cancelado` —sin pasos pendientes hacia adelante— y por la ausencia de botones de transición, ya que el mapa de `Cancelado` está vacío. Volver a pedir algo que se canceló es un caso legítimo, así que la acción "Repetir pedido" se mantiene disponible: no implica que el pedido siga activo.

### Defectos asociados corregidos

No son requerimientos nuevos: son inconsistencias que la implementación de RF48 y RF49 expone.

- El filtro de pedidos por estado debe aceptar los 8 estados del catálogo. Hoy `orderQuerySchema.status` sólo admite 4 y **excluye `Cancelado`**, por lo que un pedido cancelado es invisible para el filtro.
- El historial de estados devuelto por la API debe venir ordenado cronológicamente. Hoy la include no declara orden, así que las filas venían en el orden arbitrario que devolviera la consulta.

## 5. Historias de usuario

**HU48 —** Como administrador, quiero actualizar el estado de un pedido, para reflejar en qué etapa se encuentra la preparación y la entrega.

**HU49 —** Como administrador, quiero cancelar un pedido que todavía no salió, para resolver un problema con el pedido antes del envío.

## 6. Arquitectura y Componentes

### Backend

- **`schemas/order.schema.ts`**
  - `ORDER_STATUSES`: catálogo de 8 estados, `as const`, siguiendo el patrón de `CLAIM_STATUSES` en `claim.schema.ts`.
  - `ORDER_STATUS_TRANSITIONS`: mapa `Record<OrderStatus, OrderStatus[]>`. **Fuente única de verdad** de las transiciones válidas.
  - `updateOrderStatusSchema`: `z.object({ status: z.enum(ORDER_STATUSES, { errorMap: ... }) })`, calcado de `updateClaimStatusSchema`.
  - `orderQuerySchema.status`: cambiar de `z.enum([4 valores])` a `z.enum(ORDER_STATUSES)`.
- **`services/order.service.ts`**
  - `updateOrderStatus(id, nextStatus)`: transacción con `findByPk` → validación contra el mapa → `order.update` → `StatusHistory.create` con `dateTime: new Date()`.
  - `STATUS_INCLUDE`: agregar `order: [['dateTime', 'ASC']]` y `attributes: ['id', 'status', 'dateTime']`. Sólo el `ORDER BY` alcanza: el orden de las filas de una include se resuelve con la asociación anidada, sin declarar además la asociación `order` en la propia include.
  - `createOrder`: **eliminar el `dateTime` sintético `now + 1000`**. Cada fila del historial pasa a ser un hecho real.
- **`controllers/order.controller.ts`**: handler `updateOrderStatus`, responde `{ data: order }`.
- **`routes/admin.routes.ts`**: sección nueva de pedidos con `PATCH /:id/status`, automáticamente protegida por el `router.use(requireAuth, requireRole(['administrador']))` ya existente a nivel de router.
- **`routes/order.routes.ts`**: sólo corregir la documentación Swagger del enum de `status`, hoy desincronizada.

### Frontend

- **`types/pedido.ts`**: `PedidoEstado` pasa de 4 a 8 miembros.
- **`services/orders.ts`**: `OrderDto.currentStatus` y `AdminOrdersQuery.status` dejan de ser `string` y pasan al union. Nuevo `useUpdateOrderStatus()` con invalidación de `["adminOrders"]`, `["orders"]` y `["order", id]`. Se exporta el mapa de transiciones para que la UI sepa qué destinos ofrecer.
- **`OrderBadge.tsx`**: mapeo completo de 8 variantes. Tres ya estaban escritas y comentadas en el archivo.
- **`AdminOrderFilters.tsx`**: `STATUS_OPTIONS` de 5 a 9 entradas. Cada punto de color replica la variante que `OrderBadge` aplica al mismo estado, para que el filtro y la tabla de pedidos hablen el mismo idioma de color.
- **`OrderStatusTimeline.tsx`**: deja de ser una lista de eventos pasados y pasa a ser la lista canónica de los 8 estados con progreso (`done` / `active` / `muted`). La variante `muted` ya estaba implementada en el componente pero nunca se producía; este requerimiento la activa.
- **`AdminOrderDetailPage.tsx`**: control de cambio de estado con confirmación para cancelar.

## 7. API

```http
PATCH /api/admin/orders/:id/status
Content-Type: application/json
Cookie: <sesión admin>
```

```jsonc
// Avance
{ "status": "En preparación" }

// Cancelación
{ "status": "Cancelado" }
```

| Código | Cuándo |
|---|---|
| `200` | Transición válida. `{ data: { ...pedido, statusHistories: [...] } }` |
| `400` `ORDER_INVALID_TRANSITION` | La transición no está en el mapa. El mensaje nombra el estado actual y los destinos válidos. |
| `400` `VALIDATION_ERROR` | `status` ausente o fuera del catálogo. `issues[0].field === "status"` |
| `400` `VALIDATION_ERROR` | `id` no es UUID |
| `401` / `403` | Sin sesión / sin rol administrador |
| `404` `NOT_FOUND` | El pedido no existe. Se reusa el código ya existente en `getOrderById` |

`ORDER_INVALID_TRANSITION` es un código nuevo, en `SCREAMING_SNAKE_CASE` con sujeto primero, siguiendo a `BRANCH_INACTIVE` y `PRODUCT_UNAVAILABLE`, que también usan 400 para precondiciones de negocio.

## 8. Reglas de negocio

- **RB-01** Sólo se acepta un estado destino presente en el mapa de transiciones del estado origen.
- **RB-02** `Entregado` y `Cancelado` son terminales: su mapa está vacío.
- **RB-03** Cada transición escribe exactamente una fila en `status_histories`, con `dateTime` real.
- **RB-04** `current_status` y el historial se escriben en la misma transacción.
- **RB-05** El estado se valida con Zod en el borde HTTP.
- **RB-06** Cancelar desde `En camino`, `Entregado` o `Cancelado` devuelve `ORDER_INVALID_TRANSITION`.
- **RB-07** `current_status` no se escribe por ningún camino que no sea la creación del pedido o una transición validada.

## 9. Restricciones y casos borde conocidos

- **Sin migración de base de datos.** `current_status` es `STRING(50)` y el valor más largo del catálogo es `"Listo para entregar"` (19 caracteres). Los únicos valores existentes son `Pendiente` y `Confirmado`, y ambos siguen siendo válidos. No hay ni backfill ni cambio de tipo.
- **El modelo no valida el estado.** Ninguno de los modelos del proyecto declara `validate: { isIn: [...] }`; la enumeración vive exclusivamente en Zod. Es la convención del proyecto, y significa que una escritura directa a `order.update({ currentStatus })` desde código futuro no quedaría contenida. Hoy los únicos caminos de escritura son `createOrder` y el endpoint nuevo.
- **Sin transiciones hacia atrás.** Retroceder reabre el cálculo de tiempo estimado de entrega y vuelve el historial no-monótono, lo que rompe el orden del timeline. La salida para un error del operador es el módulo de Reclamos, que ya existe con el tipo `PEDIDO_DEMORADO`. Un pedido en `Despachado` que en realidad no salió se resuelve como reclamo, no revirtiendo el estado.
- **Sin bloqueo optimista.** Dos administradores editando el mismo pedido a la vez resuelven con el último que escribe. Aceptable para el alcance académico; queda documentado.
- **Cancelación tardía.** No se modelan sub-estados de error operativo. Un problema con un pedido ya despachado se resuelve subiendo su estado o cancelándolo mientras sea posible; una vez en `En camino`, corresponde un reclamo.
- **Transición repetida.** Intentar aplicar dos veces la misma transición falla en el segundo intento, porque el estado ya no es el de origen. Es el comportamiento correcto y no requiere código adicional.

## 10. Criterios de aceptación

- Las 6 transiciones de avance responden `200` y actualizan el estado.
- Cancelar desde cualquiera de los 5 estados cancelables responde `200` y deja el pedido en estado terminal.
- El historial crece en exactamente una fila por transición, con `dateTime` dentro de ±5 s del reloj de la prueba, y las filas previas no se modifican.
- Rechaza con `400 ORDER_INVALID_TRANSITION`: los saltos hacia adelante, todos los retrocesos, cualquier salida desde `Entregado` o `Cancelado`, y la cancelación desde `En camino`.
- `status` fuera del catálogo o ausente → `400 VALIDATION_ERROR` con `issues[0].field === "status"`.
- Cliente autenticado → `403`. Sin sesión → `401`.
- UUID inexistente → `404 NOT_FOUND`. `id` no-UUID → `400 VALIDATION_ERROR`.
- `GET /api/orders?status=Cancelado` y `?status=Despachado` devuelven los pedidos correspondientes.
- La fila `Confirmado` del historial de un pedido nuevo tiene `dateTime` a menos de 1 s del `creationDate`, lo que demuestra que se eliminó el offset sintético de 1 s.
- El historial de un pedido nuevo devuelve `Pendiente` antes que `Confirmado`. Ambas filas conservan el mismo instante real salvo un desempate de 1 ms: es lo que hace determinista el `ORDER BY dateTime`, no un instante inventado. `status_histories.id` es UUIDv4, así que no sirve como desempate cronológico.
- Dos transiciones concurrentes al mismo destino sobre el mismo pedido: exactamente una responde `200`, la otra `400 ORDER_INVALID_TRANSITION`, y el historial queda con una sola fila nueva.
- No regresión: `POST /api/orders` sigue devolviendo `currentStatus: "Confirmado"`, y los pedidos existentes no cambian de valor.

## 11. Diagrama

`diagrams/D-ESTADOS-DesApp-Grupo-6.drawio`

## 12. Fuera de alcance

No webhooks, no notificaciones push, no campos `deliveredAt` ni `cancelledAt` (se derivan del historial), no `cancelReason`, no endpoint de lectura nuevo (el panel de administración ya consume los endpoints públicos de pedidos y funcionan), no factura virtual, no selector de método de pago.
