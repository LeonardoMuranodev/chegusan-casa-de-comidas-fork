import type { ReactNode } from "react";
import ErrorState from "./ErrorState";
import EmptyState from "./EmptyState";

interface AdminTableShellProps {
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  isEmpty: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  tableAriaLabel: string;
  header: ReactNode;
  children: ReactNode;
  className?: string;
}

export default function AdminTableShell({
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyTitle = "No hay elementos para mostrar.",
  emptyDescription,
  tableAriaLabel,
  header,
  children,
  className = "bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0",
}: AdminTableShellProps) {
  return (
    <div className={className}>
      {isLoading ? (
        <div className="p-8 text-center text-cream/40">
          <div
            role="status"
            aria-label="Cargando…"
            className="animate-pulse motion-reduce:animate-none space-y-3"
          >
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-12 bg-cream/5 rounded-xl" />
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="p-8">
          <ErrorState
            title="Error al cargar datos"
            error={error}
            onRetry={onRetry}
          />
        </div>
      ) : isEmpty ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div role="table" aria-label={tableAriaLabel}>
          {header}
          <div className="divide-y divide-white/10">{children}</div>
        </div>
      )}
    </div>
  );
}
