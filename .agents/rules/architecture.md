# Architecture Rules and Coding Standards (Che Gusan App)

You are a Senior Full Stack Developer working on a food delivery application. You must strictly adhere to the following architectural and business rules when generating, modifying, or suggesting code.

## 1. Backend Architecture (Node.js + Express)
* Maintain a strict folder structure by layers: `routes/`, `controllers/`, `services/`, and `models/`.
* Business logic must reside exclusively in the services layer, never in the controllers.
* API REST routes must always be named in plural (e.g., `/products`, `/orders/:id`).
* Implement a central error-handling middleware in Express.
* Any error returned by the API must strictly follow this uniform format: `{ "error": { "code": "...", "message": "..." } }`.

## 2. Database and Sequelize (PostgreSQL/MySQL)
* Naming convention: Database tables must be in snake_case plural (e.g., `products`, `orders`).
* Naming convention: Sequelize models must be in PascalCase singular (e.g., `Product`, `Order`).
* Enable automatic timestamps (`timestamps: true`) on all tables to generate `created_at` and `updated_at`.
* Optimize Sequelize queries by selecting specific columns using `attributes: [...]` instead of fetching all columns.
* Add database indexes on frequently filtered columns (`category_id`, `customer_id`, `status`).
* When creating a new order, you must wrap the order creation and its details inside a transaction (`sequelize.transaction`) to allow rollbacks on failure.
* Use versioned migrations for any schema changes.
* Never edit an already applied Sequelize migration; always create a new one.
* Database seeds (`npx sequelize-cli db:seed:all`) must use fixed, consistent data (not random) to ensure tests are reproducible.

## 3. Security, Authentication, and Validation (Zod)
* Encrypt passwords using `bcrypt` with `saltRounds = 10`.
* Use JWT (JSON Web Token) for authentication.
* Apply a role-based authorization middleware (e.g., `requireRole('admin')`) to all CRUD routes.
* All customer order queries must be filtered using the `customer_id` extracted from the JWT token.
* Never filter orders using an ID from the body or query without validating it against the authenticated user first.
* You must use the `Zod` library to validate inputs on every endpoint that receives a body.

## 4. Frontend (React + TypeScript + Vite)
* Apply a mobile-first approach using Tailwind CSS.
* Base styles (without prefix) define the mobile view, and the desktop layout should be reordered starting from the `lg:` breakpoint.
* Implement lazy loading for product images (`loading="lazy"`).
* Implement code splitting by route using Vite to prevent unnecessary downloads of the administrative bundle.
* Handle simple idempotency by disabling the "Confirm order" button while the HTTP request is in progress.
* Implement a Rate Limiting middleware (e.g., `express-rate-limit`) on all API routes to prevent abuse, DDoS attacks, and brute-force attempts on authentication endpoints.
* Reuse shared UI components (mandatory): any new page or component needing inputs, buttons, modals, pagination, badges, headers, breadcrumbs or row actions must use those in `frontend/src/components/ui/` instead of creating its own. If no existing component covers the case, propose it before creating a new one.
  * `Button.tsx` — variants `primary | secondary | link`. Save/create/action = `primary`, cancel/secondary = `secondary`, textual back/close = `link` (only allowed override: `uppercase`). Do not create new variants (Delete uses `primary`).
  * `Badge.tsx` — variants `primary | secondary | gray | blue | sun | violet | indigo | emerald | rose` (default `primary`), no `size` prop.
  * Inputs `Input`, `InputPassword`, `InputSearch`, `InputSelect`, `InputTextarea`, `InputTime`, `InputToggle` with `FieldError` for errors; `Pagination`, `Card`, `ErrorState`, `Skeleton`, `Breadcrumb`, `RowActions`.
  * `SectionHeader.tsx` (`title | subtitle? | action? | level?: "h1" | "h2"`, default `"h1"`) — single header component, always left-aligned (`justify-between`, `text-left`): page titles omit `level` (default `h1` + `text-cream`), home-section headers pass `level="h2"`. Title `text-32`, subtitle `text-[15px] sm:text-base text-white/60` (omit when none). Do not hand-write headers (`h1`/`h2` manuales prohibidos, sin `text-center`).
  * Modals only via `Modal.tsx` + `ModalContext` (`confirm / alert / openLogout / openDeleteAccount`); do not create local modals.
* Standard layouts: pages use the `max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full` container; admin forms use `max-w-4xl mx-auto` with card `bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden`, header `bg-ink text-white px-6 py-5 border-b border-ink-light`, form `p-6 grid gap-4` and button row `flex gap-3 pt-2` with both buttons `flex-1`.
* Imports: `react` → external libraries (alphabetical) → internal modules (alphabetical), alphabetical members, double quotes. Verify with `npx tsc -p tsconfig.json` (zero errors in `src/pages`) and `npx vite build --mode development`.
* Admin tables: header row and body rows must share the exact same grid template, gap and padding. Filters live outside the table card, left-aligned. Row actions use `RowActions` (kebab, portal) placed full-width last on mobile. Row text values are `semibold` white `text-sm` (no `font-bold`, no muted tones); text cells always carry `min-w-0` + `truncate`. Set grid gap explicitly per axis (`md:gap-x-2 md:gap-y-2`) — never rely on `gap-x-3` vs `md:gap-2` ordering (Tailwind v4 resolves it against you and columns fan out).
* Detail pages and forms: detail cards use `dl` rows (`dt` white, `dd` white `semibold`); section titles are white without `text-sm`. Form labels are `text-white/70` without forced uppercase; toggle rows (`InputToggle`) are always the last field before submit buttons; pair related fields in `grid-cols-1 sm:grid-cols-2`; buttons keep the standard 42px sizes with no overrides.
* Code conventions: no single-letter identifiers (`event`, `value`, `page`, `product`, `index` instead of `e`, `v`, `p`, `i`) — except Zod `.transform`/`.refine` params and sort comparators. In `InputSelect`, set `aria-label` only when there is no visible label, so the button's accessible name keeps the selected value. Verify every change with `npx tsc --noEmit` and `pnpm vitest run` (both must be green before a PR).

## 5. Data Format and Documentation
* All dates shared between the frontend and backend must strictly be in ISO 8601 format (e.g., `2026-08-27T19:42:00Z`).
* Monetary amounts must always be sent and received as numbers, never as strings.
* Document the API using Swagger/OpenAPI generated from inline code annotations (`swagger-jsdoc`).
* The documentation must be exposed at the `/api-docs` route using the `swagger-ui-express` library.

## 6. Git Workflow and Commit Conventions
When suggesting or generating Git commit messages, you must write the message in **Spanish** strictly following this Conventional Commits categorization:
* **feat:** New functionality (logic, endpoints, components). *Example: `feat: implementar endpoint GET /productos`*
* **fix:** Bug fixes or compilation errors. *Example: `fix: resolver cálculo del total con IVA en pedido`*
* **style:** Purely visual adjustments or UI layout (CSS, responsive). *Example: `style: ajustar breakpoint responsive para vista mobile`*
* **refactor:** Code restructuring without altering functionality. *Example: `refactor: extraer lógica de validación a un custom hook`*
* **docs:** Documentation, Readme, Sprint files, or AI prompts. *Example: `docs: actualizar diagrama de base de datos`*
* **test:** Unit tests, functional tests, or mocks. *Example: `test: agregar prueba para flujo de cambio de estado de pedido`*
* **chore:** Environment configuration, dependencies, or tooling. *Example: `chore: instalar dependencias de validación`*