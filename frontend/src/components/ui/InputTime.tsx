import { useId, useRef } from "react";
import FieldError from "./FieldError";

export interface InputTimeProps {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  onBlurValue?: (v: string) => void;
  error?: string | boolean;
  required?: boolean;
}

export function InputTime({
  label,
  value,
  onChange,
  onBlurValue,
  error,
  required,
}: InputTimeProps) {
  const mmRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [hh, mm] = value.split(":");
  const hasError = !!error;
  const errorMessage = typeof error === "string" ? error : undefined;
  const errorId = useId();

  const emitPart = (part: "hh" | "mm", digits: string) => {
    const [peerH, peerM] = valueRef.current.split(":");
    const next = part === "hh" ? `${digits}:${peerM}` : `${peerH}:${digits}`;
    onChange(next);
    if (part === "hh" && digits.length === 2) mmRef.current?.focus();
  };

  const segmentClass =
    "w-10 bg-transparent text-center text-sm font-bold text-white placeholder:text-white/60 focus-visible:bg-white/10 rounded";

  const handlers = (part: "hh" | "mm", max: number) => ({
    onFocus: (e: React.FocusEvent<HTMLInputElement>) =>
      e.currentTarget.select(),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
      if (e.target.value !== digits) e.target.value = digits;
      emitPart(part, digits);
    },
    onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
      const n = Math.min(Number(e.currentTarget.value) || 0, max);
      const padded = String(n).padStart(2, "0");
      const [peerH, peerM] = valueRef.current.split(":");
      const next = part === "hh" ? `${padded}:${peerM}` : `${peerH}:${padded}`;
      onChange(next);
      onBlurValue?.(next);
    },
  });

  const container = (
    <div
      role="group"
      aria-label={label?.replace(/\s*\*$/, "") || "Hora"}
      className={`inline-flex items-center gap-0 border-1.5 rounded-full px-3 py-2.5 focus-within:border-brand transition ${
        hasError ? "border-brand bg-black" : "border-white/20 bg-black"
      }`}
    >
      <input
        inputMode="numeric"
        maxLength={2}
        pattern="[0-9]*"
        autoComplete="off"
        placeholder="00"
        aria-label="Hora en formato 24hs"
        aria-invalid={hasError || undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        className={segmentClass}
        value={hh}
        {...handlers("hh", 23)}
      />
      <span className="text-white/40 font-bold select-none">:</span>
      <input
        ref={mmRef}
        inputMode="numeric"
        maxLength={2}
        pattern="[0-9]*"
        autoComplete="off"
        placeholder="00"
        aria-label="Minutos"
        aria-invalid={hasError || undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        className={segmentClass}
        value={mm}
        {...handlers("mm", 59)}
      />
    </div>
  );

  if (label) {
    const showStar = required || label.trim().endsWith("*");
    const cleanLabel = label.trim().replace(/\s*\*$/, "");
    return (
      <label className="grid gap-1.5">
        <span className="text-xs font-bold tracking-widest opacity-60">
          {cleanLabel}
          {showStar ? " *" : ""}
        </span>
        {container}
        <FieldError message={typeof error === "string" ? error : undefined} id={errorId} />
      </label>
    );
  }

  return (
    <div className="grid gap-1.5">
      {container}
      <FieldError message={errorMessage} id={errorId} />
    </div>
  );
}

