import { ArrowRight } from "lucide-react";
import ActionButton from "../ui/ActionButton";

export default function AboutCta() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12 pb-16 text-center">
      <h2 className="font-display font-extrabold text-36 tracking-tight">
        ¿Listo para pedir?
      </h2>
      <div className="mt-6 flex justify-center">
        <ActionButton
          to="/catalogo"
          variant="brand"
          size="lg"
          className="shadow-lg"
        >
          Ver el menú
          <ArrowRight className="w-5 h-5" />
        </ActionButton>
      </div>
    </section>
  );
}
