import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "./AuthContext";
import { useCart } from "./CartContext";
import Modal from "../components/ui/Modal";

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
  openLogout: () => void;
  openDeleteAccount: (onError?: (message: string) => void) => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);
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

  const openLogout = useCallback(() => {
    setLogoutOpen(true);
  }, []);

  const openDeleteAccount = useCallback((onError?: (message: string) => void) => {
    setDeleteState({ busy: false, onError });
  }, []);

  const anyOpen = !!dialog || logoutOpen || !!deleteState;

  // Bloquea el scroll del fondo mientras haya un diálogo abierto.
  useEffect(() => {
    if (!anyOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [anyOpen]);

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
    <ModalContext.Provider value={{ confirm, alert, openLogout, openDeleteAccount }}>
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
