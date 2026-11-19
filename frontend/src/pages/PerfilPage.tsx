import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type FieldPath } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { PageLoaderSkeleton } from "../components/ui/Skeleton";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { useModal } from "../context/ModalContext";
import { getApiError, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";
import AddressManager from "../components/AddressManager";
import PerfilAvatarCard, {
  DEFAULT_AVATAR_URL,
} from "../components/perfil/PerfilAvatarCard";
import PerfilInfoForm from "../components/perfil/PerfilInfoForm";
import PerfilPasswordForm from "../components/perfil/PerfilPasswordForm";
import PerfilReclamosCard from "../components/perfil/PerfilReclamosCard";
import PerfilDangerZoneCard from "../components/perfil/PerfilDangerZoneCard";
import {
  changePasswordSchema,
  updateProfileSchema,
  type PasswordFormData,
  type ProfileFormData,
} from "../schemas/perfil.schemas";

export default function PerfilPage() {
  const { user, loading, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { openLogout, openDeleteAccount } = useModal();

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    watch: watchProfile,
    setValue: setValueProfile,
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
        birth_date: user.birth_date || "",
        bio: user.bio || "",
        avatar_url: user.avatar_url || "",
      });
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
    } catch (err) {
      const apiError = getApiError(err);
      if (apiError?.issues && apiError.issues.length > 0) {
        apiError.issues.forEach((issue) => {
          setProfileError(issue.field as FieldPath<ProfileFormData>, {
            message: issue.message,
          });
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
    } catch (err) {
      const apiError = getApiError(err);
      if (apiError?.issues && apiError.issues.length > 0) {
        apiError.issues.forEach((issue) => {
          setPasswordError(issue.field as FieldPath<PasswordFormData>, {
            message: issue.message,
          });
        });
      } else if (apiError?.code === "INVALID_CREDENTIALS") {
        setPasswordError("currentPassword", { message: apiError.message });
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  if (!user) {
    return <PageLoaderSkeleton />;
  }

  const displayName =
    `${watchProfile("first_name") || user.first_name} ${watchProfile("last_name") || user.last_name || ""}`.trim();
  const avatarUrl =
    watchProfile("avatar_url") || user.avatar_url || DEFAULT_AVATAR_URL;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 w-full">
      <section className="flex flex-col gap-6">
        <SectionHeader
          level="h1"
          title="Mi perfil"
          subtitle="Gestiona tu información personal y seguridad."
        />

        {serverError && (
          <div
            role="alert"
            className="bg-brand/10 border border-brand/30 text-brand p-4 rounded-xl text-sm font-bold"
          >
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <PerfilAvatarCard
            displayName={displayName}
            email={user.email}
            avatarUrl={avatarUrl}
            avatarValue={watchProfile("avatar_url") ?? ""}
            onAvatarChange={(value) =>
              setValueProfile("avatar_url", value, { shouldValidate: true })
            }
            error={profileErrors.avatar_url?.message}
            isSaving={isProfileSubmitting}
            onSaveAvatar={handleProfileSubmit(onProfileSubmit)}
          />

          <div className="lg:col-span-2 flex flex-col gap-6">
            <PerfilInfoForm
              register={registerProfile}
              errors={profileErrors}
              isSubmitting={isProfileSubmitting}
              saved={profileSuccess}
              onSubmit={handleProfileSubmit(onProfileSubmit)}
            />

            <AddressManager />

            <PerfilPasswordForm
              register={registerPassword}
              errors={passwordErrors}
              isSubmitting={isPasswordSubmitting}
              saved={passwordSuccess}
              onSubmit={handlePasswordSubmit(onPasswordSubmit)}
            />

            <PerfilReclamosCard />

            <PerfilDangerZoneCard
              onLogout={() => openLogout()}
              onDelete={() => openDeleteAccount((err) => setServerError(err))}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
