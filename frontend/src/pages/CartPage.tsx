import { useQueryClient } from "@tanstack/react-query";
import { Suspense, lazy, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, MapPin, Trash2, PauseCircle, Cake, Truck, AlertTriangle, Utensils, Tag, X } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import CardCart from "../components/carrito/CardCart";
import EmptyCart from "../components/carrito/EmptyCart";
import EstimatePreview from "../components/carrito/EstimatePreview";
import ComboSuggestion from "../components/combo/ComboSuggestion";
import AddressSearchBox from "../components/map/AddressSearchBox";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Modal from "../components/ui/Modal";
import SectionHeader from "../components/ui/SectionHeader";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import * as addressService from "../services/address";
import { ApiError, getErrorMessage } from "../services/api";
import { reversePlace, type GeocodedPlace, type LatLng } from "../services/geocode";
import { useCreateOrder, useEstimatePreview } from "../services/orders";
import { formatPrice } from "../utils/format";
import { useDebouncedValue } from "../utils/estimate";
import { lineDiscount, twoForOneHint } from "../utils/promotion";
import { lineUnitPrice } from "../utils/customization";
import { usePublicBranches } from "../services/branches";
import { useSettings, useBirthdayStatus } from "../services/settings";
import { validateCoupon, type ValidateCouponResponse } from "../services/coupons";

const DeliveryMapPicker = lazy(() => import("../components/map/DeliveryMapPicker"));

function formatSavedAddress(addr: addressService.Address): string {
  return `${addr.street} ${addr.number}, ${addr.city} ${addr.postalCode}`;
}



