Check git status and log
Ran check git status and log
Ran list directives folder
Ran list backend models
Ran read Order.ts
Ran read Promotion.ts and OrderPromotion.ts
Ran search coupons in backend
Ran find example directive
Ran read plan-parametros-generales-ypromociones.md header
Ran inspect fields in CartPage.tsx
Ran inspect order.schema.ts
Ran read CreateOrderInput schema
Ran list admin pages
Ran find admin routes in App.tsx
Ran list admin components
Ran read adminSections.ts
Ran read AdminPromocionesPage.tsx

Aquí tenés el **plan de desarrollo integral** para ambas funcionalidades, diseñado respetando la arquitectura existente de la aplicación, el sistema de promociones/stock por sucursal e ingredientes, y con especial atención al **feedback del profesor sobre no sobrecargar visualmente el carrito**.

---

# Plan de Implementación: Nota de Cocina y Códigos de Descuento

---

## 1. Mejora A: Nota Opcional para la Cocina (Minimalista y No Intrusiva)

### Diagnóstico del problema y feedback del profesor
En muchas apps, colocar un `<textarea>` grande y abierto de forma permanente en el carrito:
* Le roba protagonismo al listado de productos, al mapa/dirección y al botón principal de **Confirmar Pedido**.
* Ocupa espacio vertical valioso en pantallas móviles.

### Solución UI/UX Propuesta
1. **Estado inicial cerrado (Colapsado por defecto):**
   * Un enlace o botón secundario sutil, con estilo minimalista:
     ```
     [Icono Utensils / ChefHat] + Agregar nota para la cocina (opcional)
     ```
   * Altura mínima (apenas 24px), sin bordes pesados ni fondos llamativos.
2. **Estado expandido (al hacer clic):**
   * Se despliega con una animación suave un área de texto compacta (máximo 2 líneas / 60px de alto).
   * Contador de caracteres discreto en la esquina inferior: `0 / 200`.
   * Placeholder orientativo: *"Ej: Bien cocida, sin orégano, cortar en 8 porciones..."*
   * Botón de descartar/cancelar para volver a colapsar si el usuario no desea escribir nada.
3. **Persistencia y Visibilidad:**
   * **Base de datos:** Agregar columna `kitchen_note` (`VARCHAR(255)`, nullable) en la tabla `orders`.
   * **Seguimiento del cliente (`/seguimiento/:id`):** Tarjeta sutil en el comprobante indicando: *"Nota enviada a la cocina: '...'"*.
   * **Panel de Cocina / Admin (`AdminOrderDetailPage`):** Badge o llamada destacada para los cocineros al imprimir o preparar el pedido.
   * **Mail de confirmación:** Incluir la nota en el ticket enviado por correo.

---

## 2. Mejora B: Sistema de Códigos de Descuento (Cupones)

### Reglas de Negocio Definidas

| Parámetro | Descripción | Ejemplo |
| :--- | :--- | :--- |
| **Código (`code`)** | Identificador único en mayúsculas sin espacios. | `PIZZA20`, `BIENVENIDA`, `AMIGOS5000` |
| **Tipo de descuento** | Porcentaje (`percentage`) o monto fijo en pesos (`fixed`). | `20% OFF` o `AR$ 3.000 OFF` |
| **Valor (`discountValue`)** | Valor numérico del beneficio. | `20` (si es %) o `3000` (si es $) |
| **Monto mínimo (`minOrderAmount`)** | Subtotal mínimo del carrito necesario para aplicar el cupón. | Mínimo $8.000 para habilitarlo. |
| **Cupo global (`maxUsesGlobal`)** | Total de veces que el cupón puede ser canjeado en el sistema (opcional: `null` = ilimitado). | "Solo los primeros 50 pedidos". |
| **Límite por usuario (`maxUsesPerUser`)** | Cantidad máxima de veces que un mismo cliente puede usarlo (por defecto: `1`). | Evita que un usuario cree 10 pedidos con el mismo código. |
| **Vigencia (`startDate` / `endDate`)** | Ventana de fechas válida (opcional). | Vigente desde el 1 al 15 de Noviembre. |
| **Estado activo (`isActive`)** | Switch para pausar o reactivar el cupón inmediatamente desde el panel. | `true` / `false` |

---

### Arquitectura de Base de Datos y Backend

1. **Nueva tabla `coupons`:**
   * `id` (UUID PK).
   * `code` (VARCHAR(50), UNIQUE, NOT NULL).
   * `description` (VARCHAR(255), NULL).
   * `discount_type` (ENUM/VARCHAR: `'percentage'` | `'fixed'`).
   * `discount_value` (DECIMAL(10,2)).
   * `min_order_amount` (DECIMAL(10,2), DEFAULT 0).
   * `max_uses_global` (INTEGER, NULL = ilimitado).
   * `current_uses` (INTEGER, DEFAULT 0).
   * `max_uses_per_user` (INTEGER, DEFAULT 1).
   * `start_date` (DATE, NULL).
   * `end_date` (DATE, NULL).
   * `is_active` (BOOLEAN, DEFAULT true).
   * `created_at`, `updated_at`.

2. **Trazabilidad de usos:**
   * Reutilizamos la tabla `order_promotions` (que ya almacena promociones aplicadas) vinculando el `promotionId = coupon.id` y `promotionType = 'coupon'`.
   * Esto nos da trazabilidad completa del usuario que lo usó a través de `orders.userId`.
   * **Manejo de cancelaciones:** Si un pedido con cupón es cancelado, se descuenta de `current_uses` y el cliente recupera la posibilidad de reutilizar su código (idéntico a la lógica determinista que ya tenemos para el beneficio de cumpleaños).

