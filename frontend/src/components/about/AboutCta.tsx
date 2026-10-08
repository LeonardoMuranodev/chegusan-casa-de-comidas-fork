import { ArrowRight } from "lucide-react";
import Button from "../ui/Button";

export default function AboutCta() {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-8 text-center">
      <h2 className="font-display font-extrabold text-36 tracking-tight">
        ¿Listo para pedir?
      </h2>
      <div className="mt-6 flex justify-center">
        <Button
          to="/catalogo"
          variant="primary"
          size="lg"
          className="shadow-lg"
        >
          Ver el menú
          <ArrowRight className="w-5 h-5" aria-hidden="true" />
        </Button>
      </div>
    </section>
  );
}
