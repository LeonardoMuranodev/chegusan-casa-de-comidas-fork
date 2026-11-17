# Directiva: Asignación y Visualización de Sucursal para Administrador Regional

## Objetivo
Completar de forma robusta la funcionalidad del rol "Administrador Regional" iniciada por Matías (`feat/rol-admin-regional`):
1. Permitir la asignación explícita de una sucursal (`branchId`) al crear un usuario con dicho rol en el panel de administración.
2. Visualizar la sucursal asignada directamente en la tabla de usuarios junto al badge identificador de "Admin Regional".
3. Validar en backend y frontend que un Administrador Regional tenga obligatoriamente una sucursal activa asignada.

## Entradas y Ubicaciones
- `backend/src/services/user.service.ts`: Incluye modelo `Branch` en consultas de usuarios y valida que el rol regional tenga sucursal.
- `frontend/src/types/user.ts`: Tipado de `branch?: { id: string; name: string } | null` en `AdminUser`.
- `frontend/src/schemas/adminUsuario.schemas.ts`: Inclusión de `branchId` en el esquema de validación con Zod.
- `frontend/src/pages/admin/AdminUsuarioFormPage.tsx`: Selector condicional y validación para el campo `branchId` al seleccionar el rol "administrador regional".
- `frontend/src/pages/admin/AdminUsuariosPage.tsx`: Renderizado del nombre de la sucursal asignada en la columna de rol.

## Lógica y Pasos

1. **Backend (`user.service.ts`):**
   - Incorporar `BRANCH_INCLUDE = { model: Branch, as: 'branch', attributes: ['id', 'name'] }` en `listUsers` y `getUserById`.
   - En `createUser`, comprobar si el rol seleccionado es `'administrador regional'`; de ser así, verificar que `input.branchId` no venga vacío o nulo antes de resolverlo.

2. **Tipos y Esquemas Frontend (`user.ts`, `adminUsuario.schemas.ts`):**
   - Añadir `branch?: { id: string; name: string } | null;` a la interfaz `AdminUser`.
   - Añadir `branchId: z.string().uuid("Seleccioná una sucursal válida").optional().nullable().or(z.literal(""))` al esquema común de usuarios (`commonUserSchema`).

3. **Formulario de Usuario (`AdminUsuarioFormPage.tsx`):**
   - Utilizar el hook `usePublicBranches({ limit: 100, isActive: true })` para obtener las sucursales disponibles.
   - Detectar mediante `watch("roleId")` si el rol seleccionado coincide con `"administrador regional"`.
   - En caso afirmativo, renderizar dinámicamente un `InputSelect` de "Sucursal asignada *".
   - Si se cambia el rol a otro diferente, resetear el valor de `branchId`.
   - En `onSubmit`, si el usuario tiene rol regional y no se seleccionó sucursal, emitir error en el formulario impidiendo el envío.

4. **Listado de Usuarios (`AdminUsuariosPage.tsx`):**
   - En la columna/celda correspondiente al rol, si `user.role.name === 'administrador regional'` y `user.branch?.name` existe, renderizar el nombre de la sucursal debajo del badge de forma legible y elegante.

## Restricciones y Casos Borde
- Nota: `User.branchId` es una columna obligatoria en el modelo de base de datos `User`, pero para roles no regionales el backend aplica automáticamente una sucursal por defecto (`fallback`). La asignación real del `administrador regional` se persiste en `Branch.regionalAdminId` y se sincroniza con `User.branchId` solo por compatibilidad; una sucursal solo puede tener un regional asignado.
- Nota: Mantener 0 errores de compilación de TypeScript (`tsc --noEmit`) tanto en backend como en frontend.
- Nota: Modificar únicamente los archivos necesarios respetando el estilo y los cambios previos realizados por Matías.
- Nota: No hacer push a repositorios remotos sin la autorización explícita del usuario.
