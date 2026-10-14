import { useId, type ReactNode } from "react";
import Card from "../../../ui/Card";
import Tabs, { type TabOption } from "../../../ui/Tabs";
import { useTabParam } from "./useTabParam";

interface ReportSectionProps {
  title: string;
  tabsLabel: string;
  /** Query param que guarda la tab activa, ej. "tab" o "tabSucursal". */
  paramKey: string;
  options: TabOption[];
  content: Record<string, ReactNode>;
}

/**
 * Sección de reportes del dashboard: título + Card con Tabs y panel.
 * Las dos secciones ("Reportes" y "Reportes por sucursal") usan este mismo
 * componente con distinto paramKey para no pisarse en la URL.
 */
export default function ReportSection({
  title,
  tabsLabel,
  paramKey,
  options,
  content,
}: ReportSectionProps) {
  const tabsId = useId();
  const [active, onChange] = useTabParam(paramKey, options);

  return (
    <div>
      <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
        {title}
      </h2>
      <Card className="rounded-20" padding="p-5">
        <Tabs
          id={tabsId}
          value={active}
          onChange={onChange}
          options={options}
          label={tabsLabel}
        />
        <div
          id={`${tabsId}-panel-${active}`}
          role="tabpanel"
          aria-labelledby={`${tabsId}-tab-${active}`}
          tabIndex={0}
          className="mt-5"
        >
          {content[active] ?? content[options[0].id]}
        </div>
      </Card>
    </div>
  );
}
