import { Suspense, lazy } from "react";
import type {
  FieldValues,
  UseFormSetValue,
  UseFormWatch,
} from "react-hook-form";
import { useAddressMapSync } from "./useAddressMapSync";
import type { MarkerIcon } from "./leafletIcons";
import type { MapBranch } from "./DeliveryMapPicker";

const DeliveryMapPicker = lazy(() => import("./DeliveryMapPicker"));

interface AddressMapFieldProps<T extends FieldValues> {
  setValue: UseFormSetValue<T>;
  watch: UseFormWatch<T>;
  /** Sucursales a mostrar como contexto. */
  branches?: MapBranch[];
  /** Icono del marcador arrastrable (ej. el pin de sucursal en rojo). */
  valueIcon?: MarkerIcon;
  height?: number;
  /** Geocodifica el texto mientras se escribe. */
  geocodeFromText?: boolean;
  /** Rellena los campos de texto al mover el pin. */
  fillTextFromMap?: boolean;
  /** Si es true, también dibuja sucursales inactivas/deshabilitadas. */
  showInactiveBranches?: boolean;
}

/**
 * Mapa para un formulario de dirección. Se conecta al formulario con
 * `setValue`/`watch` y mantiene calle/número/localidad y el pin sincronizados.
 */
export default function AddressMapField<T extends FieldValues>({
  setValue,
  watch,
  branches = [],
  valueIcon,
  height = 240,
  geocodeFromText = true,
  fillTextFromMap = true,
  showInactiveBranches = false,
}: AddressMapFieldProps<T>) {
  const { coords, onMapChange, focusKey, resolving } = useAddressMapSync<T>({
    setValue,
    watch,
    geocodeFromText,
    fillTextFromMap,
  });

  return (
    <div className="grid gap-2">
      <Suspense fallback={<div className="text-xs text-cream/50">Cargando mapa...</div>}>
        <DeliveryMapPicker
          value={coords}
          onChange={onMapChange}
          branches={branches}
          height={height}
          focusKey={focusKey}
          valueIcon={valueIcon}
          showInactiveBranches={showInactiveBranches}
        />
      </Suspense>
      <p className="text-xs text-cream/50">
        {coords ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
            Ubicación marcada en el mapa
            {resolving ? (
              <span className="font-normal text-cream/50"> · buscando dirección...</span>
            ) : null}
          </span>
        ) : (
          "Tocá el mapa o escribí la dirección para ubicarla."
        )}
      </p>
    </div>
  );
}
