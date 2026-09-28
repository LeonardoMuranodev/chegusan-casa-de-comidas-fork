import type { ReactNode } from "react";

interface BranchesShellProps {
  message?: string;
  children?: ReactNode;
}

export default function BranchesShell({
  message,
  children,
}: BranchesShellProps) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
      <div>
        <h2 className="font-display font-extrabold text-28 tracking-tight">
          Visitanos en nuestras sucursales
        </h2>
        <p className="text-sm text-white/60 mt-1">
          Elegí la más cercana a vos
        </p>
      </div>
      {message && <p className="text-sm text-white/60 mt-6">{message}</p>}
      {children}
    </section>
  );
}
