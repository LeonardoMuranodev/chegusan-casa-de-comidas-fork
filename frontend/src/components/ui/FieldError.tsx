interface FieldErrorProps {
  message?: string;
  className?: string;
}

export default function FieldError({
  message,
  className = "",
}: FieldErrorProps) {
  if (!message) return null;
  return (
    <span className={`block text-xs text-brand font-bold ${className}`}>
      {message}
    </span>
  );
}
