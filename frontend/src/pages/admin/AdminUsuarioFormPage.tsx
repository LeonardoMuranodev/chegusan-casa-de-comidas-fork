import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useCreateUser, useUpdateUser, useUser, useRoles } from "../../services/admin";
import { ApiError, getErrorMessage } from "../../services/api";
import { ArrowLeft } from "lucide-react";

const passwordValidation = z
  .string()
  .min(5, { message: "Mínimo 5 caracteres" })
  .regex(/[a-z]/, { message: "Debe contener al menos una minúscula" })
  .regex(/[A-Z]/, { message: "Debe contener al menos una mayúscula" })
  .regex(/[0-9]/, { message: "Debe contener un número" });

const createSchema = z.object({
  first_name: z
    .string()
    .min(3, { message: "Mínimo 3 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, { message: "Solo letras permitidas" }),
  last_name: z
    .string()
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]*$/, { message: "Solo letras permitidas" }).optional().nullable(),
  phone: z
    .string()
    .regex(/^[0-9]*$/, { message: "Solo números" }).optional().nullable(),
  email: z.string().email({ message: "Email inválido" }),
  password: passwordValidation,
  roleId: z.string().uuid({ message: "Seleccioná un rol" }),
  isActive: z.boolean(),
  address: z.string().optional().nullable(),
  birth_date: z.string().optional().nullable().refine((val) => {
    if (!val || val === '') return true;
    const date = new Date(val);
    return !isNaN(date.getTime());
  }, { message: "Completa la fecha correctamente" }),
  bio: z.string().optional().nullable(),
  avatar_url: z.string().url("Debe ser una URL válida").optional().or(z.literal("")).nullable(),
});

const editSchema = z.object({
  first_name: z
    .string()
    .min(3, { message: "Mínimo 3 letras" })
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]+$/, { message: "Solo letras permitidas" }),
  last_name: z
    .string()
    .regex(/^[a-zA-ZáéíóúñÁÉÍÓÚÑ\s]*$/, { message: "Solo letras permitidas" }).optional().nullable(),
  phone: z
    .string()
    .regex(/^[0-9]*$/, { message: "Solo números" }).optional().nullable(),
  email: z.string().email({ message: "Email inválido" }),
  password: z.string().optional().refine(
    (val) => !val || (val.length >= 5 && /[a-z]/.test(val) && /[A-Z]/.test(val) && /[0-9]/.test(val)),
    { message: "Min 5 caracteres, 1 mayúscula, 1 minúscula y 1 número" }
  ),
  roleId: z.string().uuid({ message: "Seleccioná un rol" }),
  isActive: z.boolean(),
  address: z.string().optional().nullable(),
  birth_date: z.string().optional().nullable().refine((val) => {
    if (!val || val === '') return true;
    const date = new Date(val);
    return !isNaN(date.getTime());
  }, { message: "Completa la fecha correctamente" }),
  bio: z.string().optional().nullable(),
  avatar_url: z.string().url("Debe ser una URL válida").optional().or(z.literal("")).nullable(),
});

type CreateFormData = z.infer<typeof createSchema>;
type EditFormData = z.infer<typeof editSchema>;

