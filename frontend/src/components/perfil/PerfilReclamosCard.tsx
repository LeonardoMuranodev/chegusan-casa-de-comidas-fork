import { MessageSquareWarning } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";

export default function PerfilReclamosCard() {
  return (
    <Card
      padding="p-6"
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
    >
      <div>
        <h3 className="text-xl font-bold text-white">Reclamos y Sugerencias</h3>
        <p className="text-[13px] text-cream/60">
          Contanos si tuviste algún problema con un pedido o atención.
        </p>
      </div>
      <Button to="/reclamos" variant="secondary">
        <MessageSquareWarning className="w-4 h-4" aria-hidden="true" /> Hacer un
        reclamo
      </Button>
    </Card>
  );
}
