import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams } from "react-router-dom";

import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import FieldError from "../../components/ui/FieldError";
import { Input } from "../../components/ui/Input";
import { InputPassword } from "../../components/ui/InputPassword";
import { InputSelect } from "../../components/ui/InputSelect";
import { InputTextarea } from "../../components/ui/InputTextarea";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import AddressFields from "../../components/AddressFields";
import AddressManager from "../../components/AddressManager";
import { ApiError, getErrorMessage } from "../../services/api";
import {
  useCreateUser,
  useRoles,
  useUpdateUser,
  useUser,
} from "../../services/admin";

const passwordValidation = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const commonUserSchema = {
  first_name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(3, { message: "El nombre debe tener al menos 3 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, {
      message: "Solo letras y espacios permitidos",
    }),
  last_name: z
    .string({ required_error: "El apellido es obligatorio" })
    .trim()
    .min(2, { message: "El apellido debe tener al menos 2 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, {
      message: "Solo letras y espacios permitidos",
    }),
  phone: z
    .string({ required_error: "El teléfono es obligatorio" })
    .trim()
    .min(6, { message: "El teléfono debe tener al menos 6 números" })
    .regex(/^[0-9]+$/, { message: "Solo números permitidos" }),
  email: z
    .string({ required_error: "El email es obligatorio" })
    .trim()
    .email({ message: "Email inválido, por ejemplo usuario@correo.com" }),
  roleId: z
    .string({ required_error: "Seleccioná un rol" })
    .uuid({ message: "Seleccioná un rol válido" }),
  isActive: z.boolean(),
  street: z
    .string()
    .trim()
    .min(3, "Mínimo 3 caracteres")
    .max(150, "Máximo 150 caracteres"),
  number: z
    .string()
    .trim()
    .min(1, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  city: z
    .string()
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres"),
  postalCode: z
    .string()
    .trim()
    .min(3, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  apartment: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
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
  bio: z.string().trim().optional().nullable(),
  avatar_url: z
    .string()
    .trim()
    .url("Debe ser una URL válida (ej. https://ejemplo.com/foto.jpg)")
    .optional()
    .or(z.literal(""))
    .nullable(),
};

const createSchema = z.object({
  ...commonUserSchema,
  password: passwordValidation,
});

const editSchema = z.object({
  ...commonUserSchema,
  password: z
    .string()
    .optional()
    .refine(
      (val) =>
        !val ||
        (val.length >= 5 &&
          /[a-z]/.test(val) &&
          /[A-Z]/.test(val) &&
          /[0-9]/.test(val)),
      { message: "Mínimo 5 caracteres, 1 mayúscula, 1 minúscula y 1 número" },
    ),
});

type CreateFormData = z.infer<typeof createSchema>;
type EditFormData = z.infer<typeof editSchema>;

export default function AdminUsuarioFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showAddressManager, setShowAddressManager] = useState(false);

  const { data: existingUser, isLoading: loadingUser } = useUser(id || "");
  const { data: roles } = useRoles();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    watch,
    formState: { errors },
  } = useForm<CreateFormData | EditFormData>({
    resolver: zodResolver(isEditing ? editSchema : createSchema),
    mode: "onTouched",
    defaultValues: {
      isActive: true,
      street: "",
      number: "",
      city: "",
      postalCode: "",
      apartment: "",
      instructions: "",
    },
  });

  useEffect(() => {
    if (isEditing && existingUser) {
      reset({
        first_name: existingUser.first_name,
        last_name: existingUser.last_name,
        phone: existingUser.phone,
        email: existingUser.email,
        password: "",
        roleId: existingUser.roleId,
        isActive: existingUser.isActive,
        street: existingUser.street || "",
        number: existingUser.number || "",
        city: existingUser.city || "",
        postalCode: existingUser.postalCode || "",
        apartment: existingUser.apartment || "",
        instructions: existingUser.instructions || "",
        birth_date: existingUser.birth_date || "",
        bio: existingUser.bio || "",
        avatar_url: existingUser.avatar_url || "",
      });
    }
  }, [isEditing, existingUser, reset]);

  const onSubmit = async (data: CreateFormData | EditFormData) => {
    setServerError(null);

    try {
      if (isEditing && id) {
        const payload: Record<string, unknown> = { id, ...data };
        if (!data.password) delete payload.password;
        
        // Si el admin está usando el gestor de direcciones, no enviamos los campos
        // rápidos para no sobreescribir los cambios que ya se guardaron en tiempo real.
        if (showAddressManager) {
          delete payload.street;
          delete payload.number;
          delete payload.city;
          delete payload.postalCode;
          delete payload.apartment;
          delete payload.instructions;
        }

        await updateUser.mutateAsync(
          payload as Parameters<typeof updateUser.mutateAsync>[0],
        );
      } else {
        await createUser.mutateAsync(
          data as Parameters<typeof createUser.mutateAsync>[0],
        );
      }
      navigate("/admin/usuarios");
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.code === "VALIDATION_ERROR" && err.issues) {
          err.issues.forEach((issue: any) => {
            const fieldMap: Record<string, string> = {
              first_name: "first_name",
              last_name: "last_name",
              phone: "phone",
              email: "email",
              password: "password",
              roleId: "roleId",
              street: "street",
              number: "number",
              city: "city",
              postalCode: "postalCode",
              apartment: "apartment",
              instructions: "instructions",
              birth_date: "birth_date",
              bio: "bio",
              avatar_url: "avatar_url",
            };
            const targetField = fieldMap[issue.field] || issue.field;
            setError(targetField as any, {
              type: "server",
              message: issue.message,
            });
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

  const handleNameInput =
    (field: "first_name" | "last_name") =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = e.target.value.replace(/[^a-zA-ZáéíóúñÁÉÍÓÚÑ\s]/g, "");
      setValue(field, val, { shouldValidate: true });
    };

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setValue("phone", val, { shouldValidate: true });
  };

  if (isEditing && loadingUser) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="animate-pulse motion-reduce:animate-none space-y-4">
          <div className="h-8 bg-cream/10 rounded-xl w-48" />
          <div className="h-64 bg-cream/5 rounded-20" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Usuarios", to: "/admin/usuarios" },
          { label: isEditing ? "Editar usuario" : "Nuevo usuario" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title={isEditing ? "Editar usuario" : "Nuevo usuario"}
            subtitle="Completá los datos del usuario."
          />
        </div>

        <form
          className="p-6 grid gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          {serverError && (
            <div role="alert" className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Nombre *
              </span>
              <Input
                type="text"
                autoComplete="given-name"
                placeholder="Juan"
                {...register("first_name")}
                onChange={handleNameInput("first_name")}
                error={!!errors.first_name}
              />
              <FieldError message={errors.first_name?.message} />
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Apellido *
              </span>
              <Input
                type="text"
                autoComplete="family-name"
                placeholder="Pérez"
                {...register("last_name")}
                onChange={handleNameInput("last_name")}
                error={!!errors.last_name}
              />
              <FieldError message={errors.last_name?.message} />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Teléfono *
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
              <span className="text-xs font-bold tracking-widest text-white/70">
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
              label={`Contraseña ${isEditing ? "(dejar vacío para no cambiar)" : "*"}`}
              placeholder="••••••••"
              autoComplete="new-password"
              {...register("password")}
              error={errors.password?.message as string}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <InputSelect
              label="Rol"
              required
              value={watch("roleId") ?? ""}
              onChange={(value) => setValue("roleId", value, { shouldValidate: true })}
              options={
                roles?.map((role) => ({ value: role.id, label: role.name })) || []
              }
              placeholder="Seleccionar rol"
              size="md"
              error={errors.roleId?.message as string}
            />
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Fecha de nacimiento *
              </span>
              <Input
                type="date"
                autoComplete="bday"
                max={new Date().toISOString().split("T")[0]}
                {...register("birth_date")}
                error={!!errors.birth_date}
              />
              <FieldError message={errors.birth_date?.message} />
            </label>
          </div>

          <div className="pt-4 border-t border-white/10 mt-2">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-widest opacity-80">
                Dirección Principal
              </h4>
              {isEditing && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-cream/70 uppercase">Ver todas</span>
                  <InputToggle
                    checked={showAddressManager}
                    onChange={() => setShowAddressManager(!showAddressManager)}
                    label="Mostrar gestor de direcciones"
                  />
                </div>
              )}
            </div>
            
            {showAddressManager && id ? (
              <div className="bg-ink-light/50 p-4 rounded-xl border border-white/5 mb-4">
                <AddressManager userId={id} />
              </div>
            ) : (
              <AddressFields register={register} errors={errors} showApartmentAndInstructions={true} />
            )}
          </div>

          <div className="pt-4 border-t border-white/10 mt-2">
            <h4 className="text-sm font-bold text-white mb-4 uppercase tracking-widest opacity-80">
              Otros Datos
            </h4>
          </div>

          <InputTextarea
            label="Biografía"
            placeholder="Descripción del usuario..."
            {...register("bio")}
            error={errors.bio?.message as string}
          />

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest text-white/70">
              URL del avatar
            </span>
            <Input
              type="url"
              autoComplete="url"
              inputMode="url"
              placeholder="https://ejemplo.com/avatar.jpg"
              {...register("avatar_url")}
              error={!!errors.avatar_url}
            />
            <FieldError message={errors.avatar_url?.message} />
          </label>

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-activo"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Activo
            </label>
            <InputToggle
              id="toggle-activo"
              checked={Boolean(watch("isActive" as any))}
              onChange={() =>
                setValue("isActive" as any, !watch("isActive" as any), {
                  shouldValidate: true,
                })
              }
              label="Activo"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <Button to="/admin/usuarios" variant="secondary" className="flex-1">
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={createUser.isPending || updateUser.isPending}
              className="flex-1"
            >
              {isEditing ? "Guardar cambios" : "Crear usuario"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}