3. **Endpoints de Backend:**
   * **Administración (`/api/admin/coupons` - Solo rol Admin):**
     * `GET /api/admin/coupons`: Listar cupones con estado, métricas de canje y paginación.
     * `POST /api/admin/coupons`: Crear nuevo cupón.
     * `PUT /api/admin/coupons/:id`: Editar cupón.
     * `PATCH /api/admin/coupons/:id/toggle`: Activar o pausar cupón en tiempo real.
     * `DELETE /api/admin/coupons/:id`: Eliminar cupón (o borrado lógico si ya tiene compras históricas).
   * **Cliente (`POST /api/coupons/validate`):**
     * Recibe `{ code: string, subtotal: number }`.
     * Valida en orden y devuelve mensajes de error claros y específicos:
       1. *"El código ingresado no existe."*
       2. *"Este cupón no se encuentra activo."*
       3. *"Este cupón ha expirado el DD/MM/AAAA."*
       4. *"Este cupón agotó su cupo máximo de usos disponibles."*
       5. *"Ya has utilizado este código de descuento en un pedido anterior."*
       6. *"Este cupón requiere una compra mínima de AR$ X (tu subtotal actual es AR$ Y)."*
     * Si es válido, devuelve el monto calculado de descuento y el mensaje de éxito.
   * **Confirmación de Orden (`createOrder` en `order.service.ts`):**
     * Revalida el cupón dentro de la transacción de compra de base de datos para evitar condiciones de carrera (por ejemplo, si dos usuarios intentan canjear el último cupo al mismo segundo).
     * Aplica el descuento respetando el tope general del sistema (`maxOrderDiscountPercent`).

---

### Experiencia de Usuario en Frontend (UI/UX)

#### 1. Panel de Administración (`/admin/cupones`):
* Nueva entrada en la barra lateral de administración (`adminSections.ts`), bajo la sección **Catálogo**, con icono `Ticket`.
* Tabla con diseño Bodegón Moderno:
  * Badge del código en tipografía monoespaciada: `[ PIZZA20 ]`.
  * Tipo y valor: `20% OFF` o `$3.000 OFF`.
  * Barra de progreso de usos: `15 / 50 usos` o `8 / ilimitado`.
  * Switch de activación rápida (verde/rojo).
  * Modal rápido para crear/editar sin abandonar la pantalla.

#### 2. Carrito del Cliente (`CartPage.tsx`):
* **Caja de Cupón compacta en el resumen:**
  * Un campo de texto horizontal de una sola línea junto a un botón *"Aplicar"*:
    ```
    [ Ingresá cupón: PIZZA20 ] [ Aplicar ]
    ```
  * En mayúsculas automáticas y con feedback inmediato.
* **Si el código es inválido:**
  * Alerta inline en color rosa suave (`text-rose-400 text-xs`) con el mensaje devuelto por la API.
* **Si el código es válido:**
  * Se sustituye el campo por una pill de éxito con icono de ticket:
    ```
    [✓ Cupón PIZZA20 aplicado: -AR$ 2.000] [Icono X para quitar]
    ```
  * En el desglose del **Resumen de Pedido** se visualiza la línea:
    `Cupón de Descuento (PIZZA20): − AR$ 2.000`
  * El **Total Final** se recalcula automáticamente.

---

## 3. Plan de Ejecución por Pasos

```mermaid
flowchart TD
    A["Paso 1: Directiva y Modelos de BD"] --> B["Paso 2: Endpoints Backend de Cupones y Nota"]
    B --> C["Paso 3: Lógica de Carrito y Validación"]
    C --> D["Paso 4: UI de Administración (/admin/cupones)"]
    D --> E["Paso 5: UI de Carrito (Nota + Cupón)"]
    E --> F["Paso 6: Tests y Verificación (Sin push)"]
```

1. **Paso 1: Directiva y Modelo:**
   * Crear migración para agregar `kitchen_note` a `orders`.
   * Crear migración y modelo `Coupon` con sus índices.
2. **Paso 2: Backend y Validaciones:**
   * Implementar `coupon.schema.ts` (validación Zod).
   * Implementar `coupon.service.ts` y `coupon.controller.ts`.
   * Actualizar `createOrderSchema` y `order.service.ts` para persistir la nota de cocina y validar el cupón atómicamente.
3. **Paso 3: Panel Admin:**
   * Agregar la ruta `/admin/cupones` y el item en `adminSections.ts`.
   * Desarrollar `AdminCuponesPage.tsx` con listado, toggle de estado y modal de alta/edición.
4. **Paso 4: Carrito y Checkout:**
   * Incorporar el componente colapsable de **Nota para la cocina** en `CartPage.tsx`.
   * Incorporar el bloque interactivo de **Cupón de descuento** con validación y desglose en el resumen.
   * Mostrar la nota en `/seguimiento/:id` y en `AdminOrderDetailPage.tsx`.
5. **Paso 5: Pruebas Automatizadas:**
   * Tests unitarios/integración de cupones (límites globales, límites por usuario, mínimo de compra, expiración, restitución por cancelación).
   * Verificación de tipos TypeScript (`tsc --noEmit`).