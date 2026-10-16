import { InputSelect } from "../ui/InputSelect";
import { InputSearch } from "../ui/InputSearch";
import {
  FALLBACK_ORDER_STATUSES,
  useOrderStatuses,
} from "../../services/orderStatuses";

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

// Clases de punto para los estados del sistema (replican OrderBadge). Los
// estados configurados con color propio usan el hex del catálogo.
const SYSTEM_DOTS: Record<string, string> = {
  Pendiente: "bg-gray-500",
  Confirmado: "bg-blue-500",
  "En preparación": "bg-sun",
  "Listo para entregar": "bg-violet-500",
  Despachado: "bg-brand",
  "En camino": "bg-indigo-500",
  Entregado: "bg-emerald-500",
  Cancelado: "bg-rose-500",
};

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
  const { data } = useOrderStatuses();
  // El filtro es un uso de "alta": solo ofrece estados activos. Los
  // inactivos siguen en el catálogo para que un pedido parado en uno
  // pueda avanzar (ver AdminOrderDetailPage).
  const statuses = (data ?? FALLBACK_ORDER_STATUSES).filter(
    (s) => s.isActive,
  );

  // Opciones del filtro construidas desde el catálogo configurado: la UI y la
  // tabla hablan el mismo catálogo.
  const statusOptions = [
    { value: "", label: "Todos los estados", dot: "bg-cream/25" },
    ...statuses.map((s) => ({
      value: s.name,
      label: s.name,
      dot: SYSTEM_DOTS[s.name] ?? "bg-cream/40",
    })),
  ];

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
        options={statusOptions.map((filter) => ({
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
