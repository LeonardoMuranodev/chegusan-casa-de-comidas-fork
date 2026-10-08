import { getErrorMessage } from "../../services/api";
import Card from "./Card";
import Button from "./Button";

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
      {title ? (
        <h2 className="font-display font-bold text-xl text-balance mb-2">{title}</h2>
      ) : null}
      {text && <p className="text-sm text-white/75 mb-4">{text}</p>}
      {onRetry && (
        <Button onClick={onRetry} variant="primary" size="sm" className="px-6">
          {retryLabel}
        </Button>
      )}
      {actionTo && actionLabel && (
        <Button to={actionTo} variant="primary" size="sm" className="px-6">
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
