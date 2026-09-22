import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Send, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useEffect } from "react";
import { Input } from "../../components/ui/Input";
import * as authService from "../../services/auth";
import { ApiError, getErrorMessage } from "../../services/api";

const forgotSchema = z.object({
  email: z
    .string()
    .email({ message: "Email inválido, utiliza el formato correcto." }),
});

type ForgotFormData = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, loading, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
    mode: "onTouched",
  });

  const onSubmit = async (data: ForgotFormData) => {
    setServerError(null);
    setSuccessMsg(null);
    setIsLoading(true);
    try {
      const response = await authService.forgotPassword(data.email);
      setSuccessMsg(response.message || "Correo enviado exitosamente.");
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
            Recuperar Contraseña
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
            Ingresá el correo electrónico asociado a tu cuenta. Te enviaremos un
            enlace para que puedas asignar una nueva contraseña de forma segura.
          </p>

          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border-1.5 border-emerald-500/30 text-emerald-400 flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {successMsg}
            </div>
          )}

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              EMAIL *
            </span>
            <Input
              type="email"
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={!!errors.email}
              disabled={isLoading}
            />
            {errors.email && (
              <span className="text-12 text-brand font-bold">
                {errors.email.message as string}
              </span>
            )}
          </label>

          <button
            type="submit"
            disabled={isLoading}
            className="bg-brand text-white rounded-full py-3 mt-2 font-bold flex items-center justify-center gap-2 hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? "Enviando..." : "Enviar Correo"} <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
