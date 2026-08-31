# Che Gusan! app's Non-Functional Requirements

## Usability

 - Mobile-first focus using Tailwind CSS: base styles (without breakpoint prefixes) define mobile user experience. The layout gets reorganized for desktop displays at tailwind's default lg breakpoint (>= 1024px).
 - Customer order flow (catalog -> cart -> confirmation -> tracking) divided into, at most, four screens without any unnecessary intermediate steps.
 - A minimum Lighthouse mobile score of 80 for performance and 90 for accessibility (Chrome DevTools).

## Performance

 - Sequelize optimized queries: selecting specific columns (attributes: [...]) instead of entire tables.
 - database indices on frequently filtered/ordered columns (category_id, customer_id, status) in order to speed up catalog and order queries as data volume grows.
 - optimized frontend loading: product images must use lazy loading (`loading="lazy"`) and route-based code splitting using Vite, so that administration-related code/assets aren't loaded if the user never accesses them.

## Security

 - Bcrypt usage with a saltRounds value of 10 to encrypt passwords, never storing them in plain text nor showing them in logs.
 - JWT Authentication: signed token attached to every user's request. This token validates whether the user has the appropiate administration role and ensures the clients can only see their own orders.
 - All customer orders must be filtered by the token's customer_id field, never from request query/body parameters, in order to prevent users from accessing other customer's orders (e.g. `GET /orders/5`).
 - Input validation on every endpoint using the Zod library; the app must not rely solely on frontend validation.
 - role-based authorization middleware (e.g. `requireRole('admin')`) applied to all CRUD routes (/products, /categories, /branches, /admins) rather than just hiding them in the frontend.

## Availability / Reliability
 - Uniform error format across the entire backend API: `{"error" : {"code" : "PRODUCT_NOT_FOUND","message" : "..." } }`
     - centralized Error-handling middleware implemented in Express.Js. e.g. `(app.use((err, req, res, next) => ...))`
 - order registration using Sequelize transactions (`sequelize.transaction`): In case of missing inserts, the entire customer order gets rolled back, avoiding "ghost" orders with charges without products
 - Simple idempotence: disabling order confirmation on the frontend ("Confirmar pedido" button) while a request is in progress, as well as server-side validation against duplicated orders (same cart, same client) within a short time period.

## Scalability

 - New branches, categories, and/or products must only be added via inserts (CRUD) without modifying the underlying code and DB schema.
 - Fully independent Frontend and Backend communicating only via API REST/JSON, allowing each side to be upgraded independently as well as leaving the door open for future features (e.g. Delivery App) without logic duplicates.
 - Business logic contained within services layer (and not in controllers) in case of future changes (e.g. branch selection logic) to keep codebase changes to a minimum.

## Maintainability

 - Layered directory structure: /routes, /controllers, /services, /models (sequelize) instead of everything bundled inside `index.js`.
 - Well-defined naming scheme: tables must use plural names in snake_case (e.g. products, orders), sequelize models must use singular names in PascalCase (e.g. Product, Order), and REST endpoints must use plural names (e.g. /products, /orders/:id).
 - Any schema changes must use versioned Sequelize migrations. Migrations must not be edited once applied, instead a new migration must be created.
 - API Documentation using Swagger/openAPI, generated from comments on the code itself (swagger-jsdoc) and exposed on the `/api-docs` endpoint by using swagger-ui-express.

## Testability

 - Minimal functional tests covering user login, user sign up, order registration, and order tracking status changes.
 - reproducible database seed using `npx sequelize-cli db:seed:all` ensuring fixed data (same products and branches) rather than randomized on each run, for consistent demonstration and testing purposes.

## Compatibility

 - the system must support the last two stable releases of Chrome, Firefox, and Safari both on mobile and desktop platforms.
 - Consistent data formats across frontend and backend: ISO 8601 dates (2026-08-27T19:42:00Z), and prices always in number format (not string). All in order to avoid parsing errors between javascript on the frontend and Sequelize on the backend.

## Traceability

 - Each Status_History row must store status, date_time, and order_id to rebuild a complete order timeline both for the end user and the debugging team.
 - all Sequelize-managed tables must contain automated creation and update timestamps (`created_at, updated_at`) without adding them manually to each model (default Sequelize behavior with `timestamps:true` enabled).



