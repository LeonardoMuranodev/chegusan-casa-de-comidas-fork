import { Fragment } from "react";
import { Link } from "react-router-dom";

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  ariaLabel?: string;
  className?: string;
}

/**
 * Miga de pan con estilo único en toda la app:
 * links en mayúsculas tenues con hover brand, separador "/",
 * página actual en crema sólido (sin subrayado) con truncate.
 */
export default function Breadcrumb({
  items,
  ariaLabel = "Miga de pan",
  className = "",
}: BreadcrumbProps) {
  return (
    <nav aria-label={ariaLabel} className={className}>
      <ol className="flex items-baseline gap-2 min-w-0">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <Fragment key={`${item.label}-${i}`}>
              {i > 0 && (
                <li aria-hidden="true" className="text-cream/30 shrink-0">
                  /
                </li>
              )}
              <li className={isLast ? "min-w-0" : "shrink-0"}>
                {item.to && !isLast ? (
                  <Link
                    to={item.to}
                    className="inline-block text-xs font-bold text-cream uppercase tracking-wider leading-5 underline decoration-cream/30 underline-offset-4 hover:text-brand hover:decoration-brand transition-colors"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current="page"
                    className="block text-xs font-bold text-cream uppercase tracking-wider leading-5 truncate"
                  >
                    {item.label}
                  </span>
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
