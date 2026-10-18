import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { ApiError, api, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";
import { loginSchema, type LoginFormData } from "../schemas/signIn.schemas";

interface SignInPageProps {
  /** Portal de ingreso: cliente (/login) o administración (/admin/login). */
  scope?: "customer" | "admin";
}

export default function SignInPage({ scope = "customer" }: SignInPageProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login: authenticateUser, logout } = useAuth();
  const isAdminPortal = scope === "admin";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
  });

  const onSubmit = async (data: LoginFormData) => {
    setServerError(null);
    try {
      const responseData = await authService.login({
        email: data.email,
        password: data.password,
      });

      const isAdmin = responseData.rol === "administrador";

      // Cada portal solo acepta su propio rol. El backend ya creó la sesión
      // (cookies httpOnly), por eso la limpiamos antes de rechazar.
      if (isAdmin !== isAdminPortal) {
        try {
          await api.post("/auth/logout");
        } catch {
          // Si falla, igual limpiamos el estado local.
        }
        logout();
        setServerError("Credenciales inválidas");
        return;
      }

      authenticateUser(responseData);
      navigate(isAdmin ? "/admin" : "/", { replace: true });
    } catch (err: any) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader title="Ingresar" subtitle="Accedé a tu cuenta." />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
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
          {!isAdminPortal && (
            <div className="flex justify-end">
              <Button
                to="/recuperar-contrasenia"
                variant="link"
                className="min-h-11 px-2"
              >
                ¿Olvidaste tu contraseña?
              </Button>
            </div>
          )}

          <Button type="submit" variant="primary">
            Ingresar <LogIn className="w-4 h-4" aria-hidden="true" />
          </Button>

          {!isAdminPortal && (
            <div className="text-center text-xs font-bold mt-2">
              ¿No tenés cuenta?{" "}
              <Button to="/signup" variant="link" className="min-h-11 px-2">
                Creá una acá
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
