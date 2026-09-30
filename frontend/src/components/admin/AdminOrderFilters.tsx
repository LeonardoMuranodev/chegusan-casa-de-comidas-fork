import { InputSelect } from "../ui/InputSelect";
import { InputSearch } from "../ui/InputSearch";

interface AdminOrderFiltersProps {
  status: string;
  branchId: string;
  search: string;
  searchInput: string;
  onStatusChange: (value: string) => void;
  onBranchChange: (value: string) => void;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  branches: { id: string; name: string }[];
}

// Cada dot replica la variante que OrderBadge usa para ese estado, para que el
// filtro y la fila de la tabla hablen el mismo idioma de color.
const STATUS_OPTIONS = [
  { value: "", label: "Todos los estados", dot: "bg-cream/25" },
  { value: "Pendiente", label: "Pendiente", dot: "bg-gray-500" },
  { value: "Confirmado", label: "Confirmado", dot: "bg-blue-500" },
  { value: "En preparación", label: "En preparación", dot: "bg-sun" },
  { value: "Listo para entregar", label: "Listo para entregar", dot: "bg-violet-500" },
  { value: "Despachado", label: "Despachado", dot: "bg-brand" },
  { value: "En camino", label: "En camino", dot: "bg-indigo-500" },
  { value: "Entregado", label: "Entregado", dot: "bg-emerald-500" },
  { value: "Cancelado", label: "Cancelado", dot: "bg-rose-500" },
];

const ALL_BRANCHES = {
  value: "",
  label: "Todas las sucursales",
  dot: "bg-cream/25",
};

export default function AdminOrderFilters({
  status,
  branchId,
  searchInput,
  onStatusChange,
  onBranchChange,
  onSearchInputChange,
  onSearchSubmit,
  branches,
}: AdminOrderFiltersProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <form onSubmit={onSearchSubmit} className="flex-1 flex gap-2">
        <InputSearch
          placeholder="Buscar por nombre o email del cliente..."
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          aria-label="Buscar por nombre o email del cliente"
        />
      </form>

      <InputSelect
        value={status}
        onChange={onStatusChange}
        aria-label="Filtrar por estado"
        options={STATUS_OPTIONS.map((filter) => ({
          value: filter.value,
          label: filter.label,
          dotClass: filter.dot,
        }))}
        size="sm"
        containerClassName="w-full sm:w-auto sm:min-w-[215px]"
      />

      <InputSelect
        value={branchId}
        onChange={onBranchChange}
        aria-label="Filtrar por sucursal"
          options={[
            {
              value: "",
              label: ALL_BRANCHES.label,
              dotClass: ALL_BRANCHES.dot,
            },
            ...branches.map((branch) => ({
              value: branch.id,
              label: branch.name,
              dotClass: ALL_BRANCHES.dot,
            })),
          ]}
          placeholder={ALL_BRANCHES.label}
          size="sm"
          containerClassName="w-full sm:w-auto sm:min-w-[215px]"
        />
    </div>
  );
}
