import { Check, Save } from "lucide-react";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { Input } from "../ui/Input";
import { InputTextarea } from "../ui/InputTextarea";
import type { ProfileFormData } from "../../schemas/perfil.schemas";

interface PerfilInfoFormProps {
  register: UseFormRegister<ProfileFormData>;
  errors: FieldErrors<ProfileFormData>;
  isSubmitting: boolean;
  saved: boolean;
  onSubmit: (event: React.FormEvent) => void;
}

export default function PerfilInfoForm({
  register,
  errors,
  isSubmitting,
  saved,
  onSubmit,
}: PerfilInfoFormProps) {
  return (
    <Card padding="p-6">
      <h2 className="text-xl font-bold text-white font-display mb-6">
        Información personal
      </h2>
      <form onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Nombre *"
            id="first_name"
            type="text"
            autoComplete="given-name"
            {...register("first_name")}
            error={errors.first_name?.message}
          />
          <Input
            label="Apellido *"
            id="last_name"
            type="text"
            autoComplete="family-name"
            {...register("last_name")}
            error={errors.last_name?.message}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Input
            label="Teléfono *"
            id="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            placeholder="1123456789"
            {...register("phone")}
            error={errors.phone?.message}
          />
          <Input
            label="Fecha de Nacimiento *"
            id="birth_date"
            type="date"
            autoComplete="bday"
            {...register("birth_date")}
            error={errors.birth_date?.message}
          />
        </div>

        <InputTextarea
          label="Biografía"
          placeholder="Cuéntanos sobre ti"
          {...register("bio")}
          error={errors.bio?.message as string}
        />

        <Button type="submit" disabled={isSubmitting} variant="primary">
          {saved ? (
            <Check className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Save className="w-5 h-5" aria-hidden="true" />
          )}
          {saved ? "Guardado" : "Guardar cambios"}
        </Button>
      </form>
    </Card>
  );
}
