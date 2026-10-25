# SOP / Plan Arquitectónico: Múltiples Horarios por Sucursal y Asignación Operativa en Tiempo Real

## 1. Objetivo y Reglas de Negocio

El objetivo es permitir que cada sucursal pueda operar en **múltiples períodos o turnos por día** (por ejemplo, turno mañana de 09:00 a 13:00 hs y turno tarde de 14:00 a 20:00 hs, con una hora de descanso o siesta), y que dichos períodos sean **independientes según el día de la semana** (los lunes pueden tener horarios distintos a los martes o fines de semana).

### Reglas Críticas del Flujo de Pedidos (Delivery)
1. **Flujo 100% Delivery (Sin Take Away):** La aplicación no posee retiro por sucursal. El cliente ingresa o selecciona su dirección de entrega.
2. **Asignación Automática:** La asignación de la sucursal es calculada por el backend en función de la disponibilidad completa de los ítems del carrito y la cercanía geográfica.
3. **Pre-Filtro Operacional Obligatorio:** Antes de evaluar qué sucursal tiene stock o cuál está más cercana, **se deben filtrar únicamente las sucursales que estén ACTIVAS y ABIERTAS en ese momento exacto**.
   - Si una sucursal está en su hora de descanso/receso (ej. 13:30 hs) o cerrada por el día, queda **inmediatamente descartada**.
   - La evaluación de stock (`hasAllItems`) y el cálculo de distancia geográfica se ejecutan **exclusivamente** sobre las sucursales que superaron el pre-filtro de apertura.

---

## 2. Diagnóstico del Estado Actual

1. **Restricción en Base de Datos (`BranchSchedule.ts`):**
   - Posee un índice único compuesto: `indexes: [{ unique: true, fields: ['branch_id', 'day_of_week'] }]`.
   - Impide físicamente registrar más de un intervalo para el mismo día en una sucursal.
2. **Falla de Pre-Filtro en Asignación de Pedidos (`order.service.ts`):**
   - El método `resolveOrderBranch` consulta `Branch.findAll({ where: { isActive: true } })`.
   - No incluye `BranchSchedule` ni verifica si la sucursal se encuentra dentro de su horario de atención. Esto permite actualmente que una sucursal cerrada o en receso reciba pedidos si tiene stock.
3. **Formulario Rígido de Sucursal (`AdminSucursalFormPage.tsx`):**
   - Utiliza `DayPicker` y un único par de inputs (`Apertura` / `Cierre`), aplicando el mismo horario plano a todos los días seleccionados.
4. **Visualización Incompleta (`formatSchedule` en `format.ts`):**
   - Utiliza `.find((s) => s.dayOfWeek === today)`, capturando solo el primer turno y perdiendo de vista los intervalos adicionales.

---

## 3. Arquitectura de Datos y Backend

### A. Migración de Base de Datos
- Eliminar el índice único `['branch_id', 'day_of_week']` en la tabla `branch_schedules`.
- Crear un índice estándar no único en `['branch_id', 'day_of_week']` para optimizar las consultas por día.
- Mantener intactas las columnas del modelo: `id`, `branch_id`, `day_of_week`, `opening_time`, `closing_time`.
- *Compatibilidad:* Registros actuales con 1 turno por día se mantienen 100% compatibles; los días con horario cortado almacenarán 2 o más registros con el mismo `branch_id` y `day_of_week`.

### B. Validaciones Zod (`branch.schema.ts` y backend)
- Mantener `schedules` como un arreglo de turnos:
  1. `openingTime < closingTime` en formato `HH:mm`.
  2. **Sin solapamientos cronológicos:** Dentro de un mismo `dayOfWeek`, los turnos no pueden cruzarse (ej. turno 1 de `09:00` a `13:00`, turno 2 debe iniciar a partir de las `13:01` o posterior).

### C. Helper Centralizado de Estado Temporal
- Crear función `isBranchOpenNow(schedules: BranchSchedule[], date = new Date())`:
  - Obtiene el día actual (`date.getDay()`) y hora local (`HH:mm`, zona horaria Argentina UTC-3).
  - Retorna:
    - `isOpen: true` si la hora actual cae dentro de algún turno de hoy.
    - `isOpen: false` si está en horario de descanso intermedio o fuera de horario.
    - Metadatos adicionales: `status: 'OPEN' | 'BREAK' | 'CLOSED'`, `nextOpeningTime?: string`.

