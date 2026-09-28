import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import Badge from "../../components/ui/Badge";
import Breadcrumb from "../../components/ui/Breadcrumb";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import { InputSelect } from "../../components/ui/InputSelect";
import { InputTextarea } from "../../components/ui/InputTextarea";
import SectionHeader from "../../components/ui/SectionHeader";
import { useModal } from "../../context/ModalContext";
import { getErrorMessage } from "../../services/api";
import * as claimsService from "../../services/claims";
import { ClaimItem } from "../../services/claims";
import {
  EDIT_STATUS_OPTIONS,
  STATUS_CONFIG,
  TYPE_LABELS,
} from "./AdminReclamosPage";

export default function AdminReclamoDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { alert } = useModal();
  const [claim, setClaim] = useState<ClaimItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState<string>("PENDIENTE");
  const [editNotes, setEditNotes] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    claimsService
      .getAdminClaimById(id ?? "")
      .then((data) => {
        if (cancelled) return;
        setClaim(data);
        setEditStatus(data.status);
        setEditNotes(data.adminNotes || "");
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleSaveResolution = async () => {
    if (!claim) return;
    setIsSaving(true);
    try {
      const res = await claimsService.updateAdminClaimStatus(claim.id, {
        status: editStatus,
        adminNotes: editNotes,
      });
      setClaim(res.claim);
      setEditStatus(res.claim.status);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      void alert({ title: "Atención", message: getErrorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse motion-reduce:animate-none space-y-4" role="status" aria-label="Cargando reclamo">
        <div className="h-8 bg-cream/5 rounded-xl w-48" />
        <div className="h-40 bg-cream/5 rounded-20" />
        <div className="h-60 bg-cream/5 rounded-20" />
      </div>
    );
  }

  if (error || !claim) {
    return (
      <>
        <Breadcrumb
          items={[{ label: "Reclamos", to: "/admin/reclamos" }]}
        />
        <Card className="rounded-20 p-8 text-center">
          <p className="text-cream/60" role="alert">
            {error ?? "Reclamo no encontrado."}
          </p>
        </Card>
      </>
    );
  }

  const statusInfo = STATUS_CONFIG[claim.status] ?? STATUS_CONFIG.PENDIENTE;
  const shortId = claim.id.slice(0, 8).toUpperCase();

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Reclamos", to: "/admin/reclamos" },
          { label: `Reclamo #${shortId}` },
        ]}
      />

      <SectionHeader
        level="h1"
        title={
          <>
            Reclamo <span className="font-body tabular-nums">#{shortId}</span>
          </>
        }
        subtitle={TYPE_LABELS[claim.type] || claim.type}
        action={
          <Badge variant={statusInfo.variant}>
            {statusInfo.label}
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid gap-4">
        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Detalle del reclamo
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white">Tipo</dt>
              <dd className="text-white font-semibold">
                {TYPE_LABELS[claim.type] || claim.type}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Pedido</dt>
              <dd className="text-white font-semibold">
                {claim.orderNumber ? `#${claim.orderNumber}` : "No especificado"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white">Fecha de envío</dt>
              <dd className="text-white font-semibold">
                {new Date(claim.createdAt).toLocaleString("es-AR")}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Información del solicitante
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-white">Nombre</dt>
              <dd className="text-white font-semibold">
                {claim.user
                  ? `${claim.user.first_name} ${claim.user.last_name || ""}`.trim()
                  : claim.guestName || "Anónimo"}
              </dd>
            </div>
            {(claim.user?.email || claim.guestEmail) && (
              <div className="flex justify-between">
                <dt className="text-white">Email</dt>
                <dd className="text-white font-semibold">
                  {claim.user?.email || claim.guestEmail}
                </dd>
              </div>
            )}
            {(claim.user?.phone || claim.guestPhone) && (
              <div className="flex justify-between">
                <dt className="text-white">Teléfono</dt>
                <dd className="text-white font-semibold">
                  {claim.user?.phone || claim.guestPhone}
                </dd>
              </div>
            )}
          </dl>
        </Card>

        <Card className="rounded-20" padding="p-5">
          <h2 className="font-display font-bold text-white tracking-widest uppercase mb-3">
            Descripción enviada por el cliente
          </h2>
          <p className="text-white leading-relaxed whitespace-pre-wrap">
            {claim.description}
          </p>
        </Card>
        </div>

        <Card className="rounded-20 border-brand/20" padding="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-white tracking-widest uppercase">
              Resolución y estado
            </h2>
            {saveSuccess && (
              <span
                className="text-xs text-emerald-400 font-bold flex items-center gap-1"
                role="status"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Cambios guardados
              </span>
            )}
          </div>
          <div className="grid gap-4">
            <InputSelect
              label="Cambiar estado"
              value={editStatus}
              onChange={setEditStatus}
              options={EDIT_STATUS_OPTIONS.map((filter) => ({
                value: filter.value,
                label: filter.label,
                dotClass: filter.dot,
              }))}
              size="sm"
            />
            <InputTextarea
              label="Notas internas / resolución"
              placeholder="Escribí notas internas sobre cómo se gestionó o resolvió el reclamo..."
              value={editNotes}
              onChange={(event) => setEditNotes(event.target.value)}
              rows={3}
            />
            <div className="flex justify-end">
              <Button
                onClick={handleSaveResolution}
                disabled={isSaving}
                variant="primary"
                size="sm"
                className="min-h-[44px]"
              >
                {isSaving ? "Guardando..." : "Guardar cambios"}
              </Button>
            </div>
          </div>
        </Card>
      </div>

    </>
  );
}

