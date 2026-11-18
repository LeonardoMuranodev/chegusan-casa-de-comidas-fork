import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";

import Button from "../../components/ui/Button";
import Breadcrumb from "../../components/ui/Breadcrumb";
import { Input } from "../../components/ui/Input";
import { ImageUploadField } from "../../components/ui/ImageUploadField";
import { InputPassword } from "../../components/ui/InputPassword";
import { InputSelect } from "../../components/ui/InputSelect";
import { InputTextarea } from "../../components/ui/InputTextarea";
import InputToggle from "../../components/ui/InputToggle";
import SectionHeader from "../../components/ui/SectionHeader";
import AddressFields from "../../components/AddressFields";
import AddressMapField from "../../components/map/AddressMapField";
import { getApiError, getErrorMessage } from "../../services/api";
import { useCreateUser, useRoles } from "../../services/admin";
import { useBranches } from "../../services/branches";

import { createSchema, type CreateFormData } from "../../schemas/adminUsuario.schemas";

export default function AdminUsuarioFormPage() {
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const { data: roles } = useRoles();
  const { data: branchesData } = useBranches({
    limit: 100,
    isActive: true,
    withoutRegionalAdmin: true,
  });
  const createUser = useCreateUser();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<CreateFormData>({
    resolver: zodResolver(createSchema),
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

  const selectedRoleId = watch("roleId");
  const selectedRole = roles?.find((r) => r.id === selectedRoleId);
  const isRegionalAdmin = selectedRole?.name?.toLowerCase() === "administrador regional";

  const onSubmit = async (data: CreateFormData) => {
    setServerError(null);

    if (isRegionalAdmin && (!data.branchId || data.branchId.trim() === "")) {
      setError("branchId", {
        type: "manual",
        message: "Debes seleccionar una sucursal para el Administrador Regional.",
      });
      return;
    }

    try {
      const payload = {
        ...data,
        branchId: isRegionalAdmin ? data.branchId : undefined,
      };
      await createUser.mutateAsync(
        payload as Parameters<typeof createUser.mutateAsync>[0],
      );
      navigate("/admin/usuarios");
    } catch (err) {
      const apiError = getApiError(err);
      if (apiError) {
        if (apiError.code === "VALIDATION_ERROR" && apiError.issues) {
          apiError.issues.forEach((issue) => {
            const fieldMap: Record<string, FieldPath<CreateFormData>> = {
              first_name: "first_name",
              last_name: "last_name",
              phone: "phone",
              email: "email",
              password: "password",
              roleId: "roleId",
              branchId: "branchId",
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
            const targetField =
              fieldMap[issue.field] ?? (issue.field as FieldPath<CreateFormData>);
            setError(targetField, {
              type: "server",
              message: issue.message,
            });
          });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else if (apiError.code === "EMAIL_ALREADY_EXISTS") {
          setError("email", { type: "server", message: apiError.message });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else if (apiError.code === "BRANCH_REQUIRED") {
          setError("branchId", { type: "server", message: apiError.message });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else if (apiError.code === "BRANCH_ALREADY_HAS_REGIONAL_ADMIN") {
          setError("branchId", { type: "server", message: apiError.message });
          setServerError("Por favor, revisa los campos marcados en rojo.");
        } else {
          setServerError(apiError.message);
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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={[
          { label: "Usuarios", to: "/admin/usuarios" },
          { label: "Nuevo usuario" },
        ]}
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title="Nuevo usuario"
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
            <Input
              label="Nombre *"
              type="text"
              autoComplete="given-name"
              placeholder="Juan"
              {...register("first_name")}
              onChange={handleNameInput("first_name")}
              error={errors.first_name?.message}
            />

            <Input
              label="Apellido *"
              type="text"
              autoComplete="family-name"
              placeholder="Pérez"
              {...register("last_name")}
              onChange={handleNameInput("last_name")}
              error={errors.last_name?.message}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <Input
              label="Teléfono *"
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

            <InputPassword
              label="Contraseña *"
              placeholder="••••••••"
              autoComplete="new-password"
              {...register("password")}
              error={errors.password?.message as string}
            />
          </div>

          <div
            className={`grid grid-cols-1 ${
              isRegionalAdmin ? "md:grid-cols-3" : "md:grid-cols-2"
            } gap-4 items-start`}
          >
            <InputSelect
              label="Rol"
              required
              value={watch("roleId") ?? ""}
              onChange={(value) => {
                setValue("roleId", value, { shouldValidate: true });
                const r = roles?.find((item) => item.id === value);
                if (r?.name?.toLowerCase() !== "administrador regional") {
                  setValue("branchId", null, { shouldValidate: false });
                }
              }}
              options={
                roles?.map((role) => ({
                  value: role.id,
                  label:
                    role.name.toLowerCase() === "administrador regional"
                      ? "Administrador Regional"
                      : role.name.charAt(0).toUpperCase() + role.name.slice(1),
                })) || []
              }
              placeholder="Seleccionar rol"
              size="md"
              error={errors.roleId?.message as string}
            />

            {isRegionalAdmin && (
              <InputSelect
                label="Sucursal asignada *"
                required
                value={watch("branchId") ?? ""}
                onChange={(value) =>
                  setValue("branchId", value, { shouldValidate: true })
                }
                options={
                  branchesData?.data
                    .filter((b) => !b.regionalAdminId)
                    .map((b) => ({
                      value: b.id,
                      label: b.name,
                    })) || []
                }
                placeholder="Seleccionar sucursal"
                size="md"
                error={errors.branchId?.message as string}
              />
            )}

            <Input
              label="Fecha de nacimiento *"
              type="date"
              autoComplete="bday"
              max={new Date().toISOString().split("T")[0]}
              {...register("birth_date")}
              error={errors.birth_date?.message}
            />
          </div>

          <div className="pt-4 border-t border-white/10 mt-2">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-white uppercase tracking-widest opacity-80">
                Dirección Principal
              </h4>
            </div>

            <AddressFields register={register} errors={errors} showApartmentAndInstructions={true} />

            <AddressMapField setValue={setValue} watch={watch} height={240} />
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

          <ImageUploadField
            id="avatar_url"
            label="URL del avatar"
            scope="avatars"
            allowEmpty
            value={watch("avatar_url") ?? ""}
            onChange={(value) =>
              setValue("avatar_url", value, { shouldValidate: true })
            }
            error={errors.avatar_url?.message}
            placeholder="https://ejemplo.com/avatar.jpg"
          />

          <div className="flex items-center justify-between bg-black border-1.5 border-white/20 rounded-full px-4 py-3">
            <label
              htmlFor="toggle-activo"
              className="text-sm font-bold text-white cursor-pointer"
            >
              Activo
            </label>
            <InputToggle
              id="toggle-activo"
              checked={Boolean(watch("isActive"))}
              onChange={() =>
                setValue("isActive", !watch("isActive"), {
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
              disabled={createUser.isPending}
              className="flex-1"
            >
              Crear usuario
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}