function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    clearCart,
    getProductQuantity,
    getSubtotal,
    getDiscount,
    getCombos,
    getComboHints,
    getTotalItems,
  } = useCart();
  const { isAuthenticated, loading, user } = useAuth();
  const navigate = useNavigate();
  const { mutate: createOrder, isPending, error } = useCreateOrder();
  const { data: branchesData } = usePublicBranches({ limit: 20, isActive: true });
  const { data: settings } = useSettings();
  const queryClient = useQueryClient();
  const { data: birthdayStatus } = useBirthdayStatus(user?.id);

    // Estado de Nota de Cocina y Cupón de Descuento
  const [kitchenNote, setKitchenNote] = useState("");
  const [showKitchenNote, setShowKitchenNote] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<ValidateCouponResponse["coupon"] | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [coords, setCoords] = useState<LatLng | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<addressService.Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [resolving, setResolving] = useState(false);
  const [focusKey, setFocusKey] = useState(0);
  const [isNavigatingToTracking, setIsNavigatingToTracking] = useState(false);
  const [closedBranchModal, setClosedBranchModal] = useState<{
    isOpen: boolean;
    message: string;
  }>({ isOpen: false, message: "" });
  const [reassignedModal, setReassignedModal] = useState<{
    isOpen: boolean;
    newBranchId: string;
    newBranchName: string;
    message: string;
  }>({
    isOpen: false,
    newBranchId: "",
    newBranchName: "",
    message: "",
  });

  const debouncedAddress = useDebouncedValue(deliveryAddress);
  const previewItems = items.map(({ product, quantity }) => ({
    productId: product.id,
    quantity,
  }));
  const {
    data: estimate,
    isLoading: estimateLoading,
    error: estimateError,
  } = useEstimatePreview(previewItems, debouncedAddress, items.length > 0);

  useEffect(() => {
    if (user?.address) setDeliveryAddress(user.address);
  }, [user?.address]);

  useEffect(() => {
    let cancelled = false;
    addressService
      .getAddresses()
      .then((list) => {
        if (cancelled) return;
        setSavedAddresses(list);
        const main = list.find((a) => a.isMain) ?? list[0];
        if (main) {
          setSelectedAddressId(main.id);
          setDeliveryAddress(formatSavedAddress(main));
          if (main.latitude != null && main.longitude != null) {
            setCoords({ latitude: Number(main.latitude), longitude: Number(main.longitude) });
            setFocusKey((k) => k + 1);
          }
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSavedSelect = (id: string) => {
    setSelectedAddressId(id);
    if (!id) return;
    const found = savedAddresses.find((a) => a.id === id);
    if (!found) return;
    setDeliveryAddress(formatSavedAddress(found));
    if (found.latitude != null && found.longitude != null) {
      setCoords({ latitude: Number(found.latitude), longitude: Number(found.longitude) });
      setFocusKey((k) => k + 1);
    } else {
      setCoords(null);
    }
  };

  const handleSearchSelect = (place: GeocodedPlace) => {
    setSelectedAddressId("");
    setCoords({ latitude: place.latitude, longitude: place.longitude });
    setDeliveryAddress(place.displayName);
    setFocusKey((k) => k + 1);
  };

  const handleMapChange = async (next: LatLng) => {
    setSelectedAddressId("");
    setCoords(next);
    setResolving(true);
    try {
      const resolved = await reversePlace(next.latitude, next.longitude);
      setDeliveryAddress(resolved.displayName);
    } catch {
      // Sin reverse no bloqueamos el pedido: se envían coords + texto actual.
    } finally {
      setResolving(false);
    }
  };

  if (loading) {
    return <PageLoaderSkeleton />;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponError(null);
    setIsValidatingCoupon(true);
    try {
      const res = await validateCoupon({
        code: couponInput.trim().toUpperCase(),
        subtotal,
      });
      setAppliedCoupon(res.coupon);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(getErrorMessage(err));
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError(null);
  };

  const handleConfirm = (overrideBranchId?: string) => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    const trimmed = deliveryAddress.trim();
    createOrder(
      {
        items: items.map(({ product, quantity, options }) => ({
          productId: product.id,
          quantity,
          ...(options.length > 0 ? { optionIds: options.map((o) => o.id) } : {}),
        })),
        paymentMethod: "Efectivo",
        deliveryAddress: trimmed.length >= 5 ? trimmed : undefined,
          kitchenNote: kitchenNote.trim() || undefined,
          couponCode: appliedCoupon?.code || (couponInput.trim() ? couponInput.trim().toUpperCase() : undefined),
        addressId: selectedAddressId || undefined,
        latitude: coords?.latitude ?? undefined,
        longitude: coords?.longitude ?? undefined,
        branchId: overrideBranchId || undefined,
        expectedBranchId: overrideBranchId || estimate?.branchId || undefined,
      },
      {
        onSuccess: (order) => {
          setIsNavigatingToTracking(true);
          clearCart();
          queryClient.invalidateQueries({ queryKey: ["birthday-status"] });
          navigate(`/seguimiento/${order.id}`);
        },
        onError: (err) => {
          if (err instanceof ApiError) {
            if (err.code === "BRANCH_REASSIGNED") {
              const details = err.details as
                | { newBranchId?: string; newBranchName?: string }
                | undefined;
              setReassignedModal({
                isOpen: true,
                newBranchId: details?.newBranchId ?? "",
                newBranchName: details?.newBranchName ?? "otra sucursal",
                message: err.message,
              });
              return;
            }
            if (err.code === "BRANCH_CLOSED" || err.code === "BRANCHES_CLOSED") {
              setClosedBranchModal({
                isOpen: true,
                message: err.message,
              });
            }
          }
        },
      },
    );
  };

  if (items.length === 0) {
    if (isNavigatingToTracking) {
      return <PageLoaderSkeleton />;
    }
    return <EmptyCart />;
  }

  const branches = branchesData?.data ?? [];

  const combos = getCombos();
  const combosApplied = combos.length > 0;
  const combosTotal = combos.reduce((sum, combo) => sum + combo.amount, 0);
  const pendingComboHints = getComboHints().filter((hint) => hint.missing.length > 0);

  const subtotal = getSubtotal();
  const totalItems = getTotalItems();

  const isStorePaused = Boolean(settings?.storePaused);
  const deliveryBaseCost = settings?.deliveryBaseCost ?? 0;
  const freeThreshold = settings?.freeDeliveryThreshold ?? 0;
  const isFreeDelivery = (freeThreshold > 0 && subtotal >= freeThreshold) || deliveryBaseCost === 0;
  const deliveryCost = isFreeDelivery ? 0 : deliveryBaseCost;
  const freeDeliveryRemaining = freeThreshold > 0 && subtotal < freeThreshold ? freeThreshold - subtotal : 0;

  const minOrderAmount = settings?.minOrderAmount ?? 0;
  const isUnderMinAmount = minOrderAmount > 0 && subtotal < minOrderAmount;

  const maxOrderAmount = settings?.maxOrderAmount ?? 0;
  const isOverMaxAmount = maxOrderAmount > 0 && subtotal > maxOrderAmount;

  const maxItemsPerOrder = settings?.maxItemsPerOrder ?? 0;
  const isOverMaxItems = maxItemsPerOrder > 0 && totalItems > maxItemsPerOrder;

  const isBirthdayEligible = Boolean(birthdayStatus?.isEligible);
  const promoDiscount = getDiscount();

  let rawBirthdayDiscount = 0;
  if (isBirthdayEligible && birthdayStatus) {
    if (birthdayStatus.discountType === "percentage") {
      rawBirthdayDiscount = Math.round(((subtotal * birthdayStatus.discountValue) / 100) * 100) / 100;
    } else {
      rawBirthdayDiscount = Math.min(subtotal, birthdayStatus.discountValue);
    }
  }

  // Respetar tope máximo porcentual de descuento del sistema
  const maxDiscountPercent = settings?.maxOrderDiscountPercent ?? 100;
  const maxAllowedDiscount = Math.round(((subtotal * maxDiscountPercent) / 100) * 100) / 100;

  let effectiveBirthdayDiscount = rawBirthdayDiscount;
  if (promoDiscount + effectiveBirthdayDiscount > maxAllowedDiscount) {
    effectiveBirthdayDiscount = Math.max(0, maxAllowedDiscount - promoDiscount);
  }

  let rawCouponDiscount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === "percentage") {
      rawCouponDiscount = Math.round(((subtotal * appliedCoupon.discountValue) / 100) * 100) / 100;
    } else {
      rawCouponDiscount = Math.min(subtotal, appliedCoupon.discountValue);
    }
  }

  let effectiveCouponDiscount = rawCouponDiscount;
  const currentDiscounts = promoDiscount + effectiveBirthdayDiscount;
  if (currentDiscounts + effectiveCouponDiscount > maxAllowedDiscount) {
    effectiveCouponDiscount = Math.max(0, maxAllowedDiscount - currentDiscounts);
  }

  const totalDiscount = promoDiscount + effectiveBirthdayDiscount + effectiveCouponDiscount;
  const finalTotal = Math.max(0, subtotal - totalDiscount + deliveryCost);

  const isEstimateClosed =
    estimateError instanceof ApiError &&
    (estimateError.code === "BRANCHES_CLOSED" || estimateError.code === "BRANCH_CLOSED");
  const isEstimateNoStock =
    estimateError instanceof ApiError &&
    (estimateError.code === "NO_STOCK_IN_AREA" ||
      estimateError.code === "PRODUCT_OUT_OF_STOCK" ||
      estimateError.code === "PRODUCT_INSUFFICIENT_STOCK");
  const isEstimateOutOfCoverage =
    estimateError instanceof ApiError && estimateError.code === "OUT_OF_COVERAGE";

  const isOrderDisabled =
    isPending ||
    items.length === 0 ||
    estimateLoading ||
    Boolean(estimateError) ||
    isStorePaused ||
    isUnderMinAmount ||
    isOverMaxAmount ||
    isOverMaxItems;

  const buttonText = isPending
    ? "Confirmando..."
    : isStorePaused
    ? "Local en pausa temporal"
    : isUnderMinAmount
    ? `Mínimo AR$ ${formatPrice(minOrderAmount)}`
    : isOverMaxAmount
    ? "Supera el monto máximo permitido"
    : isOverMaxItems
    ? `Máximo ${maxItemsPerOrder} ítems permitidos`
    : estimateLoading
    ? "Verificando sucursal..."
    : isEstimateClosed
    ? "Sucursales cerradas"
    : isEstimateNoStock
    ? "Sin stock en sucursales abiertas"
    : isEstimateOutOfCoverage
    ? "Fuera de zona de cobertura"
    : estimateError
    ? "No se puede confirmar"
    : `Confirmar pedido · AR$ ${formatPrice(finalTotal)}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <SectionHeader
        level="h1"
        title="Tu carrito"
        subtitle="Revisá tu pedido antes de confirmarlo."
      />

      {isStorePaused && (
        <div className="rounded-28 bg-brand/10 border-1.5 border-brand/40 p-4 sm:p-5 text-cream flex items-start gap-3.5 shadow-lg shadow-brand/5 animate-slide-in">
          <div className="w-10 h-10 rounded-2xl bg-brand/20 border border-brand/30 flex items-center justify-center shrink-0 text-brand">
            <PauseCircle className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-brand text-base sm:text-lg">
                Pedidos en pausa temporal
              </h2>
              <Badge variant="primary">Pausa operativa</Badge>
            </div>
            <p className="text-xs sm:text-sm text-cream/80 leading-relaxed">
              {settings?.storePausedMessage ||
                "En este momento no estamos tomando pedidos. Por favor, volvé a intentar más tarde."}
            </p>
          </div>
        </div>
      )}

      {isBirthdayEligible && (
        <div className="rounded-28 bg-gradient-to-r from-sun/15 via-sun/10 to-transparent border-1.5 border-sun/30 p-4 sm:p-5 text-cream flex items-start gap-3.5 animate-slide-in">
          <div className="w-10 h-10 rounded-2xl bg-sun/20 border border-sun/30 flex items-center justify-center shrink-0 text-sun">
            <Cake className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-sun text-base sm:text-lg">
                ¡Semana de Cumpleaños Che Gusán!
              </h2>
              <Badge variant="sun">Beneficio especial</Badge>
            </div>
            <p className="text-xs sm:text-sm text-cream/80 leading-relaxed">
              Tenés un beneficio especial de{" "}
              <strong className="text-white">
                {settings?.birthdayDiscountType === "percentage"
                  ? `${settings?.birthdayDiscountValue}% OFF`
                  : `AR$ ${formatPrice(settings?.birthdayDiscountValue ?? 0)} OFF`}
              </strong>{" "}
              en tu pedido. Se aplicará automáticamente al confirmar tu compra (válido 1 vez al año).
            </p>
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_380px] gap-8 items-start">
        <div className="grid gap-4">
          {items.map(({ product, quantity, options, lineId }) => {
            const isDrink = product.category?.name === "Bebidas";
            // Si ganó un combo, las promos de línea no se aplican: mostramos el
            // combo como badge y el descuento se desglosa en el resumen.
            const linePromo = combosApplied
              ? { amount: 0, label: null, discountPercent: 0 }
              : lineDiscount(product.price, quantity, product.promotions, isDrink);
            const inCombo = combosApplied && combos.some((c) => c.productIds.includes(product.id));
            const lineTotal = lineUnitPrice(product, options) * quantity;
            const productQuantity = getProductQuantity(product.id);
            const canIncrease = productQuantity < product.stock;
            const promoHint =
              !combosApplied && !inCombo && productQuantity === 1 && canIncrease
                ? twoForOneHint(product.price, productQuantity, product.promotions, isDrink)
                : null;
            return (
              <CardCart
                key={lineId}
                product={product}
                options={options}
                lineId={lineId}
                quantity={quantity}
                promo={linePromo}
                promoHint={promoHint}
                badge={inCombo ? "En combo" : null}
                lineTotal={lineTotal}
                canIncrease={canIncrease}
                onRemove={removeItem}
                onUpdateQuantity={updateQuantity}
              />
            );
          })}

          {pendingComboHints.map((hint) => (
            <ComboSuggestion
              key={hint.promotionId}
              promotion={hint.promotion}
              products={hint.missing}
              title={`Completá el combo ${hint.name}`}
              addAllLabel="Agregar todo el combo"
            />
          ))}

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
            {combosApplied ? (
              <>
                {combos.map((combo) => (
                  <div key={combo.promotionId} className="flex justify-between">
                    <span className="text-white/60">
                      Combo {combo.name}
                      {combo.sets > 1 ? ` ×${combo.sets}` : ""}
                    </span>
                    <span className="font-bold text-emerald-400">
                      − AR$ {formatPrice(combo.amount)}
                    </span>
                  </div>
                ))}
                {getDiscount() > combosTotal && (
                  <div className="flex justify-between">
                    <span className="text-white/60">Otras promos</span>
                    <span className="font-bold text-emerald-400">
                      − AR$ {formatPrice(getDiscount() - combosTotal)}
                    </span>
                  </div>
                )}
              </>
            ) : (
              getDiscount() > 0 && (
                <div className="flex justify-between">
                  <span className="text-white/60">Descuentos</span>
                  <span className="font-bold text-emerald-400">
                    − AR$ {formatPrice(getDiscount())}
                  </span>
                </div>
              )
            )}
            {effectiveBirthdayDiscount > 0 && (
              <div className="flex justify-between items-center text-sun">
                <span className="flex items-center gap-1.5 font-bold">
                  <Cake className="w-3.5 h-3.5" />
                  Beneficio Cumpleaños ({birthdayStatus?.discountType === "percentage" ? `${birthdayStatus.discountValue}% OFF` : `AR$ ${formatPrice(birthdayStatus?.discountValue ?? 0)}`})
                </span>
                <span className="font-bold tabular-nums">
                  − AR$ {formatPrice(effectiveBirthdayDiscount)}
                </span>
              </div>
            )}
            {effectiveCouponDiscount > 0 && appliedCoupon && (
              <div className="flex justify-between items-center text-emerald-400">
                <span className="flex items-center gap-1.5 font-bold">
                  <Tag className="w-3.5 h-3.5" />
                  Cupón ({appliedCoupon.code})
                </span>
                <span className="font-bold tabular-nums">
                  − AR$ {formatPrice(effectiveCouponDiscount)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="text-white/60">Envío</span>
              {deliveryCost === 0 ? (
                <span className="font-bold text-emerald-400">Gratis</span>
              ) : (
                <span className="font-bold tabular-nums">
                  AR$ {formatPrice(deliveryCost)}
                </span>
              )}
            </div>

            {freeThreshold > 0 && (
              <div className="rounded-2xl bg-black/40 border border-white/10 p-3 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-cream/70 flex items-center gap-1.5 font-medium">
                    <Truck className="w-3.5 h-3.5 text-cyan" />
                    {isFreeDelivery ? "¡Tenés envío gratis!" : "Envío gratis"}
                  </span>
                  <span className="font-bold text-cyan tabular-nums">
                    {isFreeDelivery ? "Alcanzado" : `Faltan AR$ ${formatPrice(freeDeliveryRemaining)}`}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-cyan transition-all duration-300 rounded-full"
                    style={{ width: `${Math.min(100, Math.round((subtotal / freeThreshold) * 100))}%` }}
                  />
                </div>
              </div>
            )}

            {isUnderMinAmount && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Monto mínimo de compra: <strong>AR$ {formatPrice(minOrderAmount)}</strong> (faltan AR$ {formatPrice(minOrderAmount - subtotal)}).
                </span>
              </div>
            )}

            {isOverMaxAmount && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Supera el monto máximo permitido de <strong>AR$ {formatPrice(maxOrderAmount)}</strong>.
                </span>
              </div>
            )}

            {isOverMaxItems && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Límite de <strong>{maxItemsPerOrder} productos</strong> excedido (tenés {totalItems}).
                </span>
              </div>
            )}
            <EstimatePreview
              isLoading={estimateLoading}
              estimate={estimate}
              error={estimateError}
            />
            <div className="rounded-2xl bg-black/40 border border-white/10 p-3 grid gap-2">
              <label
                htmlFor="deliveryAddress"
                className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase text-cream/70"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Dirección de entrega
              </label>
              {savedAddresses.length > 0 && (
                <select
                  aria-label="Direcciones guardadas"
                  value={selectedAddressId}
                  onChange={(e) => handleSavedSelect(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black px-3 py-2 text-xs text-cream"
                >
                  <option value="">Escribir otra dirección...</option>
                  {savedAddresses.map((addr) => (
                    <option key={addr.id} value={addr.id}>
                      {formatSavedAddress(addr)}
                      {addr.isMain ? " (Principal)" : ""}
                    </option>
                  ))}
                </select>
              )}
              <AddressSearchBox
                value={deliveryAddress}
                onChange={(v) => {
                  setDeliveryAddress(v);
                  setSelectedAddressId("");
                }}
                onSelect={handleSearchSelect}
              />
              <Suspense fallback={<div className="text-xs text-cream/50">Cargando mapa...</div>}>
                <DeliveryMapPicker
                  value={coords}
                  onChange={handleMapChange}
                  branches={branches}
                  height={240}
                  focusKey={focusKey}
                  showRoute
                  routeBranchId={estimate?.branchId ?? null}
                />
              </Suspense>
              <p className="text-xs text-cream/50">
                {coords ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    Ubicación marcada en el mapa
                    {resolving ? <span className="font-normal text-cream/50"> · buscando dirección...</span> : null}
                  </span>
                ) : (
                  "Mové el pin o buscá tu dirección para marcar la entrega."
                )}
              </p>
              <p className="text-xs text-cream/50">
                Se usará para asignar la sucursal más cercana.{" "}
                {savedAddresses.length === 0 && !user?.address && (
                  <Link
                    to="/perfil"
                    className="underline text-cream/80 hover:text-white"
                  >
                    Guardala en tu perfil
                  </Link>
                )}
                {selectedAddressId && (
                  <span className="text-emerald-400 font-semibold">
                    {" "}
                    · Usando tu dirección guardada
                  </span>
                )}
              </p>
            </div>

            {/* Bloque interactivo de Cupón de Descuento */}
            <div className="pt-2 border-t border-white/10">
              {!appliedCoupon ? (
                <div className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyCoupon();
                        }
                      }}
                      placeholder="CÓDIGO DE CUPÓN"
                      className="flex-1 min-w-0 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-mono uppercase text-cream placeholder:text-cream/30 focus:outline-none focus:border-brand"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!couponInput.trim() || isValidatingCoupon}
                      onClick={handleApplyCoupon}
                    >
                      {isValidatingCoupon ? "..." : "Aplicar"}
                    </Button>
                  </div>
                  {couponError && (
                    <p className="text-[11px] text-rose-400 flex items-center gap-1 animate-slide-in">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      {couponError}
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-xs text-emerald-300 animate-slide-in">
                    <span className="flex items-center gap-1.5 font-medium min-w-0">
                      <Tag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="font-mono font-bold">{appliedCoupon.code}</span>
                      <span className="text-emerald-400/80 truncate">
                        ({appliedCoupon.discountType === "percentage" ? `${appliedCoupon.discountValue}% OFF` : `AR$ ${formatPrice(appliedCoupon.discountValue)}`})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-white/50 hover:text-white p-0.5 rounded transition-colors ml-2"
                      aria-label="Quitar cupón"
                      title="Quitar cupón"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {effectiveCouponDiscount > 0 ? (
                    <p className="text-[11px] text-emerald-400/90 pl-1 font-semibold">
                      ¡Descuento aplicado! Ahorrás AR$ {formatPrice(effectiveCouponDiscount)} en este pedido.
                    </p>
                  ) : (
                    <p className="text-[11px] text-amber-300/90 pl-1">
                      Cupón válido, pero se alcanzó el tope máximo de descuento del local ({maxDiscountPercent}%).
                    </p>
                  )}
                </div>
              )}
            </div>


            {/* Bloque Colapsable de Nota para la Cocina (Minimalista) */}
            <div className="pt-1">
              {!showKitchenNote && !kitchenNote ? (
                <button
                  type="button"
                  onClick={() => setShowKitchenNote(true)}
                  className="text-xs text-cream/70 hover:text-white flex items-center gap-1.5 transition-colors group py-1"
                >
                  <Utensils className="w-3.5 h-3.5 text-brand group-hover:scale-110 transition-transform" />
                  <span>+ Agregar nota para la cocina (opcional)</span>
                </button>
              ) : (
                <div className="rounded-2xl bg-black/40 border border-white/10 p-3 grid gap-1.5 animate-slide-in">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-cream/80 flex items-center gap-1.5">
                      <Utensils className="w-3.5 h-3.5 text-brand" />
                      Nota para la cocina
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setKitchenNote("");
                        setShowKitchenNote(false);
                      }}
                      className="text-[11px] text-white/40 hover:text-rose-400 transition-colors"
                    >
                      Descartar
                    </button>
                  </div>
                  <textarea
                    value={kitchenNote}
                    onChange={(e) => setKitchenNote(e.target.value.slice(0, 200))}
                    placeholder="Ej: Bien cocida, sin orégano, cortar en 8 porciones..."
                    rows={2}
                    maxLength={200}
                    className="w-full bg-black/60 border border-white/15 rounded-xl p-2 text-xs text-cream placeholder:text-cream/30 focus:outline-none focus:border-brand resize-none"
                  />
                  <div className="text-[10px] text-cream/40 text-right">
                    {kitchenNote.length} / 200
                  </div>
                </div>
              )}
            </div>

            {totalDiscount > 0 && (
              <div className="flex justify-between items-center text-xs text-emerald-400 font-medium">
                <span>Ahorro total en este pedido:</span>
                <span className="font-bold tabular-nums">− AR$ {formatPrice(totalDiscount)}</span>
              </div>
            )}

            <div className="border-t-1.5 border-white/10 pt-3 flex justify-between items-center">
              <div>
                <span className="font-display font-bold text-lg block">Total</span>
                {totalDiscount > 0 && (
                  <span className="text-[11px] text-emerald-400 font-semibold block">
                    Con descuento aplicado
                  </span>
                )}
              </div>
              <div className="text-right">
                {totalDiscount > 0 && (
                  <span className="line-through text-white/40 text-sm block tabular-nums">
                    AR$ {formatPrice(subtotal + deliveryCost)}
                  </span>
                )}
                <span className={`font-body font-extrabold text-2xl tabular-nums ${totalDiscount > 0 ? "text-emerald-400" : ""}`}>
                  AR$ {formatPrice(finalTotal)}
                </span>
              </div>
            </div>
            <Button
              onClick={() => handleConfirm()}
              disabled={isOrderDisabled}
              variant="primary"
              size="md"
              className="w-full py-3"
            >
              {buttonText}
              {!isOrderDisabled && !isPending && (
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              )}
            </Button>
            {error && !closedBranchModal.isOpen && (
              <p role="alert" className="text-xs text-red-400 text-center">
                {getErrorMessage(error)}
              </p>
            )}
          </div>
        </aside>
      </div>

      {closedBranchModal.isOpen && (
        <Modal
          title="Sucursal no disponible"
          message="La sucursal asignada acaba de cerrar o entrar en horario de descanso."
          danger
          onClose={() => setClosedBranchModal({ isOpen: false, message: "" })}
          actions={[
            {
              label: "Ver horarios y sucursales",
              variant: "secondary",
              onClick: () => {
                setClosedBranchModal({ isOpen: false, message: "" });
                navigate("/nosotros");
              },
            },
            {
              label: "Entendido",
              variant: "primary",
              onClick: () => setClosedBranchModal({ isOpen: false, message: "" }),
            },
          ]}
        >
          <div className="space-y-3 text-xs text-cream/80 text-center">
            <p className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl text-amber-200">
              {closedBranchModal.message}
            </p>
            <p className="text-cream/60">
              Tu pedido <strong>no ha sido procesado ni cobrado</strong>. Podrás volver a intentar tu compra cuando la sucursal vuelva a estar operativa.
            </p>
          </div>
        </Modal>
      )}

      {reassignedModal.isOpen && (
        <Modal
          title="Cambio de sucursal"
          message="La sucursal prevista originalmente cerró o cambió de turno."
          onClose={() =>
            setReassignedModal({
              isOpen: false,
              newBranchId: "",
              newBranchName: "",
              message: "",
            })
          }
          actions={[
            {
              label: `Confirmar con ${reassignedModal.newBranchName}`,
              variant: "primary",
              onClick: () => {
                const targetBranchId = reassignedModal.newBranchId;
                setReassignedModal({
                  isOpen: false,
                  newBranchId: "",
                  newBranchName: "",
                  message: "",
                });
                handleConfirm(targetBranchId);
              },
            },
            {
              label: "Revisar carrito",
              variant: "secondary",
              onClick: () =>
                setReassignedModal({
                  isOpen: false,
                  newBranchId: "",
                  newBranchName: "",
                  message: "",
                }),
            },
          ]}
        >
          <div className="space-y-3 text-xs text-cream/80 text-center">
            <div className="bg-cyan-500/10 border border-cyan-500/30 p-3.5 rounded-2xl text-cyan-200 space-y-1.5">
              <p className="font-bold text-sm text-white">
                Este pedido será tomado por {reassignedModal.newBranchName}
              </p>
              <p className="text-cyan-200/80 leading-relaxed">
                {reassignedModal.message}
              </p>
            </div>
            <p className="text-cream/60">
              Para tu tranquilidad, el pedido <strong>no ha sido cobrado</strong> hasta que aceptes la nueva sucursal asignada.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default CartPage;
