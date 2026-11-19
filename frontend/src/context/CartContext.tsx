import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Product, ProductOption } from "../types/product";
import type { CartItem } from "../types/cart";
import {
  comboHints,
  orderDiscount,
  type ComboDiscount,
  type ComboHint,
} from "../utils/promotion";
import { cartLineId, lineUnitPrice } from "../utils/customization";

interface CartContextValue {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, options?: ProductOption[]) => void;
  updateQuantity: (lineId: string, delta: number) => void;
  updateItemOptions: (lineId: string, newOptions: ProductOption[]) => void;
  removeItem: (lineId: string) => void;
  clearCart: () => void;
  /** Cantidad total del producto en el carrito (sumando todas sus líneas). */
  getProductQuantity: (productId: string) => number;
  getSubtotal: () => number;
  getDiscount: () => number;
  /** Combos efectivamente aplicados al carrito (vacío si gana la promo de línea). */
  getCombos: () => ComboDiscount[];
  /** Combos que tocan el carrito y a los que les falta algún producto. */
  getComboHints: () => ComboHint[];
  getTotal: () => number;
  getTotalItems: () => number;
}

const STORAGE_KEY = "chegusan_cart";

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    // Migración de carritos guardados antes de las personalizaciones: les
    // agregamos options vacío y el lineId derivado del producto.
    return parsed
      .filter((item) => item && item.product && typeof item.product.id === "string")
      .map((item) => {
        const options = Array.isArray(item.options) ? item.options : [];
        return {
          product: item.product,
          quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
          options,
          lineId: item.lineId ?? cartLineId(item.product.id, options),
        };
      });
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback(
    (product: Product, quantity = 1, options: ProductOption[] = []) => {
      const lineId = cartLineId(product.id, options);
      setItems((prev) => {
        // El stock del catálogo es el máximo entre sucursales: lo usamos como
        // tope superior para no permitir acumular cantidades imposibles.
        const stock = Number.isFinite(product.stock) ? product.stock : Infinity;
        const inCart = prev
          .filter((item) => item.product.id === product.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        const remaining = Math.max(0, stock - inCart);
        const toAdd = Math.min(quantity, remaining);
        if (toAdd <= 0) return prev;

        const existing = prev.find((item) => item.lineId === lineId);
        if (existing) {
          return prev.map((item) =>
            item.lineId === lineId
              ? { ...item, quantity: item.quantity + toAdd }
              : item,
          );
        }
        return [...prev, { product, quantity: toAdd, options, lineId }];
      });
    },
    [],
  );

  const updateQuantity = useCallback((lineId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.lineId !== lineId) return item;
        const quantity = item.quantity + delta;
        if (quantity < 1) return item;

        if (delta > 0) {
          // El tope es por producto, contando las demás líneas (otras
          // personalizaciones) que apuntan al mismo producto.
          const stock = Number.isFinite(item.product.stock)
            ? item.product.stock
            : Infinity;
          const otherLines = prev
            .filter(
              (other) =>
                other.lineId !== lineId &&
                other.product.id === item.product.id,
            )
            .reduce((sum, other) => sum + other.quantity, 0);
          const maxForLine = Math.max(1, stock - otherLines);
          if (item.quantity >= maxForLine) return item;
          return { ...item, quantity: Math.min(quantity, maxForLine) };
        }

        return { ...item, quantity };
      }),
    );
  }, []);

  const getProductQuantity = useCallback(
    (productId: string) =>
      items
        .filter((item) => item.product.id === productId)
        .reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((item) => item.lineId !== lineId));
  }, []);

  const updateItemOptions = useCallback(
    (lineId: string, newOptions: ProductOption[]) => {
      setItems((prev) => {
        const targetIndex = prev.findIndex((item) => item.lineId === lineId);
        if (targetIndex === -1) return prev;

        const currentItem = prev[targetIndex];
        const newLineId = cartLineId(currentItem.product.id, newOptions);

        if (newLineId === lineId) {
          return prev.map((item, idx) =>
            idx === targetIndex ? { ...item, options: newOptions } : item,
          );
        }

        const existingTargetIndex = prev.findIndex(
          (item) => item.lineId === newLineId,
        );

        if (existingTargetIndex !== -1 && existingTargetIndex !== targetIndex) {
          return prev
            .map((item, idx) => {
              if (idx === existingTargetIndex) {
                return {
                  ...item,
                  quantity: item.quantity + currentItem.quantity,
                };
              }
              return item;
            })
            .filter((_, idx) => idx !== targetIndex);
        }

        return prev.map((item, idx) =>
          idx === targetIndex
            ? {
                ...item,
                options: newOptions,
                lineId: newLineId,
              }
            : item,
        );
      });
    },
    [],
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const getSubtotal = useCallback(
    () =>
      items.reduce(
        (sum, item) => sum + lineUnitPrice(item.product, item.options) * item.quantity,
        0,
      ),
    [items],
  );

  // El descuento se resuelve a nivel pedido (igual que en el backend): los combos
  // agrupan productos de distintas líneas y no se apilan con las promos de línea.
  const discount = useMemo(() => orderDiscount(items), [items]);
  const comboHintList = useMemo(() => comboHints(items), [items]);

  const getDiscount = useCallback(() => discount.total, [discount]);
  const getCombos = useCallback(() => discount.combos, [discount]);
  const getComboHints = useCallback(() => comboHintList, [comboHintList]);

  const getTotal = useCallback(
    () => getSubtotal() - getDiscount(),
    [getSubtotal, getDiscount],
  );

  const getTotalItems = useCallback(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      addItem,
      updateQuantity,
      updateItemOptions,
      removeItem,
      clearCart,
      getProductQuantity,
      getSubtotal,
      getDiscount,
      getCombos,
      getComboHints,
      getTotal,
      getTotalItems,
    }),
    [
      items,
      addItem,
      updateQuantity,
      updateItemOptions,
      removeItem,
      clearCart,
      getProductQuantity,
      getSubtotal,
      getDiscount,
      getCombos,
      getComboHints,
      getTotal,
      getTotalItems,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart debe usarse dentro de un CartProvider");
  }
  return context;
}
