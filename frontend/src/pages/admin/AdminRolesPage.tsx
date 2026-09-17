import { useState } from "react";
import { useRoles, useCreateRole, useUpdateRole, useDeleteRole } from "../../services/admin";
import { getErrorMessage } from "../../services/api";
import ErrorState from "../../components/ui/ErrorState";
import ConfirmModal from "../../components/ui/ConfirmModal";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";

const SYSTEM_ROLES = ["usuario", "administrador"];

export default function AdminRolesPage() {
  const { data: roles, isLoading, error, refetch } = useRoles();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();

  const [newRoleName, setNewRoleName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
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

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setServerError(null);
    try {
      await deleteRole.mutateAsync(confirmDelete.id);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
    setConfirmDelete(null);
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
    <div className="max-w-4xl mx-auto">
      <h1 className="font-display font-extrabold text-28 tracking-tight text-cream mb-6">
        Roles
      </h1>

      <div className="bg-cream/5 backdrop-blur-xl border border-cream/13 rounded-20 overflow-hidden">
        <form onSubmit={handleCreate} className="p-4 border-b border-cream/10 flex gap-3">
          <input
            type="text"
            placeholder="Nombre del nuevo rol..."
            value={newRoleName}
            onChange={(e) => setNewRoleName(e.target.value)}
            className="flex-1 h-10 bg-cream/5 border border-cream/15 rounded-full px-4 text-sm text-cream placeholder:text-cream/40 outline-none focus:border-brand/50"
          />
          <button
            type="submit"
            disabled={!newRoleName.trim() || createRole.isPending}
            className="h-10 px-4 bg-brand text-white rounded-full text-sm font-bold flex items-center gap-2 hover:opacity-90 transition disabled:opacity-50 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Crear
          </button>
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
            <ErrorState title="Error al cargar roles" error={error} onRetry={() => refetch()} />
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
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold min-w-[80px] text-center ${
                      role.name === "administrador"
                        ? "bg-brand/15 text-brand border border-brand/25"
                        : role.name === "delivery"
                          ? "bg-cyan/15 text-cyan border border-cyan/25"
                          : "bg-emerald/15 text-emerald border border-emerald/25"
                    }`}
                  >
                    {role.name}
                  </span>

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
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdate(role.id);
                            if (e.key === "Escape") cancelEdit();
                          }}
                          className="h-8 bg-cream/10 border border-cream/20 rounded-full px-3 text-sm text-cream outline-none focus:border-brand/50 w-40"
                          autoFocus
                        />
                        <button
                          onClick={() => handleUpdate(role.id)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-emerald hover:bg-emerald/10 transition cursor-pointer"
                          title="Guardar"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:bg-cream/10 transition cursor-pointer"
                          title="Cancelar"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        {!isSystem && (
                          <>
                            <button
                              onClick={() => startEdit(role.id, role.name)}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-brand hover:bg-brand/10 transition cursor-pointer"
                              title="Renombrar"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete({ id: role.id, name: role.name })}
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-cream/50 hover:text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                              title="Eliminar"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

      <ConfirmModal
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Eliminar rol"
        message={`¿Seguro que querés eliminar el rol "${confirmDelete?.name}"? No se puede eliminar si tiene usuarios asignados.`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
