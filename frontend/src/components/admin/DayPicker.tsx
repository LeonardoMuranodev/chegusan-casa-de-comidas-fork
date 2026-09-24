import { DAY_FULL, DAY_ORDER } from "../../types/promotion";

interface DayPickerProps {
  value: number[];
  onChange: (days: number[]) => void;
}

export default function DayPicker({ value, onChange }: DayPickerProps) {
  const toggle = (day: number) => {
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day].sort((a, b) => a - b);
    onChange(next);
  };

  return (
    <div className="flex flex-wrap gap-2">
      {DAY_ORDER.map((day) => {
        const selected = value.includes(day);
        return (
          <button
            key={day}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(day)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              selected
                ? "bg-brand/15 text-brand border-brand/30"
                : "bg-cream/5 text-cream/50 border-cream/15 hover:border-cream/30"
            }`}
          >
            {DAY_FULL[day]}
          </button>
        );
      })}
    </div>
  );
}
