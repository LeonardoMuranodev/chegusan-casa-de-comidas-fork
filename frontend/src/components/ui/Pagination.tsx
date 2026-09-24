import Button from "./Button";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  shown: number;
  entityLabel: string;
  onPrev: () => void;
  onNext: () => void;
}

export default function Pagination({
  page,
  totalPages,
  total,
  shown,
  entityLabel,
  onPrev,
  onNext,
}: PaginationProps) {
  if (total === 0) return null;

  return (
    <div className="mt-6 flex flex-col items-center gap-3">
      <p className="text-xs text-white/40">
        Mostrando {shown} de {total} {entityLabel}
      </p>
      <div className="flex gap-2">
        <Button
          disabled={page <= 1}
          onClick={onPrev}
          variant="secondary"
          size="sm"
        >
          Anterior
        </Button>
        <span className="text-xs text-white/60 py-2">
          Página {page} de {totalPages}
        </span>
        <Button
          disabled={page >= totalPages}
          onClick={onNext}
          variant="secondary"
          size="sm"
        >
          Siguiente
        </Button>
      </div>
    </div>
  );
}
