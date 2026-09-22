import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import * as authService from "../services/auth";
import { ArrowLeft, Link as LinkIcon, Save, Eye, EyeOff, KeyRound, LogOut, Check, Lock, MessageSquareWarning } from "lucide-react";
import { getErrorMessage } from "../services/api";
import { Input } from "../components/ui/Input";
import LogoutModal from "../components/LogoutModal";
import DeleteAccountModal from "../components/DeleteAccountModal";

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
    .refine((val) => {
      if (!val) return false;
      const date = new Date(val);
      return !isNaN(date.getTime()) && date < new Date();
    }, { message: "Ingresa una fecha de nacimiento válida" })
    .refine((val) => {
      if (!val) return false;
      const d = new Date(val);
      const today = new Date();
      let age = today.getFullYear() - d.getFullYear();
      const m = today.getMonth() - d.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
        age--;
      }
      return age >= 18;
    }, { message: "Debes ser mayor de 18 años" }),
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

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "La contraseña actual es requerida"),
  newPassword: z.string().min(5, "Mínimo 5 caracteres")
    .regex(/[a-z]/, "Debe contener al menos una minúscula")
    .regex(/[A-Z]/, "Debe contener al menos una mayúscula")
    .regex(/[0-9]/, "Debe contener un número"),
  confirmPassword: z.string().min(1, "Confirma la nueva contraseña")
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
});

type ProfileFormData = z.infer<typeof updateProfileSchema>;
type PasswordFormData = z.infer<typeof changePasswordSchema>;

