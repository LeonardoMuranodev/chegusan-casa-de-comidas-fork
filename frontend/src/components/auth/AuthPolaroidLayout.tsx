import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import Brand from "../Brand";
import Button from "../ui/Button";

interface AuthPolaroidLayoutProps {
  /** Etiqueta chica arriba del título del formulario. */
  kicker: string;
  title: string;
  description: string;
  /** Titular grande del panel crema. */
  headline: ReactNode;
  /** Bajada del panel crema. */
  panelText: string;
  /** Formulario ancho (dos columnas) para el registro. */
  wide?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Layout de autenticación de cliente a pantalla completa: collage de polaroids
 * sobre panel crema (40%) + formulario oscuro (60%). Por debajo de 1024px el
 * panel crema no se muestra; queda solo el formulario con la marca y el link
 * para volver a la tienda.
 */
export default function AuthPolaroidLayout({
  kicker,
  title,
  description,
  headline,
  panelText,
  wide = false,
  children,
  footer,
}: AuthPolaroidLayoutProps) {
  return (
    <div className="min-h-screen w-full bg-surface lg:grid lg:grid-cols-[2fr_3fr]">
      <aside className="hidden bg-cream p-6 text-ink sm:p-10 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:justify-between lg:self-start lg:p-10 xl:p-12">
        <Brand
          className="flex w-fit items-center gap-2.5 text-ink"
          logoClassName="h-9 w-9 object-contain [filter:brightness(0)]"
        />

        <div
          className="relative my-8 h-[240px] lg:my-0 lg:h-[340px] xl:h-[400px]"
          aria-hidden="true"
        >
          <figure className="absolute left-0 top-6 z-0 w-[46%] -rotate-6 rounded-sm bg-white p-2 shadow-xl sm:p-2.5">
            <span className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-1 bg-brand/85" />
            <img
              src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=500&q=80"
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
            <figcaption className="mt-2 truncate font-mono text-[9px] uppercase tracking-[0.12em] text-ink/45">
              Pizzas
            </figcaption>
          </figure>

          <figure className="absolute right-0 top-0 z-20 w-[42%] rotate-6 rounded-sm bg-white p-2 shadow-2xl sm:p-2.5">
            <span className="absolute -top-2 left-1/2 h-4 w-12 -translate-x-1/2 rotate-2 bg-brand/85" />
            <img
              src="https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=500&q=80"
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
            <figcaption className="mt-2 truncate font-mono text-[9px] uppercase tracking-[0.12em] text-ink/45">
              Hamburguesas
            </figcaption>
          </figure>

          <figure className="absolute bottom-0 left-[30%] z-10 w-[50%] rotate-2 rounded-sm bg-white p-2 shadow-xl sm:p-2.5">
            <span className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 bg-brand/85" />
            <img
              src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=80"
              alt=""
              loading="lazy"
              className="aspect-square w-full object-cover"
            />
            <figcaption className="mt-2 truncate font-mono text-[9px] uppercase tracking-[0.12em] text-ink/45">
              Lomitos
            </figcaption>
          </figure>
        </div>

        <div>
          <p className="max-w-md font-display text-3xl font-extrabold leading-[0.95] tracking-tight xl:text-4xl">
            {headline}
          </p>
          <p className="mt-3 max-w-xs text-[15px] text-ink/55">{panelText}</p>
        </div>
      </aside>

      <section className="flex min-h-screen items-center px-5 py-8 sm:px-10 lg:px-8 lg:py-4 xl:px-14">
        <div
          className={`mx-auto w-full ${wide ? "max-w-4xl" : "max-w-md"}`}
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <Brand
              className="flex items-center gap-2 text-cream lg:hidden"
              logoClassName="h-8 w-8 object-contain"
            />
            <Button
              to="/"
              variant="link"
              className="min-h-9 px-0 text-cream/60 no-underline hover:text-cream"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Volver al inicio
            </Button>
          </div>

          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-brand">
            {kicker}
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-cream">
            {title}
          </h1>
          <p className="mt-2 text-sm text-cream/50">{description}</p>

          <div className="mt-5">{children}</div>

          {footer && (
            <div className="mt-3 border-t border-cream/10 pt-4">{footer}</div>
          )}
        </div>
      </section>
    </div>
  );
}
