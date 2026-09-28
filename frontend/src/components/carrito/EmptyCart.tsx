import { ShoppingCart } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import SectionHeader from "../ui/SectionHeader";

export default function EmptyCart() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full space-y-6">
      <SectionHeader
        level="h1"
        title="Tu carrito"
        subtitle="Revisá tu pedido antes de confirmarlo."
      />
      <Card className="border-dashed p-10 text-center">
      <ShoppingCart
        className="w-12 h-12 mx-auto opacity-20"
        aria-hidden="true"
      />
      <div className="font-display font-bold text-xl mt-2">
        Tu carrito está vacío
      </div>
      <Button to="/catalogo" variant="primary" size="sm" className="mt-3 px-6">
        Ir al menú
      </Button>
    </Card>
    </div>
  );
}
