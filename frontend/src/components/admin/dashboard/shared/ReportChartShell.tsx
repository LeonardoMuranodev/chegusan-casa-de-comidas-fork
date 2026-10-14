import type { ReactNode } from "react";

interface ReportChartShellProps {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  emptyMessage: string;
  errorMessage?: string;
  children: ReactNode;
}

/**
 * Marco común de los gráficos de reportes: skeleton, error y vacío.
 * El contenido (header + chart) lo pone cada reporte como children.
 */
export default function ReportChartShell({
  isLoading,
  isError,
  isEmpty,
  emptyMessage,
  errorMessage = "No se pudo cargar el reporte. Revisá que el backend esté corriendo.",
  children,
}: ReportChartShellProps) {
  if (isLoading) {
    return (
      <div className="h-64 rounded-xl bg-white/5 border-1.5 border-cream/10 animate-pulse" />
    );
  }
  if (isError) {
    return (
      <div className="h-64 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
        <p className="text-sm text-cream/50 text-center">{errorMessage}</p>
      </div>
    );
  }
  if (isEmpty) {
    return (
      <div className="h-64 grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 px-4">
        <p className="text-sm text-cream/50 text-center">{emptyMessage}</p>
      </div>
    );
  }
  return <>{children}</>;
}
