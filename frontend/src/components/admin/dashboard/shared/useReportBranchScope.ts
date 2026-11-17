import { useState } from "react";
import { useAdminBranches } from "../../../../hooks/useAdminBranches";

/**
 * Filtro de sucursal compartido por los reportes del dashboard.
 *
 * El administrador general elige entre todas las sucursales. El regional no
 * puede elegir: sus consultas quedan acotadas por el backend y la etiqueta
 * muestra siempre su sucursal asignada.
 */
export function useReportBranchScope() {
  const [branchId, setBranchId] = useState("");
  const { data, isRegional } = useAdminBranches({ page: 1, limit: 100 });
  const branches = data?.data ?? [];

  const scopedBranchName = isRegional ? branches[0]?.name : undefined;
  const selectedBranchName = branches.find((branch) => branch.id === branchId)
    ?.name;

  const branchLabel = isRegional
    ? scopedBranchName
      ? `sucursal ${scopedBranchName}`
      : "tu sucursal"
    : selectedBranchName
      ? `sucursal ${selectedBranchName}`
      : "todas las sucursales";

  return {
    branches,
    branchId,
    setBranchId,
    isRegional,
    queryBranchId: isRegional ? undefined : branchId || undefined,
    selectedBranchName: isRegional ? scopedBranchName : selectedBranchName,
    branchLabel,
  };
}
