import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { Input } from "../ui/Input";
import { InputTextarea } from "../ui/InputTextarea";
import type { ClaimFormData } from "../../schemas/reclamo.schemas";

interface ClaimDetailFieldsProps {
  register: UseFormRegister<ClaimFormData>;
  errors: FieldErrors<ClaimFormData>;
  stepLabel: string;
}

export default function ClaimDetailFields({
  register,
  errors,
  stepLabel,
}: ClaimDetailFieldsProps) {
  return (
    <div className="grid gap-4">
      <h2 className="text-xs font-bold tracking-widest text-white/70">
        {stepLabel}
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <Input
            label="Asunto / Título breve *"
            type="text"
            placeholder="Ej. Pedido #1234 llegó con 45 minutos de demora"
            {...register("subject")}
            error={errors.subject?.message}
          />
        </div>
        <Input
          label="Nº Pedido (si aplica)"
          type="text"
          placeholder="Ej. #0452"
          {...register("orderNumber")}
          error={errors.orderNumber?.message}
        />
      </div>

      <InputTextarea
        label="Descripción detallada *"
        placeholder="Contanos con el mayor detalle posible qué sucedió..."
        {...register("description")}
        error={errors.description?.message as string}
      />
    </div>
  );
}
