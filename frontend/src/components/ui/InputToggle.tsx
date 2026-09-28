import { useId } from "react";

interface InputToggleProps {
  checked: boolean;
  onChange: () => void;
  label?: string;
  id?: string;
  disabled?: boolean;
}

export function InputToggle({
  checked,
  onChange,
  label,
  id,
  disabled,
}: InputToggleProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  return (
    <button
      id={switchId}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label ?? "Activar o desactivar"}
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors cursor-pointer border-1.5 before:absolute before:-inset-3 before:rounded-full before:content-[""] ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      } ${checked ? "bg-brand border-brand" : "bg-black border-white/20"}`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform motion-reduce:transition-none ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default InputToggle;
