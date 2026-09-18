interface AdminToggleProps {
  checked: boolean;
  onChange: () => void;
  label?: string;
  disabled?: boolean;
}

export default function AdminToggle({ checked, onChange, label, disabled }: AdminToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      disabled={disabled}
      className={`relative inline-flex items-center w-11 h-6 rounded-full transition-colors cursor-pointer border ${
        disabled ? "opacity-50 cursor-not-allowed" : ""
      } ${
        checked ? "bg-emerald-500 border-emerald-500" : "bg-cream/10 border-cream/25"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}