import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useUsers, useDeleteUser, useRoles } from "../../services/admin";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmModal from "../../components/ui/ConfirmModal";
import {
  UserPlus,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export default function AdminUsuariosPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const roleId = searchParams.get("roleId") || "";
  const isActive = searchParams.get("isActive");

  const [searchInput, setSearchInput] = useState(search);

  const { data, isLoading, error, refetch } = useUsers({
    page,
    limit,
    search: search || undefined,
    roleId: roleId || undefined,
    isActive: isActive !== null && isActive !== "" ? isActive === "true" : undefined,
  });

  const { data: roles } = useRoles();
  const deleteUser = useDeleteUser();

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam("search", searchInput.trim());
  };

  const handleDelete = () => {
    if (!confirmDelete) return;
    deleteUser.mutate(confirmDelete.id, {
      onError: (err) => {
        alert(getErrorMessage(err));
      },
    });
    setConfirmDelete(null);
  };

  const getRoleName = (roleName: string) => {
    const map: Record<string, string> = {
      administrador: "Admin",
      usuario: "Usuario",
      delivery: "Delivery",
    };
    return map[roleName] || roleName;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="font-display font-extrabold text-28 tracking-tight text-cream">
          Usuarios
        </h1>
        <Link
          to="/admin/usuarios/nuevo"
          className="bg-brand text-white rounded-full px-5 py-2.5 text-sm font-bold flex items-center gap-2 hover:opacity-90 transition self-start"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo usuario
        </Link>
      </div>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="p-4 border-b border-cream/10 flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cream/40" />
              <input
                type="text"
                placeholder="Buscar por nombre, apellido o email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full h-10 bg-cream/5 border border-cream/15 rounded-full pl-10 pr-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/50"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 bg-brand/15 border border-brand/25 text-brand rounded-full text-sm font-bold hover:bg-brand/25 transition cursor-pointer"
            >
              Buscar
            </button>
          </form>

          <select
            value={roleId}
            onChange={(e) => updateParam("roleId", e.target.value)}
            className="h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/50 cursor-pointer appearance-none min-w-[140px]"
          >
            <option value="">Todos los roles</option>
            {roles?.map((role) => (
              <option key={role.id} value={role.id} className="text-ink">
                {getRoleName(role.name)}
              </option>
            ))}
          </select>

          <select
            value={searchParams.get("isActive") || ""}
            onChange={(e) => updateParam("isActive", e.target.value)}
            className="h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream outline-none focus:border-brand/50 cursor-pointer appearance-none min-w-[120px]"
          >
            <option value="" className="text-ink">Todos</option>
            <option value="true" className="text-ink">Activos</option>
            <option value="false" className="text-ink">Inactivos</option>
          </select>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-12 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState title="Error al cargar usuarios" error={error} onRetry={() => refetch()} />
          </div>
        ) : !data?.data.length ? (
          <div className="p-8 text-center text-cream/40 text-sm font-bold">
            No hay usuarios para mostrar.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cream/10 text-cream/50 text-xs tracking-wider uppercase">
                  <th className="text-left px-4 py-3 font-bold">Nombre</th>
                  <th className="text-left px-4 py-3 font-bold">Email</th>
                  <th className="text-left px-4 py-3 font-bold hidden sm:table-cell">Teléfono</th>
                  <th className="text-left px-4 py-3 font-bold">Rol</th>
                  <th className="text-left px-4 py-3 font-bold hidden md:table-cell">Estado</th>
                  <th className="text-left px-4 py-3 font-bold hidden lg:table-cell">Dirección</th>
                  <th className="text-left px-4 py-3 font-bold hidden lg:table-cell">Creado</th>
                  <th className="text-right px-4 py-3 font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((u) => (
                  <tr
                    key={u.id}
                    className="border-b border-cream/5 hover:bg-cream/5 transition-colors"
                  >
                    <td className="px-4 py-3 text-cream font-bold whitespace-nowrap">
                      {u.first_name} {u.last_name}
                    </td>
                    <td className="px-4 py-3 text-cream/70">{u.email}</td>
                    <td className="px-4 py-3 text-cream/70 hidden sm:table-cell">{u.phone}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.role.name === "administrador"
                            ? "bg-brand/15 text-brand border border-brand/25"
                            : u.role.name === "delivery"
                              ? "bg-cyan/15 text-cyan border border-cyan/25"
                              : "bg-emerald/15 text-emerald border border-emerald/25"
                        }`}
                      >
                        {getRoleName(u.role.name)}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          u.isActive
                            ? "bg-emerald/15 text-emerald border border-emerald/25"
                            : "bg-cream/10 text-cream/50 border border-cream/15"
                        }`}
                      >
                        {u.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-cream/50 text-xs hidden lg:table-cell max-w-[150px] truncate">
                      {u.address || "—"}
                    </td>
                    <td className="px-4 py-3 text-cream/50 text-xs hidden lg:table-cell whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString("es-AR")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/admin/usuarios/${u.id}/editar`}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-brand hover:bg-brand/10 transition"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Link>
                        {u.id !== currentUser?.id && (
                          <button
                            onClick={() =>
                              setConfirmDelete({
                                id: u.id,
                                name: `${u.first_name} ${u.last_name}`,
                              })
                            }
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.pagination.totalPages > 1 && (
          <div className="p-4 border-t border-cream/10 flex items-center justify-between text-sm text-cream/50">
            <span className="font-bold">
              {data.pagination.total} usuario{data.pagination.total !== 1 ? "s" : ""}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => updateParam("page", String(page - 1))}
                disabled={page <= 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-cream/15 hover:bg-cream/10 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-cream">
                {page} / {data.pagination.totalPages}
              </span>
              <button
                onClick={() => updateParam("page", String(page + 1))}
                disabled={page >= data.pagination.totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center border border-cream/15 hover:bg-cream/10 transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar usuario"
        message={`¿Seguro que querés eliminar a ${confirmDelete?.name}? Esta acción no se puede deshacer.`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
