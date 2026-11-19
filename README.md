# Che Gusan — Casa de Comidas

Aplicación web integral para pedidos de comida rápida: catálogo dinámico de productos, personalización en tiempo real de ingredientes y opciones, carrito de compras inteligente con geolocalización, despacho por cercanía de sucursales, seguimiento en vivo vía WebSockets, administración operativa completa y observabilidad centralizada.

El proyecto está organizado como un **monorepo** con servicios interdependientes orquestados mediante **Docker Compose**: una base de datos relacional PostgreSQL, una API REST en Node.js/Express, una aplicación web SPA en React/Vite, y una suite de observabilidad basada en Grafana, Loki y Promtail.

---

## Capturas de pantalla

### Vista de Usuario (Cliente)
![Hero final - Che Gusán](diseño/hero-final.png)
*Hero final con video + navbar integrado*

![Cards final - Categorías y destacados](diseño/cards-final.png)
*“Elegí tu antojo” + “Los más pedidos” con ProductCard*

![Sucursales final - Galería adaptada](diseño/sucursales-final.png)
*Sucursales desktop expand + mobile carousel*

![Vista perfil](diseño/vista-perfil.png)
*Gestión avanzada de perfil, direcciones guardadas y pedidos anteriores*

![Vista reclamos](diseño/vista-reclamos.png)<br>
*Formulario de atención al cliente y registro de reclamos*

### Vista de Administrador
![Dashboard Admin - Pedidos](diseño/admin-dashboard-pedidos.png)
*Panel principal de administración: Dashboard de pedidos con filtros por sucursal y estado*

![Admin - Gestión de Categorías](diseño/admin-categorias.png)
*Gestión completa de categorías del menú (CRUD)*

![Admin - Gestión de Productos](diseño/admin-productos.png)
*Gestión del catálogo, recetas por ingredientes y opciones de personalización*

![Admin - Gestión de Promociones](diseño/admin-promociones.png)
*Módulo de promociones automáticas, combos y reglas de descuento*

![Admin - Gestión de Sucursales](diseño/admin-sucursales.png)
*Módulo de sucursales, configuración de turnos y horarios múltiples*

![Admin - Gestión de Usuarios](diseño/admin-usuarios.png)
*Administración de usuarios, roles (Admin General / Admin Regional) y asignación de sucursal*

![Admin - Atención de Reclamos](diseño/admin-reclamos.png)
*Panel de auditoría y seguimiento de quejas de clientes*

> 📄 Proceso de diseño UI y decisiones estéticas: ver [diseño/decisiones-diseño.md](diseño/decisiones-diseño.md)

---

## Alcance funcional

### Funcionalidades de Usuario (Cliente)
| Módulo | Funcionalidad |
|---|---|
| **Usuarios y Perfil** | Registro e inicio de sesión con JWT en cookies `httpOnly`. Recuperación de contraseña por email (SMTP). Gestión de perfil y libreta de direcciones con coordenadas geográficas. |
| **Catálogo y Productos** | Búsqueda por texto, filtros por categoría, destacados, paginación, productos promocionados e indicador de disponibilidad por stock real. |
| **Personalización (Extensión 1)** | Personalización de productos con selección de tamaños, sabores, ingredientes adicionales con recargo (`+ AR$`) y exclusión de ingredientes (*"Sin cebolla"*, *"Sin salsa BBQ"*). Disponible tanto en la vista individual (`/producto/:id`) como editable directamente desde el carrito. |
| **Carrito y Checkout** | Cálculo reactivo de totales, edición de personalizaciones por línea, sugerencias de combos incompletos, detección automática de promociones 2x1 (`TwoForOneHint`), aplicación de cupones de descuento con validación instantánea y campo de notas u observaciones para la cocina. |
| **Geolocalización y Ruteo** | Búsqueda predictiva de direcciones (Nominatim / Leaflet), mapa interactivo con trazado de ruta hacia la sucursal más cercana, cálculo de tiempo estimado de viaje y distancia (OSRM), y validación de radio máximo de cobertura. |
| **Seguimiento en Vivo** | Timeline de los 8 estados del pedido con registro de fecha y hora exacta. Actualizaciones reactivas en tiempo real mediante WebSockets (Socket.IO) y notificaciones push en el navegador (Web Notifications API). Historial de compras y repetición de pedidos. |
| **Atención al Cliente** | Envío de reclamos y quejas vinculados a pedidos con seguimiento del estado de resolución. |

