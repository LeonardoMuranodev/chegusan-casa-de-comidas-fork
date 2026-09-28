# Implementación de Testing en el Backend (Fase Inicial)

Se propone introducir una capa de testing automatizado en el Backend. Al ser la etapa inicial, el enfoque estará en las funcionalidades críticas (Core de negocio y Seguridad) para no saturar el desarrollo, dejando endpoints menos críticos para etapas posteriores.

## Open Questions
> [!WARNING]
> **Base de Datos para Tests:**
> Para correr los tests de los controladores sin afectar la base de datos de desarrollo (`app_pizza`), ¿preferís que configuremos una base de datos SQLite en memoria (rápida y limpia) o creamos una base de datos separada en Postgres exclusiva para testing (ej: `app_pizza_test`)?
> *(Recomendado: SQLite en memoria para mayor velocidad de ejecución, o Postgres si usamos funciones muy específicas de este motor)*.

## Proposed Changes

### 1. Configuración del Entorno de Pruebas
Se instalarán y configurarán las herramientas estándar de la industria para Node.js/Express:
- **Jest:** Como test runner y framework de aserciones.
- **Supertest:** Para simular peticiones HTTP a los endpoints de Express sin necesidad de levantar el servidor.
- **Configuración (`jest.config.js`):** Soporte para TypeScript (`ts-jest`).
- **Scripts de NPM:** Agregar el script `"test": "jest"` en el `package.json`.

### 2. Archivos Críticos a Testear (MVP)

#### [NEW] `backend/src/tests/auth.test.ts`
> [!IMPORTANT]
> **Seguridad y Autenticación**
> Se probará el flujo completo del `auth.controller.ts`, ya que maneja los accesos de toda la app:
> - Login exitoso y fallido (credenciales incorrectas).
> - Generación y respuesta de Cookies/Tokens.
> - **Recuperación de contraseña:** Verificar que devuelva el mensaje genérico siempre (prevención de enumeración de usuarios).

#### [NEW] `backend/src/tests/order.test.ts`
> [!IMPORTANT]
> **Core de Negocio**
> Se probará el `order.controller.ts` para asegurar que el flujo de ventas no se rompa:
> - Creación de un pedido.
> - Actualización de estado (ej. de 'Pendiente' a 'En preparación').

#### [NEW] `backend/src/tests/claim.test.ts`
> [!NOTE]
> **Funcionalidad del Sprint Actual**
> Se probará el `claim.controller.ts` para asegurar las validaciones recién implementadas:
> - Creación de reclamo con datos válidos.
> - Rechazo de reclamo si faltan campos o fallan las validaciones (protección anti-inyección).

### 3. Setup y Teardown de Base de Datos
- Crear un archivo de configuración (`test-setup.ts`) que se ejecute antes de todos los tests (`beforeAll`).
- Este script se encargará de hacer la sincronización (Drop & Sync) de los modelos con la base de datos de prueba.
- Limpieza de datos entre cada test (`afterEach` o `beforeEach`) para asegurar la idempotencia de las pruebas.

## Cumplimiento de Directivas
> [!TIP]
> **Regla de Agentes (SOP):** Una vez que apruebes este plan, el primer paso estricto antes de codear será crear la directiva correspondiente en `directivas/plan-testing-backend.md` documentando la arquitectura de los tests, siguiendo tu regla global.

## Verification Plan
1. Ejecutar `npm run test` en el backend.
2. Comprobar que los test pasen en verde.
3. Verificar que la base de datos de desarrollo (local) no haya sido alterada durante los tests.