### D. Pipeline de Asignación en `order.service.ts` (`resolveOrderBranch`)
```
[Cliente confirma dirección y carrito]
                   │
                   ▼
  1. OBTENER SUCURSALES ACTIVAS
     (Branch.findAll con isActive: true e include: [BranchSchedule])
                   │
                   ▼
  2. PRE-FILTRO TEMPORAL ESTRICTO (¿Está abierta AHORA?)
     • Se descartan de inmediato sucursales en receso o cerradas.
     • Si NINGUNA sucursal activa está abierta:
       ==> Rechazar con error amigable: "Nuestras sucursales están cerradas o en receso en este momento."
                   │
                   ▼
  3. FILTRO DE STOCK (hasAllItems)
     • Se evalúa ÚNICAMENTE sobre las sucursales que pasaron el filtro 2 (abiertas ahora).
     • Si ninguna abierta tiene stock completo:
       ==> Rechazar con error amigable: "No hay stock suficiente en las sucursales abiertas en este horario."
                   │
                   ▼
  4. RESOLUCIÓN POR CERCANÍA (OSRM / Haversine)
     • Si 1 sola abierta tiene stock: Se asigna esa sucursal.
     • Si 2 o más tienen stock: Se asigna la más cercana a la dirección de entrega del cliente.
```

---

## 4. Resolución Definitiva de UI/UX en Frontend

### Decisión de Diseño: Bloque Semanal Integrado por Selector de Días (Pills) con Copia Rápida

Descartamos un formulario de 2 pasos (Wizard) y pestañas separadas por los siguientes motivos:
- **Agilidad de edición:** El administrador no debe verse obligado a atravesar múltiples pasos si solo desea editar el teléfono o la dirección de una sucursal existente.
- **Consistencia del panel:** Todos los formularios administrativos de la aplicación se resuelven en una vista unificada.
- **Eficiencia espacial:** El bloque semanal solo despliega los turnos del día que se encuentra seleccionado, manteniendo el formulario limpio y compacto.

### Detalle de Interacción en `AdminSucursalFormPage.tsx`

1. **Selector de Días (Barra horizontal de Pills 0 a 6):**
   - `[ Lun ● ] [ Mar ● ] [ Mié ● ] [ Jue ● ] [ Vie ● ] [ Sáb ● ] [ Dom ○ ]`
   - El punto indica visualmente si el día tiene turnos configurados (verde/blanco) o si permanece cerrado (gris).
2. **Editor del Día Seleccionado:**
   - Switch / Toggle: `¿Abre este día? [ Sí / No ]`.
   - Si está activo:
     - Fila por turno: `Turno 1: [ 09:00 ] a [ 13:00 ]` `[ 🗑️ Eliminar ]`.
     - Botón: `+ Agregar turno / intervalo`.
3. **Herramienta "Copiar horario a otros días" (Clave de Productividad):**
   - Un botón de acción rápida que permite replicar los intervalos del día activo a:
     - `[ Lunes a Viernes ]`
     - `[ Fines de semana (Sáb - Dom) ]`
     - `[ Días personalizados (checkboxes) ]`
   - Permite armar una semana completa con descansos en menos de 15 segundos sin duplicar carga manual.

---

## 5. Visualización para el Cliente

1. **Tarjetas de Sucursal (`BranchesSection.tsx`, `AboutPage.tsx`):**
   - Actualizar `formatSchedule` para listar turnos múltiples: `Hoy: 09:00 - 13:00 / 14:00 - 20:00`.
   - Indicador de estado en tiempo real:
     - 🟢 **Abierto**
     - 🟡 **En descanso** (ej. "En descanso · Abre a las 14:00 hs")
     - 🔴 **Cerrado hoy**
2. **Feedback en Checkout:**
   - Si no hay sucursales abiertas que puedan tomar el pedido, se informa claramente el motivo antes de confirmar el pago o creación del pedido.

---

## 6. Plan de Ejecución Paso a Paso

1. **Paso 1 (BD):** Generar y ejecutar migración para quitar el índice único `['branch_id', 'day_of_week']` y crear índice regular.
2. **Paso 2 (Backend - Modelo y Validaciones):** Actualizar `BranchSchedule.ts` y validaciones en `branch.schema.ts` (anti-solapamiento y orden).
3. **Paso 3 (Backend - Asignación):** Implementar helper `isBranchOpenNow` e integrarlo como pre-filtro obligatorio en `resolveOrderBranch` de `order.service.ts`.
4. **Paso 4 (Frontend - Formateo):** Actualizar `formatSchedule` y funciones auxiliares en `format.ts`.
5. **Paso 5 (Frontend - Admin Form):** Implementar el selector semanal con Pills, gestión de turnos dinámicos y herramienta de copia en `AdminSucursalFormPage.tsx`.
6. **Paso 6 (Frontend - Visualización):** Incorporar estados en vivo en las tarjetas de sucursales para clientes.
7. **Paso 7 (Verificación):** Probar asignación de pedidos en sucursales abiertas vs cerradas/en descanso, stock y cercanía.

> [!IMPORTANT]
> **Regla de Ejecución:** No se realizan pushes a repositorios remotos. Todo el desarrollo se valida localmente.
