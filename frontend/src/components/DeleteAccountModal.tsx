import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { getErrorMessage } from "../services/api";

export default function DeleteAccountModal({
  isOpen,
  onClose,
  onError,
}: {
  isOpen: boolean;
  onClose: () => void;
  onError: (error: string) => void;
}) {
  const { logout } = useAuth();
  const { clearCart } = useCart();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleDelete = async () => {
    setLoading(true);
    try {
      await api.delete("/auth/account");
      logout();
      clearCart();
      navigate("/");
    } catch (err: any) {
      onError(getErrorMessage(err));
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-md">
      <div className="bg-cream/5 backdrop-blur-xl border border-red-500/30 p-6 rounded-28 max-w-sm w-full text-center text-cream shadow-2xl">
        <h3 className="font-display text-2xl font-bold uppercase mb-2 text-red-500">
          ¿Eliminar Cuenta?
        </h3>
        <p className="text-sm opacity-80 mb-6 font-bold">
          Esta acción es permanente y no se puede deshacer. Se borrarán todos tus datos personales.
        </p>
        <div className="flex justify-center gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleDelete}
            disabled={loading}
            className="flex-1 bg-red-500 text-white border-1.5 border-red-500 font-bold py-3 rounded-full hover:bg-red-600 transition disabled:opacity-50"
          >
            {loading ? "Eliminando..." : "Eliminar"}
          </button>
        </div>
      </div>
    </div>
  );
}
