import { useState } from "react";
import { Search, Check, ChevronDown } from "lucide-react";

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
  const [statusOpen, setStatusOpen] = useState(false);
  const [branchOpen, setBranchOpen] = useState(false);

  const activeStatus =
    STATUS_OPTIONS.find((f) => f.value === status) ?? STATUS_OPTIONS[0];
  const activeBranch = branchId
    ? branches.find((b) => b.id === branchId)
    : null;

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

      {/* Filtro estado */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setStatusOpen((o) => !o);
            setBranchOpen(false);
          }}
          aria-haspopup="listbox"
          aria-expanded={statusOpen}
          className="h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer min-w-[160px]"
        >
          <span className="flex items-center gap-2 font-bold whitespace-nowrap">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${activeStatus.dot}`}
            />
            {activeStatus.label}
          </span>
          <ChevronDown
            className={`flex-shrink-0 w-4 h-4 text-cream/50 transition-transform ${statusOpen ? "rotate-180" : ""}`}
          />
        </button>

        {statusOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setStatusOpen(false)}
            />
            <div
              role="listbox"
              className="absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl"
            >
              {STATUS_OPTIONS.map((f) => {
                const selected = f.value === activeStatus.value;
                return (
                  <button
                    key={f.value || "todos"}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onStatusChange(f.value);
                      setStatusOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                      selected
                        ? "bg-brand/15 text-brand"
                        : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${f.dot}`}
                      />
                      {f.label}
                    </span>
                    {selected && <Check className="w-4 h-4 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Filtro sucursal */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setBranchOpen((o) => !o);
            setStatusOpen(false);
          }}
          aria-haspopup="listbox"
          aria-expanded={branchOpen}
          className="h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer min-w-[160px]"
        >
          <span className="flex items-center gap-2 font-bold whitespace-nowrap">
            <span
              className={`w-2 h-2 rounded-full flex-shrink-0 ${ALL_BRANCHES.dot}`}
            />
            {activeBranch?.name ?? ALL_BRANCHES.label}
          </span>
          <ChevronDown
            className={`flex-shrink-0 w-4 h-4 text-cream/50 transition-transform ${branchOpen ? "rotate-180" : ""}`}
          />
        </button>

        {branchOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setBranchOpen(false)}
            />
            <div
              role="listbox"
              className="absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl"
            >
              <button
                type="button"
                role="option"
                aria-selected={!branchId}
                onClick={() => {
                  onBranchChange("");
                  setBranchOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                  !branchId
                    ? "bg-brand/15 text-brand"
                    : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${ALL_BRANCHES.dot}`}
                  />
                  {ALL_BRANCHES.label}
                </span>
                {!branchId && <Check className="w-4 h-4 flex-shrink-0" />}
              </button>
              {branches.map((b) => {
                const selected = b.id === branchId;
                return (
                  <button
                    key={b.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onBranchChange(b.id);
                      setBranchOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                      selected
                        ? "bg-brand/15 text-brand"
                        : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full flex-shrink-0 ${ALL_BRANCHES.dot}`}
                      />
                      {b.name}
                    </span>
                    {selected && <Check className="w-4 h-4 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
