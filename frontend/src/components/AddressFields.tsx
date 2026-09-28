import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Input } from "./ui/Input";
import FieldError from "./ui/FieldError";

interface AddressFieldsProps {
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  showApartmentAndInstructions?: boolean;
}

export default function AddressFields({
  register,
  errors,
  showApartmentAndInstructions = true,
}: AddressFieldsProps) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        <label className="grid gap-1.5 lg:col-span-2">
          <span className="text-xs font-bold tracking-widest opacity-60">
            Calle *
          </span>
          <Input
            type="text"
            placeholder="Ej. Av. Corrientes"
            {...register("street")}
            error={!!errors.street}
          />
          <FieldError message={errors.street?.message as string} />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            Número *
          </span>
          <Input
            type="text"
            placeholder="Ej. 1234"
            {...register("number")}
            error={!!errors.number}
          />
          <FieldError message={errors.number?.message as string} />
        </label>

        {showApartmentAndInstructions && (
          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              Depto/Piso
            </span>
            <Input
              type="text"
              placeholder="Ej. 4 B"
              {...register("apartment")}
              error={!!errors.apartment}
            />
            <FieldError message={errors.apartment?.message as string} />
          </label>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            Localidad/Ciudad *
          </span>
          <Input
            type="text"
            placeholder="Ej. CABA"
            {...register("city")}
            error={!!errors.city}
          />
          <FieldError message={errors.city?.message as string} />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            Código Postal *
          </span>
          <Input
            type="text"
            placeholder="Ej. C1043AAZ"
            {...register("postalCode")}
            error={!!errors.postalCode}
          />
          <FieldError message={errors.postalCode?.message as string} />
        </label>
      </div>

      {showApartmentAndInstructions && (
        <label className="grid gap-1.5">
          <span className="text-xs font-bold tracking-widest opacity-60">
            Aclaraciones (opcional)
          </span>
          <Input
            type="text"
            placeholder="Dejar en recepción..."
            {...register("instructions")}
            error={!!errors.instructions}
          />
          <FieldError message={errors.instructions?.message as string} />
        </label>
      )}
    </div>
  );
}
