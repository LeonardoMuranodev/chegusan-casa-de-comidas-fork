import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Input } from "./ui/Input";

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
        <div className="lg:col-span-2">
          <Input
            label="Calle *"
            type="text"
            placeholder="Ej. Av. Corrientes"
            {...register("street")}
            error={errors.street?.message as string}
          />
        </div>

        <Input
          label="Número *"
          type="text"
          placeholder="Ej. 1234"
          {...register("number")}
          error={errors.number?.message as string}
        />

        {showApartmentAndInstructions && (
          <Input
            label="Depto/Piso"
            type="text"
            placeholder="Ej. 4 B"
            {...register("apartment")}
            error={errors.apartment?.message as string}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <Input
          label="Localidad/Ciudad *"
          type="text"
          placeholder="Ej. CABA"
          {...register("city")}
          error={errors.city?.message as string}
        />

        <Input
          label="Código Postal *"
          type="text"
          placeholder="Ej. C1043AAZ"
          {...register("postalCode")}
          error={errors.postalCode?.message as string}
        />
      </div>

      {showApartmentAndInstructions && (
        <Input
          label="Aclaraciones (opcional)"
          type="text"
          placeholder="Dejar en recepción..."
          {...register("instructions")}
          error={errors.instructions?.message as string}
        />
      )}
    </div>
  );
}