### Funcionalidades de Administrador y Operación
| Módulo | Funcionalidad |
|---|---|
| **Dashboard y Reportes** | Métricas en tiempo real de facturación, volumen de pedidos por período, productos más y menos vendidos, cancelaciones y reporte de clientes inactivos. |
| **Roles y Permisos** | Gestión de roles: Administrador General y Administrador Regional (asignado obligatoriamente a una sucursal con ámbito de gestión delimitado). |
| **Catálogo y Recetas** | CRUD completo de productos y categorías. Editor de recetas (ingredientes y proporciones) y gestor de opciones/personalizaciones permitidas. |
| **Stock por Sucursal** | Control de existencias de ingredientes por sucursal (`branch_ingredients`), alertas de stock mínimo y desactivación automática de productos sin insumos disponibles. |
| **Sucursales y Horarios** | CRUD de sucursales con soporte de múltiples turnos por día (almuerzo/cena), pausas y descansos. Verificación automática de sucursal abierta y reasignación operativa. |
| **Parámetros del Sistema** | Panel en caliente (`/admin/parametros`) para configurar costos de envío, umbral de envío gratis, montos mínimos/máximos de compra, radio de cobertura (km), pausa general de la tienda, política de promociones (acumulables vs. mayor beneficio) y beneficio de cumpleaños (descuento anual configurable). Sincronizado vía WebSockets (`settings:updated`). |
| **Cupones y Promociones** | Módulo de cupones de descuento (`/admin/cupones`): códigos únicos con límites de uso, vigencia y montos fijos o porcentuales. Promociones 2x1 y combos de productos. |
| **Gestión de Pedidos** | Tablero de pedidos con filtros por sucursal y estado, visualización destacada de notas de cocina, impresión de tickets y avance manual o secuencial de estados. |
| **Atención de Reclamos** | Panel centralizado para auditar quejas, responder y cerrar reclamos. |
| **Almacenamiento de Imágenes** | Subida y alojamiento en la nube con Supabase Storage para productos, categorías, promociones, sucursales y avatares con validación de tipo MIME y límite de 5 MB. |

### Estado al Cierre del 5to Sprint
- **Requerimientos Obligatorios:** 100% completados (catálogo, pedidos, 8 estados con timeline, stock por sucursal, reportes y métricas, parámetros generales, websockets, auditoría).
- **Extensión 1 (Personalización de pedidos):** 100% implementada. Opciones de agregar/quitar ingredientes, variantes y edición directa en el carrito con sincronización automática en Docker Compose.
- **Observabilidad:** Stack Promtail + Loki + Grafana integrado con aprovisionamiento automático de tableros (*Dashboards as Code*).

---

