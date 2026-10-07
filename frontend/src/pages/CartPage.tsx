import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MapPin, Trash2 } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import CardCart from "../components/carrito/CardCart";
import EmptyCart from "../components/carrito/EmptyCart";
import EstimatePreview from "../components/carrito/EstimatePreview";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import SectionHeader from "../components/ui/SectionHeader";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { getErrorMessage } from "../services/api";
import { useCreateOrder, useEstimatePreview } from "../services/orders";
import { formatPrice } from "../utils/format";
import { useDebouncedValue } from "../utils/estimate";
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
  const debouncedAddress = useDebouncedValue(deliveryAddress);
  const previewItems = items.map(({ product, quantity }) => ({
    productId: product.id,
    quantity,
  }));
  const { data: estimate, isLoading: estimateLoading } = useEstimatePreview(
    previewItems,
    debouncedAddress,
    items.length > 0,
  );

  useEffect(() => {
    if (user?.address) setDeliveryAddress(user.address);
  }, [user?.address]);

  if (loading) {
    return <PageLoaderSkeleton />;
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
    return <EmptyCart />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <SectionHeader
        level="h1"
        title="Tu carrito"
        subtitle="Revisá tu pedido antes de confirmarlo."
      />
      <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div className="space-y-4">
          {items.map(({ product, quantity }) => {
            const isDrink = product.category?.name === "Bebidas";
            const promo = lineDiscount(
              product.price,
              quantity,
              product.promotions,
              isDrink,
            );
            const lineTotal = product.price * quantity;
            return (
              <CardCart
                key={product.id}
                product={product}
                quantity={quantity}
                promo={promo}
                lineTotal={lineTotal}
                onRemove={removeItem}
                onUpdateQuantity={updateQuantity}
              />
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

        <aside className="lg:sticky lg:top-21 h-fit bg-cream/10 backdrop-blur-xl text-cream rounded-28 border-1.5 border-cream/15 overflow-hidden">
          <div className="bg-ink text-white px-5 py-4 flex justify-between items-center">
            <span className="font-display font-bold">Resumen</span>
            <Badge>{getTotalItems()} ítems</Badge>
          </div>
          <div className="p-5 grid gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-white/60">Subtotal</span>
              <span className="font-bold">
                AR$ {formatPrice(getSubtotal())}
              </span>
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
            <EstimatePreview isLoading={estimateLoading} estimate={estimate} />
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
              {!isPending && (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
            </Button>
            {error && (
              <p role="alert" className="text-xs text-red-400 text-center">
                {getErrorMessage(error)}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default CartPage;
