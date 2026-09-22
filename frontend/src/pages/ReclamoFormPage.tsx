import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Clock,
  PackageX,
  UtensilsCrossed,
  MessageCircle,
  CreditCard,
  Lightbulb,
  HelpCircle,
  CheckCircle2,
  ArrowLeft,
  Send,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import * as claimsService from '../services/claims';
import { ApiError, getErrorMessage } from '../services/api';
import { Input } from '../components/ui/Input';

const CLAIM_OPTIONS = [
  {
    id: 'PEDIDO_DEMORADO',
    label: 'Demora en la entrega',
    description: 'El pedido tardó más de lo pactado',
    icon: Clock,
  },
  {
    id: 'PRODUCTO_ERRONEO',
    label: 'Pedido incorrecto o incompleto',
    description: 'Faltó algún producto o llegó equivocado',
    icon: PackageX,
  },
  {
    id: 'CALIDAD_ALIMENTOS',
    label: 'Calidad de la comida',
    description: 'Temperatura, cocción o estado del producto',
    icon: UtensilsCrossed,
  },
  {
    id: 'ATENCION_AL_CLIENTE',
    label: 'Atención al cliente',
    description: 'Inconvenientes con el personal o repartidor',
    icon: MessageCircle,
  },
  {
    id: 'PROBLEMA_PAGO',
    label: 'Problema con el pago',
    description: 'Doble cobro, error en tarjeta o vuelto',
    icon: CreditCard,
  },
  {
    id: 'SUGERENCIA',
    label: 'Sugerencia o felicitación',
    description: 'Ideas de nuevos platos o mejoras',
    icon: Lightbulb,
  },
  {
    id: 'OTRO',
    label: 'Otro motivo',
    description: 'Cualquier otra consulta o reclamo',
    icon: HelpCircle,
  },
];

const claimSchema = z.object({
  type: z.string().min(1, { message: 'Por favor selecciona el motivo de tu reclamo.' }),
  orderNumber: z.string().optional(),
  subject: z
    .string()
    .trim()
    .min(3, { message: 'El asunto debe tener al menos 3 caracteres.' })
    .max(150, { message: 'Máximo 150 caracteres.' }),
  description: z
    .string()
    .trim()
    .min(10, { message: 'Por favor detalla tu reclamo con al menos 10 caracteres.' })
    .max(3000, { message: 'Máximo 3000 caracteres.' }),
  guestName: z.string().optional(),
  guestEmail: z.string().optional(),
  guestPhone: z.string().optional(),
});

type ClaimFormData = z.infer<typeof claimSchema>;

