import {
  ArrowLeft,
  BarChart3,
  Boxes,
  LogIn,
  Package,
  Settings,
} from "lucide-react";
import Brand from "../../components/Brand";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { InputPassword } from "../../components/ui/InputPassword";
import SectionHeader from "../../components/ui/SectionHeader";
import { useSignInForm } from "../../hooks/useSignInForm";

const HIGHLIGHTS = [
  { icon: Package, label: "Pedidos y estados" },
  { icon: Boxes, label: "Stock por sucursal" },
  { icon: BarChart3, label: "Reportes y métricas" },
  { icon: Settings, label: "Parámetros del sistema" },
];

/**
 * Portal de ingreso de administración (/admin/login), separado del login de
 * cliente: pantalla completa sin Header/Footer de tienda y con identidad
 * propia de "Panel Central".
 */
export default function AdminSignInPage() {
  const { register, errors, isSubmitting, serverError, onSubmit } =
    useSignInForm("admin");

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Panel de marca (desktop) */}
      <aside className="relative hidden items-center overflow-hidden border-r border-cream/13 bg-brand-deep px-12 py-24 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fffbea 1px, transparent 1px), linear-gradient(to bottom, #fffbea 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-brand/25 blur-3xl"
        />

        {/* Fuera del flujo: el contenido queda centrado igual que la tarjeta. */}
        <div className="absolute left-12 top-10">
          <Brand to="/" />
        </div>

        <div className="relative max-w-md space-y-6">
          <h1 className="font-display text-48 font-extrabold leading-90 tracking-minus03 text-cream xl:text-56">
            Panel{" "}
            <br />
            Central
          </h1>

          <p className="max-w-sm text-cream/60">
            Pedidos, stock, reportes y configuración del sistema en un solo
            lugar.
          </p>

          <ul className="grid gap-3">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-3 text-sm text-cream/70"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cream/13 bg-cream/6">
                  <Icon className="h-4 w-4 text-brand" aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Formulario */}
      <main className="relative flex min-h-screen flex-col items-center justify-center px-4 pt-24 pb-10 sm:px-8 lg:py-24">
        {/* Fondo mobile: identidad de Panel Central (grilla + glow). */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden bg-brand-deep lg:hidden"
        >
          <div
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #fffbea 1px, transparent 1px), linear-gradient(to bottom, #fffbea 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
          <div className="absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        </div>

        {/* Brand mobile: arriba a la izquierda. */}
        <div className="absolute left-5 top-8 lg:hidden">
          <Brand to="/" />
        </div>

        <div className="relative w-full max-w-md">
          <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.25em] text-cream/45">
            Panel central
          </p>

          <SectionHeader
            title="Ingresar al panel"
            subtitle="Usá tus credenciales de administrador."
          />

          <form
            className="mt-8 grid gap-4"
            onSubmit={onSubmit}
            noValidate
          >
            {serverError && (
              <div
                role="alert"
                aria-live="assertive"
                className="flex w-full items-center justify-center rounded-full border-1.5 border-brand bg-ink-light/80 px-4 py-3 text-xs font-bold uppercase tracking-wider text-cream"
              >
                {serverError}
              </div>
            )}

            <Input
              label="Email *"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={errors.email?.message}
            />

            <InputPassword
              label="Contraseña *"
              placeholder="••••••••"
              autoComplete="current-password"
              {...register("password")}
              error={errors.password?.message as string}
            />

            <Button
              type="submit"
              variant="primary"
              className="mt-2 w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Ingresando…" : "Ingresar al panel"}
              <LogIn className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </div>

        {/* Centrado en mobile; en desktop sale del flujo para no desplazar el centrado. */}
        <div className="relative mt-6 flex items-center justify-center lg:absolute lg:bottom-10 lg:left-8 lg:right-8 lg:mt-0">
          <Button
            to="/"
            variant="link"
            className="inline-flex min-h-11 items-center gap-1.5 px-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver a la tienda
          </Button>
        </div>
      </main>
    </div>
  );
}
