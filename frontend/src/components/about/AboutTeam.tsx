import Badge from "../ui/Badge";
import Logo from "../../assets/logo-solid-small.svg?react";

export default function AboutTeam() {
  return (
    <section id="equipo" className="border-t-1.5 border-cream/13 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 py-8 text-center">
        <Logo className="w-16 h-16 object-contain mx-auto" />
        <h2 className="mt-4 font-display font-extrabold text-28 sm:text-36 tracking-tight">
          Hecho por gente de barrio.
        </h2>
        <p className="font-display font-extrabold text-white/70 mt-1">
          Un equipo chico que ama la cocina.
        </p>
        <p className="max-w-760 mx-auto mt-4 text-sm font-medium text-white/70 leading-6">
          Nuestro inicio humilde como kiosco nos enseñó que lo importante es la
          atención personalizada y un buen sánguche. No vendemos humo, ofrecemos
          el verdadero sabor argentino.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Badge variant="primary">
            100% barrio
          </Badge>
          <Badge variant="secondary">
            Fuego lento desde 2019
          </Badge>
        </div>
      </div>
    </section>
  );
}
