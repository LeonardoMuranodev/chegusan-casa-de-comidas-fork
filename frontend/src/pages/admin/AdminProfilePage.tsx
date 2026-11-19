import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import Badge from "../../components/ui/Badge";
import Breadcrumb from "../../components/ui/Breadcrumb";
import Button from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { ImageUploadField } from "../../components/ui/ImageUploadField";
import { InputTextarea } from "../../components/ui/InputTextarea";
import SectionHeader from "../../components/ui/SectionHeader";
import { useAuth } from "../../context/AuthContext";
import { ApiError, getErrorMessage } from "../../services/api";
import * as authService from "../../services/auth";
import { getRoleLabel, isGlobalAdmin } from "../../utils/roles";
import {
  updateProfileSchema,
  type ProfileFormData,
} from "../../schemas/perfil.schemas";

export default function AdminProfilePage() {
  const { user, updateUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onTouched",
    defaultValues: {
      first_name: user?.first_name ?? "",
      last_name: user?.last_name ?? "",
      phone: user?.phone ?? "",
      birth_date: user?.birth_date ?? "",
      bio: user?.bio ?? "",
      avatar_url: user?.avatar_url ?? "",
    },
  });

  // Si el usuario se hidrata después del primer render, precargamos igual.
  useEffect(() => {
    if (!user) return;
    reset({
      first_name: user.first_name,
      last_name: user.last_name ?? "",
      phone: user.phone ?? "",
      birth_date: user.birth_date ?? "",
      bio: user.bio ?? "",
      avatar_url: user.avatar_url ?? "",
    });
  }, [user, reset]);

  useEffect(() => {
    if (!saved) return;
    const timeout = setTimeout(() => setSaved(false), 3000);
    return () => clearTimeout(timeout);
  }, [saved]);

  const onSubmit = async (data: ProfileFormData) => {
    setServerError(null);
    setSaved(false);
    try {
      const updatedUser = await authService.updateProfile(data);
      updateUser(updatedUser);
      setSaved(true);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.issues?.length) {
        err.issues.forEach((issue) => {
          setError(issue.field as keyof ProfileFormData, {
            type: "server",
            message: issue.message,
          });
        });
        setServerError("Por favor, revisá los campos marcados en rojo.");
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  const handleNameInput =
    (field: "first_name" | "last_name") =>
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value.replace(
        /[^a-zA-ZáéíóúñÁÉÍÓÚÑ\s]/g,
        "",
      );
      setValue(field, value, { shouldValidate: true });
    };

  const handlePhoneInput = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value.replace(/[^0-9]/g, "");
    setValue("phone", value, { shouldValidate: true });
  };

  if (!user) return null;

  const roleName = getRoleLabel(user.rol);
  const canManageUsers = isGlobalAdmin(user.rol);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Breadcrumb
        items={
          canManageUsers
            ? [
                { label: "Usuarios", to: "/admin/usuarios" },
                { label: "Mi perfil" },
              ]
            : [{ label: "Mi perfil" }]
        }
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="bg-ink text-white px-6 py-5 border-b border-ink-light">
          <SectionHeader
            title="Mi perfil"
            subtitle="Actualizá los datos de tu cuenta."
          />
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

          {saved && (
            <div
              role="status"
              className="bg-emerald-500/10 border-1.5 border-emerald-500/40 text-emerald-300 flex items-center justify-center text-xs tracking-wider px-4 py-3 rounded-full font-bold uppercase w-full"
            >
              Datos actualizados correctamente.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <Input
              label="Email"
              type="email"
              value={user.email}
              readOnly
              className="opacity-70"
            />

            <div className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Rol
              </span>
              <div className="flex min-h-[42px] items-center">
                <Badge variant="primary">{roleName}</Badge>
              </div>
            </div>

            <div className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest text-white/70">
                Estado
              </span>
              <div className="flex min-h-[42px] items-center">
                <Badge variant="primary">Activo</Badge>
              </div>
            </div>
          </div>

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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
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
              label="Fecha de nacimiento *"
              type="date"
              autoComplete="bday"
              max={new Date().toISOString().split("T")[0]}
              {...register("birth_date")}
              error={errors.birth_date?.message}
            />
          </div>

          <InputTextarea
            label="Biografía"
            placeholder="Contanos un poco sobre vos..."
            {...register("bio")}
            error={errors.bio?.message}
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

          <div className="flex gap-3 pt-2">
            <Button to="/admin/usuarios" variant="secondary" className="flex-1">
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="flex-1"
            >
              {isSubmitting ? "Guardando..." : "Guardar cambios"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
