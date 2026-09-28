import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useForm } from "react-hook-form";
import Breadcrumb from "../components/ui/Breadcrumb";
import Button from "../components/ui/Button";
import SectionHeader from "../components/ui/SectionHeader";
import ClaimDetailFields from "../components/reclamos/ClaimDetailFields";
import ClaimGuestFields from "../components/reclamos/ClaimGuestFields";
import ClaimSuccessCard from "../components/reclamos/ClaimSuccessCard";
import ClaimTypePicker from "../components/reclamos/ClaimTypePicker";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import * as claimsService from "../services/claims";
import { claimSchema, type ClaimFormData } from "../schemas/reclamo.schemas";

export default function ReclamoFormPage() {
  const { user, isAuthenticated } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ClaimFormData>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      type: "PEDIDO_DEMORADO",
      guestName: user
        ? `${user.first_name} ${user.last_name || ""}`.trim()
        : "",
      guestEmail: user ? user.email : "",
      guestPhone: user ? user.phone : "",
    },
    mode: "onTouched",
  });

  const selectedType = watch("type");

  const onSubmit = async (data: ClaimFormData) => {
    setServerError(null);

    // Si no está autenticado, validar que complete nombre y email
    if (!isAuthenticated) {
      if (!data.guestName || data.guestName.trim().length < 2) {
        setError("guestName", {
          type: "manual",
          message: "Ingresa tu nombre completo.",
        });
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!data.guestEmail || !emailRegex.test(data.guestEmail)) {
        setError("guestEmail", {
          type: "manual",
          message: "Ingresa un correo electrónico válido.",
        });
        return;
      }
    }

    try {
      await claimsService.createClaim({
        type: data.type,
        subject: data.subject,
        description: data.description,
        orderNumber: data.orderNumber ? data.orderNumber.trim() : null,
        guestName: !isAuthenticated ? data.guestName?.trim() : null,
        guestEmail: !isAuthenticated ? data.guestEmail?.trim() : null,
        guestPhone: !isAuthenticated ? data.guestPhone?.trim() : null,
      });

      setSubmitted(true);
      reset();
    } catch (err: any) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  if (submitted) {
    return <ClaimSuccessCard onReset={() => setSubmitted(false)} />;
  }

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <Breadcrumb
        items={[
          isAuthenticated
            ? { label: "Perfil", to: "/perfil" }
            : { label: "Inicio", to: "/" },
          { label: "Reclamos" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl text-cream rounded-3xl border border-cream/10 overflow-hidden shadow-2xl">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            level="h1"
            title="Libro de Quejas y Sugerencias"
            subtitle="Tu opinión nos ayuda a brindarte la mejor experiencia gastronómica."
          />
        </div>

        <form
          className="p-6 sm:p-8 grid gap-6"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-xl font-bold uppercase"
            >
              {serverError}
            </div>
          )}

          <ClaimTypePicker
            value={selectedType}
            onChange={(id) => setValue("type", id, { shouldValidate: true })}
            error={errors.type?.message}
          />

          {!isAuthenticated && (
            <ClaimGuestFields register={register} errors={errors} />
          )}

          <ClaimDetailFields
            register={register}
            errors={errors}
            stepLabel={
              isAuthenticated
                ? "2. Detalle del reclamo"
                : "3. Detalle del reclamo"
            }
          />

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              aria-live="polite"
            >
              {isSubmitting ? (
                <>Enviando reclamo...</>
              ) : (
                <>
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Enviar reclamo
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
