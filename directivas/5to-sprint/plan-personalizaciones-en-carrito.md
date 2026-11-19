# Plan de Implementación: Gestión y Edición de Personalizaciones Directamente en el Carrito

## 1. Diagnóstico del Problema y Justificación

### Contexto Actual
Actualmente, el sistema cuenta con una arquitectura completa de personalizaciones de productos:
- Soporte para tamaños (`size`), sabores (`flavor`), ingredientes adicionales pagos (`extra`) y exclusión de ingredientes (`remove`), modelados en la tabla `product_options`.
- Pantalla de administración y edición de opciones por producto (`ProductOptionsEditor.tsx`).
- Selector de personalizaciones para el cliente en la vista de detalle (`/producto/:id` mediante `ProductOptionsSelector.tsx`).
- Persistencia inmutable en la orden (`order_detail_customizations`), impacto en stock de ingredientes en cocina y visualización en el ticket de compra.

### La Fricción Detectada
En el carrito de compras (`/carrito`):
1. Las personalizaciones previamente seleccionadas en `/producto/:id` solo se visualizan de manera **estática** (mediante badges en `CardCart.tsx`).
2. Si el cliente agregó un producto sin personalizarlo o si desea cambiar su elección (por ejemplo: agregarle *"Medallón de carne extra"* o marcar *"Sin cebolla"*), **no puede hacerlo desde el carrito**.
3. El usuario se ve obligado a:
   - Eliminar el ítem del carrito.
   - Volver al catálogo (`/catalogo`).
   - Buscar el producto y entrar a `/producto/:id`.
   - Seleccionar las opciones deseadas y volver a agregarlo.

### Requerimiento del Enunciado (Pág. 3)
> *"Se debe contemplar que para cada producto incluido en un carrito, se pueda indicar: cantidad, observaciones, configuraciones especiales (si correspondiera)."*

Implementar la capacidad de personalizar y editar las opciones directamente en la tarjeta de cada producto del carrito cumple con la máxima fidelidad funcional requerida por la cátedra y elimina por completo la fricción de navegación.

---

## 2. Arquitectura de la Solución

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Carrito (/carrito)                            │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ CardCart: Doble Chegusan x1                           $ 9.900    │  │
│  │ Badges actuales: [Sin Cebolla]                                   │  │
│  │                                                                  │  │
│  │ [ + / - Cantidad ]  [ 🗑 Quitar ]   [ ⚙️ Personalizar / Editar ]  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                     │                                  │
│                                     ▼ Clic                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ Modal: Personalizar Doble Chegusan                               │  │
│  │                                                                  │  │
│  │ • Ingredientes adicionales:                                      │  │
│  │   [x] Medallón de carne extra (+ $1.600)                         │  │
│  │   [ ] Cheddar extra (+ $800)                                     │  │
│  │   [ ] Bacon crocante (+ $900)                                    │  │
│  │                                                                  │  │
│  │ • Sin ingredientes:                                              │  │
│  │   [x] Sin Cebolla                                                │  │
│  │   [ ] Sin Tomate                                                 │  │
│  │                                                                  │  │
│  │ Subtotal línea: $ 11.500                                         │  │
│  │                                                                  │  │
│  │ [ Cancelar ]                  [ Guardar cambios en el carrito ]   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                     │                                  │
│                                     ▼ updateItemOptions()              │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │ CartContext: regenera lineId, recalcula precio, actualiza stock  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Especificación Técnica de Componentes y Capas

### 3.1 Capa de Estado (`CartContext.tsx`)
Actualmente cada ítem del carrito tiene una identidad única basada en el producto y el conjunto de opciones seleccionadas:
$$\text{lineId} = \text{cartLineId}(productId, options) = \text{"\{productId\}::\{sortedOptionIds\}"}$$

Se incorporará al contexto la función:
```typescript
updateItemOptions: (lineId: string, newOptions: ProductOption[]) => void;
```

**Reglas de negocio de la actualización:**
1. Se calcula el nuevo identificador: `newLineId = cartLineId(item.product.id, newOptions)`.
2. Si `newLineId === lineId`: No hubo cambios reales, no se modifica el estado.
3. Si `newLineId !== lineId` y ya existe otra línea en el carrito con ese mismo `newLineId`:
   - Se fusionan ambas líneas: la línea existente incrementa su cantidad sumando la cantidad de la línea editada (respetando el tope de stock disponible del producto).
   - Se remueve la línea vieja.
4. Si `newLineId` no existe previamente en el carrito:
   - Se actualiza la línea in-situ reemplazando `options` y `lineId`.
