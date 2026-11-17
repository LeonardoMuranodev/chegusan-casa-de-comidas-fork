import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil, ToggleLeft, ToggleRight, UserPlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useModal } from "../../context/ModalContext";
import { useConfirm } from "../../hooks/useConfirm";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import EmptyState from "../../components/ui/EmptyState";
import { InputSearch } from "../../components/ui/InputSearch";
import { InputSelect } from "../../components/ui/InputSelect";
import Pagination from "../../components/ui/Pagination";
import RowActions from "../../components/ui/RowActions";
import SectionHeader from "../../components/ui/SectionHeader";
import { getErrorMessage } from "../../services/api";
import {
  useRoles,
  useSetUserActive,
  useUsers,
} from "../../services/admin";

// Por defecto solo se muestran los usuarios activos; los desactivados se ven
// eligiendo "Desactivados" en el filtro.
const STATUS_FILTERS = [
  { value: "true", label: "Activos", dot: "bg-emerald-400" },
  {
    value: "false",
    label: "Desactivados",
    dot: "bg-cream/10 border border-cream/25",
  },
];

export default function AdminUsuariosPage() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { alert } = useModal();
  const { confirmAction } = useConfirm();

  const page = Number(searchParams.get("page")) || 1;
  const limit = Number(searchParams.get("limit")) || 20;
  const search = searchParams.get("search") || "";
  const roleId = searchParams.get("roleId") || "";
  const statusParam = searchParams.get("isActive");
  const statusFilter = statusParam === "false" ? "false" : "true";

  const [searchInput, setSearchInput] = useState(search);

  // Debounce 300ms: filtra mientras se escribe (el Enter aplica al instante).
  useEffect(() => {
    const t = setTimeout(() => {
      const cur = searchParams.get("search") || "";
      if (searchInput.trim() !== cur) {
        updateParam("search", searchInput.trim());
      }
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  useEffect(() => setSearchInput(search), [search]);

  const { data, isLoading, error, refetch } = useUsers({
    page,
    limit,
    search: search || undefined,
    roleId: roleId || undefined,
    isActive: statusFilter === "true",
  });

  const { data: roles } = useRoles();
  const setUserActive = useSetUserActive();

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

  const handleSetStatus = async (target: {
    id: string;
    name: string;
    active: boolean;
  }) => {
    if (!target.active) {
      setUserActive.mutate(
        { id: target.id, isActive: true },
        {
          onError: (err) => {
            void alert({ title: "Atención", message: getErrorMessage(err) });
          },
        },
      );
      return;
    }
    const ok = await confirmAction({
      title: "Desactivar usuario",
      message: `¿Seguro que querés desactivar a ${target.name}? No podrá iniciar sesión hasta que lo vuelvas a activar.`,
      confirmLabel: "Desactivar",
    });
    if (!ok) return;
    setUserActive.mutate(
      { id: target.id, isActive: false },
      {
        onError: (err) => {
          void alert({ title: "Atención", message: getErrorMessage(err) });
        },
      },
    );
  };

  const getStatusLabel = (userActive: boolean) =>
    userActive ? "Activo" : "Desactivado";

  const getStatusVariant = (userActive: boolean) =>
    userActive ? "primary" : "gray";

  const getRoleName = (roleName: string) => {
    const map: Record<string, string> = {
      administrador: "Admin",
      "administrador regional": "Admin Regional",
      usuario: "Usuario",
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
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Nuevo usuario
          </Button>
        }
      />

      <div className="flex flex-col lg:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <InputSearch
              placeholder="Buscar por nombre, apellido o email..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              aria-label="Buscar por nombre, apellido o email"
            />
          </form>

        <div className="flex flex-col sm:flex-row gap-3">
          <InputSelect
            value={roleId}
            onChange={(value) => updateParam("roleId", value)}
            aria-label="Filtrar por rol"
            options={[
              { value: "", label: "Todos los roles" },
              ...(roles?.map((role) => ({
                value: role.id,
                label: getRoleName(role.name),
              })) || []),
            ]}
            placeholder="Todos los roles"
            size="sm"
            containerClassName="w-full sm:w-auto sm:min-w-[215px]"
          />

          <InputSelect
            value={statusFilter}
            onChange={(value) => updateParam("isActive", value)}
            aria-label="Filtrar por estado"
            options={STATUS_FILTERS.map((filter) => ({
              value: filter.value,
              label: filter.label,
              dotClass: filter.dot,
            }))}
            size="sm"
            containerClassName="w-full sm:w-auto sm:min-w-[215px]"
          />
        </div>
      </div>

      <div className="bg-black text-cream rounded-28 border-1.5 border-white/20 overflow-hidden p-0">

        {isLoading ? (
          <div className="p-8 text-center text-cream/40">
            <div role="status" aria-label="Cargando…" className="animate-pulse motion-reduce:animate-none space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="h-12 bg-cream/5 rounded-xl" />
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
          <EmptyState title="No hay usuarios para mostrar." />
        ) : (
          <div role="table" aria-label="Usuarios">
            <div
              role="row"
              className="hidden md:grid grid-cols-[1.2fr_1.6fr_0.7fr_0.8fr_4rem] gap-2 bg-white/10 backdrop-blur-sm px-5 py-3 text-xs font-bold tracking-widest text-white/85 border-b border-white/10"
            >
              <span role="columnheader">Nombre</span>
              <span role="columnheader">Email</span>
              <span role="columnheader">Rol</span>
              <span role="columnheader">Estado</span>
              <span role="columnheader" className="text-right">
                Acciones
              </span>
            </div>
            <div className="divide-y divide-white/10">
              {data.data.map((user) => (
                <div
                  key={user.id}
                  role="row"
                  className="grid grid-cols-[auto_1fr] md:grid-cols-[1.2fr_1.6fr_0.7fr_0.8fr_4rem] gap-x-3 gap-y-2 md:gap-2 px-5 py-4 items-center hover:bg-white/[0.03] text-white transition-colors"
                >
                  <div role="cell" className="flex items-center justify-between gap-2 min-w-0 col-span-2 md:col-span-1">
                    <span className="text-sm font-semibold truncate">
                      {user.first_name} {user.last_name}
                    </span>
                    <span className="md:hidden shrink-0">
                      <Badge variant={getStatusVariant(user.isActive)}>
                        {getStatusLabel(user.isActive)}
                      </Badge>
                    </span>
                  </div>
                  <div
                    role="cell"
                    className="text-sm text-white font-semibold truncate"
                    title={user.email}
                  >
                    {user.email}
                  </div>
                  <div role="cell" className="flex flex-col items-start gap-1 min-w-0">
                    <Badge
                      variant={
                        user.role.name === "administrador"
                          ? "primary"
                          : "secondary"
                      }
                    >
                      {getRoleName(user.role.name)}
                    </Badge>
                    {user.role.name === "administrador regional" && user.branch?.name && (
                      <span
                        className="text-xs text-cream/70 font-medium truncate max-w-full"
                        title={`Sucursal: ${user.branch.name}`}
                      >
                        {user.branch.name}
                      </span>
                    )}
                  </div>
                  <div role="cell" className="hidden md:block">
                    <Badge variant={getStatusVariant(user.isActive)}>
                      {getStatusLabel(user.isActive)}
                    </Badge>
                  </div>
                  <div role="cell" className="col-span-2 md:col-span-1 flex items-center justify-end gap-1">
                    <RowActions
                      label={`Acciones de ${user.first_name} ${user.last_name}`}
                      items={
                        user.id === currentUser?.id
                          ? [
                              {
                                label: "Editar",
                                icon: (
                                  <Pencil
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                ),
                                to: "/admin/profile",
                              },
                            ]
                          : [
                              ...(user.isActive
                                ? [
                                    {
                                      label: "Desactivar",
                                      icon: (
                                        <ToggleLeft
                                          className="w-4 h-4"
                                          aria-hidden="true"
                                        />
                                      ),
                                      onClick: () =>
                                        handleSetStatus({
                                          id: user.id,
                                          name: `${user.first_name} ${user.last_name}`,
                                          active: true,
                                        }),
                                    },
                                  ]
                                : [
                                    {
                                      label: "Activar",
                                      icon: (
                                        <ToggleRight
                                          className="w-4 h-4"
                                          aria-hidden="true"
                                        />
                                      ),
                                      onClick: () =>
                                        handleSetStatus({
                                          id: user.id,
                                          name: `${user.first_name} ${user.last_name}`,
                                          active: false,
                                        }),
                                    },
                                  ]),
                            ]
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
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
          hrefForPage={(page) => {
            const next = new URLSearchParams(searchParams);
            if (page <= 1) next.delete("page");
            else next.set("page", String(page));
            const qs = next.toString();
            return qs ? `?${qs}` : "?";
          }}
        />
      )}
    </>
  );
}





