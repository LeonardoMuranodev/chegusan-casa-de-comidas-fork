import { InputSelect } from "../../../ui/InputSelect";

export interface ReportSelectOption {
  value: string;
  label: string;
}

interface ReportSelectProps {
  label: string;
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  options: ReportSelectOption[];
}

/**
 * Select de reportes: el dropdown de InputSelect (toda la página) con el
 * tamaño y color compacto que tenían los reportes (variante xs).
 */
export default function ReportSelect({
  label,
  ariaLabel,
  value,
  onChange,
  options,
}: ReportSelectProps) {
  return (
    <span className="flex items-center gap-2 text-xs font-bold text-cream/70">
      <span aria-hidden="true">{label}</span>
      <InputSelect
        value={value}
        options={options}
        onChange={onChange}
        aria-label={ariaLabel}
        size="xs"
        containerClassName="w-auto"
      />
    </span>
  );
}
