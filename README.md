# Che Gusan — Casa de Comidas

Aplicación web de pedidos de comida rápida: catálogo de productos, carrito de
compras, confirmación de pedidos y seguimiento del estado de cada pedido.

El proyecto se organiza como un **monorepo** con tres componentes
interdependientes: una base de datos PostgreSQL, una API REST (backend) y una
aplicación de una sola página (frontend), todos orquestados con Docker Compose.

---

## Capturas de pantalla
![Hero final - Che Gusán](diseño/hero-final.png)
*Hero final con video + navbar integrado*

![Cards final - Categorías y destacados](diseño/cards-final.png)
*“Elegí tu antojo” + “Los más pedidos” con ProductCard final*

![Sucursales final - Galería adaptada](diseño/sucursales-final.png)
*Sucursales desktop expand + mobile carousel*

> 📄 Proceso completo de diseño UI: ver [diseño/deciciones-diseño.md](diseño/deciciones-diseño.md)

---

## Alcance funcional

| Módulo | Funcionalidad |
|---|---|
| **Usuarios** | Registro e inicio de sesión de clientes, con sesión JWT (cookies `httpOnly`) y alta del administrador inicial mediante seed. |
| **Productos** | CRUD completo de productos en la API (creación, consulta, edición y baja, restringidos a administradores) y catálogo público en el frontend con búsqueda, filtros por categoría y paginación. |
| **Carrito y pedido** | Agregar, modificar cantidades y quitar productos; cálculo del total en tiempo real; confirmación que persiste el pedido en la base de datos. |
| **Pedidos y seguimiento** | Estados contemplados: `Pendiente → Confirmado`. El cliente puede consultar el estado actual de un pedido y su línea de tiempo. |
| **Historial de pedidos** | Listado de los pedidos realizados por el cliente autenticado, con paginación. |

**Fuera de alcance Sprint 1 (explícitamente):**
- Gestión de `Branch`/`Address` y selector de sucursal/dirección en `Cart` (hardcode `Honduras 5800` en `DeliveryInfo`/`BranchesSection`).
- Selector de método de pago (`MercadoPago/Tarjeta`) — se guarda `"Efectivo"` fijo.
- Panel admin de ABM de categorías/productos (solo `seed` 12 productos).
- Paginación infinita, websockets de tracking, push notifications.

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
│  Al iniciar, el backend ejecuta migraciones y seeders        │
│  de forma automática e idempotente.                          │
└──────────────────────────────────────────────────────────────┘
```

- **Frontend** (`frontend/`): React 18 + Vite + TypeScript + Tailwind CSS.
- **Backend** (`backend/`): Node.js + Express + TypeScript + Sequelize ORM.
- **Base de datos** (`db`): PostgreSQL 15, con esquema gestionado por migraciones.

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| Frontend | React 18, Vite 5, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod |
| Backend | Node.js 20, Express, TypeScript, Sequelize, JWT (`jsonwebtoken`), `bcrypt`, Zod, Swagger |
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
│   │   ├── seeders/       # Datos iniciales y usuario administrador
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
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE` → las credenciales del administrador inicial.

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
**migraciones** y los **seeders** (idempotentes: reiniciar el contenedor no duplica datos).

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
   cp .env.example .env        # apunta DATABASE_URL a localhost
   npm install
   npm run db:migrate
   npm run db:seed:all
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
| `DATABASE_URL` | Cadena de conexión a PostgreSQL (con Docker apunta al servicio `db`). | Sí |
| `JWT_SECRET` | Secreto para firmar los tokens JWT. Debe cambiarse en entornos distintos de desarrollo. | Sí |
| `NODE_ENV` | Entorno de ejecución (default `development`). | No |
| `VITE_API_URL` | URL base de la API para el frontend (default `http://localhost:3000`). | No |
| `ADMIN_EMAIL` | Email del administrador inicial (seed). | No (default `admin@chegusan.ar`) |
| `ADMIN_PASSWORD` | Contraseña del administrador inicial (seed). | No (default `Admin123`) |
| `ADMIN_PHONE` | Teléfono del administrador inicial (seed). | No |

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

<img src="diagrams/MER.jpg" alt="MER" width="700"/>

### Diagrama de Entidad-Relación (DER)

<img src="diagrams/DER.jpg" alt="DER" width="700"/>

### Diagrama de clases

<img src="diagrams/D-CLASES.jpg" alt="Diagrama de clases" width="700"/>

Los archivos fuente en formato editable se encuentran en [`diagrams/`](diagrams/) (compatibles con draw.io).

---

## Documentación y referencias

- **API**: definición interactiva en `/api-docs` (Swagger) del backend.
- **Directivas del equipo**: documentación de arquitectura y procedimientos en [`directivas/`](directivas/).
- ** Enunciado del trabajo**: enunciado que debe ser respaldado por la app [`directivas/enunciado.pdf`](directivas/enunciado.pdf).
