import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import Button from "../components/ui/Button";
import FieldError from "../components/ui/FieldError";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const loginSchema = z.object({
  email: z
    .string()
    .email({ message: "Email inválido, utiliza el formato correcto." }),
  password: passwordSchema,
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function SignInPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login: authenticateUser } = useAuth();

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
      authenticateUser(responseData);
      navigate(responseData.rol === "administrador" ? "/admin" : "/", {
        replace: true,
      });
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
            <div role="alert" className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              Email *
            </span>
            <Input
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={!!errors.email}
            />
            <FieldError message={errors.email?.message} />
          </label>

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
              className="min-h-[44px] px-2"
            >
              ¿Olvidaste tu contraseña?
            </Button>
          </div>

          <Button type="submit" variant="primary">
            Ingresar <LogIn className="w-4 h-4" aria-hidden="true" />
          </Button>

          <div className="text-center text-xs font-bold mt-2">
            ¿No tenés cuenta?{" "}
            <Button to="/signup" variant="link" className="min-h-[44px] px-2">
              Creá una acá
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}




