# Che Gusan — Casa de Comidas

Aplicación web de pedidos de comida rápida: catálogo de productos, carrito de
compras, confirmación de pedidos y seguimiento del estado de cada pedido.

El proyecto se organiza como un **monorepo** con tres componentes
interdependientes: una base de datos PostgreSQL, una API REST (backend) y una
aplicación de una sola página (frontend), todos orquestados con Docker Compose.

---

## Capturas de pantalla

### Vista de Usuario (Cliente)
![Hero final - Che Gusán](diseño/hero-final.png)
*Hero final con video + navbar integrado*

![Cards final - Categorías y destacados](diseño/cards-final.png)
*“Elegí tu antojo” + “Los más pedidos” con ProductCard final*

![Sucursales final - Galería adaptada](diseño/sucursales-final.png)
*Sucursales desktop expand + mobile carousel*

![Vista perfil](diseño/vista-perfil.png)
*Vista perfil*

![Vista reclamos](diseño/vista-reclamos.png)<br>
*Vista reclamos*

### Vista de Administrador
![Dashboard Admin - Pedidos](diseño/admin-dashboard-pedidos.png)
*Panel principal de administración: Dashboard de pedidos con filtros*

![Admin - Gestión de Categorías](diseño/admin-categorias.png)
*Gestión completa del catálogo (CRUD)*

![Admin - Gestión de Productos](diseño/admin-productos.png)
*Gestión completa del catálogo (CRUD)*

![Admin - Gestión de Promociones](diseño/admin-promociones.png)
*Módulo de promociones y descuentos*

![Admin - Gestión de Sucursales](diseño/admin-sucursales.png)
*Módulo de sucursales*

![Admin - Gestión de Usuarios](diseño/admin-usuarios.png)
*Módulo de usuarios*

![Admin - Atención de Reclamos](diseño/admin-reclamos.png)
*Panel de atención y seguimiento de reclamos y quejas*

> 📄 Proceso completo de diseño UI: ver [diseño/deciciones-diseño.md](diseño/deciciones-diseño.md)

---

## Alcance funcional

### Funcionalidades de Usuario (Cliente)
| Módulo | Funcionalidad |
|---|---|
| **Usuarios** | Registro e inicio de sesión, con sesión JWT (`httpOnly`). Recuperación de contraseña por email y gestión avanzada de perfil. |
| **Catálogo** | Catálogo público con búsqueda, filtros por categoría, paginación, promociones (con días de validez) y vista de productos. |
| **Carrito y pedido** | Agregar, modificar cantidades y quitar productos; cálculo del total en tiempo real; confirmación que persiste el pedido con direcciones dinámicas. |
| **Seguimiento** | Seguimiento de los 8 estados del pedido, con historial de fecha y hora de cada cambio. Historial de pedidos realizados con paginación. |
| **Atención** | Formulario para ingresar reclamos y quejas de forma directa. |

### Funcionalidades de Administrador
| Módulo | Funcionalidad |
|---|---|
| **Administración General** | Panel de administración protegido, alta de admin inicial (seed), gestión de usuarios y roles. |
| **Productos y Categorías** | CRUD completo de productos y categorías en la API y vista de gestión centralizada. |
| **Pedidos** | Dashboard de pedidos avanzado con filtros por estado y sucursal, y gestión del estado de cada pedido. |
| **Sucursales** | CRUD de sucursales con asignación automática por cercanía a los pedidos. |
| **Promociones** | Módulo de creación y edición de promociones, y asignación de productos promocionados. |
| **Reclamos** | Vista especializada para revisar y gestionar los reclamos ingresados por los clientes. |

