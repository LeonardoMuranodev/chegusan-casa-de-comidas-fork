import { api } from "./api";

export interface LoginCredentials {
  email: string;
  password: string;
}

export const login = async (credentials: LoginCredentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

export const register = async (userData: any) => {
  const payload = {
    first_name: userData.name,
    last_name: userData.lastName,
    phone: userData.phone,
    email: userData.email,
    password: userData.password,
    street: userData.street,
    number: userData.number,
    city: userData.city,
    postalCode: userData.postalCode,
    apartment: userData.apartment,
    instructions: userData.instructions,
    birth_date: userData.birth_date,
  };
  const response = await api.post("/auth/register", payload);
  return response.data;
};

export const updateProfile = async (data: any) => {
  const response = await api.patch("/auth/profile", data);
  return response.data;
};

export const changePassword = async (data: any) => {
  const response = await api.patch("/auth/password", data);
  return response.data;
};

export const deleteAccount = async () => {
  const response = await api.delete("/auth/account");
  return response.data;
};

export const forgotPassword = async (email: string) => {
  const response = await api.post("/auth/forgot-password", { email });
  return response.data;
};

export const resetPassword = async (data: { token: string; password: string }) => {
  const response = await api.post("/auth/reset-password", data);
  return response.data;
};
