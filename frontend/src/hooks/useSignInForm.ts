import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loginSchema, type LoginFormData } from "../schemas/signIn.schemas";
import { ApiError, api, getErrorMessage } from "../services/api";
import * as authService from "../services/auth";
import { isPanelRole } from "../utils/roles";

export type SignInScope = "customer" | "admin";

/**
 * Lógica compartida por los portales de ingreso (/login y /admin/login).
 * Cada portal solo acepta su propio rol: si el rol no coincide, el backend ya
 * creó la sesión (cookies httpOnly), por eso se cierra antes de rechazar.
 */
export function useSignInForm(scope: SignInScope) {
  const [serverError, setServerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { login: authenticateUser, logout } = useAuth();
  const isAdminPortal = scope === "admin";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
  });

  const onSubmit = handleSubmit(async (data) => {
    setServerError(null);
    try {
      const responseData = await authService.login({
        email: data.email,
        password: data.password,
      });

      const isPanel = isPanelRole(responseData.rol);

      if (isPanel !== isAdminPortal) {
        try {
          await api.post("/auth/logout");
        } catch {
          // Si falla, igual limpiamos el estado local.
        }
        logout();
        setServerError("Credenciales inválidas");
        return;
      }

      authenticateUser(responseData);
      navigate(isPanel ? "/admin" : "/", { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  });

  return { register, errors, isSubmitting, serverError, onSubmit };
}
