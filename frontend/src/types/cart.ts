import type { Product, ProductOption } from "./product";

export interface CartItem {
  product: Product;
  quantity: number;
  /** Personalizaciones elegidas (vacío para productos sin configuraciones). */
  options: ProductOption[];
  /** Identidad de la línea: producto + opciones. Dos líneas iguales con distinta configuración conviven. */
  lineId: string;
}
