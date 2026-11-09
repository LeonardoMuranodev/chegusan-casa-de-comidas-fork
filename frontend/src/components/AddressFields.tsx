import type {
  FieldErrors,
  FieldValues,
  Path,
  UseFormRegister,
} from "react-hook-form";
import { Input } from "./ui/Input";

type AddressField =
  | "street"
  | "number"
  | "city"
  | "postalCode"
  | "apartment"
  | "instructions";

interface AddressFieldsProps<T extends FieldValues> {
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  showApartmentAndInstructions?: boolean;
}

export default function AddressFields<T extends FieldValues>({
  register,
  errors,
  showApartmentAndInstructions = true,
}: AddressFieldsProps<T>) {
  // Los nombres son estables; el cast sólo los adapta al formulario concreto.
  const field = (name: AddressField) => name as Path<T>;
  const errorMessage = (name: AddressField): string | undefined => {
    const error = errors[field(name)];
    return typeof error?.message === "string" ? error.message : undefined;
  };
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        <div className="lg:col-span-2">
          <Input
            label="Calle *"
            type="text"
            placeholder="Ej. Av. Corrientes"
            {...register(field("street"))}
            error={errorMessage("street")}
          />
        </div>

        <Input
          label="Número *"
          type="text"
          placeholder="Ej. 1234"
          {...register(field("number"))}
          error={errorMessage("number")}
        />

        {showApartmentAndInstructions && (
          <Input
            label="Depto/Piso"
            type="text"
            placeholder="Ej. 4 B"
            {...register(field("apartment"))}
            error={errorMessage("apartment")}
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
        <Input
          label="Localidad/Ciudad *"
          type="text"
          placeholder="Ej. CABA"
          {...register(field("city"))}
          error={errorMessage("city")}
        />

        <Input
          label="Código Postal *"
          type="text"
          placeholder="Ej. C1043AAZ"
          {...register(field("postalCode"))}
          error={errorMessage("postalCode")}
        />
      </div>

      {showApartmentAndInstructions && (
        <Input
          label="Aclaraciones (opcional)"
          type="text"
          placeholder="Dejar en recepción..."
          {...register(field("instructions"))}
          error={errorMessage("instructions")}
        />
      )}
    </div>
  );
}
