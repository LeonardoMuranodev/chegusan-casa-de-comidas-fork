import { CheckCircle2 } from "lucide-react";
import Button from "../ui/Button";

interface ClaimSuccessCardProps {
  onReset: () => void;
}

export default function ClaimSuccessCard({ onReset }: ClaimSuccessCardProps) {
  return (
    <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-16 text-center animate-in fade-in duration-300">
      <div className="bg-cream/5 border border-cream/10 rounded-3xl p-8 sm:p-12 backdrop-blur-xl">
        <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400 mb-6">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-cream uppercase text-balance tracking-wide">
          ¡Reclamo recibido!
        </h1>
        <p className="text-cream/70 text-sm sm:text-base mt-4 max-w-md mx-auto leading-relaxed">
          Hemos registrado tu mensaje con éxito. Nuestro equipo revisará lo
          ocurrido y se contactará con vos a la brevedad para brindarte una
          solución.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Button onClick={onReset} variant="primary">
            Enviar otro reclamo
          </Button>
          <Button to="/" variant="secondary">
            Volver al inicio
          </Button>
        </div>
      </div>
    </div>
  );
}
