# Procedimiento Operativo Estándar (SOP): Gestión de Parámetros Generales, Lógica de Promociones y Beneficio de Cumpleaños

## 1. Objetivo

Centralizar y proveer una pantalla de administración (`/admin/parametros`) para que el administrador pueda configurar en caliente todas las reglas de negocio, límites de compra, logística de entrega, política de promociones (acumulables vs. mayor beneficio) y el beneficio de cumpleaños, sin necesidad de modificar código ni reiniciar el servidor.

---

## 2. Alcance

### Entra en este Sprint:
1. **Módulo Carrito y Venta:**
   - Costo base de envío.
   - Umbral de envío gratis (monto mínimo para delivery bonificado).
   - Monto mínimo y máximo de compra por pedido.
   - Cantidad máxima de ítems/unidades por carrito.
2. **Módulo Logística y Cobertura:**
   - Radio máximo de cobertura en kilómetros (para validar si la dirección del cliente califica para delivery).
   - Tiempo base de preparación en cocina (fallback).
   - Interruptor de pausa de tienda con mensaje personalizado para clientes.
3. **Módulo Lógica de Promociones:**
   - Estrategia de promociones configurable:
     - `BEST_BENEFIT`: Aplica la promoción que mayor ahorro monetario brinde al usuario (estrategia recomendada/defensa de márgenes).
     - `STACKABLE`: Permite acumular promociones en el mismo pedido.
   - Tope máximo de descuento permitido (%) para evitar órdenes a costo $0 ante acumulación de promociones.
4. **Módulo Beneficio de Cumpleaños:**
   - Interruptor para habilitar o deshabilitar el beneficio.
   - Tipo de beneficio (porcentaje de descuento o monto fijo).
   - Valor del descuento (ej. 20% o $5.000).
   - Ventana de días de validez (ej. día del cumpleaños o +/- X días de tolerancia).
   - Validación automática en checkout comparando `birth_date` del usuario autenticado con la fecha actual (máx. 1 uso por año).
5. **Backend & Base de Datos:**
   - Migración y modelo `SystemSetting` con valores por defecto (fallback resiliente).
   - Endpoint público `GET /api/settings` (para consumo de catálogo, carrito y checkout).
   - Endpoint administrativo `GET /api/admin/settings` y `PUT /api/admin/settings` (protegido para administradores).
   - Emisión de WebSocket `settings:updated` para actualización reactiva en vivo de carritos abiertos.
6. **Frontend Admin UI:**
   - Pantalla `/admin/parametros` organizada en 4 pestañas accesibles y responsivas.
   - Uso estricto del Design System (`--color-brand`, `--color-ink`, `--color-cream`, `--color-surface`, `font-display`, `font-body`).
   - Integración del link "Parámetros" en la barra de navegación del panel de administración.

### No entra en este Sprint:
- Segmentación de costos de envío por zonas geográficas complejas (polígonos GeoJSON por sucursal).
- Beneficios de cumpleaños con envío físico de regalos o cupones imprimibles.

---

## 3. Especificación de Parámetros y Valores por Defecto

| Parámetro | Clave técnica | Tipo | Valor Default | Descripción |
|---|---|---|---|---|
| **Costo base de envío** | `deliveryBaseCost` | `number (decimal)` | `1500.00` | Costo estándar del delivery cobrado en checkout |
| **Envío gratis a partir de** | `freeDeliveryThreshold` | `number (decimal)` | `25000.00` | Monto del pedido para que el delivery sea $0 |
| **Monto mínimo de compra** | `minOrderAmount` | `number (decimal)` | `5000.00` | Monto mínimo requerido para confirmar pedido |
| **Monto máximo de compra** | `maxOrderAmount` | `number (decimal)` | `150000.00` | Techo de compra anti-fraude |
| **Máximo ítems en carrito** | `maxItemsPerOrder` | `number (int)` | `25` | Límite de unidades totales en el carrito |
| **Radio máx. cobertura (KM)** | `maxCoverageKm` | `number (decimal)` | `10.0` | Distancia máx. de entrega desde la sucursal |
| **Tiempo base prep. (min)** | `basePrepTimeMinutes` | `number (int)` | `25` | Fallback de tiempo de preparación de cocina |
| **Pausa de tienda** | `storePaused` | `boolean` | `false` | Master switch para pausar recepción de pedidos |
| **Mensaje de pausa** | `storePausedMessage` | `string` | `"En este momento no estamos tomando pedidos."` | Aviso visible para clientes en home y carrito |
| **Estrategia de promos** | `promotionStrategy` | `enum ('BEST_BENEFIT', 'STACKABLE')` | `'BEST_BENEFIT'` | Regla de resolución de descuentos concurrentes |
| **Tope máx. descuento (%)** | `maxOrderDiscountPercent` | `number (int)` | `50` | Máximo porcentaje de descuento sobre el total |
| **Cumpleaños activo** | `birthdayDiscountEnabled` | `boolean` | `true` | Habilita el beneficio especial de cumpleaños |
| **Tipo de desc. cumple** | `birthdayDiscountType` | `enum ('percentage', 'fixed')` | `'percentage'` | Si descuenta un % o una cifra fija |
| **Valor desc. cumple** | `birthdayDiscountValue` | `number (decimal)` | `20.00` | 20% o monto fijo según el tipo |
| **Días vigencia cumple** | `birthdayValidityDays` | `number (int)` | `3` | Margen de días antes y después de la fecha |

