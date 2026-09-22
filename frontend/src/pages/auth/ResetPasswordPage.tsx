import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Input } from "../../components/ui/Input";
import * as authService from "../../services/auth";
import { ApiError, getErrorMessage } from "../../services/api";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const resetSchema = z.object({
  password: passwordSchema,
  confirmPassword: z.string().min(1, "Requerido"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
});

type ResetFormData = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, loading, navigate]);

  useEffect(() => {
    if (!token) {
      setServerError("El enlace de recuperación es inválido o falta el token.");
    }
  }, [token]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    mode: "onTouched",
  });

  const onSubmit = async (data: ResetFormData) => {
    if (!token) return;
    setServerError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const response = await authService.resetPassword({ token, password: data.password });
      setSuccessMsg(response.message || "Contraseña actualizada correctamente.");
      setTimeout(() => navigate("/login"), 3000);
    } catch (err: any) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 mt-12">
      <div className="bg-cream/8 backdrop-blur-xl text-cream rounded-28 border-1.5 border-ink-light overflow-hidden relative">
        <div className="bg-ink text-white px-6 py-5 flex justify-between items-center border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            Nueva Contraseña
          </span>
          <Link
            to="/login"
            className="flex items-center gap-1.5 text-xs font-bold text-cream/70 hover:text-brand transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Volver al Login
          </Link>
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <p className="text-sm text-cream/70 leading-relaxed mb-2">
            Crea una nueva contraseña para tu cuenta.
          </p>

          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full text-center">
              {serverError}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border-1.5 border-emerald-500/30 text-emerald-400 flex flex-col items-center justify-center text-xs tracking-wider px-4 py-4 rounded-3xl font-bold uppercase w-full gap-2 text-center">
              <CheckCircle2 className="w-8 h-8" />
              {successMsg}
              <span className="text-[10px] opacity-70">Redirigiendo al login...</span>
            </div>
          )}

          {!successMsg && (
            <>
              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  NUEVA CONTRASEÑA *
                </span>
                <Input
                  type="password"
                  placeholder="Tu nueva contraseña"
                  {...register("password")}
                  error={!!errors.password}
                  disabled={isLoading || !token}
                />
                {errors.password && (
                  <span className="text-12 text-brand font-bold">
                    {errors.password.message as string}
                  </span>
                )}
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  CONFIRMAR CONTRASEÑA *
                </span>
                <Input
                  type="password"
                  placeholder="Repetí la contraseña"
                  {...register("confirmPassword")}
                  error={!!errors.confirmPassword}
                  disabled={isLoading || !token}
                />
                {errors.confirmPassword && (
                  <span className="text-12 text-brand font-bold">
                    {errors.confirmPassword.message as string}
                  </span>
                )}
              </label>

              <button
                type="submit"
                disabled={isLoading || !token}
                className="bg-brand text-white rounded-full py-3 mt-2 font-bold flex items-center justify-center gap-2 hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? "Guardando..." : "Restablecer Contraseña"} <Lock className="w-4 h-4" />
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