## Arquitectura

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│                                  Docker Compose                                  │
│                                                                                  │
│   ┌──────────────┐          ┌──────────────┐          ┌──────────────────────┐   │
│   │   Frontend   │          │   Backend    │          │      PostgreSQL      │   │
│   │    (Vite)    │─────────▶│  (Express)   │─────────▶│       db:5432        │   │
│   │  puerto 5173 │◀─WebSock─│  puerto 3000 │          │      app_pizza       │   │
│   └──────────────┘          └──────────────┘          └──────────────────────┘   │
│          ▲                         │                             ▲               │
│          │                         ▼ Logs JSON                   │               │
│          │                  ┌──────────────┐                     │               │
│          │                  │   Promtail   │                     │               │
│          │                  │  (Collector) │                     │               │
│          │                  └──────┬───────┘                     │               │
│          │                         ▼                             │               │
│          │                  ┌──────────────┐                     │               │
│          │                  │     Loki     │                     │               │
│          │                  │ puerto 3100  │                     │               │
│          │                  └──────┬───────┘                     │               │
│          │                         ▼                             │               │
│          │                  ┌──────────────┐                     │               │
│          │                  │   Grafana    │                     │               │
│          └──────────────────│ puerto 3001  │─────────────────────┘               │
│                             │ (Dashboards) │                                     │
│                             └──────────────┘                                     │
│                                                                                  │
│  Al iniciar, el backend ejecuta migraciones, seeders base y sincroniza           │
│  las opciones de personalización (options:create).                               │
└──────────────────────────────────────────────────────────────────────────────────┘
```

- **Frontend** (`frontend/`): React 18 + Vite 6 + TypeScript + Tailwind CSS.
- **Backend** (`backend/`): Node.js 20 + Express + TypeScript + Sequelize ORM + Socket.IO.
- **Base de datos** (`db`): PostgreSQL 15, esquema y constraints administrados por Sequelize Migrations.
- **Observabilidad** (`infra/logs/`): Promtail (agente recolector de Docker daemon), Loki (almacenamiento de logs indexados) y Grafana (visualización y alertas).

---

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| **Frontend** | React 18, Vite 6, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod, Socket.IO Client, Leaflet, React Leaflet, Lucide Icons, Recharts, Vitest, Testing Library, ESLint 9 |
| **Backend** | Node.js 20, Express, TypeScript, Sequelize ORM, PostgreSQL, Socket.IO, JWT (`jsonwebtoken`), `bcrypt`, Zod, Pino / `pino-http`, Swagger (`swagger-ui-express`), Nodemailer, Vitest, ESLint 9 |
| **Geolocalización & Ruteo** | Leaflet / OpenStreetMap, Nominatim (geocodificación inversa), OSRM (Open Source Routing Machine para cálculo de rutas y tiempos) |
| **Observabilidad** | Pino (JSON estructurado), Grafana Loki, Promtail, Grafana (Dashboards as Code aprovisionados automáticamente) |
| **Base de datos** | PostgreSQL 15 (Alpine) |
| **Infraestructura & CI/CD** | Docker, Docker Compose, GitHub Actions, Husky (Git pre-commit hooks) |

---

## Estructura del proyecto

```
.
├── backend/
│   ├── src/
│   │   ├── config/        # Conexión a BD, Swagger, Socket.IO, Pino Logger
│   │   ├── controllers/   # auth, orders, products, branches, settings, reports, coupons
│   │   ├── middlewares/   # auth, validación Zod, roles, manejo global de errores, logger
│   │   ├── migrations/    # Esquema y evolución de la base de datos
│   │   ├── models/        # Modelos Sequelize (Product, Order, Branch, SystemSetting, etc.)
│   │   ├── routes/        # Definición de endpoints por módulo
│   │   ├── schemas/       # Esquemas de validación Zod
│   │   ├── seeders/       # Seeders base y scripts manuales de datos demo
│   │   ├── services/      # Lógica de negocio (ruteo OSRM, promociones, stock, órdenes)
│   │   ├── types/         # Interfaces y contratos de tipos de TypeScript
│   │   └── utils/
│   ├── tests/             # Suites de tests de integración y unitarios (Vitest)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/    # Componentes modulares (carrito, producto, mapa, admin, UI)
│   │   ├── context/       # AuthContext, CartContext, ModalContext, NotificationContext
│   │   ├── hooks/         # Custom hooks (useScrollLock, useDebouncedValue, geocoding)
│   │   ├── pages/         # Vistas de cliente y panel de administración
│   │   ├── schemas/       # Validación de formularios con Zod
│   │   ├── services/      # Clientes Axios y llamadas a endpoints
│   │   ├── tests/         # Suites de tests unitarios y de componentes (Vitest)
│   │   ├── types/         # Tipos compartidos
│   │   └── utils/         # Formateo de moneda, cálculo de combos, personalizaciones
│   └── package.json
├── diagrams/              # MER, DER y diagrama de clases
├── directivas/            # Documentación de sprints, SOPs, directivas y enunciado
├── infra/                 # Configuración de observabilidad (Promtail, Loki, Grafana)
├── docker-compose.yml     # Orquestación de contenedores
└── .env.example           # Plantilla de variables de entorno
```

---

## Requisitos previos

- **Docker Desktop** (o Docker Engine + Compose v2) con **WSL2 habilitado** (en Windows).
- **Node.js 20+** y **Git**.

---

## Instalación y puesta en marcha

### 1. Clonar el repositorio

```bash
git clone https://github.com/DesApp-2026c2-Grupo-6/des-app-grupo6-casa-de-comidas.git
cd des-app-grupo6-casa-de-comidas
```

### 2. Configurar las variables de entorno

Crear el archivo `.env` en la **raíz del repositorio** a partir de la plantilla:

```bash
cp .env.example .env
```

> **Importante:** La única configuración leída es la de la **raíz del repositorio**. No crees ni utilices `backend/.env`.

Editar `.env` y configurar al menos:
- `JWT_SECRET` y `JWT_REFRESH_SECRET` (cadenas seguras generadas, por ejemplo, con `openssl rand -hex 32`).
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_PHONE` (credenciales para el administrador inicial).

