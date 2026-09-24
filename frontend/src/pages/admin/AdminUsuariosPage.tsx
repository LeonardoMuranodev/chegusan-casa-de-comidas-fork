import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import SectionHeader from "../../components/ui/SectionHeader";
import { getErrorMessage } from "../../services/api";
import { useDeleteUser, useRoles, useUsers } from "../../services/admin";

const ACTIVE_FILTERS = [
  { value: "", label: "Todos", dot: "bg-cream/25" },
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Inactivos",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminUsuariosPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { confirm, alert } = useModal();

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
    isActive:
      isActive !== null && isActive !== "" ? isActive === "true" : undefined,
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

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar usuario",
      message: `¿Seguro que querés eliminar a ${target.name}? Esta acción no se puede deshacer.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    deleteUser.mutate(target.id, {
      onError: (err) => {
        void alert({ title: "Atención", message: getErrorMessage(err) });
      },
    });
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
    <>
      <SectionHeader
        level="h1"
        title="Usuarios"
        subtitle="Gestioná los usuarios del sistema."
        action={
          <Button
            to="/admin/usuarios/nuevo"
            variant="primary"
            size="md"
            className="self-start"
          >
            <UserPlus className="w-4 h-4" />
            Nuevo usuario
          </Button>
        }
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <div className="p-4 border-b border-cream/10 flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <InputSearch
              placeholder="Buscar por nombre, apellido o email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <Button type="submit" variant="primary" size="md">
              Buscar
            </Button>
          </form>

          <InputSelect
            value={roleId}
            onChange={(v) => updateParam("roleId", v)}
            options={[
              { value: "", label: "Todos los roles" },
              ...(roles?.map((r) => ({
                value: r.id,
                label: getRoleName(r.name),
              })) || []),
            ]}
            placeholder="Todos los roles"
            size="sm"
          />

          <InputSelect
            value={isActive || ""}
            onChange={(v) => updateParam("isActive", v)}
            options={ACTIVE_FILTERS.map((f) => ({
              value: f.value,
              label: f.label,
              dotClass: f.dot,
            }))}
            size="sm"
          />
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
            <ErrorState
              title="Error al cargar usuarios"
              error={error}
              onRetry={() => refetch()}
            />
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
                  <th className="text-left px-4 py-3 font-bold hidden sm:table-cell">
                    Teléfono
                  </th>
                  <th className="text-left px-4 py-3 font-bold">Rol</th>
                  <th className="text-left px-4 py-3 font-bold hidden md:table-cell">
                    Estado
                  </th>
                  <th className="text-left px-4 py-3 font-bold hidden lg:table-cell">
                    Dirección
                  </th>
                  <th className="text-left px-4 py-3 font-bold hidden lg:table-cell">
                    Creado
                  </th>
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
                    <td className="px-4 py-3 text-cream/70 hidden sm:table-cell">
                      {u.phone}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.role.name === "administrador"
                            ? "primary"
                            : u.role.name === "delivery"
                              ? "emerald"
                              : "secondary"
                        }
                      >
                        {getRoleName(u.role.name)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <Badge variant={u.isActive ? "primary" : "gray"}>
                        {u.isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-cream/50 text-xs hidden lg:table-cell max-w-37.5 truncate">
                      {u.address || "—"}
                    </td>
                    <td className="px-4 py-3 text-cream/50 text-xs hidden lg:table-cell whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString("es-AR")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          to={`/admin/usuarios/${u.id}/editar`}
                          variant="primary"
                          size="iconSm"
                          aria-label="Editar"
                          title="Editar"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        {u.id !== currentUser?.id && (
                          <Button
                            onClick={() =>
                              handleDelete({
                                id: u.id,
                                name: `${u.first_name} ${u.last_name}`,
                              })
                            }
                            variant="primary"
                            size="iconSm"
                            aria-label="Eliminar"
                            title="Eliminar"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {data && data.pagination.total > 0 && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          shown={data.data.length}
          entityLabel="usuarios"
          onPrev={() => updateParam("page", String(page - 1))}
          onNext={() => updateParam("page", String(page + 1))}
        />
      )}
    </>
  );
}
