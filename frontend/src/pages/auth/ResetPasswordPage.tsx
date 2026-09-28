import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import { InputPassword } from "../../components/ui/InputPassword";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { ApiError, getErrorMessage } from "../../services/api";
import * as authService from "../../services/auth";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const resetSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Requerido"),
  })
  .refine((data) => data.password === data.confirmPassword, {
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
      const response = await authService.resetPassword({
        token,
        password: data.password,
      });
      setSuccessMsg(
        response.message || "Contraseña actualizada correctamente.",
      );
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
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: "Ingresar", to: "/login" },
          { label: "Nueva contraseña" },
        ]}
      />
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title="Nueva contraseña"
            subtitle="Elegí una contraseña segura."
          />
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
            <div role="alert" className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full text-center">
              {serverError}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-500/10 border-1.5 border-emerald-500/30 text-emerald-400 flex flex-col items-center justify-center text-xs tracking-wider px-4 py-4 rounded-3xl font-bold uppercase w-full gap-2 text-center">
              <CheckCircle2 className="w-8 h-8" />
              {successMsg}
              <span className="text-[10px] opacity-70">
                Redirigiendo al login...
              </span>
            </div>
          )}

          {!successMsg && (
            <>
              <InputPassword
                label="Nueva contraseña *"
                placeholder="••••••••"
                {...register("password")}
                error={errors.password?.message as string}
                disabled={isLoading || !token}
              />

              <InputPassword
                label="Confirmar contraseña *"
                placeholder="••••••••"
                {...register("confirmPassword")}
                error={errors.confirmPassword?.message as string}
                disabled={isLoading || !token}
              />

              <Button
                type="submit"
                variant="primary"
                disabled={isLoading || !token}
                className="w-full"
              >
                {isLoading ? "Guardando..." : "Restablecer Contraseña"}{" "}
                <Lock className="w-4 h-4" />
              </Button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}



