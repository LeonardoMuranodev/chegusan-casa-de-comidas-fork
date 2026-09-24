import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import { Input } from "../../components/ui/Input";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import {
  useCreateRole,
  useDeleteRole,
  useRoles,
  useUpdateRole,
} from "../../services/admin";

const SYSTEM_ROLES = ["usuario", "administrador"];

export default function AdminRolesPage() {
  const { data: roles, isLoading, error, refetch } = useRoles();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [newRoleName, setNewRoleName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const { confirm } = useModal();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newRoleName.trim();
    if (!name) return;
    setServerError(null);
    try {
      await createRole.mutateAsync({ name });
      setNewRoleName("");
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  const handleUpdate = async (id: string) => {
    const name = editingName.trim();
    if (!name) return;
    setServerError(null);
    try {
      await updateRole.mutateAsync({ id, name });
      setEditingId(null);
      setEditingName("");
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  const handleDelete = async (target: { id: string; name: string }) => {
    const ok = await confirm({
      title: "Eliminar rol",
      message: `¿Seguro que querés eliminar el rol "${target.name}"? No se puede eliminar si tiene usuarios asignados.`,
      confirmLabel: "Eliminar",
    });
    if (!ok) return;
    setServerError(null);
    try {
      await deleteRole.mutateAsync(target.id);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  const startEdit = (id: string, name: string) => {
    setEditingId(id);
    setEditingName(name);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingName("");
  };

  return (
    <>
      <SectionHeader
        level="h1"
        title="Roles"
        subtitle="Definí los roles y sus accesos."
      />

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <form
          onSubmit={handleCreate}
          className="p-4 border-b border-cream/10 flex gap-3"
        >
          <Input
            placeholder="Nombre del nuevo rol..."
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={!newRoleName.trim() || createRole.isPending}
            variant="primary"
          >
            <Plus className="w-4 h-4" />
            Crear
          </Button>
        </form>

        {serverError && (
          <div className="px-4 py-2 bg-red-500/10 border-b border-red-500/20 text-red-400 text-xs font-bold">
            {serverError}
          </div>
        )}

        {isLoading ? (
          <div className="p-8">
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 bg-cream/5 rounded-xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="p-8">
            <ErrorState
              title="Error al cargar roles"
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : !roles?.length ? (
          <div className="p-8 text-center text-cream/40 text-sm font-bold">
            No hay roles creados.
          </div>
        ) : (
          <div className="divide-y divide-cream/5">
            {roles.map((role) => {
              const isSystem = SYSTEM_ROLES.includes(role.name);
              const isEditing = editingId === role.id;

              return (
                <div
                  key={role.id}
                  className="px-4 py-3 flex items-center gap-3 hover:bg-cream/5 transition-colors"
                >
                  <Badge
                    variant={
                      role.name === "administrador"
                        ? "primary"
                        : role.name === "delivery"
                          ? "emerald"
                          : "secondary"
                    }
                  >
                    {role.name}
                  </Badge>

                  {isSystem && (
                    <span className="text-[11px] font-bold text-cream/30 tracking-wider uppercase">
                      Sistema
                    </span>
                  )}

                  <span className="text-xs text-cream/30 ml-auto hidden sm:block">
                    {new Date(role.createdAt).toLocaleDateString("es-AR")}
                  </span>

                  <div className="flex items-center gap-1 ml-auto sm:ml-0">
                    {isEditing ? (
                      <>
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdate(role.id);
                            if (e.key === "Escape") cancelEdit();
                          }}
                          className="w-40"
                          autoFocus
                        />
                        <Button
                          onClick={() => handleUpdate(role.id)}
                          variant="primary"
                          size="iconSm"
                          aria-label="Guardar"
                          title="Guardar"
                        >
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button
                          onClick={cancelEdit}
                          variant="primary"
                          size="iconSm"
                          aria-label="Cancelar"
                          title="Cancelar"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </>
                    ) : (
                      <>
                        {!isSystem && (
                          <>
                            <Button
                              onClick={() => startEdit(role.id, role.name)}
                              variant="primary"
                              size="iconSm"
                              aria-label="Renombrar"
                              title="Renombrar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              onClick={() =>
                                handleDelete({ id: role.id, name: role.name })
                              }
                              variant="primary"
                              size="iconSm"
                              aria-label="Eliminar"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
