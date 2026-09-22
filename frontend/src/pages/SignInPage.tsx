import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LogIn } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Input } from "../components/ui/Input";
import * as authService from "../services/auth";
import { ApiError, getErrorMessage } from "../services/api";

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
      navigate("/");
    } catch (err: any) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 mt-12">
      <div className="bg-cream/8 backdrop-blur-xl text-cream rounded-28 border-1.5 border-ink-light overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 flex justify-between items-center border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            Ingresar
          </span>
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              EMAIL *
            </span>
            <Input type="email"
              placeholder="juan@ejemplo.com"
              {...register("email")}
               error={!!errors.email}
            />
            {errors.email && (
              <span className="text-12 text-brand font-bold">
                {errors.email.message as string}
              </span>
            )}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              CONTRASEÑA *
            </span>
            <Input type="password"
              placeholder="Tu contraseña"
              {...register("password")}
               error={!!errors.password}
            />
            {errors.password && (
              <span className="text-12 text-brand font-bold">
                {errors.password.message as string}
              </span>
            )}
          </label>
          <div className="flex justify-end">
            <Link to="/recuperar-contrasenia" className="text-xs font-bold text-cream/70 hover:text-brand transition cursor-pointer">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>

          <button
            type="submit"
            className="bg-brand text-white rounded-full py-3 mt-2 font-bold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
          >
            Ingresar <LogIn className="w-4 h-4" />
          </button>

          <div className="text-center text-xs font-bold mt-2">
            ¿No tenés cuenta?{" "}
            <Link to="/signup" className="underline hover:text-sun cursor-pointer">
              Creá una acá
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
