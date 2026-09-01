# Casa de Comidas - Des App Grupo 6

Aplicación web de pedidos de comida: catálogo de productos, carrito, pedidos y seguimiento.

## Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS (`frontend/`)
- **Backend**: Node.js + Express + TypeScript + Sequelize + PostgreSQL (`backend/`)
- **Base de datos**: PostgreSQL 15

## Requisitos previos

- **Docker Desktop** con la **integración de WSL2 habilitada** (Settings > General > "Use the WSL 2 based engine", y en Resources > WSL Integration activar tu distro).
- Git.

> Nota para Windows: se recomienda clonar el repo dentro de un directorio de WSL2 (ej. `/home/<usuario>/...`), no en la ruta de Windows, para evitar problemas de performance con volúmenes montados.

## Levantar la app (vía recomendada: Docker)

Desde la raíz del repositorio:

```bash
docker compose up --build
```

Esto levanta los 3 servicios. La primera vez puede tardar unos minutos (build + instalación de dependencias).

| Servicio | URL |
|---|---|
| Frontend | http://localhost:5173 |
| Backend (API) | http://localhost:3000/api/products |
| Swagger docs | http://localhost:3000/api-docs |

Al iniciar, el backend ejecuta automáticamente las **migraciones** y **seeders** de la base de datos (crea las tablas y los datos base). Es idempotente: reiniciar el contenedor no duplica datos.

Detener todo:

```bash
docker compose down
```

Borrar también la base de datos (volumen):

```bash
docker compose down -v
```

## Desarrollo sin Docker (opcional)

`npm run dev` solo levanta el proceso Node/Vite; no levanta PostgreSQL ni crea las tablas. Para usarlo:

1. Tener PostgreSQL corriendo en `localhost:5432` (usuario `postgres`, password `postgres`, base `app_pizza`).
2. Crear la base: `createdb app_pizza` (o desde cualquier cliente).
3. En `backend/`: `npm install && npm run db:migrate && npm run db:seed:all && npm run dev`
4. En `frontend/`: `npm install && npm run dev`

## Configuración por entorno

- `backend/.env.example` → copiar a `backend/.env` solo para desarrollo nativo (con Docker lo setea el compose).
- `frontend/.env.example` → copiar a `frontend/.env` solo si hace falta apuntar a otro backend (default: `http://localhost:3000`).

## Troubleshooting

| Problema | Solución |
|---|---|
| `docker` no encontrado en WSL | Activar la integración WSL2 en Docker Desktop y reiniciar la distro. |
| Puerto 5432/3000/5173 ya ocupado | `docker compose down` y cerrar el proceso que ocupa el puerto, o cambiar el mapeo en `docker-compose.yml`. |
| API devuelve `relation "products" does not exist` | Borrar el volumen de la DB (`docker compose down -v`) y volver a `docker compose up --build`. |
| Front no carga el catálogo | Verificar que el backend esté healthy: `docker compose ps` y probar `curl http://localhost:3000/api/products`. |