**Fuera de alcance Sprint 2 (Funcionalidades planificadas para Sprint 3):**
- **Catálogo y Productos:** Completar implementaciones de promociones de productos. Agregar configuraciones especiales para los productos al realizar pedidos (ingredientes adicionales, eliminación de ingredientes, tamaños, sabores).
- **Usuarios y Direcciones:** Administración de múltiples direcciones del cliente almacenando la ubicación geográfica (latitud y longitud). Geolocalización para determinar la sucursal de preparación y mostrar sucursales disponibles. (Optativo: mapa interactivo con cliente, sucursal y recorrido).
- **Pedidos y Seguimiento:**
  - Permitir a los clientes repetir pedidos anteriores desde el historial.
    - **Completado** — Estados avanzados del pedido (RF48/RF49): Pendiente, Confirmado, En preparación, Listo para entregar, Despachado, En camino, Entregado, Cancelado. El pedido se confirma automáticamente al crearse, así que `Pendiente` no es un estado en el que un pedido permanezca: es la primera entrada de su historial y el primer paso del timeline.
    - **Parcial** — Registrar y mostrar fecha y hora de cada cambio de estado (completado). El tiempo estimado de entrega queda pendiente.
  - Factura virtual del pedido, descargable o enviada por email tras la compra.
- **Administración y Reportes:**
  - Consultas y estadísticas sobre productos: más vendidos, menos vendidos, sin stock y con mayor facturación.
  - Gestión integral de Stock, Estados generales y Parámetros del sistema desde el panel admin.
- **Infraestructura:** Sistema de logs estructurados en el backend.
- **Otros pendientes:** Selector de método de pago (`MercadoPago/Tarjeta` en lugar de `"Efectivo"` fijo), paginación infinita, websockets de tracking y push notifications.

---

## Arquitectura

```
┌──────────────────────────────────────────────────────────────┐
│                        Docker Compose                        │
│                                                              │
│  ┌──────────┐    ┌──────────┐    ┌───────────┐               │
│  │ Frontend │    │ Backend  │    │ PostgreSQL│               │
│  │  (Vite)  │───▶│ (Express)│───▶│   db:5432 │               │
│  │   5173   │    │   3000   │    │  app_pizza│               │
│  └──────────┘    └──────────┘    └───────────┘               │
│       ▲               │                                      │
│       │ http://localhost:3000/api                            │
│       └───────────────┘                                      │
│                                                              │
│  Al iniciar, el backend ejecuta migraciones y seeders base   │
│  (roles, admin, estados y categorías). Los datos demo se     │
│  cargan a mano con los scripts branches:*, menu:* y          │
│  promotions:*.                                               │
└──────────────────────────────────────────────────────────────┘
```

- **Frontend** (`frontend/`): React 18 + Vite + TypeScript + Tailwind CSS.
- **Backend** (`backend/`): Node.js + Express + TypeScript + Sequelize ORM.
- **Base de datos** (`db`): PostgreSQL 15, con esquema gestionado por migraciones.

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| Frontend | React 18, Vite 6, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod, Vitest, ESLint |
| Backend | Node.js 20, Express, TypeScript, Sequelize, JWT (`jsonwebtoken`), `bcrypt`, Zod, Swagger, Nodemailer, Vitest, ESLint |
| Base de datos | PostgreSQL 15 |
| Infraestructura | Docker, Docker Compose |

---

## Estructura del proyecto

```
.
├── backend/
│   ├── src/
│   │   ├── config/        # Conexión a BD, Swagger
│   │   ├── controllers/   # auth, orders, products
│   │   ├── middlewares/   # auth, validación, manejo de errores
│   │   ├── migrations/    # Esquema de base de datos
│   │   ├── models/        # Definiciones Sequelize
│   │   ├── routes/        # auth.routes, order.routes, product.routes
│   │   ├── schemas/       # Validación con Zod
│   │   ├── seeders/       # Seeders base y scripts demo manuales
│   │   ├── services/      # Lógica de negocio
│   │   └── utils/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # Header, Cart, seguimiento, pedidos, UI
│   │   ├── context/       # AuthContext, CartContext
│   │   ├── pages/         # Home, Catálogo, Carrito, Login, Registro, Seguimiento, Pedidos
│   │   ├── services/      # Clientes Axios (auth, products, orders)
│   │   └── types/
│   └── package.json
├── diagrams/              # MER, DER y diagrama de clases (draw.io)
├── directivas/            # Documentación del equipo (SOPs, walkthroughs)
├── docker-compose.yml
└── .env.example           # Plantilla de configuración de entorno
```

