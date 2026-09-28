import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import Button from "../components/ui/Button";
import FieldError from "../components/ui/FieldError";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { ApiError, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";

const passwordSchema = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const registerSchema = z
  .object({
    name: z
      .string()
      .min(3, { message: "Mínimo 3 letras" })
      .regex(/^[a-zA-Z\s]*$/, { message: "Solo letras permitidas" }),
    lastName: z
      .string()
      .min(3, { message: "Mínimo 3 letras" })
      .regex(/^[a-zA-Z\s]*$/, { message: "Solo letras permitidas" }),
    phone: z
      .string()
      .min(6, { message: "Teléfono no válido" })
      .regex(/^[0-9]+$/, { message: "Solo números" }),
    email: z
      .string()
      .email({ message: "Email inválido, utiliza el formato correcto." }),
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Requerido"),
    street: z
      .string({ required_error: "La calle es obligatoria" })
      .trim()
      .min(3, { message: "Mínimo 3 caracteres" })
      .max(150, { message: "Máximo 150 caracteres" }),
    number: z
      .string({ required_error: "El número es obligatorio" })
      .trim()
      .min(1, { message: "Requerido" })
      .max(20, { message: "Máximo 20 caracteres" }),
    city: z
      .string({ required_error: "La ciudad/localidad es obligatoria" })
      .trim()
      .min(2, { message: "Mínimo 2 caracteres" })
      .max(100, { message: "Máximo 100 caracteres" }),
    postalCode: z
      .string({ required_error: "El código postal es obligatorio" })
      .trim()
      .min(3, { message: "Requerido" })
      .max(20, { message: "Máximo 20 caracteres" }),
    apartment: z.string().trim().max(50, "Máximo 50 caracteres").optional(),
    instructions: z.string().trim().max(255, "Máximo 255 caracteres").optional(),
    birth_date: z
      .string({ required_error: "La fecha de nacimiento es obligatoria" })
      .min(1, { message: "La fecha de nacimiento es obligatoria" })
      .refine(
        (val) => {
          if (!val) return false;
          const date = new Date(val);
          return !isNaN(date.getTime()) && date < new Date();
        },
        { message: "Ingresa una fecha de nacimiento válida" },
      )
      .refine(
        (val) => {
          if (!val) return false;
          const d = new Date(val);
          const today = new Date();
          let age = today.getFullYear() - d.getFullYear();
          const m = today.getMonth() - d.getMonth();
          if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
            age--;
          }
          return age >= 18;
        },
        { message: "Debes ser mayor de 18 años" },
      ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function SignUpPage() {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login: authenticateUser } = useAuth();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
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
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: any) => {
            const fieldMap: any = { first_name: "name", last_name: "lastName" };
            const targetField = fieldMap[issue.field] || issue.field;
            setError(targetField, { type: "server", message: issue.message });
          });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else if (err.code === "EMAIL_ALREADY_EXISTS") {
          setError("email", { type: "server", message: err.message });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else {
          setServerError(err.message);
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
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Nombre *
              </span>
              <Input
                type="text"
                autoComplete="given-name"
                placeholder="Juan"
                {...register("name")}
                onChange={handleNameInput}
                error={!!errors.name}
              />
              <FieldError message={errors.name?.message} />
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Apellido *
              </span>
              <Input
                type="text"
                autoComplete="family-name"
                placeholder="Pérez"
                {...register("lastName")}
                onChange={handleLastNameInput}
                error={!!errors.lastName}
              />
              <FieldError message={errors.lastName?.message} />
            </label>
          </div>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              Nro de teléfono *
            </span>
            <Input
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="1145678900"
              {...register("phone")}
              onChange={handlePhoneInput}
              error={!!errors.phone}
            />
            <FieldError message={errors.phone?.message} />
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              Email *
            </span>
            <Input
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="juan@ejemplo.com"
              {...register("email")}
              error={!!errors.email}
            />
            <FieldError message={errors.email?.message} />
          </label>

          <InputPassword
            label="Contraseña *"
            placeholder="••••••••"
            autoComplete="new-password"
            {...register("password")}
            error={errors.password?.message as string}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            <label className="grid gap-1.5 lg:col-span-2">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Calle *
              </span>
              <Input
                type="text"
                placeholder="Av. Corrientes"
                {...register("street")}
                error={!!errors.street}
              />
              <FieldError message={errors.street?.message} />
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Número *
              </span>
              <Input
                type="text"
                placeholder="1234"
                {...register("number")}
                error={!!errors.number}
              />
              <FieldError message={errors.number?.message} />
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Depto/Piso
              </span>
              <Input
                type="text"
                placeholder="4 B"
                {...register("apartment")}
                error={!!errors.apartment}
              />
              <FieldError message={errors.apartment?.message} />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Localidad/Ciudad *
              </span>
              <Input
                type="text"
                placeholder="CABA"
                {...register("city")}
                error={!!errors.city}
              />
              <FieldError message={errors.city?.message} />
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Código Postal *
              </span>
              <Input
                type="text"
                placeholder="C1043AAZ"
                {...register("postalCode")}
                error={!!errors.postalCode}
              />
              <FieldError message={errors.postalCode?.message} />
            </label>
          </div>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              Aclaraciones de entrega (opcional)
            </span>
            <Input
              type="text"
              placeholder="Dejar en recepción..."
              {...register("instructions")}
              error={!!errors.instructions}
            />
            <FieldError message={errors.instructions?.message} />
          </label>

          <div className="grid grid-cols-1 gap-4 items-start">

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Fecha de nacimiento *
              </span>
              <Input
                type="date"
                autoComplete="bday"
                {...register("birth_date")}
                error={!!errors.birth_date}
              />
              <FieldError message={errors.birth_date?.message} />
            </label>
          </div>

          <InputPassword
            label="Confirmar contraseña *"
            placeholder="••••••••"
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={errors.confirmPassword?.message as string}
          />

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



