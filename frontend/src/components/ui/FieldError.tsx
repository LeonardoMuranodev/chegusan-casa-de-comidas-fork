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
    <span
      data-field-error
      className={`block text-xs text-brand font-bold ${className}`}
    >
      {message}
    </span>
  );
}
