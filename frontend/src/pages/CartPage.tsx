import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import { Input } from "../components/ui/Input";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getErrorMessage } from "../services/api";
import { useCreateOrder } from "../services/orders";
import { formatPrice } from "../utils/format";
import { lineDiscount } from "../utils/promotion";

function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    getSubtotal,
    getDiscount,
    getTotal,
    getTotalItems,
  } = useCart();
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();
  const { mutate: createOrder, isPending, error } = useCreateOrder();
  const [deliveryAddress, setDeliveryAddress] = useState("");

  useEffect(() => {
    if (user?.address) setDeliveryAddress(user.address);
  }, [user?.address]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
        <Skeleton variant="page" />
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
    const trimmed = deliveryAddress.trim();
    createOrder(
      {
        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        paymentMethod: "Efectivo",
        deliveryAddress: trimmed.length >= 5 ? trimmed : undefined,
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
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
        <div>
          <h1 className="font-display font-extrabold text-32 tracking-tight text-balance">
            Tu carrito
          </h1>
          <p className="text-sm text-white/60 mt-1">
            Revisá tu pedido antes de confirmarlo.
          </p>
        </div>
        <Card className="border-dashed p-10 text-center">
          <ShoppingCart className="w-12 h-12 mx-auto opacity-20" aria-hidden="true" />
          <div className="font-display font-bold text-xl mt-2">
            Tu carrito está vacío
          </div>
          <Button
            to="/catalogo"
            variant="primary"
            size="sm"
            className="mt-3 px-6"
          >
            Ir al menú
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-32 tracking-tight text-balance">
          Tu carrito
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Revisá tu pedido antes de confirmarlo.
        </p>
      </div>
      <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="space-y-4">
          {items.map(({ product, quantity }) => {
            const isDrink = product.category?.name === "Bebidas";
            const promo = lineDiscount(product.price, quantity, product.promotions, isDrink);
            const lineTotal = product.price * quantity;
            return (
            <Card key={product.id} className="p-4 flex gap-4">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-zinc-900 shrink-0">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    width={96}
                    height={96}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center font-display font-extrabold text-white/25">
                    CG
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between">
                  <div className="min-w-0">
                    <div className="font-display font-bold truncate" title={product.name}>{product.name}</div>
                    <div className="text-xs text-white/80">
                      {product.description}
                    </div>
                    <div className="text-xs font-bold mt-1 text-white tabular-nums">
                      {promo.amount > 0 ? (
                        <>
                          <span className="line-through text-white/40 mr-1.5">
                            AR$ {formatPrice(product.price)}
                          </span>
                          AR$ {formatPrice(Math.max(0, product.price - promo.amount / quantity))}
                        </>
                      ) : (
                        <>AR$ {formatPrice(product.price)}</>
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={() => removeItem(product.id)}
                    variant="secondary"
                    size="iconSm"
                    className="bg-zinc-100 border-0 hover:bg-red-50"
                    aria-label={`Eliminar ${product.name}`}
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center bg-zinc-100 text-ink rounded-full p-1">
                    <Button
                      onClick={() => updateQuantity(product.id, -1)}
                      variant="secondary"
                      size="iconSm"
                      className="bg-white shadow-sm"
                      aria-label="Reducir cantidad"
                    >
                      <Minus className="w-5 h-5" aria-hidden="true" />
                    </Button>
                    <span className="w-10 text-center font-body font-bold tabular-nums">
                      {quantity}
                    </span>
                    <Button
                      onClick={() => updateQuantity(product.id, 1)}
                      variant="secondary"
                      size="iconSm"
                      className="bg-white shadow-sm"
                      aria-label="Aumentar cantidad"
                    >
                      <Plus className="w-5 h-5" aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="font-body font-bold text-lg text-right">
                      {promo.amount > 0 && (
                        <div className="block text-[10px] uppercase tracking-wider font-bold text-emerald-500 mb-0.5">
                          {promo.label}
                        </div>
                      )}
                      <span>
                        {promo.amount > 0 && (
                          <span className="line-through text-white/40 mr-1.5 text-sm font-normal">
                            {formatPrice(lineTotal)}
                          </span>
                        )}
                        AR$ {formatPrice(lineTotal - promo.amount)}
                      </span>
                    </div>
                </div>
              </div>
            </Card>
            );
          })}

          <div className="flex gap-2">
            <Button to="/catalogo" variant="secondary" size="sm">
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Seguir comprando
            </Button>
            <Button onClick={clearCart} variant="secondary" size="sm">
              <Trash2 className="w-4 h-4" />
              Vaciar carrito
            </Button>
          </div>
        </div>

        <aside className="lg:sticky lg:top-21 h-fit">
          <Card className="rounded-28 p-0 overflow-hidden" padding="p-0">
            <div className="bg-ink text-white px-5 py-4 flex justify-between items-center">
              <span className="font-display font-bold">Resumen</span>
              <Badge>{getTotalItems()} ítems</Badge>
            </div>
            <div className="p-5 grid gap-3 text-sm">
              <div className="flex justify-between">
                <span className="text-white/60">Subtotal</span>
                <span className="font-bold">AR$ {formatPrice(getSubtotal())}</span>
              </div>
              {getDiscount() > 0 && (
                <div className="flex justify-between">
                  <span className="text-white/60">Descuentos</span>
                  <span className="font-bold text-emerald-400">
                    − AR$ {formatPrice(getDiscount())}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-white/60">Envío</span>
                <span className="font-bold text-emerald-400">Gratis</span>
              </div>
              <div className="rounded-2xl bg-zinc-100 p-3 grid gap-2">
                <label
                  htmlFor="deliveryAddress"
                  className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase text-zinc-600"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  Dirección de entrega
                </label>
                <Input
                  id="deliveryAddress"
                  value={deliveryAddress}
                  onChange={(event) => setDeliveryAddress(event.target.value)}
                  placeholder="Av. Corrientes 1234, CABA"
                  maxLength={255}
                />
                <p className="text-xs text-zinc-500">
                  Se usará para asignar la sucursal más cercana.{" "}
                  {!user?.address && (
                    <Link
                      to="/perfil"
                      className="underline text-zinc-700 hover:text-ink"
                    >
                      Guardala en tu perfil
                    </Link>
                  )}
                  {user?.address &&
                    deliveryAddress.trim() === user.address.trim() && (
                      <span className="text-emerald-600 font-semibold">
                        {" "}
                        · Usando tu dirección guardada
                      </span>
                    )}
                </p>
              </div>
              <div className="border-t-1.5 border-white/10 pt-3 flex justify-between items-center">
                <span className="font-display font-bold text-lg">Total</span>
                <span className="font-body font-extrabold text-2xl tabular-nums">
                  AR$ {formatPrice(getTotal())}
                </span>
              </div>
              <Button
                onClick={handleConfirm}
                disabled={isPending || items.length === 0}
                variant="primary"
                size="md"
                className="w-full py-3"
              >
                {isPending ? "Confirmando..." : "Confirmar pedido"}
                {!isPending && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
              </Button>
              {error && (
                <p role="alert" className="text-xs text-red-400 text-center">
                  {getErrorMessage(error)}
                </p>
              )}
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default CartPage;