### 3. Instalar dependencias

```bash
cd frontend && npm install
cd ../backend && npm install
cd ..
```

### 4. Levantar la aplicación con Docker Compose

```bash
docker compose up --build
```

*(Para liberar la terminal y correr en segundo plano: `docker compose up --build -d`)*

Al arrancar:
1. La base de datos PostgreSQL queda disponible e inicializada.
2. El backend ejecuta automáticamente las **migraciones**, los **seeders base** (roles, admin, estados de pedido y categorías) y sincroniza las **opciones de personalización** (`npm run options:create`).
3. Promtail, Loki y Grafana levantan el stack de observabilidad con los paneles preconfigurados.
4. El frontend compila y levanta la SPA en Vite con HMR habilitado.

---

## Acceso y Servicios

| Servicio | URL | Descripción |
|---|---|---|
| **Frontend** | http://localhost:5173 | Aplicación web para clientes y acceso a panel |
| **Backend API** | http://localhost:3000/api | API REST principal y servidor de WebSockets |
| **Documentación Swagger** | http://localhost:3000/api-docs | Catálogo interactivo OpenAPI / Swagger |
| **Grafana (Monitoreo)** | http://localhost:3001 | Dashboards de métricas, RPS, latencia y logs |
| **Loki (Logs API)** | http://localhost:3100 | Endpoint del motor de almacenamiento de logs |
| **PostgreSQL** | `localhost:5432` | Base de datos relacional (`app_pizza`) |

### Credenciales de acceso por defecto

| Rol / Servicio | Credencial | Origen |
|---|---|---|
| **Administrador General** | `admin@chegusan.ar` / `Admin123` | Configurado en `.env` / Seeder inicial |
| **Cliente** | Registro libre desde `/registro` | Alta por el propio usuario |
| **Grafana** | `admin` / `admin` | Configurado en `docker-compose.yml` |

---

## Datos demo y scripts de inicialización

Los seeders base (roles, estados de pedido, categorías y opciones de productos) se cargan automáticamente al arrancar los contenedores. Los productos, sucursales y promociones de prueba se pueden reiniciar o gestionar con los siguientes comandos:

| Comando | Descripción |
|---|---|
| `npm run branches:create` | Crea/restaura las 3 sucursales demo, sus turnos/horarios y stock inicial |
| `npm run branches:delete` | Soft delete de las sucursales demo y limpieza de sus horarios |
| `npm run menu:create` | Carga categorías, ingredientes, productos, recetas y stock demo |
| `npm run menu:delete` | Borra menú, promociones y pedidos (conserva sucursales y usuarios) |
| `npm run options:create` | Crea/actualiza las opciones de personalización (extras y exclusiones) |
| `npm run promotions:create` | Crea las promociones automáticas demo y combos sugeridos |
| `npm run promotions:delete` | Borra todas las promociones configuradas |

### Inicialización completa de datos demo desde cero:

```bash
docker compose exec backend npm run menu:delete
docker compose exec backend npm run branches:delete
docker compose exec backend npm run branches:create
docker compose exec backend npm run menu:create
docker compose exec backend npm run options:create
docker compose exec backend npm run promotions:create
```

