import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import type { Product } from "../../types/product";
import { formatCurrency } from "../../utils/format";

export default function RelatedProductCard({ product }: { product: Product }) {
  return (
    <Link
      to={`/producto/${product.id}`}
      className="group bg-cream/8 backdrop-blur-xl text-cream rounded-3xl border-1.5 border-ink p-3 overflow-hidden hover:border-white/15 transition-colors flex gap-3"
    >
      {product.imageUrl ? (
        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 shrink-0">
          <img
            src={product.imageUrl}
            alt={product.name}
            width={80}
            height={80}
            className="w-full h-full object-cover transition duration-500 motion-reduce:transition-none group-hover:scale-[1.04] motion-reduce:transform-none"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="w-20 h-20 rounded-2xl bg-zinc-900 grid place-items-center text-white/40 font-display font-bold shrink-0">
          CG
        </div>
      )}
      <div className="min-w-0 flex flex-col justify-center">
        <div
          className="font-display font-bold leading-tight line-clamp-1"
          title={product.name}
        >
          {product.name}
        </div>
        <div className="text-xs text-white/60 font-semibold">
          {formatCurrency(product.price)}
        </div>
        <span
          aria-hidden="true"
          className="mt-1.5 w-fit rounded-full font-bold text-center inline-flex items-center justify-center gap-2 bg-white text-ink border-1.5 border-white px-4 py-2 text-xs group-hover:bg-zinc-200 transition-colors"
        >
          Ver <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
