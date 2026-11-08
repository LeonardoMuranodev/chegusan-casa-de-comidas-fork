import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import Modal from "../components/ui/Modal";
import { InputTextarea } from "../components/ui/InputTextarea";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Contenido extra bajo el mensaje (por ejemplo, una lista de productos). */
  children?: ReactNode;
}

interface AlertOptions {
  title: string;
  message: string;
  buttonLabel?: string;
}

interface PromptOptions {
  title: string;
  message: string;
  label?: string;
  placeholder?: string;
  /** Longitud mínima del texto (sin contar espacios al inicio/fin). */
  minLength?: number;
  /** Longitud máxima permitida en el campo. */
  maxLength?: number;
  confirmLabel?: string;
  cancelLabel?: string;
  initialValue?: string;
  /** Mensaje de error cuando el texto no alcanza el mínimo. */
  errorMessage?: string;
}

interface PromptState {
  title: string;
  message: string;
  label: string;
  placeholder: string;
  minLength: number;
  maxLength: number;
  confirmLabel: string;
  cancelLabel: string;
  errorMessage: string;
  value: string;
  resolve: (value: string | null) => void;
}

interface DialogState {
  title: string;
  message: string;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel: string | null;
  busy: boolean;
  busyLabel: string;
  resolve: (value: boolean) => void;
}

interface DeleteState {
  busy: boolean;
  onError?: (message: string) => void;
}

