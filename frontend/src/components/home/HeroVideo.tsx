import { ArrowRight } from "lucide-react";
import Button from "../ui/Button";

export default function HeroVideo() {
  return (
    <section className="relative overflow-hidden w-full min-h-180 flex items-center -mt-18">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        poster="https://images.unsplash.com/photo-1554306297-0c86e837d24b?auto=format&fit=crop&w=1100&q=80"
        className="absolute inset-0 w-full h-full object-cover motion-reduce:hidden"
      >
        <source
          src="https://cdn.pixabay.com/video/2024/02/06/199545-910530517_large.mp4"
          type="video/mp4"
        />
      </video>
      <img
        src="https://images.unsplash.com/photo-1554306297-0c86e837d24b?auto=format&fit=crop&w=1100&q=80"
        alt=""
        aria-hidden="true"
        loading="eager"
        className="absolute inset-0 w-full h-full object-cover hidden motion-reduce:block"
      />
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"></div>
      <div className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-transparent"></div>
      <div className="absolute inset-0 bg-linear-to-t from-black/50 via-transparent to-transparent"></div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 py-12 lg:py-16 w-full">
        <div className="max-w-2xl">
          <h1 className="font-display font-extrabold text-48 sm:text-56 lg:text-64 leading-90 tracking-minus03 text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
            Sabor
            <br />
            <span className="bg-brand text-white px-3 rounded-2xl inline-block">
              callejero
            </span>
            <br /> que abraza
          </h1>
          <p className="mt-4 text-17 leading-7 text-white/85 max-w-540 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
            Hamburguesas smash jugosas, papas doradas y salsas caseras que
            invitan a compartir. Chegusan es barrio y fuego lento — pedí para
            retirar o te lo llevamos calentito.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button
              to="/catalogo"
              variant="primary"
              size="lg"
              className="shadow-lg"
            >
              Pedir ahora
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Button>
            <Button to="/nosotros" variant="secondary" size="lg">
              Sobre nosotros
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