export default function PerfilPage() {
  const { user, logout, loading, isAuthenticated, updateUser } = useAuth();
  const navigate = useNavigate();
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string>("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    setValue: setProfileValue,
    watch: watchProfile,
    reset: resetProfile,
    setError: setProfileError,
    formState: { errors: profileErrors, isSubmitting: isProfileSubmitting }
  } = useForm<ProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    mode: "onTouched"
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    setError: setPasswordError,
    formState: { errors: passwordErrors, isSubmitting: isPasswordSubmitting }
  } = useForm<PasswordFormData>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched"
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
      setAvatarPreviewUrl(user.avatar_url || "https://lh3.googleusercontent.com/aida-public/AB6AXuDfGTuF3bsoE0Mqbkm7Z8ZCM6QCq5dFY2sB_f-u2dqF2AeIrmK1Nenw8qflU4HA_ZA2d1CDbwvbkgdRXp1NBGGuhYmcoTUyY8QeJQMTRVpBbiIzIwMSswo0Y_flEh_XKiJCx0WEyHcJfM9mIkDCzPSt9gwDuGyZV920C6MUbPjFBIRgXQP5YLlDQMZQIaRmVy2Q7_7HgOfCoT1l_wV9P6lGqmYsv9CuKGrPnNkX-Zau-MJ_UAjbAFBGaw");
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
        newPassword: data.newPassword
      });
      setPasswordSuccess(true);
      resetPassword();
      setTimeout(() => setPasswordSuccess(false), 3000);
    } catch (err: any) {
      if (err.issues && Array.isArray(err.issues)) {
        err.issues.forEach((issue: any) => {
          setPasswordError(issue.field as any, { message: issue.message });
        });
      } else if (err.code === 'INVALID_CREDENTIALS') {
        setPasswordError('currentPassword', { message: err.message });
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
          avatar_url: url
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

  if (!user) return null;

  const currentFirstName = watchProfile("first_name") || user.first_name;
  const currentLastName = watchProfile("last_name") || user.last_name || "";

  return (
    <main className="flex-1 py-8 pb-20 md:pb-8 z-10 max-w-7xl mx-auto w-full px-4 sm:px-6">
      <section className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full bg-[#111111] border border-white/15 flex items-center justify-center text-cream/60 hover:text-white hover:border-white hover:bg-white/5 transition-colors cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-[26px] sm:text-[32px] font-extrabold tracking-tighter text-white leading-tight font-display">Mi Perfil</h2>
            <p className="text-[14px] sm:text-[15px] text-cream/60">Gestiona tu información personal y seguridad.</p>
          </div>
        </div>
        
        {serverError && (
          <div className="bg-brand/10 border border-brand/30 text-brand p-4 rounded-xl text-sm font-bold">
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-[#111111] border border-white/15 rounded-3xl p-6 flex flex-col gap-6">
            <h3 className="text-[18px] font-bold text-white font-display">Avatar</h3>
            <div className="flex flex-col items-center gap-4">
              <div className="relative group">
                <div className="w-28 h-28 rounded-full bg-white/5 border-2 border-white/15 overflow-hidden">
                  <img className="w-full h-full object-cover" src={avatarPreviewUrl} alt="Avatar" onError={(e) => { e.currentTarget.src = "https://lh3.googleusercontent.com/aida-public/AB6AXuDfGTuF3bsoE0Mqbkm7Z8ZCM6QCq5dFY2sB_f-u2dqF2AeIrmK1Nenw8qflU4HA_ZA2d1CDbwvbkgdRXp1NBGGuhYmcoTUyY8QeJQMTRVpBbiIzIwMSswo0Y_flEh_XKiJCx0WEyHcJfM9mIkDCzPSt9gwDuGyZV920C6MUbPjFBIRgXQP5YLlDQMZQIaRmVy2Q7_7HgOfCoT1l_wV9P6lGqmYsv9CuKGrPnNkX-Zau-MJ_UAjbAFBGaw"; }} />
                </div>
                <span className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 border-2 border-black rounded-full"></span>
              </div>
              <div className="text-center">
                <p className="text-[20px] font-bold text-white font-display">{currentFirstName} {currentLastName}</p>
                <p className="text-[13px] text-cream/60">{user.email}</p>
                <div className="mt-2 flex items-center justify-center gap-2">
                  <span className="bg-brand/20 text-brand border border-brand/30 px-3 py-1 rounded-full text-[10px] tracking-widest font-extrabold uppercase">{user.rol}</span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-500/10 text-green-500 border border-green-500/30 text-[10px] tracking-widest font-extrabold uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> Activo
                  </span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 mt-2">
              <div className="h-px flex-1 bg-white/15"></div>
              <span className="text-[11px] tracking-widest font-extrabold text-cream/60">IMAGEN</span>
              <div className="h-px flex-1 bg-white/15"></div>
            </div>
            <div className="space-y-2">
              <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">URL de la Imagen</label>
              <div className="flex gap-2">
                <Input type="url" 
                  placeholder="https://ejemplo.com/avatar.jpg" 
                  {...registerProfile("avatar_url")}
                   error={!!profileErrors.avatar_url}
                />
                <button type="button" onClick={applyAvatarUrl} className="bg-[#1a1a1a] border border-white/15 text-white rounded-full px-4 py-3 text-[13px] font-bold hover:bg-white/5 hover:border-brand transition-colors cursor-pointer"><LinkIcon className="w-4 h-4" /></button>
              </div>
              {profileErrors.avatar_url && <span className="text-xs text-brand font-bold ml-2">{profileErrors.avatar_url.message}</span>}
            </div>


          </div>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-[#111111] border border-white/15 rounded-3xl p-6">
              <h3 className="text-[22px] font-bold text-white font-display mb-6">Información Personal</h3>
              <form onSubmit={handleProfileSubmit(onProfileSubmit)} noValidate className="grid grid-cols-1 gap-6">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Nombre *</label>
                    <Input type="text" 
                      {...registerProfile("first_name")}
                      onChange={(e) => setProfileValue("first_name", e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ""), { shouldValidate: true })}
                       error={!!profileErrors.first_name} 
                    />
                    {profileErrors.first_name && <span className="text-xs text-brand font-bold ml-2">{profileErrors.first_name.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Apellido *</label>
                    <Input type="text" 
                      {...registerProfile("last_name")}
                      onChange={(e) => setProfileValue("last_name", e.target.value.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ\s]/g, ""), { shouldValidate: true })}
                       error={!!profileErrors.last_name} 
                    />
                    {profileErrors.last_name && <span className="text-xs text-brand font-bold ml-2">{profileErrors.last_name.message}</span>}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Teléfono *</label>
                    <Input type="tel" 
                      {...registerProfile("phone")}
                      onChange={(e) => setProfileValue("phone", e.target.value.replace(/[^0-9]/g, ""), { shouldValidate: true })}
                       error={!!profileErrors.phone} 
                      placeholder="+54 9 11 1234-5678" 
                    />
                    {profileErrors.phone && <span className="text-xs text-brand font-bold ml-2">{profileErrors.phone.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Fecha de Nacimiento *</label>
                    <Input type="date" 
                      {...registerProfile("birth_date")}
                       error={!!profileErrors.birth_date} 
                    />
                    {profileErrors.birth_date && <span className="text-xs text-brand font-bold ml-2">{profileErrors.birth_date.message}</span>}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Dirección *</label>
                  <Input type="text" 
                    {...registerProfile("address")}
                     error={!!profileErrors.address} 
                    placeholder="Av. Corrientes 1234, CABA" 
                  />
                  {profileErrors.address && <span className="text-xs text-brand font-bold ml-2">{profileErrors.address.message}</span>}
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Biografía</label>
                  <textarea 
                    {...registerProfile("bio")}
                    className={`autofill-dark w-full bg-black border ${profileErrors.bio ? 'border-brand' : 'border-white/15'} rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-brand transition-colors text-[15px] min-h-[90px] resize-none`} 
                    placeholder="Cuéntanos sobre ti"
                  />
                  {profileErrors.bio && <span className="text-xs text-brand font-bold ml-2">{profileErrors.bio.message}</span>}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <button 
                    type="submit"
                    disabled={isProfileSubmitting}
                    className="w-full sm:flex-1 bg-brand text-white text-[13px] font-bold px-6 py-3 rounded-full hover:opacity-90 transition-opacity border border-brand flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {profileSuccess ? <Check className="w-5 h-5" /> : <Save className="w-5 h-5" />}
                    {profileSuccess ? "GUARDADO" : "GUARDAR CAMBIOS"}
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-[#111111] border border-white/15 rounded-3xl p-6">
              <h3 className="text-[18px] font-bold text-white mb-4 font-display">Cambiar Contraseña</h3>
              <form onSubmit={handlePasswordSubmit(onPasswordSubmit)} noValidate className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Contraseña Actual</label>
                  <div className="relative">
                    <input 
                      type={showCurrentPass ? "text" : "password"} 
                      {...registerPassword("currentPassword")}
                      className={`autofill-dark w-full bg-black border-1.5 ${passwordErrors.currentPassword ? 'border-brand' : 'border-white/20'} rounded-full px-4 py-3 pr-12 text-white focus:outline-none focus:border-brand transition-colors text-[15px]`} 
                      placeholder="••••••••" 
                    />
                    <button type="button" onClick={() => setShowCurrentPass(!showCurrentPass)} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-cream/60 hover:text-white cursor-pointer">
                      {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordErrors.currentPassword && <span className="text-xs text-brand font-bold ml-2">{passwordErrors.currentPassword.message}</span>}
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Nueva Contraseña</label>
                    <div className="relative">
                      <input 
                        type={showNewPass ? "text" : "password"} 
                        {...registerPassword("newPassword")}
                        className={`autofill-dark w-full bg-black border-1.5 ${passwordErrors.newPassword ? 'border-brand' : 'border-white/20'} rounded-full px-4 py-3 pr-12 text-white focus:outline-none focus:border-brand transition-colors text-[15px]`} 
                        placeholder="••••••••" 
                      />
                      <button type="button" onClick={() => setShowNewPass(!showNewPass)} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-cream/60 hover:text-white cursor-pointer">
                        {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {passwordErrors.newPassword && <span className="text-xs text-brand font-bold ml-2">{passwordErrors.newPassword.message}</span>}
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] tracking-widest font-extrabold text-cream/60 ml-1 uppercase">Confirmar Contraseña</label>
                    <div className="relative">
                      <input 
                        type={showConfirmPass ? "text" : "password"} 
                        {...registerPassword("confirmPassword")}
                        className={`autofill-dark w-full bg-black border-1.5 ${passwordErrors.confirmPassword ? 'border-brand' : 'border-white/20'} rounded-full px-4 py-3 pr-12 text-white focus:outline-none focus:border-brand transition-colors text-[15px]`} 
                        placeholder="••••••••" 
                      />
                      <button type="button" onClick={() => setShowConfirmPass(!showConfirmPass)} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-cream/60 hover:text-white cursor-pointer">
                        {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {passwordErrors.confirmPassword && <span className="text-xs text-brand font-bold ml-2">{passwordErrors.confirmPassword.message}</span>}
                  </div>
                </div>
                <button 
                  type="submit"
                  disabled={isPasswordSubmitting}
                  className="w-full bg-[#1a1a1a] border border-white/15 text-white rounded-full px-6 py-3 text-[13px] font-bold hover:bg-white/5 hover:border-brand transition-colors flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50"
                >
                  {passwordSuccess ? <Check className="w-4 h-4" /> : <KeyRound className="w-4 h-4" />}
                  {passwordSuccess ? "ACTUALIZADA" : "ACTUALIZAR CONTRASEÑA"}
                </button>
              </form>
            </div>

            <div className="bg-[#111111] border border-white/10 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-[15px] font-bold text-white">Reclamos y Sugerencias</h4>
                <p className="text-[13px] text-cream/60">Contanos si tuviste algún problema con un pedido o atención.</p>
              </div>
              <Link 
                to="/reclamos"
                className="w-full sm:w-auto bg-white/5 border border-white/15 text-white hover:bg-white/10 hover:border-white/30 rounded-full px-6 py-3 text-[13px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquareWarning className="w-4 h-4" /> Hacer un reclamo
              </Link>
            </div>

            <div className="bg-[#111111] border border-brand/30 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-[15px] font-bold text-white">Zona de peligro</h4>
                <p className="text-[13px] text-cream/60">Cerrar sesión o eliminar tu cuenta permanentemente.</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <button 
                  onClick={() => setShowLogoutModal(true)}
                  className="w-full sm:w-auto bg-white/5 border border-white/15 text-white hover:bg-white/10 hover:border-white/30 rounded-full px-6 py-3 text-[13px] font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" /> Cerrar Sesión
                </button>
                <button 
                  onClick={() => setShowDeleteModal(true)}
                  className="w-full sm:w-auto bg-brand/10 border border-brand/30 text-brand hover:bg-brand hover:text-white hover:border-brand rounded-full px-6 py-3 text-[13px] font-bold flex items-center justify-center transition-colors cursor-pointer whitespace-nowrap"
                >
                  Eliminar Cuenta
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <LogoutModal isOpen={showLogoutModal} onClose={() => setShowLogoutModal(false)} />
      <DeleteAccountModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onError={(err) => setServerError(err)} />
    </main>
  );
}
