import { Check, KeyRound } from "lucide-react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { InputPassword } from "../ui/InputPassword";
import type { PasswordFormData } from "../../schemas/perfil.schemas";

interface PerfilPasswordFormProps {
  register: UseFormRegister<PasswordFormData>;
  errors: FieldErrors<PasswordFormData>;
  isSubmitting: boolean;
  saved: boolean;
  onSubmit: (event: React.FormEvent) => void;
}

export default function PerfilPasswordForm({
  register,
  errors,
  isSubmitting,
  saved,
  onSubmit,
}: PerfilPasswordFormProps) {
  return (
    <Card padding="p-6">
      <h2 className="text-xl font-bold text-white mb-4 font-display">
        Cambiar contraseña
      </h2>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4">
        <InputPassword
          label="Contraseña actual"
          autoComplete="current-password"
          {...register("currentPassword")}
          error={errors.currentPassword?.message as string}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          <InputPassword
            label="Nueva contraseña"
            autoComplete="new-password"
            {...register("newPassword")}
            error={errors.newPassword?.message as string}
          />
          <InputPassword
            label="Confirmar contraseña"
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={errors.confirmPassword?.message as string}
          />
        </div>
        <Button type="submit" disabled={isSubmitting} variant="primary">
          {saved ? (
            <Check className="w-4 h-4" aria-hidden="true" />
          ) : (
            <KeyRound className="w-4 h-4" aria-hidden="true" />
          )}
          {saved ? "Actualizada" : "Actualizar contraseña"}
        </Button>
      </form>
    </Card>
  );
}
