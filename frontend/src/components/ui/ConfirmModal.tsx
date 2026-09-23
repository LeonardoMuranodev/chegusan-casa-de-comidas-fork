interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Eliminar",
  cancelLabel = "Cancelar",
}: ConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-md">
      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 p-6 rounded-28 max-w-sm w-full text-center text-cream shadow-2xl">
        <h3 className="font-display text-2xl font-bold uppercase mb-2">
          {title}
        </h3>
        <p className="text-sm opacity-80 mb-6 font-bold">{message}</p>
        <div className="flex justify-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-white text-ink border-1.5 border-ink-light font-bold py-3 rounded-full hover:bg-zinc-200 transition cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 bg-brand text-white border-1.5 border-brand font-bold py-3 rounded-full hover:opacity-90 transition cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