export default function ReclamoFormPage() {
  const { user, isAuthenticated } = useAuth();
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    setError,
    formState: { errors },
  } = useForm<ClaimFormData>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      type: 'PEDIDO_DEMORADO',
      guestName: user ? `${user.first_name} ${user.last_name || ''}`.trim() : '',
      guestEmail: user ? user.email : '',
      guestPhone: user ? user.phone : '',
    },
    mode: 'onTouched',
  });

  const selectedType = watch('type');

  const onSubmit = async (data: ClaimFormData) => {
    setServerError(null);

    // Si no está autenticado, validar que complete nombre y email
    if (!isAuthenticated) {
      if (!data.guestName || data.guestName.trim().length < 2) {
        setError('guestName', { type: 'manual', message: 'Ingresa tu nombre completo.' });
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!data.guestEmail || !emailRegex.test(data.guestEmail)) {
        setError('guestEmail', { type: 'manual', message: 'Ingresa un correo electrónico válido.' });
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await claimsService.createClaim({
        type: data.type,
        subject: data.subject,
        description: data.description,
        orderNumber: data.orderNumber ? data.orderNumber.trim() : null,
        guestName: !isAuthenticated ? data.guestName?.trim() : null,
        guestEmail: !isAuthenticated ? data.guestEmail?.trim() : null,
        guestPhone: !isAuthenticated ? data.guestPhone?.trim() : null,
      });

      setSubmitted(true);
      reset();
    } catch (err: any) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError(getErrorMessage(err));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-16 text-center animate-in fade-in duration-300">
        <div className="bg-cream/5 border border-cream/10 rounded-3xl p-8 sm:p-12 backdrop-blur-xl">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400 mb-6">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-cream uppercase tracking-wide">
            ¡Reclamo recibido!
          </h2>
          <p className="text-cream/70 text-sm sm:text-base mt-4 max-w-md mx-auto leading-relaxed">
            Hemos registrado tu mensaje con éxito. Nuestro equipo revisará lo ocurrido y se contactará con vos a la brevedad para brindarte una solución.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => setSubmitted(false)}
              className="px-6 py-3 rounded-full border border-cream/20 text-cream text-xs uppercase font-bold tracking-wider hover:bg-cream/10 transition cursor-pointer"
            >
              Enviar otro reclamo
            </button>
            <Link
              to="/"
              className="px-6 py-3 rounded-full bg-brand text-ink text-xs uppercase font-bold tracking-wider hover:brightness-110 transition shadow-lg shadow-brand/20 cursor-pointer"
            >
              Volver al inicio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8 mt-4">
      {/* Volver */}
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cream/60 hover:text-cream transition-colors mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al inicio
      </Link>

      <div className="bg-cream/5 backdrop-blur-xl text-cream rounded-3xl border border-cream/10 overflow-hidden shadow-2xl">
        {/* Header de la tarjeta */}
        <div className="bg-ink px-6 py-5 border-b border-cream/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <span className="font-display font-bold text-xl uppercase tracking-wider text-cream">
              Libro de Quejas y Sugerencias
            </span>
            <p className="text-xs text-cream/50 mt-0.5">
              Tu opinión nos ayuda a brindarte la mejor experiencia gastronómica.
            </p>
          </div>
          {isAuthenticated && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream/10 border border-cream/15 text-xs text-cream/80 w-fit">
              <UserCheck className="w-3.5 h-3.5 text-brand" />
              <span>{user?.first_name}</span>
            </div>
          )}
        </div>

        <form className="p-6 sm:p-8 grid gap-6" onSubmit={handleSubmit(onSubmit)} noValidate>
          {serverError && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs px-4 py-3 rounded-xl font-bold uppercase">
              {serverError}
            </div>
          )}

          {/* 1. Selección de motivo */}
          <div className="grid gap-2.5">
            <label className="text-xs font-bold tracking-widest uppercase text-cream/70">
              1. Seleccioná el motivo de tu contacto *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {CLAIM_OPTIONS.map(({ id, label, description, icon: Icon }) => {
                const isSelected = selectedType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setValue('type', id, { shouldValidate: true })}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                      isSelected
                        ? 'bg-brand/15 border-brand text-cream shadow-md shadow-brand/10'
                        : 'bg-white/5 border-cream/10 text-cream/70 hover:bg-white/10 hover:border-cream/20'
                    }`}
                  >
                    <div
                      className={`p-2 rounded-xl shrink-0 ${
                        isSelected ? 'bg-brand text-ink' : 'bg-white/10 text-cream/70'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold leading-snug">{label}</span>
                      <span className="block text-[11px] opacity-60 mt-0.5 leading-tight">
                        {description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {errors.type && (
              <span className="text-xs text-brand font-bold">{errors.type.message}</span>
            )}
          </div>

          {/* 2. Datos del reclamante (si no está autenticado) */}
          {!isAuthenticated && (
            <div className="grid gap-3 p-4 rounded-2xl bg-white/5 border border-cream/10">
              <span className="text-xs font-bold tracking-widest uppercase text-cream/70">
                2. Tus datos de contacto
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="grid gap-1">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                    Nombre completo *
                  </span>
                  <Input
                    type="text"
                    placeholder="Ej. Juan Pérez"
                    {...register('guestName')}
                    error={!!errors.guestName}
                  />
                  {errors.guestName && (
                    <span className="text-[11px] text-brand font-bold">
                      {errors.guestName.message}
                    </span>
                  )}
                </label>

                <label className="grid gap-1">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                    Email de contacto *
                  </span>
                  <Input
                    type="email"
                    placeholder="juan@ejemplo.com"
                    {...register('guestEmail')}
                    error={!!errors.guestEmail}
                  />
                  {errors.guestEmail && (
                    <span className="text-[11px] text-brand font-bold">
                      {errors.guestEmail.message}
                    </span>
                  )}
                </label>
              </div>

              <label className="grid gap-1">
                <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                  Teléfono (opcional)
                </span>
                <Input
                  type="tel"
                  placeholder="1145678900"
                  {...register('guestPhone')}
                  error={!!errors.guestPhone}
                />
              </label>
            </div>
          )}

          {/* 3. Detalle del reclamo */}
          <div className="grid gap-4">
            <span className="text-xs font-bold tracking-widest uppercase text-cream/70">
              {isAuthenticated ? '2. Detalle del reclamo' : '3. Detalle del reclamo'}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 grid gap-1">
                <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                  Asunto / Título breve *
                </span>
                <Input
                  type="text"
                  placeholder="Ej. Pedido #1234 llegó con 45 minutos de demora"
                  {...register('subject')}
                  error={!!errors.subject}
                />
                {errors.subject && (
                  <span className="text-[11px] text-brand font-bold">
                    {errors.subject.message}
                  </span>
                )}
              </label>

              <label className="grid gap-1">
                <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                  Nº Pedido (si aplica)
                </span>
                <Input
                  type="text"
                  placeholder="Ej. #0452"
                  {...register('orderNumber')}
                  error={!!errors.orderNumber}
                />
              </label>
            </div>

            <label className="grid gap-1">
              <span className="text-[11px] font-bold tracking-wider uppercase text-cream/60">
                Descripción detallada *
              </span>
              <textarea
                rows={5}
                placeholder="Contanos con el mayor detalle posible qué sucedió..."
                {...register('description')}
                className={`w-full bg-[#111111] border-1.5 ${errors.description ? 'border-brand' : 'border-white/20'} rounded-2xl p-4 text-white focus:outline-none focus:border-brand transition-colors text-[13px] resize-none`}
              />
              {errors.description && (
                <span className="text-[11px] text-brand font-bold">
                  {errors.description.message}
                </span>
              )}
            </label>
          </div>

          {/* Botón de Enviar */}
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-brand text-ink text-xs uppercase font-bold tracking-wider hover:brightness-110 active:scale-95 transition disabled:opacity-50 disabled:pointer-events-none shadow-lg shadow-brand/20 cursor-pointer"
            >
              {isSubmitting ? (
                <>Enviando reclamo...</>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Enviar Reclamo
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
