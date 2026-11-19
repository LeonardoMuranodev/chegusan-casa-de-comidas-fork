import type { ReactNode } from "react";
import SectionHeader from "../ui/SectionHeader";
import EmptyState from "../ui/EmptyState";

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
    <SectionHeader
            title="Nuestras sucursales"
            subtitle="Elegí la más cercana a vos"
            level="h2"
          />
      {message && (
        <EmptyState variant="plain" title={message} className="mt-6" />
      )}
      {children}
    </section>
  );
}
