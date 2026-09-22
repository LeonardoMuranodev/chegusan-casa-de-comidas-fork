# Plan de Implementación: Perfil de Usuario y Actualización de Datos

Se requiere implementar la página de Perfil de Usuario utilizando el mockup proporcionado, permitir que el usuario cambie su información personal, contraseña y elimine su cuenta. Además, se deben agregar los campos de `fecha de nacimiento` y `dirección` en la base de datos, en el registro y en la creación de usuarios desde el admin.

## User Review Required

> [!IMPORTANT]  
> **Nuevos campos en DB:** Además de `fecha de nacimiento` y `dirección`, el mockup del perfil incluye campos para **Biografía** y **URL del Avatar**. He incluido estos dos últimos campos en la migración de la base de datos para que el perfil funcione exactamente como en el diseño. ¿Estás de acuerdo con agregar `bio` y `avatar_url` a la tabla de usuarios?

> [!IMPORTANT]
> **Eliminar cuenta:** El mockup muestra un botón de "Cerrar Sesión" en la sección de "Zona de peligro". Para cumplir con el requerimiento de "eliminar cuenta", cambiaré ese botón rojo a "Eliminar Cuenta" con su respectiva lógica en el frontend y backend.

## Proposed Changes

---

### Base de Datos y Modelos (Backend)

#### [NEW] Migración Sequelize (`backend/src/migrations/202610XXXXXX-add-profile-fields-to-users.js`)
- Crear migración para agregar los campos a la tabla `usuarios`:
  - `birth_date` (DATEONLY)
  - `bio` (TEXT)
  - `avatar_url` (STRING)
  - *(Nota: el campo `address` ya existe en la DB actual, por lo que no es necesario crearlo en la migración, pero sí exponerlo correctamente).*

#### [MODIFY] [User.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/models/User.ts)
- Agregar tipados y definición Sequelize para `birth_date`, `bio` y `avatar_url`.

---

### Esquemas de Validación (Backend)

#### [MODIFY] [user.schema.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/schemas/user.schema.ts)
- Actualizar `createUserSchema` y `updateUserSchema` para incluir `birth_date`, `bio` y `avatar_url` con validación Zod.

#### [MODIFY] [auth.schema.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/schemas/auth.schema.ts)
- Actualizar `registerSchema` para aceptar `address` y `birth_date` requeridos/opcionales.
- **[NEW]** Crear `updateProfileSchema` (nombre, apellido, teléfono, dirección, fecha de nacimiento, bio, avatar).
- **[NEW]** Crear `changePasswordSchema` (contraseña actual, nueva contraseña).

---

### Controladores y Rutas (Backend)

#### [MODIFY] [auth.controller.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/controllers/auth.controller.ts)
- **[NEW]** Método `updateProfile`: Permite al usuario logueado actualizar sus propios datos personales.
- **[NEW]** Método `changePassword`: Valida la contraseña actual y actualiza por la nueva, usando encriptación (bcrypt).
- **[NEW]** Método `deleteAccount`: Elimina lógicamente (o físicamente, dependiendo de las FKs) la cuenta del usuario autenticado.

#### [MODIFY] [auth.routes.ts](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/backend/src/routes/auth.routes.ts)
- Exponer las nuevas rutas bajo `/auth/profile` (PATCH), `/auth/password` (PATCH) y `/auth/account` (DELETE).

---

### Frontend

#### [MODIFY] [SignUpPage.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/pages/SignUpPage.tsx)
- Agregar campos de `Dirección` y `Fecha de Nacimiento` al formulario de registro.
- Actualizar el esquema Zod (`registerSchema`).
- Mantener la prop `noValidate` para desactivar la validación nativa de HTML, dependiendo exclusivamente de Zod.

#### [MODIFY] [AdminUsuarioFormPage.tsx](file:///c:/Users/Admin/mi-desarrollo/universidad/6to-cuatrimestre/des-app/app-pizza/frontend/src/pages/admin/AdminUsuarioFormPage.tsx)
- Añadir inputs para `Fecha de Nacimiento`, `Dirección` (ya está pero se mejorará), `Bio` y `URL de Imagen`.
- Actualizar los esquemas `createSchema` y `editSchema` de Zod.

#### [NEW] `frontend/src/pages/PerfilPage.tsx`
- Migrar el HTML del mockup a un componente React en TypeScript con Tailwind CSS.
- Integrar `react-hook-form` y `@hookform/resolvers/zod` para los formularios de actualización de perfil y cambio de contraseña, usando `noValidate`.
- Dividir la lógica de "Guardar Cambios" y "Cambiar Contraseña" llamando a los respectivos endpoints del backend a través de nuevos métodos en `services/auth.ts`.
- Lógica del botón "Eliminar Cuenta" que llame a `authService.deleteAccount()` y redirija al inicio.
- Protección contra inyecciones XSS lograda al usar React para el binding de variables y `Zod` para sanear y recortar (trim) los strings en los inputs.

#### [MODIFY] `frontend/src/routes/index.tsx` o `App.tsx` (Donde se definan las rutas)
- Agregar la ruta `/perfil` protegida para que solo usuarios autenticados puedan acceder.

#### [MODIFY] `frontend/src/services/auth.ts`
- Agregar las llamadas a la API: `updateProfile`, `changePassword`, y `deleteAccount`.

---

## Verification Plan

### Automated Tests
- Correr el linter y verificar la compilación TypeScript en backend y frontend.

### Manual Verification
1. Crear un usuario nuevo desde el **SignUp**, llenando los nuevos campos. Verificar base de datos.
2. Ingresar al **Admin Dashboard** y crear/editar un usuario para confirmar que se pueden setear los campos `fecha de nacimiento`, `bio` y `avatar_url`.
3. Navegar a **`/perfil`** con el usuario y visualizar la información correcta.
4. Actualizar la información (Bio, Avatar, etc) y presionar "Guardar Cambios". Recargar la página para verificar que persista.
5. Cambiar la contraseña y hacer re-login con la nueva.
6. Intentar inyectar HTML en la Biografía (ej. `<script>alert(1)</script>`) y verificar que se muestra como texto plano.
7. Validar que la alerta de errores de formulario (Zod) salta correctamente sin usar validación HTML nativa.
8. Eliminar la cuenta y comprobar que el login posterior falla.
