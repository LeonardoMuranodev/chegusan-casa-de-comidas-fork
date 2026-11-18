import { useState } from "react";
import { UploadCloud } from "lucide-react";
import { getErrorMessage } from "../../services/api";
import { uploadImage, type ImageScope } from "../../services/uploads";
import { Input } from "./Input";

interface ImageUploadFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  scope: ImageScope;
  error?: string;
  required?: boolean;
  placeholder?: string;
  allowEmpty?: boolean;
}

export function ImageUploadField({
  id,
  label,
  value,
  onChange,
  scope,
  error,
  required,
  placeholder = "https://...",
  allowEmpty = false,
}: ImageUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setUploadError(null);

    try {
      const uploaded = await uploadImage(file, scope);
      onChange(uploaded.url);
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const clearImage = () => {
    onChange("");
    setUploadError(null);
  };

  return (
    <div className="grid gap-3">
      <label
        htmlFor={id}
        className="text-xs font-bold tracking-widest text-white/70"
      >
        {label}
        {required ? " *" : ""}
      </label>

      {value && (
        <img
          src={value}
          alt={`Vista previa de ${label}`}
          className="w-full h-48 object-cover rounded-2xl border border-white/15"
        />
      )}

      <Input
        id={id}
        type="url"
        autoComplete="url"
        inputMode="url"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        error={error ?? uploadError ?? undefined}
      />

      <div className="flex flex-wrap items-center gap-2">
        <label
          className={`inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors ${
            uploading
              ? "opacity-60 cursor-not-allowed"
              : "cursor-pointer hover:border-brand hover:text-brand"
          }`}
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
          <UploadCloud size={16} aria-hidden="true" />
          {uploading ? "Subiendo..." : "Subir imagen"}
        </label>

        {allowEmpty && value && (
          <button
            type="button"
            onClick={clearImage}
            className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/70 transition-colors hover:border-brand hover:text-brand"
          >
            Quitar imagen
          </button>
        )}
      </div>
    </div>
  );
}
