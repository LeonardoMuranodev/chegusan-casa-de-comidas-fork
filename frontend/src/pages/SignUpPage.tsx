import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useForm, type FieldPath } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import AuthPolaroidLayout from "../components/auth/AuthPolaroidLayout";
import Button from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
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
    formState: { errors, isSubmitting },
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
    <AuthPolaroidLayout
      wide
      kicker="Crear cuenta"
      title="Creá tu cuenta"
      description="Completá tus datos y empezá a pedir."
      headline={
        <>
          Sumate
          <br />a la mesa.
        </>
      }
      panelText="Tu cuenta guarda direcciones, favoritos e historial de pedidos."
      footer={
        <p className="text-center text-[13px] font-bold text-cream/45">
          ¿Ya tenés una cuenta?{" "}
          <Button to="/login" variant="link" className="min-h-11 px-1">
            Ingresá acá
          </Button>
        </p>
      }
    >
      <form
        className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-x-6"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
      >
        {serverError && (
          <div
            role="alert"
            className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full lg:col-span-2"
          >
            {serverError}
          </div>
        )}

        <div className="grid gap-4">
          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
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

          <div className="grid grid-cols-1 items-start gap-4">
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

          <div className="grid grid-cols-1 items-start gap-4">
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

          <Input
            label="Fecha de nacimiento *"
            type="date"
            autoComplete="bday"
            {...register("birth_date")}
            error={errors.birth_date?.message}
          />
        </div>

        <div className="grid gap-4">
          <Input
            label="Calle *"
            type="text"
            placeholder="Av. Corrientes"
            {...register("street")}
            error={errors.street?.message}
          />

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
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

          <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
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

          <AddressMapField
            setValue={setValue}
            watch={watch}
            height={190}
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={isSubmitting}
          className="mt-1 w-full lg:col-span-2"
        >
          {isSubmitting ? (
            "Creando cuenta…"
          ) : (
            <>
              Crear cuenta <UserPlus className="w-4 h-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>
    </AuthPolaroidLayout>
  );
}
