import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Input } from "../ui/Input";
import { searchPlaces, type GeocodedPlace } from "../../services/geocode";

interface AddressSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (place: GeocodedPlace) => void;
}

export default function AddressSearchBox({ value, onChange, onSelect }: AddressSearchBoxProps) {
  const [results, setResults] = useState<GeocodedPlace[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (value.trim().length < 5) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    timer.current = setTimeout(async () => {
      try {
        setResults(await searchPlaces(value, 5));
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={boxRef} className="relative z-[1200] min-w-0">
      <Input
        id="deliveryAddress"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="Av. Corrientes 1234, CABA"
        maxLength={255}
        autoComplete="street-address"
      />
      {open && results.length > 0 && (
        <ul className="scroll-area absolute inset-x-0 top-full z-[1200] mt-1 max-h-52 w-full overflow-auto rounded-xl border border-white/10 bg-ink text-cream shadow-lg">
          {results.map((place) => (
            <li key={`${place.latitude},${place.longitude}`}>
              <button
                type="button"
                className="flex w-full items-start gap-2 px-3 py-2 text-left text-xs hover:bg-white/10"
                onClick={() => {
                  onSelect(place);
                  setOpen(false);
                }}
              >
                <Search className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cream/50" aria-hidden="true" />
                <span className="line-clamp-2">{place.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {searching && <p className="mt-1 text-xs text-cream/50">Buscando direcciones...</p>}
    </div>
  );
}