---

## Observabilidad y Monitoreo (Grafana + Loki)

El sistema incluye una solución completa de observabilidad estructurada *out-of-the-box*:

<img src="diagrams/diagrama-sistema-de-logs.png" alt="Arquitectura del Sistema de Logs y Observabilidad" width="700"/>

1. **Emisión de Logs Estructurados:** El backend utiliza **Pino** con inyección de campos de primer nivel (`reqId`, `method`, `statusCode`, `url`, `responseTime`) en formato JSON de una sola línea.
2. **Recolección Centralizada:** **Promtail** captura los logs de los contenedores Docker en tiempo real y los envía indexados a **Grafana Loki**.
3. **Dashboards Persistentes (*Dashboard as Code*):**
   - Accediendo a **http://localhost:3001** (usuario: `admin`, clave: `admin`), se visualiza el tablero preaprovisionado **CheGusan Backend Overview**.
   - **Paneles incluidos:**
     - **RPS & Tráfico HTTP:** Peticiones por segundo clasificadas por verbo HTTP (`GET`, `POST`, `PUT`, `DELETE`).
     - **Distribución de Códigos de Respuesta:** Series temporales de códigos 2xx, 3xx, 4xx y 5xx.
     - **Latencia / Tiempos de Respuesta:** Promedio y percentil 95 (P95) calculados a partir de `responseTime`.
     - **Live Error Log Viewer:** Visor en vivo con filtrado interactivo para niveles `warn` y `error`.

---

## Pruebas (Testing)

El proyecto utiliza **Vitest** en ambos paquetes, con tipado estricto y sin dependencias de red externa (OSRM y geocodificación cuentan con guards y mocks deterministas):

- **Frontend:** **56 archivos de pruebas** y **324 tests unitarios y de componentes** (cubriendo navegación, formularios, validaciones Zod, modal de personalizaciones de productos en el carrito, cálculo de combos y promociones 2x1, visualización de mapas y bloqueo de scroll).
- **Backend:** **37 archivos de pruebas** y **más de 349 tests de integración** (cubriendo autenticación, ciclo de vida de pedidos, validaciones de stock e ingredientes por sucursal, cupones, parámetros generales, reportes y métricas).

### Ejecutar las pruebas

#### Frontend
```bash
cd frontend
npm run test:run   # Ejecución única (formato CI)
npm run test       # Modo interactivo watch
```

#### Backend
```bash
cd backend
npm run test       # Ejecuta la suite completa de integración en Vitest
```

*(Para correr las pruebas de backend sin Docker se requiere PostgreSQL accesible configurando `TEST_DATABASE_URL`)*.

---

## Integración Continua (CI) y Calidad de Código

- **ESLint 9 (Flat Config):** Validación estricta de sintaxis y reglas de hooks en frontend y backend:
  ```bash
  npm run lint        # desde la raíz ejecuta el lint en ambos paquetes
  ```
- **Husky (Pre-commit hook):** Previene commits con errores de linting ejecutando automáticamente la verificación en staged files.
- **GitHub Actions (`.github/workflows/ci.yml`):** En cada pull request y push a las ramas principales (`main` y `dev`), un pipeline automático ejecuta:
  1. Verificación de formato y linting (ESLint 9).
  2. Compilación de tipos (`tsc`).
  3. Ejecución de la suite completa de tests de frontend y backend con base de datos efímera.

---

## Variables de entorno

