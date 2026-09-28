import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  Check,
  KeyRound,
  LogOut,
  MessageSquareWarning,
  Save,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import FieldError from "../components/ui/FieldError";
import { Skeleton } from "../components/ui/Skeleton";
import { Input } from "../components/ui/Input";
import { InputPassword } from "../components/ui/InputPassword";
import { InputTextarea } from "../components/ui/InputTextarea";
import { useAuth } from "../context/AuthContext";
import { useModal } from "../context/ModalContext";
import { getErrorMessage } from "../services/api";
import * as authService from "../services/auth";

const updateProfileSchema = z.object({
  first_name: z
    .string({ required_error: "El nombre es obligatorio" })
    .trim()
    .min(3, "El nombre debe tener al menos 3 letras")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, "Solo letras y espacios permitidos"),
  last_name: z
    .string({ required_error: "El apellido es obligatorio" })
    .trim()
    .min(2, "El apellido debe tener al menos 2 letras")
    .regex(/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/, "Solo letras y espacios permitidos"),
  phone: z
    .string({ required_error: "El teléfono es obligatorio" })
    .trim()
    .min(6, "El teléfono debe tener al menos 6 números")
    .regex(/^[0-9]+$/, "Solo números permitidos"),
  address: z
    .string({ required_error: "La dirección es obligatoria" })
    .trim()
    .min(3, "La dirección debe tener al menos 3 caracteres")
    .max(255, "Máximo 255 caracteres"),
  birth_date: z
    .string({ required_error: "La fecha de nacimiento es obligatoria" })
    .min(1, "La fecha de nacimiento es obligatoria")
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
    .max(500, "Máximo 500 caracteres")
    .optional()
    .or(z.literal(""))
    .nullable(),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "La contraseña actual es requerida"),
    newPassword: z
      .string()
      .min(5, "Mínimo 5 caracteres")
      .regex(/[a-z]/, "Debe contener al menos una minúscula")
      .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
      .regex(/[0-9]/, "Debe contener un número"),
    confirmPassword: z.string().min(1, "Confirma la nueva contraseña"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

type ProfileFormData = z.infer<typeof updateProfileSchema>;
type PasswordFormData = z.infer<typeof changePasswordSchema>;

export default function PerfilPage() {
  const { user, loading, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>("");
  const { openLogout, openDeleteAccount } = useModal();

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    setValue: setProfileValue,
    watch: watchProfile,
    reset: resetProfile,
    setError: setProfileError,
    formState: { errors: profileErrors, isSubmitting: isProfileSubmitting },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onTouched",
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    setError: setPasswordError,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched",
  });

  useEffect(() => {
    if (user) {
      resetProfile({
        first_name: user.first_name,
        last_name: user.last_name || "",
        phone: user.phone || "",
        address: user.address || "",
        birth_date: user.birth_date || "",
        bio: user.bio || "",
        avatar_url: user.avatar_url || "",
      });
      setAvatarPreviewUrl(
        user.avatar_url ||
          "https://lh3.googleusercontent.com/aida-public/AB6AXuDfGTuF3bsoE0Mqbkm7Z8ZCM6QCq5dFY2sB_f-u2dqF2AeIrmK1Nenw8qflU4HA_ZA2d1CDbwvbkgdRXp1NBGGuhYmcoTUyY8QeJQMTRVpBbiIzIwMSswo0Y_flEh_XKiJCx0WEyHcJfM9mIkDCzPSt9gwDuGyZV920C6MUbPjFBIRgXQP5YLlDQMZQIaRmVy2Q7_7HgOfCoT1l_wV9P6lGqmYsv9CuKGrPnNkX-Zau-MJ_UAjbAFBGaw",
      );
    }
  }, [user, resetProfile]);

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/");
    }
  }, [loading, isAuthenticated, navigate]);

  const onProfileSubmit = async (data: ProfileFormData) => {
    setServerError(null);
    try {
      const updatedUser = await authService.updateProfile(data);
      updateUser(updatedUser);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } catch (err: any) {
      if (err.issues && Array.isArray(err.issues)) {
        err.issues.forEach((issue: any) => {
          setProfileError(issue.field as any, { message: issue.message });
        });
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  const onPasswordSubmit = async (data: PasswordFormData) => {
    setServerError(null);
    try {
      await authService.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      setPasswordSuccess(true);
      resetPassword();
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      if (err.issues && Array.isArray(err.issues)) {
        err.issues.forEach((issue: any) => {
          setPasswordError(issue.field as any, { message: issue.message });
        });
      } else if (err.code === "INVALID_CREDENTIALS") {
        setPasswordError("currentPassword", { message: err.message });
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  const applyAvatarUrl = async () => {
    const url = watchProfile("avatar_url");
    if (url) {
      setAvatarPreviewUrl(url);
      setServerError(null);
      try {
        const currentData = {
          first_name: watchProfile("first_name"),
          last_name: watchProfile("last_name"),
          phone: watchProfile("phone"),
          address: watchProfile("address"),
          birth_date: watchProfile("birth_date"),
          bio: watchProfile("bio"),
          avatar_url: url,
        } as ProfileFormData;

        const updatedUser = await authService.updateProfile(currentData);
        updateUser(updatedUser);
        setProfileSuccess(true);
        setTimeout(() => setProfileSuccess(false), 3000);
      } catch (err: any) {
        if (err.issues && Array.isArray(err.issues)) {
          err.issues.forEach((issue: any) => {
            setProfileError(issue.field as any, { message: issue.message });
          });
        } else {
          setServerError(getErrorMessage(err));
        }
      }
    }
  };

  if (!user) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
        <div role="status" aria-label="Cargando perfil">
          <Skeleton variant="page" />
        </div>
      </div>
    );
  }

  const currentFirstName = watchProfile("first_name") || user.first_name;
  const currentLastName = watchProfile("last_name") || user.last_name || "";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
      <section className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-[26px] sm:text-[32px] font-extrabold tracking-tighter text-white leading-tight font-display text-balance">
              Mi perfil
            </h1>
            <p className="text-[14px] sm:text-[15px] text-cream/60">
              Gestiona tu información personal y seguridad.
            </p>
          </div>
        </div>

        {serverError && (
          <div
            role="alert"
            className="bg-brand/10 border border-brand/30 text-brand p-4 rounded-xl text-sm font-bold"
          >
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#111111] border border-white/15 rounded-3xl p-6 flex flex-col gap-6">
            <h2 className="text-[18px] font-bold text-white font-display">
              Avatar
            </h2>
            <div className="flex flex-col items-center gap-4">
              <div className="relative group">
                <div className="w-28 h-28 rounded-full bg-white/5 border-2 border-white/15 overflow-hidden">
                  <img
                    className="w-full h-full object-cover"
                    src={avatarPreviewUrl}
                    alt={`Avatar de ${currentFirstName} ${currentLastName}`.trim()}
                    width={112}
                    height={112}
                    onError={(event) => {
                      event.currentTarget.src =
                        "https://lh3.googleusercontent.com/aida-public/AB6AXuDfGTuF3bsoE0Mqbkm7Z8ZCM6QCq5dFY2sB_f-u2dqF2AeIrmK1Nenw8qflU4HA_ZA2d1CDbwvbkgdRXp1NBGGuhYmcoTUyY8QeJQMTRVpBbiIzIwMSswo0Y_flEh_XKiJCx0WEyHcJfM9mIkDCzPSt9gwDuGyZV920C6MUbPjFBIRgXQP5YLlDQMZQIaRmVy2Q7_7HgOfCoT1l_wV9P6lGqmYsv9CuKGrPnNkX-Zau-MJ_UAjbAFBGaw";
                    }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-black rounded-full"
                ></span>
              </div>
              <div className="text-center">
                <p className="text-[20px] font-bold text-white font-display">
                  {currentFirstName} {currentLastName}
                </p>
                <p className="text-[13px] text-cream/60">{user.email}</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <Badge variant="primary" className="uppercase">
                    {user.rol}
                  </Badge>
                  <Badge variant="emerald" className="uppercase">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse motion-reduce:animate-none"
                    ></span>{" "}
                    Activo
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-2">
              <div className="h-px flex-1 bg-white/15"></div>
              <span className="text-[11px] tracking-widest font-extrabold text-cream/60">
                IMAGEN
              </span>
              <div className="h-px flex-1 bg-white/15"></div>
            </div>
            <div className="space-y-2">
              <label
                htmlFor="avatar_url"
                className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
              >
                URL de la Imagen
              </label>
              <div className="flex gap-2 items-center">
                <Input
                  id="avatar_url"
                  type="url"
                  autoComplete="url"
                  inputMode="url"
                  placeholder="https://ejemplo.com/avatar.jpg"
                  {...registerProfile("avatar_url")}
                  error={!!profileErrors.avatar_url}
                />
                <Button
                  type="button"
                  onClick={applyAvatarUrl}
                  variant="primary"
                  size="icon"
                  aria-label="Guardar avatar"
                  className="min-h-[44px] min-w-[44px]"
                >
                  <Save className="w-5 h-5" aria-hidden="true" />
                </Button>
              </div>
              <FieldError message={profileErrors.avatar_url?.message} />
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-[#111111] border border-white/15 rounded-3xl p-6">
              <h2 className="text-[22px] font-bold text-white font-display mb-6">
                Información personal
              </h2>
              <form
                onSubmit={handleProfileSubmit(onProfileSubmit)}
                noValidate
                className="grid grid-cols-1 gap-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label
                      htmlFor="first_name"
                      className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
                    >
                      Nombre *
                    </label>
                    <Input
                      id="first_name"
                      type="text"
                      autoComplete="given-name"
                      {...registerProfile("first_name")}
                      onChange={(event) =>
                        setProfileValue(
                          "first_name",
                          event.target.value.replace(
                            /[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g,
                            "",
                          ),
                          { shouldValidate: true },
                        )
                      }
                      error={!!profileErrors.first_name}
                    />
                    <FieldError message={profileErrors.first_name?.message} />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="last_name"
                      className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
                    >
                      Apellido *
                    </label>
                    <Input
                      id="last_name"
                      type="text"
                      autoComplete="family-name"
                      {...registerProfile("last_name")}
                      onChange={(event) =>
                        setProfileValue(
                          "last_name",
                          event.target.value.replace(
                            /[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g,
                            "",
                          ),
                          { shouldValidate: true },
                        )
                      }
                      error={!!profileErrors.last_name}
                    />
                    <FieldError message={profileErrors.last_name?.message} />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label
                      htmlFor="phone"
                      className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
                    >
                      Teléfono *
                    </label>
                    <Input
                      id="phone"
                      type="tel"
                      autoComplete="tel"
                      inputMode="tel"
                      {...registerProfile("phone")}
                      onChange={(event) =>
                        setProfileValue(
                          "phone",
                          event.target.value.replace(/[^0-9]/g, ""),
                          { shouldValidate: true },
                        )
                      }
                      error={!!profileErrors.phone}
                      placeholder="+54 9 11 1234-5678"
                    />
                    <FieldError message={profileErrors.phone?.message} />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="birth_date"
                      className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
                    >
                      Fecha de Nacimiento *
                    </label>
                    <Input
                      id="birth_date"
                      type="date"
                      autoComplete="bday"
                      {...registerProfile("birth_date")}
                      error={!!profileErrors.birth_date}
                    />
                    <FieldError message={profileErrors.birth_date?.message} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="address"
                    className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase"
                  >
                    Dirección *
                  </label>
                  <Input
                    id="address"
                    type="text"
                    autoComplete="street-address"
                    {...registerProfile("address")}
                    error={!!profileErrors.address}
                    placeholder="Av. Corrientes 1234, CABA"
                  />
                  <FieldError message={profileErrors.address?.message} />
                </div>

                <InputTextarea
                  label="Biografía"
                  placeholder="Cuéntanos sobre ti"
                  {...registerProfile("bio")}
                  error={profileErrors.bio?.message as string}
                />

                <Button
                  type="submit"
                  disabled={isProfileSubmitting}
                  variant="primary"
                >
                  {profileSuccess ? (
                    <Check className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Save className="w-5 h-5" aria-hidden="true" />
                  )}
                  {profileSuccess ? "Guardado" : "Guardar cambios"}
                </Button>
              </form>
            </div>

            <div className="bg-[#111111] border border-white/15 rounded-3xl p-6">
              <h2 className="text-[18px] font-bold text-white mb-4 font-display">
                Cambiar contraseña
              </h2>
              <form
                onSubmit={handlePasswordSubmit(onPasswordSubmit)}
                noValidate
                className="grid grid-cols-1 gap-4"
              >
                <InputPassword
                  label="Contraseña actual"
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...registerPassword("currentPassword")}
                  error={passwordErrors.currentPassword?.message as string}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                  <InputPassword
                    label="Nueva contraseña"
                    placeholder="••••••••"
                    autoComplete="new-password"
                    {...registerPassword("newPassword")}
                    error={passwordErrors.newPassword?.message as string}
                  />
                  <InputPassword
                    label="Confirmar contraseña"
                    placeholder="••••••••"
                    autoComplete="new-password"
                    {...registerPassword("confirmPassword")}
                    error={passwordErrors.confirmPassword?.message as string}
                  />
                </div>
                <Button
                  type="submit"
                  disabled={isPasswordSubmitting}
                  variant="primary"
                >
                  {passwordSuccess ? (
                    <Check className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                  )}
                  {passwordSuccess ? "Actualizada" : "Actualizar contraseña"}
                </Button>
              </form>
            </div>

            <div className="bg-[#111111] border border-white/10 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  Reclamos y Sugerencias
                </h3>
                <p className="text-[13px] text-cream/60">
                  Contanos si tuviste algún problema con un pedido o atención.
                </p>
              </div>
              <Button to="/reclamos" variant="secondary">
                <MessageSquareWarning className="w-4 h-4" aria-hidden="true" /> Hacer un reclamo
              </Button>
            </div>

            <div className="bg-[#111111] border border-brand/30 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-[15px] font-bold text-white">
                  Zona de peligro
                </h3>
                <p className="text-[13px] text-cream/60">
                  Cerrar sesión o eliminar tu cuenta permanentemente.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <Button onClick={() => openLogout()} variant="secondary">
                  <LogOut className="w-4 h-4" aria-hidden="true" /> Cerrar sesión
                </Button>
                <Button
                  onClick={() =>
                    openDeleteAccount((err) => setServerError(err))
                  }
                  variant="primary"
                >
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" /> Eliminar cuenta
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}


