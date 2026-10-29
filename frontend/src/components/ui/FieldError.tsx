interface FieldErrorProps {
  message?: string;
  className?: string;
  id?: string;
}

export default function FieldError({
  message,
  className = "",
  id,
}: FieldErrorProps) {
  if (!message) return null;
  return (
    <span
      id={id}
      role="alert"
      className={`block text-xs text-error font-bold ${className}`}
      data-field-error
    >
      {message}
    </span>
  );
}
