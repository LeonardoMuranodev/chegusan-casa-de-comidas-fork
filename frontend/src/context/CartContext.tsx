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
  removeItem: (lineId: string) => void;
  clearCart: () => void;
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
        const existing = prev.find((item) => item.lineId === lineId);
        if (existing) {
          return prev.map((item) =>
            item.lineId === lineId
              ? { ...item, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [...prev, { product, quantity, options, lineId }];
      });
    },
    [],
  );

  const updateQuantity = useCallback((lineId: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.lineId !== lineId) return item;
        const quantity = item.quantity + delta;
        return quantity < 1 ? item : { ...item, quantity };
      }),
    );
  }, []);

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((item) => item.lineId !== lineId));
  }, []);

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
      removeItem,
      clearCart,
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
      removeItem,
      clearCart,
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