---

## Requisitos previos

- **Docker Desktop** (o Docker Engine + Compose v2) con la **integración de WSL2 habilitada**.
  En Docker Desktop: *Settings → General → "Use the WSL 2 based engine"* y, en
  *Resources → WSL Integration*, activar la distro de WSL que utiliza.
- **Git**.

> **Recomendación (Windows):** clonar el repositorio dentro del sistema de
> archivos de WSL2 (por ejemplo `/home/<usuario>/...`) y no en una ruta de
> Windows (`/mnt/c/...`), para evitar degradación de performance en los
> volúmenes montados.

---

## Instalación y puesta en marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/DesApp-2026c2-Grupo-6/des-app-grupo6-casa-de-comidas.git
cd des-app-grupo6-casa-de-comidas
```

### 2. Configurar las variables de entorno

Crear el archivo `.env` en la **raíz del repositorio**, a partir de la plantilla:

```bash
cp .env.example .env
```

> **Importante:** `docker-compose.yml` carga el archivo `.env` de la raíz para
> los servicios `backend` y `frontend`. Si ese archivo no existe, `docker compose up`
> falla con `env file .env not found`.

Luego editar `.env` reemplazando al menos:

- `JWT_SECRET` → un secreto seguro (por ejemplo, el resultado de `openssl rand -hex 32`).
- `JWT_REFRESH_SECRET` → otro secreto distinto del anterior (por ejemplo, `openssl rand -hex 32`).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` → las credenciales del administrador inicial.

> El backend carga el `.env` de la raíz por ruta absoluta, así que funciona
> tanto con `docker compose up` como con `npm run dev` desde `backend/`.
> Si faltan `DATABASE_URL`, `JWT_SECRET` o `JWT_REFRESH_SECRET`, el arranque
> falla con un mensaje indicando cuáles faltan.

> **Un solo archivo `.env`:** la única configuración que se lee es la de la
> **raíz del repositorio**. No crees ni uses `backend/.env`: el backend, las
> migraciones de Sequelize CLI y los seeders ignoran ese archivo. Si existe,
> borralo para evitar que quede desactualizado y confunda.

El archivo `.env` está excluido de Git (`.gitignore`), por lo que las credenciales
no se comparten con el repositorio.

### 3. Instalar dependencias

Antes de levantar la app con docker tenes que instalar las dependencias del entorno de JavaScript tanto en la carpeta frontend/ como en la carpeta backend/

```bash
cd frontend/
npm install
```
Esperar hasta que finalice...

```bash
cd ../backend/
npm install
```
NOTA: Si tenes otro inbstalador diferente, tenes que reemplazar los comandos de instalacion

### 4. Levantar la aplicacion

```bash
cd ../
docker compose up --build
```

La primera ejecución construye las imágenes e instala dependencias; puede
demorar varios minutos. Al arrancar, el backend ejecuta automáticamente las
**migraciones** y los **seeders base** (roles, usuario admin, estados de pedido
y categorías). Son insert-only: reiniciar el contenedor no duplica ni pisa datos.

