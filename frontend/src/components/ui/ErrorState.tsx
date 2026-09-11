import { getErrorMessage } from "../../services/api";
import Card from "./Card";
import ActionButton from "./ActionButton";

type Props = {
  title?: string;
  error?: unknown;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  actionTo?: string;
  actionLabel?: string;
};

export default function ErrorState({
  title = "No pudimos cargar el contenido",
  error,
  message,
  onRetry,
  retryLabel = "Reintentar",
  actionTo,
  actionLabel,
}: Props) {
  const text = message ?? (error ? getErrorMessage(error) : undefined);
  return (
    <Card className="p-10 text-center">
      {title ? <div className="font-display font-bold text-xl mb-2">{title}</div> : null}
      {text && <p className="text-sm text-white/60 mb-4">{text}</p>}
      {onRetry && (
        <ActionButton onClick={onRetry} variant="brand" size="sm" className="px-6">
          {retryLabel}
        </ActionButton>
      )}
      {actionTo && actionLabel && (
        <ActionButton to={actionTo} variant="brand" size="sm" className="px-6">
          {actionLabel}
        </ActionButton>
      )}
    </Card>
  );
}
