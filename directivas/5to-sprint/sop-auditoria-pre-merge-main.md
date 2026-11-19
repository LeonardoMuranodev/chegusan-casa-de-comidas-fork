# Directiva: Auditoría Integral y Puesta a Punto Pre-Merge a Main

## Objetivo
Realizar una revisión exhaustiva, estricta y multidimensional de toda la aplicación (Frontend, Backend, Infraestructura, Documentación) antes de realizar el merge definitivo a la rama `main`:
1. Asegurar 0 errores de compilación TypeScript y linting tanto en Frontend como en Backend.
2. Garantizar que el 100% de los tests unitarios y de integración pasen con éxito.
3. Auditar seguridad: manejo de credenciales, sanitización, inyección, autenticación, autorización por roles (especialmente Administrador Regional), subida de imágenes (Supabase) y cabeceras/CORS.
4. Auditar experiencia de usuario y diseño responsivo en resoluciones Mobile (360px-480px), Tablet (768px) y Desktop (1024px+), previniendo overflow horizontal y desbordes en tablas/modales.
5. Actualizar el `README.md` con la arquitectura final, stack, instrucciones de despliegue (Docker / Local), variables de entorno y alcance de funcionalidades.

## Fases de Ejecución

### Fase 1: Compilación, Tipado y Linter
- Ejecutar `tsc --noEmit` en backend y frontend.
- Ejecutar linter y build de producción en frontend (`npm run build`).
- Resolver cualquier advertencia o error latente.

### Fase 2: Ejecución de Tests
- Frontend: Correr la suite completa de Vitest asegurando que no haya fallos ni regresiones.
- Backend: Verificar tests unitarios / integración y configuración de entorno de pruebas.

### Fase 3: Auditoría de Seguridad
- Validar `.env.example` vs `.env`: asegurar que no haya contraseñas o API keys reales comiteadas en Git ni en `README.md`.
- Validar middlewares de autorización (`auth.middleware`, `adminScope.middleware`, `permissions.ts`).
- Validar que `upload.controller.ts` valide tipos MIME y tamaño de archivos para imágenes en Supabase.
- Verificar validaciones Zod en endpoints críticos (autenticación, órdenes, usuarios).

### Fase 4: Auditoría de Responsive y UI
- Revisar componentes globales (`Navbar`, `Sidebar`, `Modal`, `TableShell`, `CartPage`, `AdminDashboard`).
- Comprobar scroll horizontal seguro en tablas administrativas en dispositivos móviles.
- Comprobar que los formularios y modales se adapten a pantallas estrechas.

### Fase 5: Actualización del README.md
- Documentar el proyecto completo: visión general, prerrequisitos, variables de entorno, ejecución con Docker Compose (Backend, Frontend, Postgres, Grafana, Loki, Promtail), migraciones y seeders, roles y accesos por defecto, y suite de tests.

## Restricciones y Casos Borde
- No introducir breaking changes en la lógica de negocio ni en la API pública.
- No comitear secretos ni tokens de Supabase/JWT en el repositorio público.
- Registrar cualquier corrección y mantener la directiva actualizada.

