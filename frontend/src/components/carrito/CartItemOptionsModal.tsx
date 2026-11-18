import { useEffect, useMemo, useState } from "react";
import Modal from "../ui/Modal";
import ProductOptionsSelector from "../producto/ProductOptionsSelector";
import { useProduct } from "../../services/products";
import { formatCurrency } from "../../utils/format";
import type { Product, ProductOption } from "../../types/product";

interface CartItemOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product;
  initialOptions: ProductOption[];
  onSave: (newOptions: ProductOption[]) => void;
}

export default function CartItemOptionsModal({
  isOpen,
  onClose,
  product,
  initialOptions,
  onSave,
}: CartItemOptionsModalProps) {
  // Obtenemos el producto completo si sus opciones no vinieron precargadas en el carrito
  const { data: fullProduct, isLoading } = useProduct(
    isOpen && (!product.options || product.options.length === 0)
      ? product.id
      : undefined,
  );

  const productWithOptions = fullProduct ?? product;
  const allOptions = useMemo(
    () => productWithOptions.options ?? [],
    [productWithOptions.options],
  );

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    initialOptions.map((o) => o.id),
  );

  // Sincronizar selectedIds al abrir el modal o cambiar initialOptions
  useEffect(() => {
    if (isOpen) {
      setSelectedIds(initialOptions.map((o) => o.id));
    }
  }, [isOpen, initialOptions]);

  const availableOptions = useMemo(
    () => allOptions.filter((o) => o.isAvailable),
    [allOptions],
  );

  const sizes = useMemo(
    () => availableOptions.filter((o) => o.type === "size"),
    [availableOptions],
  );
  const flavors = useMemo(
    () => availableOptions.filter((o) => o.type === "flavor"),
    [availableOptions],
  );

  // Si solo hay un tamaño o sabor obligatorio y no está marcado, lo preseleccionamos
  useEffect(() => {
    if (!isOpen) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      if (sizes.length === 1 && !next.includes(sizes[0].id)) {
        next.push(sizes[0].id);
      }
      if (flavors.length === 1 && !next.includes(flavors[0].id)) {
        next.push(flavors[0].id);
      }
      return next;
    });
  }, [isOpen, sizes, flavors]);

  const selectedOptions = useMemo(
    () => availableOptions.filter((o) => selectedIds.includes(o.id)),
    [availableOptions, selectedIds],
  );

  const missingSize =
    sizes.length > 0 && !selectedOptions.some((o) => o.type === "size");
  const missingFlavor =
    flavors.length > 0 && !selectedOptions.some((o) => o.type === "flavor");
  const needsSelection = missingSize || missingFlavor;

  const basePrice = product.price ?? 0;
  const optionsDelta = selectedOptions.reduce(
    (sum, o) => sum + Number(o.priceDelta),
    0,
  );
  const unitPrice = basePrice + optionsDelta;

  if (!isOpen) return null;

  return (
    <Modal
      title={`Personalizar ${product.name}`}
      message="Elegí los ingredientes adicionales, exclusiones o variantes para esta línea."
      maxWidth="lg"
      onClose={onClose}
      actions={[
        {
          label: "Cancelar",
          variant: "secondary",
          onClick: onClose,
        },
        {
          label: `Guardar cambios · ${formatCurrency(unitPrice)}`,
          variant: "primary",
          disabled: needsSelection || isLoading,
          onClick: () => {
            onSave(selectedOptions);
            onClose();
          },
        },
      ]}
    >
      <div className="mt-4 space-y-4">
        {isLoading ? (
          <div className="py-6 text-center text-sm text-white/60">
            Cargando opciones disponibles...
          </div>
        ) : availableOptions.length > 0 ? (
          <ProductOptionsSelector
            options={allOptions}
            selectedIds={selectedIds}
            onChange={setSelectedIds}
          />
        ) : (
          <p className="py-3 text-sm text-white/60">
            Este producto no cuenta con personalizaciones adicionales.
          </p>
        )}

        {needsSelection && !isLoading && (
          <p className="text-xs text-brand font-semibold">
            Elegí{missingSize ? " un tamaño" : ""}
            {missingSize && missingFlavor ? " y" : ""}
            {missingFlavor ? " un sabor" : ""} para continuar.
          </p>
        )}
      </div>
    </Modal>
  );
}
