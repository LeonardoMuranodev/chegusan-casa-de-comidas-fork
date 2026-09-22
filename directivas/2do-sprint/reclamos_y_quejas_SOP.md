# Procedimiento Operativo Estándar (SOP): Módulo de Reclamos y Sugerencias de Usuarios

## 1. Objetivo
Permitir a los usuarios (tanto autenticados como clientes con email de contacto) enviar quejas, reclamos y sugerencias categorizadas mediante un formulario interactivo. Proporcionar al administrador un panel para visualizar, filtrar, gestionar y actualizar el estado de cada reclamo recibido.
Asimismo, corregir el error de sintaxis de fecha vacía en el registro de usuarios (`signup`).

## 2. Entradas y Salidas
- **Entradas:**
  - Formulario de reclamos: tipo de reclamo (`PEDIDO_DEMORADO`, `PRODUCTO_ERRONEO`, `CALIDAD_ALIMENTOS`, `PROBLEMA_PAGO`, `ATENCION_AL_CLIENTE`, `SUGERENCIA`, `OTRO`), asunto, descripción detallada, email de contacto o usuario autenticado, y opcionalmente número de pedido relacionado.
  - Corrección de `signup`: `birth_date` como string vacío transformado a `null`.
- **Salidas:**
  - Registro de reclamo almacenado en base de datos (`claims` / `reclamos`).
  - Panel administrativo en `/admin/reclamos` con listado, filtros, modal de visualización de detalles y cambio de estado (`PENDIENTE`, `EN_REVISION`, `RESUELTO`, `DESESTIMADO`).

## 3. Arquitectura y Componentes
- **Backend:**
  - Migración Sequelize: tabla `claims` (id UUID, userId nullable, orderId nullable, guestEmail, guestName, type enum/string, subject, description, status enum/string, adminNotes, timestamps).
  - Modelo `Claim`: asociaciones con `User` y opcionalmente `Order`.
  - Esquemas Zod: validación de creación de reclamo y actualización de estado por admin.
  - Controlador y Rutas: `POST /api/claims` (público / autenticado), `GET /api/admin/claims`, `PATCH /api/admin/claims/:id`.
  - Fix de Auth: transformación en `auth.schema.ts` para que `birth_date` vacío sea `null` en `registerSchema`.
- **Frontend:**
  - Página `/reclamos`: Formulario con selector de tipos de reclamo, cards visuales o dropdown, campos limpios y diseño dark premium.
  - Enlaces de acceso:
    - En el **Footer**: sección dedicada y accesible ("¿Tenés alguna queja o sugerencia? Hacé tu reclamo aquí").
    - En **Mi Perfil**: botón / acceso rápido "Hacer un reclamo".
  - Panel Admin `/admin/reclamos`: tabla con badges de estado, filtros por tipo y estado, visualización del detalle del reclamo y respuesta/cambio de estado.
  - Acceso en **Admin Sidebar**: nuevo elemento en el menú de navegación (`AdminLayout.tsx`).

## 4. Restricciones y Casos Borde Conocidos
- **Nota de Fecha en PostgreSQL:** No enviar cadenas vacías `""` a columnas `DATE` o `DATEONLY`; deben transformarse estrictamente a `null` mediante `.transform(val => val === '' ? null : val)` en Zod.
- **Acceso Anónimo vs Autenticado:** Un usuario no logueado puede tener una queja de atención o de pedido por delivery; se deben solicitar `guest_email` y `guest_name` si no hay sesión activa. Si está autenticado, se asocia automáticamente a su `userId`.
- **Protección de Rutas Admin:** Las rutas de gestión `/admin/reclamos` y los endpoints `/api/admin/claims` deben requerir rol de administrador o staff autorizado.
