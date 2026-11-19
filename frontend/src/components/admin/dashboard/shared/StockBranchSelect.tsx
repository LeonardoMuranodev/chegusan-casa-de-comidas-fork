import ReportSelect from "./ReportSelect";
import type { Branch } from "../../../../types/branch";

interface StockBranchSelectProps {
  value: string;
  branches: Branch[];
  onChange: (branchId: string) => void;
}

/** Selector compacto de sucursal para las pestañas de stock del dashboard. */
export default function StockBranchSelect({
  value,
  branches,
  onChange,
}: StockBranchSelectProps) {
  if (branches.length === 0) return null;

  return (
    <ReportSelect
      label="Sucursal"
      ariaLabel="Seleccionar sucursal del reporte de stock"
      value={value}
      onChange={onChange}
      options={branches.map((branch) => ({
        value: branch.id,
        label: branch.name,
      }))}
    />
  );
}
