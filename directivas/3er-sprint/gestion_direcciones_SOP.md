# Procedimiento Operativo Estándar (SOP): Gestión Avanzada de Direcciones

## 1. Objetivo
Implementar un sistema robusto de gestión de direcciones (Address Management) para los usuarios, permitiendo almacenar múltiples direcciones detalladas (calle, número, departamento, localidad, etc.) en lugar de un simple campo de texto. Esto facilitará el cálculo de envíos, mejorará la experiencia en el checkout de pedidos, y unificará el formato de direcciones estructuradas para usuarios y sucursales (Branches).

## 2. Entradas y Salidas
- **Entradas:**
  - Formulario de Registro (Sign Up): Nuevo formato de recolección de la dirección principal (calle, número, código postal, localidad).
  - Módulo en Perfil de Usuario ("Mis Direcciones"): Formulario para agregar, editar y eliminar direcciones secundarias, y seleccionar la "Dirección Principal".
  - Proceso de Checkout (Pedidos): Selección de una dirección de la libreta existente o creación de una nueva en el momento.
- **Salidas:**
  - Base de datos (nueva tabla `addresses`): Registros estructurados enlazados a usuarios (1:N).
  - Pedidos (`orders`): Enlace seguro de la orden a una dirección de entrega, guardando un "snapshot" (foto) de la dirección.
  - Sucursales (`branches`): Direcciones estructuradas para facilitar integraciones futuras (ej. Google Maps).

## 3. Arquitectura y Componentes
- **Backend (Modelos y Migraciones):**
  - **Nuevo Modelo `Address`:** 
    - Campos: `id` (UUID), `userId` (FK), `street` (calle), `number` (número), `apartment` (piso/depto, nullable), `city` (localidad/barrio), `postalCode` (código postal, requerido), `instructions` (aclaraciones de entrega, nullable), `isMain` (boolean).
  - **Modificación Modelo `User`:** 
    - Eliminar el campo `address` (string plano) y establecer relación 1:N con `Address`.
  - **Modificación Modelo `Branch`:** 
    - Reemplazar el campo `addressText` por campos estructurados internos (`street`, `number`, `city`) para evitar JOINs innecesarios en búsquedas de sucursales, o bien vincularlo al nuevo modelo `Address` mediante `addressId`.
  - **Modificación Modelo `Order`:** 
    - Validar que el `addressId` proporcionado pertenezca al usuario. 
    - Actualizar cómo se arma el string de `deliveryAddress`.
  - **Seeders y Migraciones:** 
    - Crear migraciones para eliminar columnas viejas y agregar las nuevas.
    - Actualizar `20260904110000-demo-user.js` para crear una `Address` asociada al usuario de prueba.
    - Actualizar `seed-branches.js` para usar la nueva estructura.

- **Backend (Controladores y Rutas):**
  - Nuevo router `/api/addresses` con endpoints CRUD protegidos por JWT:
    - `GET /api/addresses` (Listar direcciones del usuario).
    - `POST /api/addresses` (Agregar dirección).
    - `PUT /api/addresses/:id` (Editar dirección).
    - `DELETE /api/addresses/:id` (Eliminar dirección).
    - `PATCH /api/addresses/:id/main` (Establecer como principal).
  - Actualizar Zod Schemas de `auth` (registro) y `order` (pedidos).

- **Frontend:**
  - `Register.tsx`: Actualizar inputs (cambiar 1 input de texto por múltiples inputs estructurados: Calle, Número, etc.).
  - `Profile.tsx`: Nueva sección/pestaña "Mis Direcciones" para listar las tarjetas de direcciones y gestionarlas.
  - `CheckoutFlow`: Modal o componente de selección de dirección antes de pagar el carrito.

## 4. Restricciones y Casos Borde Conocidos
- **Nota sobre Eliminación de Direcciones (Integridad de Pedidos):** Si un usuario elimina una dirección que fue usada en un pedido entregado el mes pasado, el historial del pedido NO debe romperse. Por ello, la tabla `Order` debe seguir guardando una copia de la dirección como texto o JSON estático en `deliveryAddress` al momento de la compra, sin depender de que la Foreign Key (`addressId`) exista por siempre.
- **Gestión de la Dirección Principal (`isMain`):**
  - Solo puede haber una dirección `isMain = true` por usuario. Al marcar una nueva dirección como principal, el backend debe asegurarse mediante una transacción de setear `isMain = false` a todas las demás.
  - **Eliminación de la Principal:** Si un usuario tiene varias direcciones y elimina la que está marcada como principal, el sistema debe asignar automáticamente el estado `isMain = true` a otra de sus direcciones existentes (por ejemplo, la más reciente).
  - **Límite Mínimo de Direcciones:** Dado que el registro exige una dirección, el usuario **siempre debe tener al menos una dirección**. Si intenta eliminar su única dirección, el backend devolverá un error HTTP 400 ("No puedes eliminar tu única dirección. Agrega una nueva o edita la actual"). Esto simplifica el flujo del carrito, garantizando que siempre haya un destino predeterminado.
- **Sincronización de Base de Datos:** Como hay que modificar esquemas de BD que ya tienen datos en desarrollo, se recomienda usar `force: true` en el próximo arranque (si el entorno lo permite) para regenerar las tablas limpias con la nueva estructura de `Address`, en lugar de hacer migraciones complejas de strings a columnas estructuradas, o bien hacer una migración destructiva (borrar y recrear).
