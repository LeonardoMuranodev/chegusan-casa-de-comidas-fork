import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  MessageSquareWarning,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Eye,
  Filter,
  User,
  Phone,
  Mail,
  Receipt,
  X,
  RefreshCw,
  Check,
  ChevronDown
} from 'lucide-react';
import * as claimsService from '../../services/claims';
import { ClaimItem } from '../../services/claims';
import { getErrorMessage } from '../../services/api';

const STATUS_CONFIG: Record<
  string,
  { label: string; badgeClass: string; dotClass: string; icon: any }
> = {
  PENDIENTE: {
    label: 'Pendiente',
    badgeClass: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
    dotClass: 'bg-amber-400',
    icon: Clock,
  },
  EN_REVISION: {
    label: 'En revisión',
    badgeClass: 'bg-sky-500/10 border-sky-500/30 text-sky-400',
    dotClass: 'bg-sky-400',
    icon: AlertTriangle,
  },
  RESUELTO: {
    label: 'Resuelto',
    badgeClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
    dotClass: 'bg-emerald-400',
    icon: CheckCircle2,
  },
  DESESTIMADO: {
    label: 'Desestimado',
    badgeClass: 'bg-zinc-500/10 border-zinc-500/30 text-zinc-400',
    dotClass: 'bg-zinc-400',
    icon: XCircle,
  },
};

const TYPE_LABELS: Record<string, string> = {
  PEDIDO_DEMORADO: 'Demora en la entrega',
  PRODUCTO_ERRONEO: 'Pedido incorrecto / incompleto',
  CALIDAD_ALIMENTOS: 'Calidad de comida',
  ATENCION_AL_CLIENTE: 'Atención al cliente',
  PROBLEMA_PAGO: 'Problema con el pago',
  SUGERENCIA: 'Sugerencia / Mejora',
  OTRO: 'Otro motivo',
};

const STATUS_OPTIONS = [
  { value: 'TODOS', label: 'Todos los estados', dot: 'bg-cream/25' },
  { value: 'PENDIENTE', label: 'Pendientes', dot: 'bg-amber-400' },
  { value: 'EN_REVISION', label: 'En revisión', dot: 'bg-sky-400' },
  { value: 'RESUELTO', label: 'Resueltos', dot: 'bg-emerald-400' },
  { value: 'DESESTIMADO', label: 'Desestimados', dot: 'bg-zinc-400' },
];

const TYPE_OPTIONS = [
  { value: 'TODOS', label: 'Todos los tipos', dot: 'bg-cream/25' },
  { value: 'PEDIDO_DEMORADO', label: 'Demora en entrega', dot: 'bg-brand' },
  { value: 'PRODUCTO_ERRONEO', label: 'Pedido incorrecto / incompleto', dot: 'bg-brand' },
  { value: 'CALIDAD_ALIMENTOS', label: 'Calidad de comida', dot: 'bg-brand' },
  { value: 'ATENCION_AL_CLIENTE', label: 'Atención al cliente', dot: 'bg-brand' },
  { value: 'PROBLEMA_PAGO', label: 'Problema con el pago', dot: 'bg-brand' },
  { value: 'SUGERENCIA', label: 'Sugerencia', dot: 'bg-brand' },
  { value: 'OTRO', label: 'Otro motivo', dot: 'bg-brand' },
];

const EDIT_STATUS_OPTIONS = [
  { value: 'PENDIENTE', label: 'PENDIENTE', dot: 'bg-amber-400' },
  { value: 'EN_REVISION', label: 'EN REVISIÓN', dot: 'bg-sky-400' },
  { value: 'RESUELTO', label: 'RESUELTO', dot: 'bg-emerald-400' },
  { value: 'DESESTIMADO', label: 'DESESTIMADO', dot: 'bg-zinc-400' },
];

