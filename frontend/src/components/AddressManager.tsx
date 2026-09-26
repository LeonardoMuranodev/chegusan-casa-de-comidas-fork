import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { MapPin, Plus, Trash2, Star, Check } from "lucide-react";
import Button from "./ui/Button";
import { Input } from "./ui/Input";
import FieldError from "./ui/FieldError";
import * as addressService from "../services/address";

const addressSchema = z.object({
  street: z
    .string({ required_error: "La calle es obligatoria" })
    .trim()
    .min(3, "Mínimo 3 caracteres")
    .max(150, "Máximo 150 caracteres"),
  number: z
    .string({ required_error: "El número es obligatorio" })
    .trim()
    .min(1, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  city: z
    .string({ required_error: "La localidad es obligatoria" })
    .trim()
    .min(2, "Mínimo 2 caracteres")
    .max(100, "Máximo 100 caracteres"),
  postalCode: z
    .string({ required_error: "El código postal es obligatorio" })
    .trim()
    .min(3, "Requerido")
    .max(20, "Máximo 20 caracteres"),
  apartment: z.string().trim().max(50, "Máximo 50 caracteres").optional(),
  instructions: z.string().trim().max(255, "Máximo 255 caracteres").optional(),
});

type AddressFormData = z.infer<typeof addressSchema>;

export default function AddressManager() {
  const [addresses, setAddresses] = useState<addressService.Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
  });

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const data = await addressService.getAddresses();
      setAddresses(data);
      setError(null);
    } catch (err: any) {
      setError("Error al cargar las direcciones.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const onSubmit = async (data: AddressFormData) => {
    try {
      setSubmitting(true);
      await addressService.createAddress(data);
      reset();
      setShowAddForm(false);
      await loadAddresses();
    } catch (err: any) {
      setError(err.message || "Error al guardar la dirección.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await addressService.deleteAddress(id);
      await loadAddresses();
    } catch (err: any) {
      setError(err.message || "Error al eliminar la dirección.");
    }
  };

  const handleSetMain = async (id: string) => {
    try {
      await addressService.setMainAddress(id);
      await loadAddresses();
    } catch (err: any) {
      setError(err.message || "Error al establecer como principal.");
    }
  };

  return (
    <div className="bg-[#111111] border border-white/15 rounded-3xl p-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
        <div>
          <h3 className="text-[18px] font-bold text-white font-display">
            Mis Direcciones
          </h3>
          <p className="text-[13px] text-cream/60">
            Gestioná tus direcciones de entrega.
          </p>
        </div>
        {!showAddForm && (
          <Button
            variant="primary"
            onClick={() => setShowAddForm(true)}
            className="text-sm px-4 py-2"
          >
            <Plus className="w-4 h-4 mr-2" /> Agregar
          </Button>
        )}
      </div>

      {error && (
        <div className="mb-4 bg-brand/10 border border-brand text-brand px-4 py-3 rounded-xl text-sm font-bold">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-cream/60">Cargando...</div>
      ) : (
        <div className="grid gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-4 rounded-2xl border ${
                addr.isMain
                  ? "border-brand bg-brand/5"
                  : "border-white/10 bg-white/5"
              } flex flex-col sm:flex-row justify-between gap-4`}
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="w-4 h-4 text-brand" />
                  <span className="font-bold text-white">
                    {addr.street} {addr.number} {addr.apartment && ` - ${addr.apartment}`}
                  </span>
                  {addr.isMain && (
                    <span className="bg-brand text-white text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ml-2">
                      Principal
                    </span>
                  )}
                </div>
                <div className="text-sm text-cream/70 ml-6">
                  {addr.city}, CP: {addr.postalCode}
                </div>
                {addr.instructions && (
                  <div className="text-xs text-cream/50 ml-6 mt-1 italic">
                    "{addr.instructions}"
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 sm:self-start">
                {!addr.isMain && (
                  <button
                    onClick={() => handleSetMain(addr.id)}
                    className="p-2 text-cream/60 hover:text-white hover:bg-white/10 rounded-full transition-colors"
                    title="Establecer como principal"
                  >
                    <Star className="w-4 h-4" />
                  </button>
                )}
                {!addr.isMain && (
                  <button
                    onClick={() => handleDelete(addr.id)}
                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-full transition-colors"
                    title="Eliminar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          {addresses.length === 0 && !showAddForm && (
            <div className="text-center py-8 text-cream/60 border border-dashed border-white/10 rounded-2xl">
              No tenés ninguna dirección guardada.
            </div>
          )}
        </div>
      )}

      {showAddForm && (
        <div className="mt-6 bg-white/5 border border-white/10 p-5 rounded-2xl">
          <h4 className="text-white font-bold mb-4">Nueva Dirección</h4>
          <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
              <label className="grid gap-1.5 lg:col-span-2">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  Calle *
                </span>
                <Input
                  type="text"
                  placeholder="Ej. Av. Corrientes"
                  {...register("street")}
                  error={!!errors.street}
                />
                <FieldError message={errors.street?.message} />
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  Número *
                </span>
                <Input
                  type="text"
                  placeholder="Ej. 1234"
                  {...register("number")}
                  error={!!errors.number}
                />
                <FieldError message={errors.number?.message} />
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  Depto/Piso
                </span>
                <Input
                  type="text"
                  placeholder="Ej. 4 B"
                  {...register("apartment")}
                  error={!!errors.apartment}
                />
                <FieldError message={errors.apartment?.message} />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  Localidad/Ciudad *
                </span>
                <Input
                  type="text"
                  placeholder="Ej. CABA"
                  {...register("city")}
                  error={!!errors.city}
                />
                <FieldError message={errors.city?.message} />
              </label>

              <label className="grid gap-1.5">
                <span className="text-xs font-bold tracking-widest opacity-60">
                  Código Postal *
                </span>
                <Input
                  type="text"
                  placeholder="Ej. C1043AAZ"
                  {...register("postalCode")}
                  error={!!errors.postalCode}
                />
                <FieldError message={errors.postalCode?.message} />
              </label>
            </div>

            <label className="grid gap-1.5">
              <span className="text-xs font-bold tracking-widest opacity-60">
                Aclaraciones (opcional)
              </span>
              <Input
                type="text"
                placeholder="Dejar en recepción..."
                {...register("instructions")}
                error={!!errors.instructions}
              />
              <FieldError message={errors.instructions?.message} />
            </label>

            <div className="flex items-center justify-end gap-3 mt-2">
              <Button
                variant="outline"
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  reset();
                }}
              >
                Cancelar
              </Button>
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
