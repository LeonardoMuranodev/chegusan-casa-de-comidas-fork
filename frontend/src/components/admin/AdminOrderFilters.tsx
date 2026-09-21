import { Search } from "lucide-react";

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

const STATUS_OPTIONS = [
  { value: "", label: "Todos los estados" },
  { value: "Pendiente", label: "Pendiente" },
  { value: "Confirmado", label: "Confirmado" },
  { value: "En camino", label: "En camino" },
  { value: "Entregado", label: "Entregado" },
];

export default function AdminOrderFilters({
  status,
  branchId,
  search,
  searchInput,
  onStatusChange,
  onBranchChange,
  onSearchInputChange,
  onSearchSubmit,
  branches,
}: AdminOrderFiltersProps) {
  return (
    <div className="p-4 border-b border-cream/10 flex flex-col sm:flex-row gap-3">
      <form onSubmit={onSearchSubmit} className="flex-1 flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/40" />
          <input
            type="text"
            placeholder="Buscar por nombre o email del cliente..."
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className="w-full h-10 bg-cream/5 border border-cream/15 rounded-full pl-10 pr-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/50"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-4 bg-brand/15 border border-brand/25 text-brand rounded-full text-sm font-bold hover:bg-brand/25 transition cursor-pointer"
        >
          Buscar
        </button>
      </form>

      <select
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
        className="h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/50 cursor-pointer appearance-none min-w-[160px]"
      >
        {STATUS_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="text-ink">
            {opt.label}
          </option>
        ))}
      </select>

      <select
        value={branchId}
        onChange={(e) => onBranchChange(e.target.value)}
        className="h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/50 cursor-pointer appearance-none min-w-[160px]"
      >
        <option value="" className="text-ink">
          Todas las sucursales
        </option>
        {branches.map((b) => (
          <option key={b.id} value={b.id} className="text-ink">
            {b.name}
          </option>
        ))}
      </select>
    </div>
  );
}