---

## 4. Arquitectura de Datos y Backend

### 4.1 Modelo `SystemSetting`
- Tabla: `system_settings`.
- Implementación como **Singleton Row** (`id = 1`) para máxima eficiencia y lectura atómica.
- Seeder inicial idempotente que crea el registro si no existe.
- Fallback en memoria en `settings.service.ts`: si por alguna razón la BD no responde o la tabla está vacía, el backend devuelve el objeto de defaults sin romper nunca la aplicación.

### 4.2 Endpoints de API
1. `GET /api/settings`:
   - Acceso: Público (cualquier cliente o visitante).
   - Retorna: Objeto con parámetros públicos necesarios para calcular carrito, envío y validar cumpleaños.
2. `GET /api/admin/settings`:
   - Acceso: Solo administradores (`authenticate`, `requireRole(['admin'])`).
   - Retorna: Configuración completa actual.
3. `PUT /api/admin/settings`:
   - Acceso: Solo administradores.
   - Validación: Schema Zod estricto con validaciones numéricas positivas y rangos coherentes.
   - Dispara: `io.emit('settings:updated', updatedSettings)` vía WebSockets para que el frontend actualice el carrito de inmediato.

---

## 5. Diseño UI/UX y Sistema de Diseño

### 5.1 Pantalla `/admin/parametros`
- **Ubicación:** `frontend/src/pages/admin/AdminParametrosPage.tsx`.
- **Estructura visual:**
  - Header institucional con `SectionHeader` (`title="Parámetros del Sistema"`, `subtitle="Configurá las reglas globales de venta, logística, promociones y fidelización."`).
  - Navegación por pestañas (Tabs) estilizadas con botones de diseño barrial:
    1. 🛒 **Venta y Carrito**
    2. 🛵 **Logística y Cobertura**
    3. 🏷️ **Reglas de Promociones**
    4. 🎂 **Beneficio de Cumpleaños**
  - Botón flotante/fijo de guardado con `isSubmitting` y feedback mediante Modal de confirmación o alerta.

### 5.2 Estricto cumplimiento del Design System
- **Colores:**
  - Background principal: `bg-black` o `bg-surface`.
  - Tarjetas y contenedores: `bg-ink`, con bordes sutiles `border-1.5 border-white/10` o `border-white/20`.
  - Acentos y botones primarios: `bg-brand` (`#e31b24`), con hover `bg-brand-hover` (`#b80f16`).
  - Textos: `text-cream` (`#fffbea`) para títulos y cuerpos, `text-white/50` para descripciones y placeholders.
  - Alertas/Highlights: `text-sun` (`#ffe600`) y `text-cyan` (`#00e5cc`).
- **Tipografía:**
  - Títulos: `font-display` (`Syne`).
  - Controles e inputs: `font-body` (`Instrument Sans`).
  - Números, monedas y porcentajes: `font-mono` (`JetBrains Mono`).
- **Controles UI reutilizados:**
  - `Input` y `InputToggle` nativos del proyecto.
  - `Breadcrumb` para trazabilidad de navegación.
  - Validación de formulario con `react-hook-form` + `@hookform/resolvers/zod`.
  - Diseño 100% responsive (`grid-cols-1 md:grid-cols-2`, adaptación en mobile).

---

## 6. Plan de Ejecución

1. **Paso 1: Backend - Migración, Modelo y Esquema Zod:**
   - Crear migración `20261101100000-create-system-settings.js`.
   - Crear modelo `backend/src/models/SystemSetting.ts` y exportarlo en `models/index.ts`.
   - Crear esquema `backend/src/schemas/settings.schema.ts`.
2. **Paso 2: Backend - Servicio, Controlador y Rutas:**
   - Implementar `settings.service.ts` con defaults y caché.
   - Implementar `settings.controller.ts` con manejo de errores y emisión de socket `settings:updated`.
   - Registrar rutas en `backend/src/routes/settings.routes.ts` y montarlas en `routes/index.ts`.