interface ModalContextType {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  alert: (opts: AlertOptions) => Promise<void>;
  /**
   * Pide un texto al usuario. Devuelve el texto recortado o `null` si cierra
   * el diálogo. El botón de confirmar queda deshabilitado hasta alcanzar
   * `minLength`.
   */
  prompt: (opts: PromptOptions) => Promise<string | null>;
  openLogout: () => void;
  openDeleteAccount: (onError?: (message: string) => void) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [promptState, setPromptState] = useState<PromptState | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [deleteState, setDeleteState] = useState<DeleteState | null>(null);
  const { user, logout } = useAuth();
  const { clearCart } = useCart();
  const navigate = useNavigate();

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setDialog({
        title: opts.title,
        message: opts.message,
        children: opts.children,
        confirmLabel: opts.confirmLabel ?? "Eliminar",
        cancelLabel: opts.cancelLabel ?? "Cancelar",
        busy: false,
        busyLabel: "",
        resolve,
      });
    });
  }, []);

  const alert = useCallback((opts: AlertOptions) => {
    return new Promise<void>((resolve) => {
      setDialog({
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.buttonLabel ?? "Aceptar",
        cancelLabel: null,
        busy: false,
        busyLabel: "",
        resolve: () => resolve(),
      });
    });
  }, []);

  const prompt = useCallback((opts: PromptOptions) => {
    return new Promise<string | null>((resolve) => {
      const minLength = opts.minLength ?? 0;
      setPromptState({
        title: opts.title,
        message: opts.message,
        label: opts.label ?? "Motivo",
        placeholder: opts.placeholder ?? "",
        minLength,
        maxLength: opts.maxLength ?? 250,
        confirmLabel: opts.confirmLabel ?? "Confirmar",
        cancelLabel: opts.cancelLabel ?? "Cancelar",
        errorMessage:
          opts.errorMessage ??
          `El texto debe tener al menos ${minLength} caracteres.`,
        value: opts.initialValue ?? "",
        resolve,
      });
    });
  }, []);

  const openLogout = useCallback(() => {
    setLogoutOpen(true);
  }, []);

  const openDeleteAccount = useCallback((onError?: (message: string) => void) => {
    setDeleteState({ busy: false, onError });
  }, []);


  const handleLogout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // logout silencioso: igual limpiamos estado local
    } finally {
      logout();
      clearCart();
      setLogoutOpen(false);
      navigate(user?.rol === "administrador" ? "/admin/login" : "/login");
    }
  }, [logout, clearCart, navigate, user]);

  const handleDeleteAccount = useCallback(async () => {
    if (!deleteState || deleteState.busy) return;
    setDeleteState((prev) => (prev ? { ...prev, busy: true } : prev));
    try {
      await api.delete("/auth/account");
      logout();
      clearCart();
      setDeleteState(null);
      navigate("/");
    } catch (err: unknown) {
      const onError = deleteState.onError;
      setDeleteState(null);
      onError?.(getErrorMessage(err));
    }
  }, [deleteState, logout, clearCart, navigate]);

  return (
    <ModalContext.Provider
      value={{ confirm, alert, prompt, openLogout, openDeleteAccount }}
    >
      {children}
      {dialog && (
        <Modal
          title={dialog.title}
          message={dialog.message}
          children={dialog.children}
          onClose={() => {
            const resolve = dialog.resolve;
            const wasConfirm = dialog.cancelLabel !== null;
            setDialog(null);
            resolve(!wasConfirm);
          }}
          actions={
            dialog.cancelLabel
              ? [
                  {
                    label: dialog.cancelLabel,
                    variant: "secondary",
                    onClick: () => {
                      setDialog(null);
                      dialog.resolve(false);
                    },
                  },
                  {
                    label: dialog.busy ? dialog.busyLabel : dialog.confirmLabel,
                    variant: "primary",
                    disabled: dialog.busy,
                    onClick: () => {
                      setDialog(null);
                      dialog.resolve(true);
                    },
                  },
                ]
              : [
                  {
                    label: dialog.confirmLabel,
                    variant: "primary",
                    onClick: () => {
                      setDialog(null);
                      dialog.resolve(true);
                    },
                  },
                ]
          }
        />
      )}
      {promptState && (() => {
        const trimmed = promptState.value.trim();
        const tooShort = trimmed.length < promptState.minLength;
        const tooLong = trimmed.length > promptState.maxLength;
        const canConfirm = !tooShort && !tooLong;
        return (
          <Modal
            title={promptState.title}
            message={promptState.message}
            onClose={() => {
              const resolve = promptState.resolve;
              setPromptState(null);
              resolve(null);
            }}
            actions={[
              {
                label: promptState.cancelLabel,
                variant: "secondary",
                onClick: () => {
                  const resolve = promptState.resolve;
                  setPromptState(null);
                  resolve(null);
                },
              },
              {
                label: promptState.confirmLabel,
                variant: "primary",
                disabled: !canConfirm,
                onClick: () => {
                  if (!canConfirm) return;
                  const resolve = promptState.resolve;
                  setPromptState(null);
                  resolve(trimmed);
                },
              },
            ]}
          >
            <InputTextarea
              label={promptState.label}
              placeholder={promptState.placeholder}
              value={promptState.value}
              maxLength={promptState.maxLength}
              data-autofocus
              required
              error={
                promptState.value.length > 0 && tooShort
                  ? promptState.errorMessage
                  : undefined
              }
              onChange={(event) =>
                setPromptState((prev) =>
                  prev ? { ...prev, value: event.target.value } : prev,
                )
              }
            />
            <div className="mt-1.5 flex items-start justify-between gap-3 text-xs">
              <span className="text-white/50">
                Mínimo {promptState.minLength} caracteres
              </span>
              <span
                className={
                  tooLong ? "text-brand" : "text-white/50 tabular-nums"
                }
              >
                {promptState.value.length}/{promptState.maxLength}
              </span>
            </div>
          </Modal>
        );
      })()}
      {logoutOpen && (
        <Modal
          title="¿Cerrar sesión?"
          message="Se detendrá tu sesión actual de pedidos."
          onClose={() => setLogoutOpen(false)}
          actions={[
            {
              label: "Cancelar",
              variant: "secondary",
              onClick: () => setLogoutOpen(false),
            },
            { label: "Cerrar sesión", variant: "primary", onClick: handleLogout },
          ]}
        />
      )}
      {deleteState && (
        <Modal
          danger
          title="¿Eliminar cuenta?"
          message="Esta acción es permanente y no se puede deshacer. Se borrarán todos tus datos personales."
          onClose={() => {
            if (!deleteState.busy) setDeleteState(null);
          }}
          actions={[
            {
              label: "Cancelar",
              variant: "secondary",
              disabled: deleteState.busy,
              onClick: () => setDeleteState(null),
            },
            {
              label: deleteState.busy ? "Eliminando..." : "Eliminar",
              variant: "primary",
              disabled: deleteState.busy,
              onClick: handleDeleteAccount,
            },
          ]}
        />
      )}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (context === undefined) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
}