| Variable | Descripción | Requerida |
|---|---|---|
| `PORT` | Puerto HTTP del backend Express (default `3000`). | No |
| `DATABASE_URL` | URL de conexión a PostgreSQL (`postgresql://...`). | Sí |
| `JWT_SECRET` | Secreto criptográfico para firma de Access Tokens. | Sí |
| `JWT_REFRESH_SECRET` | Secreto criptográfico para firma de Refresh Tokens. | Sí |
| `NODE_ENV` | Entorno de ejecución (`development` o `production`). | No |
| `FRONTEND_URL` | URL de la SPA para configuración de CORS y WebSockets. | No |
| `LOG_LEVEL` | Nivel mínimo de logs emitidos por Pino (`debug`, `info`, `warn`, `error`). | No |
| `VITE_API_URL` | URL de la API consumida por el frontend en Axios. | No |
| `ADMIN_EMAIL` | Correo del usuario administrador creado por el seeder inicial. | No |
| `ADMIN_PASSWORD` | Contraseña del usuario administrador inicial. | No |
| `ADMIN_PHONE` | Teléfono del usuario administrador inicial. | No |
| `SMTP_HOST` | Host del servidor SMTP para envío de emails (recuperación de clave, comprobantes). | No |
| `SMTP_PORT` | Puerto SMTP (ej. 465 o 587). | No |
| `SMTP_USER` | Usuario o dirección de autenticación SMTP. | No |
| `SMTP_PASS` | Contraseña o token de aplicación SMTP. | No |
| `SMTP_FROM` | Remitente visible en los correos salientes. | No |
| `SUPABASE_URL` | URL del proyecto Supabase para almacenamiento de imágenes (`https://<project-ref>.supabase.co`). | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key para subida autenticada de imágenes (solo leída por el backend). | No |
| `SUPABASE_IMAGES_BUCKET` | Nombre del bucket público de imágenes en Supabase Storage (default `images`). | No |
| `OSRM_BASE_URL` | URL base del motor de ruteo OSRM (default `https://router.project-osrm.org`). | No |
| `OSRM_PROFILE` | Perfil de movilidad de OSRM (default `driving`). | No |
| `OSRM_TIMEOUT_MS` | Timeout de respuesta para llamadas de cálculo de distancia (default `2000`). | No |
| `OSRM_ENABLED` | Habilitación del ruteo inteligente de entrega (`true` o `false`). | No |
| `OSRM_HAVERSINE_FALLBACK` | Fallback a distancia lineal en caso de indisponibilidad de OSRM. | No |
| `OSRM_FALLBACK_SPEED_KMH` | Velocidad estimada (km/h) para calcular tiempos bajo Haversine. | No |

---

## Solución de problemas frecuentes

| Problema | Causa | Solución |
|---|---|---|
| `env file .env not found` | No se creó el archivo `.env` en la raíz. | Ejecutar `cp .env.example .env` en la raíz del proyecto. |
| `relation "products" does not exist` | El volumen de base de datos quedó en un estado previo. | Ejecutar `docker compose down -v` y volver a levantar con `docker compose up --build`. |
| `Cannot find package '...'` o errores de binarios nativos | Incompatibilidad de `node_modules` de host vs contenedor. | Eliminar los volúmenes anónimos y reconstruir con `docker compose down -v && docker compose up --build`. |
| El backend no detecta cambios en código | Limitación de bind mounts en WSL2/Windows. | Ejecutar `docker compose restart backend`. |
| Paneles de Grafana muestran *"No data"* | Pino está formateando en multilínea con pretty-print. | Asegurar que `DOCKER=true` esté activo en el compose para emitir JSON crudo de una sola línea. |
| Error al subir imágenes / 400 ó 403 | Credenciales de Supabase no configuradas o bucket no creado/público. | Verificar `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y que el bucket `images` exista en Supabase con política de lectura pública. |

---

## Diagramas

### Modelo Entidad-Relación (MER)
<img src="diagrams/MER.png" alt="MER" width="700"/>

### Diagrama de Entidad-Relación (DER)
<img src="diagrams/DER.png" alt="DER" width="700"/>

### Diagrama de clases
<img src="diagrams/D-CLASES.png" alt="Diagrama de clases" width="700"/>

*(Los archivos fuente editables compatibles con draw.io se encuentran en [`diagrams/`](diagrams/))*.

---

## Referencias y Documentación Interna

- **Swagger API Docs**: disponible en ejecución en `http://localhost:3000/api-docs`.
- **Directivas y Procedimientos (SOPs)**: documentación metodológica y arquitectura por sprint en [`directivas/`](directivas/).
- **Enunciado de la Asignatura**: especificación de requerimientos en [`directivas/enunciado.pdf`](directivas/enunciado.pdf).
