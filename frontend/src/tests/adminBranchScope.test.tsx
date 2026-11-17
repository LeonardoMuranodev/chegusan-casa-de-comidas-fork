import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAdminBranches } from "../hooks/useAdminBranches";
import { useAuth } from "../context/AuthContext";
import { useBranches } from "../services/branches";

vi.mock("../context/AuthContext", () => ({ useAuth: vi.fn() }));
vi.mock("../services/branches", () => ({ useBranches: vi.fn() }));

const branches = [
  { id: "branch-1", name: "Casa Central" },
  { id: "branch-2", name: "Sucursal Norte" },
];

const branchResult = {
  data: {
    data: branches,
    pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
  },
  isLoading: false,
};

function mockAuth(rol: string, branchId: string | null) {
  vi.mocked(useAuth).mockReturnValue({
    user: { id: "1", first_name: "Admin", email: "a@a.com", rol, branchId },
    isAuthenticated: true,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  } as never);
}

describe("useAdminBranches", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useBranches).mockReturnValue(branchResult as never);
  });

  it("deja todas las sucursales al administrador general", () => {
    mockAuth("administrador", null);
    const { result } = renderHook(() => useAdminBranches());

    expect(result.current.isRegional).toBe(false);
    expect(result.current.branches).toHaveLength(2);
  });

  it("limita al regional a su sucursal asignada", () => {
    mockAuth("administrador regional", "branch-2");
    const { result } = renderHook(() => useAdminBranches());

    expect(result.current.isRegional).toBe(true);
    expect(result.current.scopedBranchId).toBe("branch-2");
    expect(result.current.branches.map((branch) => branch.id)).toEqual([
      "branch-2",
    ]);
    expect(result.current.data?.pagination.total).toBe(1);
  });
});
