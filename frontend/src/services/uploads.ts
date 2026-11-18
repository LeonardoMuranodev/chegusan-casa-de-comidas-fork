import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

const uploadApi = axios.create({
  baseURL: `${API_BASE}/api`,
  withCredentials: true,
});

export type ImageScope =
  | "products"
  | "categories"
  | "promotions"
  | "branches"
  | "avatars";

export interface UploadedImage {
  url: string;
  path: string;
}

export const uploadImage = async (
  file: File,
  scope: ImageScope,
): Promise<UploadedImage> => {
  const formData = new FormData();
  formData.append("scope", scope);
  formData.append("file", file);

  try {
    const response = await uploadApi.post<{ data: UploadedImage }>(
      "/uploads/image",
      formData,
    );
    return response.data.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const payload = error.response?.data as
        | { error?: { message?: string } }
        | undefined;
      throw new Error(payload?.error?.message ?? "No se pudo subir la imagen.");
    }
    throw error;
  }
};
