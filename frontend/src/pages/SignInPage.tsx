import { LogIn } from "lucide-react";
import AuthPolaroidLayout from "../components/auth/AuthPolaroidLayout";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import { useSignInForm } from "../hooks/useSignInForm";

/**
 * Portal de ingreso de cliente (/login). La administración tiene su propio
 * portal en /admin/login (AdminSignInPage).
 */
export default function SignInPage() {
  const { register, errors, isSubmitting, serverError, onSubmit } =
    useSignInForm("customer");

  return (
    <AuthPolaroidLayout
      kicker="Ingresar"
      title="Hola de nuevo"
      description="Ingresá con el email que usás para pedir."
      headline={
        <>
          Volvé a pedir
          <br />
          lo de siempre.
        </>
      }
      panelText="Tus favoritos, direcciones e historial, listos cuando entrás."
      footer={
        <p className="text-center text-[13px] font-bold text-cream/45">
          ¿No tenés cuenta?{" "}
          <Button to="/signup" variant="link" className="min-h-11 px-1">
            Creá una acá
          </Button>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={onSubmit} noValidate>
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
            className="min-h-11 px-1"
          >
            ¿Olvidaste tu contraseña?
          </Button>
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          className="w-full"
        >
          {isSubmitting ? (
            "Ingresando…"
          ) : (
            <>
              Ingresar <LogIn className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>
    </AuthPolaroidLayout>
  );
}