3. **Paso 3: Integración de Reglas de Negocio en Backend:**
   - Integrar lógica de promociones (`BEST_BENEFIT` vs `STACKABLE`) y tope de descuento en `promotion.service.ts`.
   - Integrar cálculo de beneficio de cumpleaños en `order.service.ts` y `promotion.service.ts`.
   - Integrar validación de radio máximo en `order.service.ts`.
4. **Paso 4: Frontend - Servicio y Hooks:**
   - Crear `frontend/src/services/settings.ts` con React Query (`useSettings`, `useAdminSettings`, `useUpdateSettings`).
   - Añadir escucha de `settings:updated` en `SocketContext.tsx`.
5. **Paso 5: Frontend - Pantalla `/admin/parametros`:**
   - Crear `AdminParametrosPage.tsx` con tabs, validaciones Zod y feedback de guardado.
   - Registrar ruta en `frontend/src/routes/adminRoutes.tsx` o `App.tsx`.
   - Agregar link en el sidebar/menú de administración.
6. **Paso 6: Frontend - Integración en Carrito y Checkout:**
   - Aplicar costo de envío dinámico y umbral de envío gratis en `CartContext` / Checkout.
   - Mostrar badge o beneficio de cumpleaños si el usuario cumple años hoy.
   - Bloquear checkout si la tienda está en pausa o fuera del radio.
7. **Paso 7: Pruebas y Validación:**
   - Tests de backend con Vitest.
   - Verificación de tipos TypeScript en ambos proyectos.
   - Commit local (SIN PUSHEAR).

---

## 7. Casos Borde y Aprendizajes (Protocolo de Memoria)

1. **Tiempo Base de Preparación (`basePrepTimeMinutes`):**
   - *Nota:* No usar `settings.basePrepTimeMinutes` únicamente como fallback (`p.prepTimeMinutes ?? settings.basePrepTimeMinutes`), porque los productos de la base de datos suelen tener valores precargados (ej. 10 min en bebidas), provocando que un tiempo base de cocina de 20 o 25 min sea ignorado.
   - *Solución:* Usar `Math.max(settings.basePrepTimeMinutes, maxPrepMinutes(prepTimes))` tanto en `previewEstimate` como en `createOrder` para garantizar el tiempo de cocina mínimo configurado por el administrador.

2. **Cálculo y Visualización del Beneficio de Cumpleaños en Carrito:**
   - *Nota:* No delegar el cálculo del descuento de cumpleaños exclusivamente al backend al momento de crear la orden. Si el carrito no lo descuenta en el resumen visual, el cliente ve un total inflado (ej. $11.000) que luego baja abruptamente al confirmar, generando desconfianza.
   - *Solución:* Calcular el beneficio de cumpleaños en `CartPage.tsx`, desglosarlo en el resumen como línea con icono (`Cake`) y descontarlo del `finalTotal` respetando el tope porcentual `maxOrderDiscountPercent`.

3. **Visibilidad del Cartel de Cumpleaños tras Uso:**
   - *Nota:* No condicionar el cartel superior del carrito únicamente a `isUserBirthday(user.birth_date)`. Si el usuario ya realizó un pedido usando el beneficio en el año actual, el cartel no debe seguir invitándolo a usar un beneficio ya agotado.
   - *Solución:* Crear endpoint reactivo `GET /api/settings/birthday-status` que devuelve `{ isEligible, alreadyUsed }`. Ocultar el cartel promocional si `alreadyUsed: true`.

4. **Restitución del Beneficio ante Cancelación de Pedido:**
   - *Nota:* No contar todos los registros de `OrderPromotion` sin discriminar el estado de la orden. Si un pedido es cancelado o rechazado antes de ser entregado, el cliente debe recuperar su beneficio de cumpleaños.
   - *Solución:* Filtrar las órdenes vinculadas a la promoción con `currentStatus: { [Op.notIn]: ['Cancelado', 'Rechazado'] }`. Además, emitir `order:updated` al canal del cliente `user_${userId}` al cancelar para refrescar su estado de elegibilidad en tiempo real mediante WebSockets.

5. **Caché y Ciclo de Vida Reactivo de la Elegibilidad de Cumpleaños (`birthday-status`):**
   - *Nota:* No usar `staleTime` prolongado en consultas de estado de beneficios ni omitir invalidaciones locales o por socket en mutaciones de compra. Si `useCreateOrder()` no invalida `birthday-status` o si el backend solo emite `order:created` al canal de administradores, el cliente mantiene datos viejos en memoria local tras su primera compra. En consecuencia, al intentar un segundo pedido el frontend simula falsamente el descuento que el backend deniega al persistir la compra.
   - *Solución:* Configurar `staleTime: 0` y `refetchOnMount: 'always'` en `useBirthdayStatus`, invalidar explícitamente `birthday-status` en `useCreateOrder().onSuccess` y al completar la orden en `CartPage.tsx`, y emitir `order:created` por WebSocket a la sala personal `user_${order.userId}`.
