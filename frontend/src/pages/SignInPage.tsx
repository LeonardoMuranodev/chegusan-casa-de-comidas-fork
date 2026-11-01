import { LogIn } from "lucide-react";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import SectionHeader from "../components/ui/SectionHeader";
import { useSignInForm } from "../hooks/useSignInForm";

/**
 * Portal de ingreso de cliente (/login). La administración tiene su propio
 * portal en /admin/login (AdminSignInPage).
 */
export default function SignInPage() {
  const { register, errors, isSubmitting, serverError, onSubmit } =
    useSignInForm("customer");

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader title="Ingresar" subtitle="Accedé a tu cuenta." />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={onSubmit}
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full"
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

          <div className="flex justify-end">
            <Button
              to="/recuperar-contrasenia"
              variant="link"
              className="min-h-11 px-2"
            >
              ¿Olvidaste tu contraseña?
            </Button>
          </div>

          <Button type="submit" variant="primary" disabled={isSubmitting}>
            Ingresar <LogIn className="w-4 h-4" aria-hidden="true" />
          </Button>

          <div className="text-center text-xs font-bold mt-2">
            ¿No tenés cuenta?{" "}
            <Button to="/signup" variant="link" className="min-h-11 px-2">
              Creá una acá
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
