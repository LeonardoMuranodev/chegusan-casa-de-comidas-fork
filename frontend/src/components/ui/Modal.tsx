import Button from "./Button";

export interface ModalAction {
  label: string;
  variant?: "primary" | "secondary";
  onClick: () => void;
  disabled?: boolean;
}

interface ModalProps {
  title: string;
  message: string;
  actions: ModalAction[];
  danger?: boolean;
}

export default function Modal({
  title,
  message,
  actions,
  danger = false,
}: ModalProps) {
  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4 bg-surface/80 backdrop-blur-md">
      <div
        className={`bg-cream/5 backdrop-blur-xl border p-6 rounded-28 max-w-sm w-full text-center text-cream shadow-2xl ${
          danger ? "border-red-500/30" : "border-cream/13"
        }`}
      >
        <h3
          className={`font-display text-2xl font-bold uppercase mb-2 ${
            danger ? "text-red-500" : ""
          }`}
        >
          {title}
        </h3>
        <p className="text-sm opacity-80 mb-6 font-bold">{message}</p>
        <div className="flex justify-center gap-3">
          {actions.map((action) => (
            <Button
              key={action.label}
              onClick={action.onClick}
              disabled={action.disabled}
              variant={action.variant ?? "primary"}
              className="flex-1"
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