export default function AdminReclamosPage() {
  const [claims, setClaims] = useState<ClaimItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filtros
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [typeFilter, setTypeFilter] = useState('TODOS');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  // Modal de Detalle y Gestión
  const [selectedClaim, setSelectedClaim] = useState<ClaimItem | null>(null);
  const [editStatus, setEditStatus] = useState<string>('PENDIENTE');
  const [editNotes, setEditNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [statusFilterOpen, setStatusFilterOpen] = useState(false);
  const [typeFilterOpen, setTypeFilterOpen] = useState(false);
  const [editStatusOpen, setEditStatusOpen] = useState(false);

  const fetchClaims = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await claimsService.getAdminClaims({
        status: statusFilter,
        type: typeFilter,
        search: appliedSearch,
      });
      setClaims(data.claims);
      setTotal(data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, appliedSearch]);

  useEffect(() => {
    fetchClaims();
  }, [fetchClaims]);

  const handleOpenModal = (claim: ClaimItem) => {
    setSelectedClaim(claim);
    setEditStatus(claim.status);
    setEditNotes(claim.adminNotes || '');
    setSaveSuccess(false);
    setEditStatusOpen(false);
  };

  const handleSaveResolution = async () => {
    if (!selectedClaim) return;
    setIsSaving(true);
    try {
      const res = await claimsService.updateAdminClaimStatus(selectedClaim.id, {
        status: editStatus,
        adminNotes: editNotes,
      });
      setSelectedClaim(res.claim);
      setClaims((prev) =>
        prev.map((c) => (c.id === selectedClaim.id ? { ...c, ...res.claim } : c))
      );
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      alert(getErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold font-display uppercase tracking-wider text-cream">
              Reclamos y Sugerencias
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand/20 border border-brand/30 text-brand font-bold">
              {total}
            </span>
          </div>
          <p className="text-xs text-cream/60 mt-1">
            Gestión de quejas, disconformidades y aportes enviados por los clientes.
          </p>
        </div>

        <button
          onClick={fetchClaims}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-cream/10 text-xs font-bold text-cream hover:bg-white/10 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Barra de Filtros y Búsqueda */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-2xl bg-surface/50 border border-cream/10">
        {/* Buscador */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(searchInput);
          }}
          className="relative"
        >
          <Search className="w-4 h-4 text-cream/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por cliente, pedido, asunto..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full h-10 bg-[#111111] border-1.5 border-white/20 rounded-xl pl-9 pr-3 text-xs text-white outline-none focus:border-brand transition"
          />
        </form>

        {/* Filtro por Estado */}
        <div className="relative flex items-center gap-2">
          <Filter className="w-4 h-4 text-cream/40 shrink-0" />
          <div className="relative w-full">
            <button
              type="button"
              onClick={() => {
                setStatusFilterOpen((o) => !o);
                setTypeFilterOpen(false);
              }}
              aria-haspopup="listbox"
              aria-expanded={statusFilterOpen}
              className="w-full h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer"
            >
              <span className="flex items-center gap-2 font-bold whitespace-nowrap">
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_OPTIONS.find(o => o.value === statusFilter)?.dot || 'bg-cream/25'}`} />
                {STATUS_OPTIONS.find(o => o.value === statusFilter)?.label}
              </span>
              <ChevronDown className={`flex-shrink-0 w-4 h-4 text-cream/50 transition-transform ${statusFilterOpen ? "rotate-180" : ""}`} />
            </button>

            {statusFilterOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setStatusFilterOpen(false)} />
                <div role="listbox" className="absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl">
                  {STATUS_OPTIONS.map((f) => {
                    const selected = f.value === statusFilter;
                    return (
                      <button
                        key={f.value}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setStatusFilter(f.value);
                          setStatusFilterOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                          selected ? "bg-brand/15 text-brand" : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${f.dot}`} />
                          {f.label}
                        </span>
                        {selected && <Check className="w-4 h-4 flex-shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Filtro por Tipo */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setTypeFilterOpen((o) => !o);
              setStatusFilterOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={typeFilterOpen}
            className="w-full h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer"
          >
            <span className="flex items-center gap-2 font-bold whitespace-nowrap">
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${TYPE_OPTIONS.find(o => o.value === typeFilter)?.dot || 'bg-cream/25'}`} />
              {TYPE_OPTIONS.find(o => o.value === typeFilter)?.label}
            </span>
            <ChevronDown className={`flex-shrink-0 w-4 h-4 text-cream/50 transition-transform ${typeFilterOpen ? "rotate-180" : ""}`} />
          </button>

          {typeFilterOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setTypeFilterOpen(false)} />
              <div role="listbox" className="absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl">
                {TYPE_OPTIONS.map((f) => {
                  const selected = f.value === typeFilter;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setTypeFilter(f.value);
                        setTypeFilterOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                        selected ? "bg-brand/15 text-brand" : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${f.dot}`} />
                        {f.label}
                      </span>
                      {selected && <Check className="w-4 h-4 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tabla de Reclamos */}
      <div className="bg-surface/30 border border-cream/10 rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs font-bold uppercase tracking-wider text-cream/50 flex flex-col items-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-brand" />
            Cargando reclamos...
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-red-400 font-bold">
            {error}
          </div>
        ) : claims.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquareWarning className="w-8 h-8 text-cream/20 mx-auto mb-2" />
            <p className="text-xs font-bold uppercase tracking-wider text-cream/50">
              No se encontraron reclamos con los filtros seleccionados
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-cream/80">
              <thead className="bg-white/5 border-b border-cream/10 text-[11px] font-bold tracking-wider uppercase text-cream/50">
                <tr>
                  <th className="p-3.5">Fecha</th>
                  <th className="p-3.5">Tipo</th>
                  <th className="p-3.5">Asunto / Pedido</th>
                  <th className="p-3.5">Cliente</th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/5">
                {claims.map((claim) => {
                  const statusInfo = STATUS_CONFIG[claim.status] || STATUS_CONFIG.PENDIENTE;
                  const clientName = claim.user
                    ? `${claim.user.first_name} ${claim.user.last_name || ''}`.trim()
                    : claim.guestName || 'Anónimo';
                  const clientEmail = claim.user ? claim.user.email : claim.guestEmail;

                  return (
                    <tr key={claim.id} className="hover:bg-white/5 transition-colors">
                      <td className="p-3.5 whitespace-nowrap text-cream/60">
                        {new Date(claim.createdAt).toLocaleDateString('es-AR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="p-3.5">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-white/5 border border-cream/10 text-[11px] font-bold text-cream/90 whitespace-nowrap">
                          {TYPE_LABELS[claim.type] || claim.type}
                        </span>
                      </td>

                      <td className="p-3.5 max-w-xs">
                        <div className="font-bold text-cream truncate">{claim.subject}</div>
                        {claim.orderNumber && (
                          <div className="text-[11px] text-brand flex items-center gap-1 mt-0.5">
                            <Receipt className="w-3 h-3" />
                            Pedido #{claim.orderNumber}
                          </div>
                        )}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <div className="font-bold text-cream flex items-center gap-1.5">
                          {clientName}
                          {claim.user ? (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-brand/20 text-brand font-bold">
                              Reg
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-cream/60">
                              Inv
                            </span>
                          )}
                        </div>
                        {clientEmail && (
                          <div className="text-[11px] text-cream/50 mt-0.5">{clientEmail}</div>
                        )}
                      </td>

                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold ${statusInfo.badgeClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotClass}`} />
                          {statusInfo.label}
                        </span>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleOpenModal(claim)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 border border-cream/10 text-xs font-bold text-cream hover:bg-brand hover:text-ink hover:border-brand transition cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Gestionar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Detalle y Gestión */}
      {selectedClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-cream/20 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Header Modal */}
            <div className="p-6 border-b border-cream/10 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-brand">
                  Detalle del Reclamo
                </span>
                <h3 className="text-lg font-bold font-display uppercase tracking-wider text-cream mt-0.5">
                  {selectedClaim.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedClaim(null)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-cream/60 hover:text-cream transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Contenido del Modal */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Metadatos del Reclamo */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-white/5 border border-cream/10">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cream/50 block">
                    Tipo
                  </span>
                  <span className="font-bold text-cream mt-0.5 block">
                    {TYPE_LABELS[selectedClaim.type] || selectedClaim.type}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cream/50 block">
                    Pedido
                  </span>
                  <span className="font-bold text-cream mt-0.5 block">
                    {selectedClaim.orderNumber ? `#${selectedClaim.orderNumber}` : 'No especificado'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cream/50 block">
                    Fecha de Envío
                  </span>
                  <span className="font-bold text-cream mt-0.5 block">
                    {new Date(selectedClaim.createdAt).toLocaleString('es-AR')}
                  </span>
                </div>
              </div>

              {/* Datos del Cliente */}
              <div className="p-4 rounded-2xl bg-white/5 border border-cream/10 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cream/50 block">
                  Información del Solicitante
                </span>
                <div className="flex flex-wrap gap-4 pt-1">
                  <div className="flex items-center gap-1.5 text-cream">
                    <User className="w-3.5 h-3.5 text-brand" />
                    <span className="font-bold">
                      {selectedClaim.user
                        ? `${selectedClaim.user.first_name} ${selectedClaim.user.last_name || ''}`.trim()
                        : selectedClaim.guestName || 'Anónimo'}
                    </span>
                    {selectedClaim.user && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-brand/20 text-brand font-bold">
                        Usuario Registrado
                      </span>
                    )}
                  </div>
                  {(selectedClaim.user?.email || selectedClaim.guestEmail) && (
                    <div className="flex items-center gap-1.5 text-cream/80">
                      <Mail className="w-3.5 h-3.5 text-cream/50" />
                      <span>{selectedClaim.user?.email || selectedClaim.guestEmail}</span>
                    </div>
                  )}
                  {(selectedClaim.user?.phone || selectedClaim.guestPhone) && (
                    <div className="flex items-center gap-1.5 text-cream/80">
                      <Phone className="w-3.5 h-3.5 text-cream/50" />
                      <span>{selectedClaim.user?.phone || selectedClaim.guestPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Descripción completa */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cream/60">
                  Descripción enviada por el cliente:
                </span>
                <div className="p-4 rounded-2xl bg-white/5 border border-cream/10 text-cream/90 leading-relaxed whitespace-pre-wrap">
                  {selectedClaim.description}
                </div>
              </div>

              {/* Formulario de Gestión del Admin */}
              <div className="p-5 rounded-2xl bg-brand/5 border border-brand/20 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand">
                    Resolución y Estado
                  </span>
                  {saveSuccess && (
                    <span className="text-xs text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Cambios guardados
                    </span>
                  )}
                </div>

                <div className="grid gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-cream/70">
                    Cambiar Estado
                  </label>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setEditStatusOpen((o) => !o)}
                      aria-haspopup="listbox"
                      aria-expanded={editStatusOpen}
                      className="w-full h-10 bg-cream/5 border-1.5 border-cream/15 rounded-full pl-4 pr-3 flex items-center justify-between gap-2 text-sm text-cream outline-none focus:border-brand/60 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-bold whitespace-nowrap">
                        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${EDIT_STATUS_OPTIONS.find(o => o.value === editStatus)?.dot || 'bg-cream/25'}`} />
                        {EDIT_STATUS_OPTIONS.find(o => o.value === editStatus)?.label}
                      </span>
                      <ChevronDown className={`flex-shrink-0 w-4 h-4 text-cream/50 transition-transform ${editStatusOpen ? "rotate-180" : ""}`} />
                    </button>

                    {editStatusOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setEditStatusOpen(false)} />
                        <div role="listbox" className="absolute z-50 mt-2 w-full min-w-[160px] bg-surface border border-cream/13 rounded-2xl p-1.5 shadow-2xl">
                          {EDIT_STATUS_OPTIONS.map((f) => {
                            const selected = f.value === editStatus;
                            return (
                              <button
                                key={f.value}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => {
                                  setEditStatus(f.value);
                                  setEditStatusOpen(false);
                                }}
                                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                                  selected ? "bg-brand/15 text-brand" : "text-cream/70 hover:bg-cream/5 hover:text-cream"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${f.dot}`} />
                                  {f.label}
                                </span>
                                {selected && <Check className="w-4 h-4 flex-shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-cream/70">
                    Notas internas / Resolución
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Escribí notas internas sobre cómo se gestionó o resolvió el reclamo..."
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="p-3 bg-[#111111] border-1.5 border-white/20 rounded-xl text-xs text-white outline-none focus:border-brand resize-none leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Footer Modal */}
            <div className="p-4 border-t border-cream/10 flex justify-end gap-2 bg-surface/50">
              <button
                onClick={() => setSelectedClaim(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-cream/70 hover:text-cream transition cursor-pointer"
              >
                Cerrar
              </button>
              <button
                onClick={handleSaveResolution}
                disabled={isSaving}
                className="px-6 py-2 rounded-xl bg-brand text-ink text-xs font-bold uppercase tracking-wider hover:brightness-110 transition disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
