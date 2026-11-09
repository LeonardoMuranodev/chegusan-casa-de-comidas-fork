import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useForm, type FieldPath } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import SectionHeader from "../components/ui/SectionHeader";
import AddressMapField from "../components/map/AddressMapField";
import { useAuth } from "../context/AuthContext";
import { getApiError, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";
import {
  registerSchema,
  type RegisterFormData,
} from "../schemas/signUp.schemas";

export default function SignUpPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login: authenticateUser } = useAuth();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    mode: "onTouched",
  });

  const onSubmit = async (data: RegisterFormData) => {
    setServerError(null);
    try {
      const responseData = await authService.register(data);
      authenticateUser(responseData);
      navigate("/");
    } catch (err) {
      const apiError = getApiError(err);
      if (apiError) {
        if (apiError.code === "VALIDATION_ERROR" && apiError.issues) {
          apiError.issues.forEach((issue) => {
            const fieldMap: Record<string, FieldPath<RegisterFormData>> = {
              first_name: "name",
              last_name: "lastName",
            };
            const targetField =
              fieldMap[issue.field] ?? (issue.field as FieldPath<RegisterFormData>);
            setError(targetField, { type: "server", message: issue.message });
          });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else if (apiError.code === "EMAIL_ALREADY_EXISTS") {
          setError("email", { type: "server", message: apiError.message });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else {
          setServerError(apiError.message);
        }
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  const handleNameInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-Z\s]/g, "");
    setValue("name", val, { shouldValidate: true });
  };

  const handleLastNameInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-Z\s]/g, "");
    setValue("lastName", val, { shouldValidate: true });
  };

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setValue("phone", val, { shouldValidate: true });
  };

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader title="Registrarse" subtitle="Creá tu cuenta." />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div
              role="alert"
              className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full"
            >
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <Input
              label="Nombre *"
              type="text"
              autoComplete="given-name"
              placeholder="Juan"
              {...register("name")}
              onChange={handleNameInput}
              error={errors.name?.message}
            />

            <Input
              label="Apellido *"
              type="text"
              autoComplete="family-name"
              placeholder="Pérez"
              {...register("lastName")}
              onChange={handleLastNameInput}
              error={errors.lastName?.message}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <Input
              label="Nro de teléfono *"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="1145678900"
              {...register("phone")}
              onChange={handlePhoneInput}
              error={errors.phone?.message}
            />

            <Input
              label="Email *"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={errors.email?.message}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <InputPassword
              label="Contraseña *"
              placeholder="••••••••"
              autoComplete="new-password"
              {...register("password")}
              error={errors.password?.message as string}
            />

            <InputPassword
              label="Confirmar contraseña *"
              placeholder="••••••••"
              autoComplete="new-password"
              {...register("confirmPassword")}
              error={errors.confirmPassword?.message as string}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
            <Input
              label="Calle *"
              type="text"
              placeholder="Av. Corrientes"
              {...register("street")}
              error={errors.street?.message}
            />

            <Input
              label="Número *"
              type="text"
              placeholder="1234"
              {...register("number")}
              error={errors.number?.message}
            />

            <Input
              label="Depto/Piso"
              type="text"
              placeholder="4 B"
              {...register("apartment")}
              error={errors.apartment?.message}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <Input
              label="Localidad/Ciudad *"
              type="text"
              placeholder="CABA"
              {...register("city")}
              error={errors.city?.message}
            />

            <Input
              label="Código Postal *"
              type="text"
              placeholder="C1043AAZ"
              {...register("postalCode")}
              error={errors.postalCode?.message}
            />
          </div>

          <Input
            label="Aclaraciones de entrega (opcional)"
            type="text"
            placeholder="Dejar en recepción..."
            {...register("instructions")}
            error={errors.instructions?.message}
          />

          <AddressMapField setValue={setValue} watch={watch} height={240} />

          <div className="grid grid-cols-1 gap-4 items-start">
            <Input
              label="Fecha de nacimiento *"
              type="date"
              autoComplete="bday"
              {...register("birth_date")}
              error={errors.birth_date?.message}
            />
          </div>

          <Button type="submit" variant="primary">
            Crear cuenta <UserPlus className="w-4 h-4" aria-hidden="true" />
          </Button>

          <div className="text-center text-xs font-bold mt-2">
            ¿Ya tienes una cuenta?{" "}
            <Button to="/login" variant="link">
              Ingresa acá
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
