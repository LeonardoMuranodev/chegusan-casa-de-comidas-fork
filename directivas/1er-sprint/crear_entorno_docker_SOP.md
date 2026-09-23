---
name: crear_entorno_docker
description: "SOP para genear el entorno local con Docker: PostgreSQL, Backend en Node y Frontend en Vite"
---

# Directiva Operativa: Creación de Entorno Docker

## Objetivo
Generar un ambiente determinista utilizando `docker-compose` agrupando tres servicios interdependientes para la aplicación. 

## Reglas y Casos Borde (Restricciones)
1. **Contenedor db**:
   - Base de datos: PostgreSQL.
   - Variables de entorno: usuario, password, bbdd (postgres:postgres / app_pizza).
   - Volumen montado de los datos persistentes.
   - Definir un bloque `healthcheck` con `pg_isready` para que los demás dependan de su salud real.
2. **Contenedor backend**:
   - Construido desde `./backend/Dockerfile`.
   - Node.js (se sugiere versión 20 o 22). 
   - Debe instalar y correr `nodemon` y las dependencias (Express, Sequelize, pg, Zod, JWT, Swagger, etc).
   - Variables de entorno: `DATABASE_URL` conectada al host de postgres interno.
   - Puerto mapeado a 3000.
   - Debe esperar al `healthcheck` de `db`.
3. **Contenedor frontend**:
   - Construido desde `./frontend/Dockerfile`.
   - Node.js, para poder correr el servidor Vite.
   - Variables de entorno: `VITE_API_URL=http://localhost:3000`.
   - Puerto mapeado a 5173.
   - Debe esperar al `healthcheck` del `backend`. *(Nota: Puesto de manera estática a través de depends_on y se levantará en cuanto el backend comience, ya que Vite recarga)*.

## Trampas Conocidas (Aprendizaje Continuo)
- `node_modules` local vs contenedor: Es mejor no montar un volumen bidireccional puro sobre la raíz de los proyectos sino sobre el código fuente, omitiendo o manejando a parte `/node_modules` para que corran bajo Linux dentro del container, o de lo contrario construir la imagen. En este caso generador puro creará `Dockerfile`s estándar y expondrá puertos.
- `docker-compose` v2: Usar variables de entorno en el compose para flexibilidad o predeterminado robusto. No usar "version: '3'" dado que hoy en Compose specification es opcional e ignorado, pero compatible.
- **Nota: No usar** caracteres unicode (como tildes o `✓`) en `print()` dentro de scripts de Python que se ejecutarán en la terminal de Windows nativa de forma estándar, **porque causa el error** `charmap codec can't encode character...`. **En su lugar, usar** caracteres ASCII puros como `[+]` o `>`.

## Flujo de Trabajo
El script equivalente (en Python) se encarga de crear las carpetas si no existen (`backend/`, `frontend/`), inicializar los `package.json` base y volcar las plantillas de `Dockerfile` y `docker-compose.yml`.
