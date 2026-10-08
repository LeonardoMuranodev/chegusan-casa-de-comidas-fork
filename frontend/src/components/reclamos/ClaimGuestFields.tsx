import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Input } from "../ui/Input";
import type { ClaimFormData } from "../../schemas/reclamo.schemas";

interface ClaimGuestFieldsProps {
  register: UseFormRegister<ClaimFormData>;
  errors: FieldErrors<ClaimFormData>;
}

export default function ClaimGuestFields({
  register,
  errors,
}: ClaimGuestFieldsProps) {
  return (
    <div className="grid gap-3 p-4 rounded-2xl bg-white/5 border border-cream/10">
      <h2 className="text-xs font-bold tracking-widest text-white/70">
        2. Tus datos de contacto
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          label="Nombre completo *"
          type="text"
          autoComplete="name"
          placeholder="Ej. Juan Pérez"
          {...register("guestName")}
          error={errors.guestName?.message}
        />
        <Input
          label="Email de contacto *"
          type="email"
          autoComplete="email"
          spellCheck={false}
          placeholder="juan@ejemplo.com"
          {...register("guestEmail")}
          error={errors.guestEmail?.message}
        />
      </div>
      <Input
        label="Teléfono (opcional)"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="1145678900"
        {...register("guestPhone")}
        error={errors.guestPhone?.message}
      />
    </div>
  );
}