export default function AdminUsuarioFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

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
    formState: { errors },
  } = useForm<CreateFormData | EditFormData>({
    resolver: zodResolver(isEditing ? editSchema : createSchema),
    mode: "onTouched",
    defaultValues: {
      isActive: true,
      address: "",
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
        address: existingUser.address || "",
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
        await updateUser.mutateAsync(payload as Parameters<typeof updateUser.mutateAsync>[0]);
      } else {
        await createUser.mutateAsync(data as Parameters<typeof createUser.mutateAsync>[0]);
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
            };
            const targetField = fieldMap[issue.field] || issue.field;
            setError(targetField as any, { type: "server", message: issue.message });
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

  const handleNameInput = (field: "first_name" | "last_name") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^a-zA-ZáéíóúñÁÉÍÓÚÑ\s]/g, "");
    setValue(field, val, { shouldValidate: true });
  };

  const handlePhoneInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^0-9]/g, "");
    setValue("phone", val, { shouldValidate: true });
  };

  if (isEditing && loadingUser) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-cream/10 rounded-xl w-48" />
          <div className="h-64 bg-cream/5 rounded-20" />
        </div>
      </div>
    );
  }

  const inputClass = (field: keyof (CreateFormData | EditFormData)) =>
    `h-11 bg-zinc-50 border-1.5 rounded-full px-4 text-sm focus:bg-white text-ink outline-none ${
      errors[field] ? "border-brand" : "border-ink-light"
    }`;

  return (
    <div className="max-w-2xl mx-auto">
      <Link
        to="/admin/usuarios"
        className="inline-flex items-center gap-2 text-sm text-cream/60 hover:text-cream mb-6 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver a usuarios
      </Link>

      <div className="bg-cream/8 backdrop-blur-xl text-cream rounded-28 border-1.5 border-ink-light overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 flex justify-between items-center border-b border-ink-light">
          <span className="font-display font-bold text-xl uppercase tracking-wider">
            {isEditing ? "Editar usuario" : "Nuevo usuario"}
          </span>
        </div>

        <form className="p-6 grid gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <div className="bg-ink-light/80 border-1.5 border-brand text-cream flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">NOMBRE *</span>
              <input
                type="text"
                placeholder="Juan"
                {...register("first_name")}
                onChange={handleNameInput("first_name")}
                className={inputClass("first_name")}
              />
              {errors.first_name && (
                <span className="text-12 text-brand font-bold">{errors.first_name.message as string}</span>
              )}
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">APELLIDO</span>
              <input
                type="text"
                placeholder="Pérez"
                {...register("last_name")}
                onChange={handleNameInput("last_name")}
                className={inputClass("last_name")}
              />
              {errors.last_name && (
                <span className="text-12 text-brand font-bold">{errors.last_name.message as string}</span>
              )}
            </label>
          </div>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">TELÉFONO</span>
            <input
              type="text"
              placeholder="1145678900"
              {...register("phone")}
              onChange={handlePhoneInput}
              className={inputClass("phone")}
            />
            {errors.phone && (
              <span className="text-12 text-brand font-bold">{errors.phone.message as string}</span>
            )}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">EMAIL *</span>
            <input
              type="email"
              placeholder="juan@ejemplo.com"
              {...register("email")}
              className={inputClass("email")}
            />
            {errors.email && (
              <span className="text-12 text-brand font-bold">{errors.email.message as string}</span>
            )}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">
              CONTRASEÑA {isEditing ? "(dejar vacío para no cambiar)" : "*"}
            </span>
            <input
              type="password"
              placeholder={isEditing ? "••••••••" : "Tu contraseña"}
              {...register("password")}
              className={inputClass("password")}
            />
            {errors.password && (
              <span className="text-12 text-brand font-bold">{errors.password.message as string}</span>
            )}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">ROL *</span>
            <select
              {...register("roleId")}
              className={`h-11 bg-zinc-50 border-1.5 rounded-full px-4 text-sm focus:bg-white text-ink outline-none appearance-none ${
                errors.roleId ? "border-brand" : "border-ink-light"
              }`}
            >
              <option value="">Seleccionar rol</option>
              {roles?.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
            {errors.roleId && (
              <span className="text-12 text-brand font-bold">{errors.roleId.message as string}</span>
            )}
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">DIRECCIÓN</span>
              <input
                type="text"
                placeholder="Av. Corrientes 1234"
                {...register("address")}
                className="h-11 bg-zinc-50 border-1.5 border-ink-light rounded-full px-4 text-sm focus:bg-white text-ink outline-none"
              />
              {errors.address && (
                <span className="text-12 text-brand font-bold">{errors.address.message as string}</span>
              )}
            </label>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">FECHA DE NACIMIENTO</span>
              <input
                type="date"
                {...register("birth_date")}
                className="h-11 bg-zinc-50 border-1.5 border-ink-light rounded-full px-4 text-sm focus:bg-white text-ink outline-none"
              />
              {errors.birth_date && (
                <span className="text-12 text-brand font-bold">{errors.birth_date.message as string}</span>
              )}
            </label>
          </div>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">BIOGRAFÍA</span>
            <textarea
              placeholder="Descripción del usuario..."
              {...register("bio")}
              className="w-full bg-zinc-50 border-1.5 border-ink-light rounded-2xl px-4 py-3 text-sm focus:bg-white text-ink outline-none min-h-[80px] resize-none"
            />
            {errors.bio && (
              <span className="text-12 text-brand font-bold">{errors.bio.message as string}</span>
            )}
          </label>

          <label className="grid gap-1.5">
            <span className="text-xs font-bold tracking-widest opacity-60">URL DEL AVATAR</span>
            <input
              type="url"
              placeholder="https://ejemplo.com/avatar.jpg"
              {...register("avatar_url")}
              className="h-11 bg-zinc-50 border-1.5 border-ink-light rounded-full px-4 text-sm focus:bg-white text-ink outline-none"
            />
            {errors.avatar_url && (
              <span className="text-12 text-brand font-bold">{errors.avatar_url.message as string}</span>
            )}
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              {...register("isActive")}
              className="w-5 h-5 rounded-lg accent-brand"
            />
            <span className="text-sm font-bold text-cream">Activo</span>
          </label>

          <div className="flex gap-3 mt-2">
            <Link
              to="/admin/usuarios"
              className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition text-center"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={createUser.isPending || updateUser.isPending}
              className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
            >
              {isEditing ? "Guardar cambios" : "Crear usuario"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
