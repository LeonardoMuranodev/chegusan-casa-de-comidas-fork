import { ArrowRight } from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";
import Logo from "../../assets/logo-solid-small.svg?react";

export default function AboutHero() {
  return (
    <section className="relative overflow-hidden w-full -mt-18 pt-[calc(72px+3rem)] pb-12 lg:pb-16">
      <div
        className="absolute inset-0 bg-linear-to-b from-brand/12 via-transparent to-transparent"
        aria-hidden="true"
      />
      <Logo
        aria-hidden="true"
        className="absolute -right-10 top-16 w-64 h-64 sm:w-96 sm:h-96 object-contain opacity-10 rotate-12 pointer-events-none select-none"
      />
      <div className="relative max-w-7xl mx-auto px-4 w-full">
        <div className="max-w-2xl">
          <Badge variant="sun">
            Casa de comidas — desde 2019
          </Badge>
          <h1 className="mt-4 font-display font-extrabold text-36 md:text-56 lg:text-64 leading-90 tracking-minus03 text-cream">
            Cocina,
            <br />
            <span className="bg-brand text-white px-3 rounded-2xl inline-block">
              pero mejor.
            </span>
          </h1>
          <p className="mt-4 text-17 leading-7 text-white/70 max-w-540">
            Con carne vacuna 100% argentina, pan siempre fresco, y las mejores
            papas estilo rústico de toda CABA. En{" "}
            <span className="text-brand font-extrabold">che Gusán!</span>{" "}
            creemos que un buen sánguche no necesita ser complicado para ser
            bueno.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button to="/catalogo" variant="primary" size="lg">
              Pedir ahora
              <ArrowRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
