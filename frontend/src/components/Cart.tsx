import { Navigate, useNavigate } from "react-router-dom";
import { ShoppingCart, Trash2, Minus, Plus, ArrowRight } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { useCreateOrder } from "../services/orders";
import { getErrorMessage } from "../services/api";
import Pill from "./ui/Pill";
import ActionButton from "./ui/ActionButton";

const formatPrice = (price: number) => price.toLocaleString("es-AR");

function Cart() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    getTotal,
    getTotalItems,
  } = useCart();
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const { mutate: createOrder, isPending, error } = useCreateOrder();

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <div className="animate-pulse bg-cream/6 rounded-3xl h-64" />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleConfirm = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    createOrder(
      {
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        paymentMethod: "Efectivo",
      },
      {
        onSuccess: (order) => {
          clearCart();
          navigate(`/seguimiento/${order.id}`);
        },
      },
    );
  };

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-8 w-full">
        <h1 className="font-display font-extrabold text-32 tracking-tight mb-6">
          Tu carrito
        </h1>
        <div className="bg-cream/10 backdrop-blur-xl text-cream border-1.5 border-dashed border-cream/15 rounded-3xl p-10 text-center">
          <ShoppingCart className="w-12 h-12 mx-auto opacity-20" />
          <div className="font-display font-bold text-xl mt-2">
            Tu carrito está vacío
          </div>
          <ActionButton
            to="/catalogo"
            variant="brand"
            size="sm"
            className="mt-3 px-6"
          >
            Ir al menú
          </ActionButton>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 w-full">
      <h1 className="font-display font-extrabold text-32 tracking-tight mb-6">
        Tu carrito
      </h1>
      <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="space-y-4">
          {items.map(({ product, quantity }) => (
            <div
              key={product.id}
              className="bg-cream/10 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-cream/15 p-4 flex gap-4"
            >
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-zinc-900 shrink-0">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center font-display font-extrabold text-white/25">
                    CG
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <div className="font-display font-bold">{product.name}</div>
                    <div className="text-xs text-white/80">
                      {product.description}
                    </div>
                    <div className="text-xs font-bold mt-1 text-white">
                      AR$ {formatPrice(product.price)}
                    </div>
                  </div>
                  <ActionButton
                    onClick={() => removeItem(product.id)}
                    variant="secondary"
                    size="iconSm"
                    className="bg-zinc-100 border-0 hover:bg-red-50 w-8 h-8"
                    aria-label={`Eliminar ${product.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </ActionButton>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center bg-zinc-100 text-ink rounded-full p-1">
                    <ActionButton
                      onClick={() => updateQuantity(product.id, -1)}
                      variant="secondary"
                      size="iconSm"
                      className="bg-white shadow-sm"
                      aria-label="Reducir cantidad"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </ActionButton>
                    <span className="w-10 text-center font-body font-bold">
                      {quantity}
                    </span>
                    <ActionButton
                      onClick={() => updateQuantity(product.id, 1)}
                      variant="secondary"
                      size="iconSm"
                      className="bg-white shadow-sm"
                      aria-label="Aumentar cantidad"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </ActionButton>
                  </div>
                  <div className="font-body font-bold text-lg">
                    AR$ <span>{formatPrice(product.price * quantity)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="flex gap-2">
            <ActionButton to="/catalogo" variant="secondary" size="sm">
              ← Seguir comprando
            </ActionButton>
            <ActionButton
              onClick={clearCart}
              variant="secondary"
              size="sm"
              className="gap-2 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
              Vaciar carrito
            </ActionButton>
          </div>
        </div>

        <aside className="lg:sticky lg:top-21 h-fit">
          <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-28 border-1.5 border-cream/15 overflow-hidden">
            <div className="bg-ink text-white px-5 py-4 flex justify-between items-center">
              <span className="font-display font-bold">Resumen</span>
              <Pill>{getTotalItems()} ítems</Pill>
            </div>
            <div className="p-5 grid gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/60">Subtotal</span>
                <span className="font-bold">AR$ {formatPrice(getTotal())}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/60">Envío</span>
                <span className="font-bold text-emerald-400">Gratis</span>
              </div>
              <div className="border-t-1.5 border-white/10 pt-3 flex justify-between items-center">
                <span className="font-display font-bold text-lg">Total</span>
                <span className="font-body font-extrabold text-2xl">
                  AR$ {formatPrice(getTotal())}
                </span>
              </div>
              <ActionButton
                onClick={handleConfirm}
                disabled={isPending || items.length === 0}
                variant="brand"
                size="md"
                className="w-full py-3"
              >
                {isPending ? "Confirmando..." : "Confirmar pedido"}
                {!isPending && <ArrowRight className="w-4 h-4" />}
              </ActionButton>
              {error && (
                <p className="text-xs text-red-400 text-center">
                  {getErrorMessage(error)}
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default Cart;
