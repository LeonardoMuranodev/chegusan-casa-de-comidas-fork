### PROMPT 1

Quiero que me ayudes a crear el entorno de desarrollo para la app

Crea un docker compose con los siguientes servicios:

- db con postgresql: con volumen para persistencia de datos
    haz que reintente en caso de que falle el deploy y un healthcheck
- backend: Levanta de un Dockerfile de la carpeta /backend de node.js: 
    que no se levante hasta que el servicio db se levante y este funcionando
    puerto 3000
    var de entorno: DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app_pizza
- frontend: Levanta de un Dockerfile de la carpeta /frontend:: 
    que no se levante hasta que el servicio backend se levante y este funcionando
    puerto 5173
    var de entorno: VITE_API_URL=http://localhost:3000

Node tiene que tener como dependencias:
- express
- sequelize
- pg
- pg-hstore
- bcrypt
- jsonwebtoken
- cors
- dotenv
- nodemon
- sequelize-cli
- swagger-jsdoc
- swagger-ui-express
- zod

---

### PROMPT 2

El projecto der React debe ser con TypeScript y Vite.

Crea la estructura de carpetas para el proyecto:
- src
    - components
    - pages
    - services
    - utils
    - styles
    - assets
    - hooks
    - context
    - routes
    - store
    - types
    - App.tsx
    - main.tsx
    - index.css
    - index.html

### PROMPT 3

Crea la estructura de carpetas para el proyecto:
- backend, es con TypeScript, Zod, Express, Sequelize
    - src
        - config
        - controllers
        - middlewares
        - models
        - routes
        - services
        - utils
        - schemas
        - index.ts
        - uploads.ts
        - types.ts
        - migrations
        - scripts
Tambien crea el .env con las variables de entorno por defecto. y el .gitignore
  