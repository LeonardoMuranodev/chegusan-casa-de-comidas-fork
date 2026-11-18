import { Save } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";
import FieldError from "../ui/FieldError";
import { ImageUploadField } from "../ui/ImageUploadField";

export const DEFAULT_AVATAR_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuDfGTuF3bsoE0Mqbkm7Z8ZCM6QCq5dFY2sB_f-u2dqF2AeIrmK1Nenw8qflU4HA_ZA2d1CDbwvbkgdRXp1NBGGuhYmcoTUyY8QeJQMTRVpBbiIzIwMSswo0Y_flEh_XKiJCx0WEyHcJfM9mIkDCzPSt9gwDuGyZV920C6MUbPjFBIRgXQP5YLlDQMZQIaRmVy2Q7_7HgOfCoT1l_wV9P6lGqmYsv9CuKGrPnNkX-Zau-MJ_UAjbAFBGaw";

interface PerfilAvatarCardProps {
  displayName: string;
  email: string;
  avatarUrl: string;
  avatarValue: string;
  onAvatarChange: (value: string) => void;
  error: string | undefined;
  isSaving: boolean;
  onSaveAvatar: () => void;
}

export default function PerfilAvatarCard({
  displayName,
  email,
  avatarUrl,
  avatarValue,
  onAvatarChange,
  error,
  isSaving,
  onSaveAvatar,
}: PerfilAvatarCardProps) {
  return (
    <Card padding="p-6" className="flex flex-col gap-6">
      <h2 className="text-xl font-bold text-white font-display">Avatar</h2>
      <div className="flex flex-col items-center gap-4">
        <div className="relative group">
          <div className="w-28 h-28 rounded-full bg-white/5 border-2 border-white/15 overflow-hidden">
            <img
              className="w-full h-full object-cover"
              src={avatarUrl}
              alt={`Avatar de ${displayName}`.trim()}
              width={112}
              height={112}
              onError={(event) => {
                event.currentTarget.src = DEFAULT_AVATAR_URL;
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
            {displayName}
          </p>
          <p className="text-[13px] text-cream/60">{email}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 mt-2">
        <div className="h-px flex-1 bg-white/15"></div>
        <span className="text-xs font-bold tracking-widest text-white/70">
          Imagen
        </span>
        <div className="h-px flex-1 bg-white/15"></div>
      </div>
      <div className="space-y-3">
        <ImageUploadField
          id="avatar_url"
          label="URL de la Imagen"
          scope="avatars"
          allowEmpty
          value={avatarValue}
          onChange={onAvatarChange}
          error={error}
          placeholder="https://ejemplo.com/avatar.jpg"
        />
        <div className="flex justify-end">
          <Button
            type="button"
            onClick={onSaveAvatar}
            disabled={isSaving}
            variant="primary"
            size="icon"
            aria-label="Guardar avatar"
            className="min-h-11 min-w-11"
          >
            <Save className="w-5 h-5" aria-hidden="true" />
          </Button>
        </div>
        <FieldError message={error} />
      </div>
    </Card>
  );
}