El **menú, las sucursales y las promociones demo no se cargan solos**. Se
ejecutan a mano con los comandos de la sección [Datos demo](#datos-demo-manual).

Para ejecutar en segundo plano y liberar la terminal:

```bash
docker compose up --build -d
```

### 5. Acceso

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend (API) | http://localhost:3000/api |
| Documentación Swagger | http://localhost:3000/api-docs |

### 6. Credenciales de acceso

| Rol | Credencial | Origen |
|---|---|---|
| **Administrador** | `ADMIN_EMAIL` / `ADMIN_PASSWORD` del `.env` (por defecto `admin@chegusan.ar` / `Admin123`) | Seeder `demo-user` |
| **Cliente** | Registrarse desde el frontend (página de registro) | Alta por el propio usuario |

---

## Datos demo (manual)

Los datos de demostración se cargan a propósito, nunca en cada reinicio. Los
seeders automáticos sólo cubren roles, admin, estados de pedido y categorías.

| Comando | Qué hace |
|---|---|
| `npm run branches:create` | Crea/restaura las 3 sucursales demo, sus horarios y el stock en 0 |
| `npm run branches:delete` | Soft delete de las 3 sucursales y borra su stock y horarios |
| `npm run menu:create` | Carga categorías, ingredientes, productos, recetas, destacados y stock demo |
| `npm run menu:delete` | Borra menú, promociones y pedidos (conserva usuarios, sucursales y categorías) |
| `npm run promotions:create` | Crea/actualiza las promociones demo (requiere `menu:create`) |
| `npm run promotions:delete` | Borra todas las promociones y sus vínculos |

Demo limpia desde cero:

```bash
npm run menu:delete
npm run branches:delete
npm run branches:create
npm run menu:create
npm run promotions:create
```

Con Docker, los comandos se ejecutan dentro del contenedor:

```bash
docker compose exec backend npm run menu:create
```

---

## Comandos útiles

| Comando | Descripción |
|---|---|
| `docker compose up --build` | Construir y levantar los 3 servicios (en primer plano) |
| `docker compose up -d` | Idem, en segundo plano |
| `docker compose ps` | Estado de los contenedores y healthchecks |
| `docker compose logs -f backend` | Seguir los logs del backend |
| `docker compose down` | Detener y eliminar contenedores (los datos de la BD se conservan) |
| `docker compose down -v` | Idem + elimina el volumen de la base de datos (pérdida de datos) |

---

## Pruebas (Testing)

El proyecto usa **Vitest** en ambos paquetes. Estado actual: **408 pruebas de backend en 37 archivos** y **296 pruebas de frontend en 50 archivos**.

### Frontend
```bash
cd frontend
npm run test:run   # ejecución única, igual que en CI
npm run test       # modo watch durante el desarrollo
```

### Backend
```bash
cd backend
npm run test
```

La suite de backend requiere PostgreSQL accesible y las variables `TEST_DATABASE_URL` y `TEST_DATABASE_ADMIN_URL`. El `globalSetup` crea la base `app_pizza_test`, el setup aplica el esquema y un guard reemplaza las llamadas reales a Nominatim y OSRM, por lo que los tests no dependen de Internet. La cobertura y las pruebas E2E todavía no están integradas.

---

## Lint (ESLint)

Ambos proyectos usan **ESLint 9** con flat config, siguiendo la configuración del template de Vite + TypeScript:

| Proyecto | Config | Comandos |
|---|---|---|
| Frontend | `frontend/eslint.config.js` | `npm run lint` / `npm run lint:fix` |
| Backend | `backend/eslint.config.mjs` | `npm run lint` / `npm run lint:fix` |

```bash
cd frontend && npm run lint
cd backend && npm run lint
```

`npm run lint` falla sólo por errores; los avisos de `react-hooks/exhaustive-deps` y `react-refresh` quedan como warnings. En los archivos de test `@typescript-eslint/no-explicit-any` está desactivado.

---

## CI y hooks

GitHub Actions ejecuta lint, build y tests de backend y frontend en cada pull request y en los push a `main` y `develop` (`.github/workflows/ci.yml`). El job de backend usa Node 20 con un PostgreSQL 15 efímero; el de frontend usa Node 24. Ambos fijan `TZ=America/Argentina/Buenos_Aires`. Cobertura y E2E todavía no están integrados.

Husky activa un hook de pre-commit que ejecuta el lint de ambos paquetes. Para instalarlo, ejecutar una vez en la raíz del repositorio:

```bash
npm install
```

El hook queda en `.husky/pre-commit` y se puede ejecutar manualmente con:

```bash
npm run lint
```

También se puede compilar ambos paquetes con `npm run build` desde la raíz.

---

## Desarrollo sin Docker (opcional)

`npm run dev` levanta únicamente los procesos de Node/Vite; **no** levanta
PostgreSQL ni aplica migraciones. Para usarlo:

1. Contar con PostgreSQL corriendo en `localhost:5432` (usuario `postgres`,
   contraseña `postgres`, base `app_pizza`). Crear la base si no existe:
   ```bash
   createdb app_pizza
   ```
2. **Backend** (`backend/`):
   ```bash
   cd backend
   npm install
   npm run db:migrate
   npm run db:seed:all         # roles, admin, estados y categorías
   # datos demo (opcional):
   npm run branches:create
   npm run menu:create
   npm run promotions:create
   npm run dev                 # http://localhost:3000
   ```
3. **Frontend** (`frontend/`):
   ```bash
   cd frontend
   npm install
   npm run dev                 # http://localhost:5173
   ```

---

## Variables de entorno

| Variable | Descripción | Requerida |
|---|---|---|
| `PORT` | Puerto del servidor Express (default `3000`). | No |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL. Con Docker apunta al servicio `db`; para `npm run dev` local, a `localhost`. | Sí |
| `JWT_SECRET` | Secreto para firmar los access tokens. Debe cambiarse en entornos distintos de desarrollo. | Sí |
| `JWT_REFRESH_SECRET` | Secreto para firmar los refresh tokens. Debe ser distinto de `JWT_SECRET`. | Sí |
| `NODE_ENV` | Entorno de ejecución (default `development`). | No |
| `FRONTEND_URL` | URL del frontend para CORS, Socket.IO y recuperación de contraseña (default `http://localhost:5173`). | No |
| `LOG_LEVEL` | Nivel de logs de pino (default `info`). | No |
| `VITE_API_URL` | URL base de la API para el frontend (default `http://localhost:3000`). | No |
| `ADMIN_EMAIL` | Email del administrador inicial (seed). | No (default `admin@chegusan.ar`) |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial (seed). | No (default `Admin123`) |
| `ADMIN_PHONE` | Teléfono del administrador inicial (seed). | No |
| `SMTP_HOST` | Servidor SMTP para el envío de correos (ej. recuperación de contraseña). | No |
| `SMTP_PORT` | Puerto del servidor SMTP (ej. `587` o `465`). | No |
| `SMTP_USER` | Usuario de autenticación del servicio SMTP. | No |
| `SMTP_PASS` | Contraseña o App Password del servicio SMTP. | No |

---

## Solución de problemas

| Problema | Solución |
|---|---|
| `env file .env not found` al ejecutar `docker compose up` | Falta el archivo `.env` en la raíz del repositorio. Crearlo desde `.env.example`. |
| `Cannot find package 'vite-plugin-svgr'` o `bcrypt_lib.node: Exec format error` | Volúmenes anónimos de `node_modules` obsoletos (de otra plataforma/build). Ejecutar `docker compose down`, eliminar los volúmenes anónimos asociados y volver a `docker compose up --build`. |
| `relation "products" does not exist` | Volumen de BD con esquema desactualizado. Borrarlo con `docker compose down -v` y volver a `docker compose up --build`. |
| El backend no refleja cambios en el código fuente | `nodemon` no detecta cambios en bind mounts de Windows/WSL. Ejecutar `docker compose restart backend`. |

---

## Diagramas

### Modelo Entidad-Relación (MER)

<img src="diagrams/MER.png" alt="MER" width="700"/>

### Diagrama de Entidad-Relación (DER)

<img src="diagrams/DER.png" alt="DER" width="700"/>

### Diagrama de clases

<img src="diagrams/D-CLASES.png" alt="Diagrama de clases" width="700"/>

Los archivos fuente en formato editable se encuentran en [`diagrams/`](diagrams/) (compatibles con draw.io).

---

## Documentación y referencias

- **API**: definición interactiva en `/api-docs` (Swagger) del backend.
- **Directivas del equipo**: documentación de arquitectura y procedimientos en [`directivas/`](directivas/).
- ** Enunciado del trabajo**: enunciado que debe ser respaldado por la app [`directivas/enunciado.pdf`](directivas/enunciado.pdf).
