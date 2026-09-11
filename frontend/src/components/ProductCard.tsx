import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowRight } from "lucide-react";
import type { Product } from "../types/product";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import Pill from "./ui/Pill";
import ActionButton from "./ui/ActionButton";
import { formatPrice } from "../utils/format";

function ProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    addItem(product);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  const theme =
    product.category?.name === "Combos" ? "45 100% 50%" : "0 85% 55%";
  const badge = product.category?.name ?? "Disponible";

  return (
    <article
      className="group w-full h-full"
      style={{ ["--theme-color" as string]: theme }}
    >
      <div className="relative block w-full h-85 rounded-3xl overflow-hidden border-1.5 border-ink transition-all duration-500 ease-in-out">
        {product.imageUrl ? (
          <>
            <div
              className="absolute inset-0 bg-cover bg-center transition-transform duration-500 ease-in-out group-hover:scale-110"
              style={{ backgroundImage: `url('${product.imageUrl}')` }}
            />
            <div className="absolute inset-0 bg-black/15" />
          </>
        ) : (
          <div className="absolute inset-0 bg-linear-to-br from-brand/40 to-zinc-900" />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to top, hsl(var(--theme-color) / 0.95), hsl(var(--theme-color) / 0.70) 22%, transparent 40%)`,
          }}
        />
        <div className="absolute inset-x-0 bottom-0 h-[52%] bg-linear-to-t from-black/55 via-black/25 to-transparent pointer-events-none" />
        <div className="relative flex flex-col justify-end h-full p-5 text-white">
          <Pill
            size="sm"
            className="w-fit bg-white text-ink border-ink/15 shadow-sm"
          >
            {badge}
          </Pill>
          <h3
            className="text-22 font-extrabold tracking-tight mt-2 drop-shadow wrap-break-word leading-110"
            style={{ fontFamily: "Syne, sans-serif" }}
          >
            {product.name}
          </h3>
          {product.description && (
            <p className="text-sm text-white font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)] wrap-break-word line-clamp-2 mt-1">
              {product.description}
            </p>
          )}
          <Pill className="mt-2 w-fit bg-black/35 backdrop-blur-sm border-white/15 text-white shadow-sm text-sm font-body px-2.5 py-1">
            ${formatPrice(product.price)}
          </Pill>
          <div className="mt-4 flex items-center gap-2">
            <ActionButton
              onClick={handleAdd}
              disabled={added}
              variant="ghost"
              size="md"
              className="flex-1 bg-[hsl(var(--theme-color)/0.18)] border-[hsl(var(--theme-color)/0.28)] backdrop-blur-md hover:bg-[hsl(var(--theme-color)/0.32)] text-white justify-between"
            >
              <span className="text-sm font-bold">
                {added ? "Agregado ✓" : "Agregar"}
              </span>
              {!added && <Plus className="h-4 w-4" />}
            </ActionButton>
            <ActionButton
              to={`/producto/${product.id}`}
              variant="secondary"
              size="sm"
              className="bg-white/90 px-3.5 hover:bg-white border-0"
            >
              Ver
              <ArrowRight className="h-3.5 w-3.5" />
            </ActionButton>
          </div>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
