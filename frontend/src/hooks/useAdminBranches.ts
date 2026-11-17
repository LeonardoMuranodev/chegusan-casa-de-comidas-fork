import { useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { useBranches } from "../services/branches";
import { isRegionalAdmin } from "../utils/roles";
import type { BranchesQuery } from "../types/branch";

/**
 * Sucursales visibles para el panel: el administrador general ve todas y el
 * regional solo la suya. El backend ya acota sus endpoints, pero los selectores
 * no deben ofrecer sucursales fuera de alcance.
 */
export function useAdminBranches(query: BranchesQuery = {}) {
  const { user } = useAuth();
  const result = useBranches(query);
  const regional = isRegionalAdmin(user?.rol);
  const scopedBranchId = regional ? user?.branchId ?? null : null;

  const branches = useMemo(() => {
    const all = result.data?.data ?? [];
    if (!regional) return all;
    return all.filter((branch) => branch.id === scopedBranchId);
  }, [regional, result.data, scopedBranchId]);

  const data = useMemo(() => {
    if (!result.data) return result.data;
    return {
      ...result.data,
      data: branches,
      pagination: {
        ...result.data.pagination,
        total: branches.length,
        totalPages: branches.length > 0 ? 1 : 0,
      },
    };
  }, [branches, result.data]);

  return {
    ...result,
    data,
    branches,
    isRegional: regional,
    scopedBranchId,
  };
}
