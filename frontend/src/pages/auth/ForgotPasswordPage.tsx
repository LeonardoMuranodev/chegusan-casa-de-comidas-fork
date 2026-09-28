import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import FieldError from "../../components/ui/FieldError";
import { Input } from "../../components/ui/Input";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { ApiError, getErrorMessage } from "../../services/api";
import * as authService from "../../services/auth";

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
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: "Ingresar", to: "/login" },
          { label: "Recuperar contraseña" },
        ]}
      />
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title="Recuperar contraseña"
            subtitle="Te enviamos un enlace de recuperación."
          />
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
            <div role="alert" className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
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
              Email *
            </span>
            <Input
              type="email"
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={!!errors.email}
              disabled={isLoading}
            />
            <FieldError message={errors.email?.message} />
          </label>

          <Button
            type="submit"
            variant="primary"
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? "Enviando..." : "Enviar Correo"}{" "}
            <Send className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>
      </div>
    </div>
  );
}



