# Proceso de Diseño UI — Casa de Comidas "Che Gusán!"

> **Proyecto:** DesApp Grupo 6 — Casa de Comidas — Sprint 1 (MVP)
---

## 1. Punto de partida: estética de referencia

Al tratarse de una **app de pedidos**, se tomó como referencia estética **PedidosYa** — familiar para el usuario, con foco en catálogo, carrito y seguimiento. Con esa dirección se le pidió a la IA que genere un **primer boceto en HTML + CSS con Tailwind** (el framework que usaríamos en el proyecto).

### Resultado IA 1 — 4 layouts base (simples/genéricos)

![Inicio original](./inicio-original.png)
*Figura 1 — Inicio original (IA, HTML/Tailwind, layout genérico)*

![Menú original](./menu-original.png)
*Figura 2 — Menú / Catálogo original*

![Carrito original](./carrito-original.png)
*Figura 3 — Carrito original*

![Pedido original](./pedido-original.png)
*Figura 4 — Pedido / Seguimiento original*

**Lectura:** estructura correcta (header, búsqueda, categorías, cards, carrito) pero estética muy simple, sin identidad, muy genérico.

---

## 2. Exploración con skill `ui-ux-pro-max`

Como el resultado se sentía genérico, se instaló la skill:

`https://www.skills.sh/nextlevelbuilder/ui-ux-pro-max-skill/ui-ux-pro-max`

Se le pidió: *“a partir del diseño que generó la IA primero (las 4 imágenes), generá los mismos layouts pero con distintas estéticas”*.

### 3 estéticas devueltas

![Estética bodegón](./bodegon.png)
*Figura 5 — Estética bodegón (tonos cálidos, mantel a cuadros)*

![Estética neobrutalismo](./neobrutalismo.png)
*Figura 6 — Estética neobrutalismo (tipografía display muy cargada, bloques)*

![Estética kiosco](./kiosco.png)
*Figura 7 — Estética “kiosco” (paleta crema/bodegón + rojo, píldoras, borde a cuadros)*

### Decisión por votación

Entre los integrantes del grupo se votó y la **estética elegida fue “kiosco”** (`kiosco.png`). Por votación del grupo, la estética elegida fue “kiosco”. La elección fue principalmente por afinidad estética, fue la que más nos gustó visualmente, sin criterios técnicos formales en esa instancia.

Aun así, seguía siendo **muy genérica** como sistema cerrado, por lo que se pasó a la fase de personalización.

---

## 3. Personalización: de sistema genérico a identidad Che Gusán

Una vez definida la estética general “kiosco”, el diseño se fue **personalizando por componentes**, adaptando referentes y sumando decisiones propias.

### 3.1 Referentes adaptados (21st.dev)

* **Cards de producto:** `https://21st.dev/@ravikatiyar162/components/card-21`

  ![Cards productos referencia](./cards-productos.png)
  *Figura 8 — Referente card-21 (estructura vertical, imagen + badge + precio)*

  **Adaptación:** Se rediseñó la animación y el estilo de la `ProductCard` (hover `scale-110` + gradiente `hsl(var(--theme-color))` + `Pill` precio `bg-black/35`), manteniendo la jerarquía pero con `rounded-3xl` y `border-1.5` del sistema kiosco. No se copió tal cual.

* **Galería de sucursales:** `https://21st.dev/@prebuiltui/components/image-gallery`

  ![Galería sucursales referencia](./galeria-sucursales.png)
  *Figura 9 — Referente image-gallery (grilla expansiva hover)*

  **Adaptación:** Se rediseñó **por completo el estilo mobile** de la galería. En desktop se mantuvo la expansión `hover:w-full` en pc, pero en mobile se pasó a `Carousel` con `h-80` + `dots` + `arrows h-7` y contenedor `bg-black/20 backdrop-blur-[2px] rounded-xl` centrado. También se ajustó `BranchesSection` para que en PC el fondo sea `w-fit` (solo texto) y en mobile `w-full` con `flex-row` en 1 línea.

### 3.2 Decisiones propias del equipo

Estas no venían de la IA ni de los referentes, y decantaron en el diseño final:

* **Video de fondo en Hero:** `HeroVideo` con `cdn.pixabay.com/video/199545...mp4` + `poster` + `overlay bg-black/60` y `blur-[1px]` para dar calidez barrial sin perder legibilidad del `Sabor callejero que abraza`.
* **Navbar integrado al Hero:** `Header` transparente (`bg-transparent`) sobre el video, que al hacer `scroll >16px` se separa con `bg-surface/92 backdrop-blur-xl border-b`. Mantiene inmersión y no tapa el video.
* **Cards de categorías:** `CategoryGrid` con `c.imageUrl` desde el back (antes `CATEGORY_IMAGES` hardcode en front) + `FALLBACK_IMAGE`, `rounded-3xl` y `hover:scale-1.04`, con `Ver todo el menú` como 6ta card `bg-ink`.
* **Otros ajustes:** `max-w-7xl` consistente (excepto `Hero w-full` y `Login max-w-2xl`), `border-1.5`, `tailwind-merge` para eliminar `!`, `lucide-react` para 27 `svg`, `Brand.tsx` reutilizado en `Header`/`Footer`/`Mobile`.

### Resultado final hasta hoy

![Hero final](./hero-final.png)
*Figura 10 — Hero final con video + navbar integrado*

![Cards final](./cards-final.png)
*Figura 11 — “Elegí tu antojo” + “Los más pedidos” con ProductCard final*

![Sucursales final](./sucursales-fianl.png)
*Figura 12 — Sucursales + galería adaptada (desktop expand + mobile carousel)*

> **Nota:** Las 3 figuras finales corresponden al estado `dev ddffb91` (`feature/unificar-ui` mergeado), con `Sprint 1` funcional completo (`Registro→Catálogo→Carrito→Pedido Pendiente→Confirmado→Historial/Seguimiento`).