5. Se persiste automáticamente en `localStorage` (`chegusan_cart`).

### 3.2 Componente UI: `CartItemOptionsModal.tsx`
Componente modal reutilizable que aprovecha el diseño del sistema (`Modal.tsx` y `ProductOptionsSelector.tsx`):
- **Props:**
  - `isOpen: boolean`
  - `onClose: () => void`
  - `product: Product`
  - `initialOptions: ProductOption[]`
  - `onSave: (newOptions: ProductOption[]) => void`
- **Contenido visual:**
  - Encabezado con nombre del producto y miniatura.
  - Instancia de `ProductOptionsSelector` conectada a un estado local `selectedIds`.
  - Desglose dinámico en vivo del precio unitario base + adicionales seleccionados.
  - Validación de selección obligatoria (si el producto cuenta con opciones de `size` o `flavor`).
  - Botón principal de guardado: *"Guardar personalización"*.

### 3.3 Modificaciones en la Tarjeta del Carrito (`CardCart.tsx`)
1. **Detección de opciones disponibles:**
   - Si `product.options && product.options.some(opt => opt.isAvailable)`:
     - Si la línea ya tiene opciones: se muestra un botón tipo pill o enlace con ícono de lápiz/ajustes: `Editar personalización`.
     - Si la línea no tiene opciones aún: se muestra un botón sutil: `+ Personalizar ingrediente / extras`.
2. **Disparo del Modal:**
   - Al hacer clic, se abre `CartItemOptionsModal` pasando las opciones actuales de esa línea.
3. **Badges informativos:**
   - Conserva los badges actuales diferenciados:
     - `+ Extra [Ingrediente]` (con badge color marca/esmeralda).
     - `Sin [Ingrediente]` (con badge color suave/tachado).

### 3.4 Sincronización con el Ruteo y Verificación de Stock en Checkout
Al modificarse las opciones directamente en el carrito:
1. `useEstimatePreview` (que observa los `items` del carrito con debounce) dispara automáticamente una re-estimación contra el backend.
2. Si el cliente agregó un adicional cuyo ingrediente no tiene stock suficiente en la sucursal asignada más cercana, el backend responde `INGREDIENT_OUT_OF_STOCK` o reasigna de inmediato a la siguiente sucursal abierta con stock completo.
3. `EstimatePreview.tsx` refleja en tiempo real el nuevo tiempo de preparación y la sucursal despachante sin necesidad de recargar la página.

---

## 4. Plan de Trabajo y Tareas

| # | Tarea | Archivos Afectados | Esfuerzo |
|---|---|---|:---:|
| **1** | Extender `CartContext` con la acción `updateItemOptions` y lógica de merge/reemplazo de `lineId`. | `frontend/src/context/CartContext.tsx` | 30 min |
| **2** | Crear componente `CartItemOptionsModal` integrando `ProductOptionsSelector`. | `frontend/src/components/carrito/CartItemOptionsModal.tsx` | 45 min |
| **3** | Agregar botón de personalización y apertura del modal en las tarjetas de ítems del carrito. | `frontend/src/components/carrito/CardCart.tsx` | 20 min |
| **4** | Adaptar `CartPage` para pasar las opciones disponibles del catálogo a cada tarjeta si fuera necesario. | `frontend/src/pages/CartPage.tsx` | 15 min |
| **5** | Escribir tests unitarios de frontend que verifiquen la edición de opciones y el recálculo del total. | `frontend/src/tests/cartItemOptions.test.tsx` | 30 min |

---

## 5. Criterios de Aceptación

1. **Apertura intuitiva:** Desde cualquier ítem en `/carrito` que pertenezca a un producto con opciones configurables, debe existir un botón claro para personalizar o editar opciones.
2. **Integridad de precios:** Al sumar o quitar un adicional pago (ej. *"Medallón de carne extra" + $1.600*), el subtotal de la línea y el total del carrito deben actualizarse en pantalla de forma inmediata.
3. **Consistencia de claves (`lineId`):** Si un cliente personaliza una hamburguesa para que quede idéntica a otra que ya tenía en el carrito, deben agruparse en una sola fila sumando las cantidades.
4. **Persistencia:** Si el cliente recarga la página `/carrito`, las opciones modificadas deben persistir exactamente como las guardó.
5. **Transmisión al backend:** Al confirmar el pedido, las opciones editadas en el carrito deben viajar en `optionIds` del payload de `POST /api/orders` y guardarse en `order_detail_customizations`.
