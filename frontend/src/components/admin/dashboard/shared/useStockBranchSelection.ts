import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../../context/AuthContext";
import { useAdminBranches } from "../../../../hooks/useAdminBranches";
import type { Branch } from "../../../../types/branch";
import { isRegionalAdmin } from "../../../../utils/roles";

const EMPTY_BRANCHES: Branch[] = [];

/**
 * Selección de sucursal para los reportes de stock del dashboard.
 *
 * Arranca en la sucursal del admin si está atado a una; si no, en la primera
 * sucursal activa. El estado es local a cada pestaña: al cambiar de pestaña la
 * selección vuelve al default.
 */
export function useStockBranchSelection() {
  const { user } = useAuth();
  const isRegional = isRegionalAdmin(user?.rol);
  const { data, isLoading } = useAdminBranches({ limit: 100, isActive: true });
  const branches = data?.data ?? EMPTY_BRANCHES;
  const [branchId, setBranchId] = useState("");

  useEffect(() => {
    if (branchId || isLoading || branches.length === 0) return;

    const preferred =
      user?.branchId && branches.some((branch) => branch.id === user.branchId)
        ? user.branchId
        : branches[0].id;

    setBranchId(preferred);
  }, [branchId, isLoading, branches, user?.branchId]);

  const branch = useMemo(
    () => branches.find((item) => item.id === branchId) ?? null,
    [branches, branchId],
  );

  return {
    branchId,
    setBranchId,
    branchName: branch?.name ?? "",
    branches,
    ready: Boolean(branchId),
    isLoadingBranches: isLoading,
    isRegional,
  };
}
