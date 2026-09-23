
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

const STATUS_OPTIONS = [
  { value: "", label: "Todos", dot: "bg-cream/25" },
  { value: "Pendiente", label: "Pendiente", dot: "bg-sun" },
  { value: "Confirmado", label: "Confirmado", dot: "bg-cyan" },
  { value: "En camino", label: "En camino", dot: "bg-brand" },
  { value: "Entregado", label: "Entregado", dot: "bg-emerald-400" },
];

const ALL_BRANCHES = { value: "", label: "Todas", dot: "bg-cream/25" };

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
        <InputSearch
          placeholder="Buscar por nombre o email del cliente..."
          value={searchInput}
          onChange={(e) => onSearchInputChange(e.target.value)}
        />
        <button
          type="submit"
          className="h-10 px-4 bg-brand/15 border border-brand/25 text-brand rounded-full text-sm font-bold hover:bg-brand/25 transition cursor-pointer"
        >
          Buscar
        </button>
      </form>

      <InputSelect
        value={status}
        onChange={onStatusChange}
        options={STATUS_OPTIONS.map((f) => ({ value: f.value, label: f.label, dotClass: f.dot }))}
        size="sm"
      />

      <InputSelect
        value={branchId}
        onChange={onBranchChange}
        options={[{ value: "", label: ALL_BRANCHES.label, dotClass: ALL_BRANCHES.dot }, ...branches.map((b) => ({ value: b.id, label: b.name, dotClass: ALL_BRANCHES.dot }))]}
        placeholder={ALL_BRANCHES.label}
        size="sm"
      />
    </div>
  );
}
