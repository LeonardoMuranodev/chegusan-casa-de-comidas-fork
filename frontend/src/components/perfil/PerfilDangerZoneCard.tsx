import { AlertTriangle, LogOut } from "lucide-react";
import Button from "../ui/Button";
import Card from "../ui/Card";

interface PerfilDangerZoneCardProps {
  onLogout: () => void;
  onDelete: () => void;
}

export default function PerfilDangerZoneCard({
  onLogout,
  onDelete,
}: PerfilDangerZoneCardProps) {
  return (
    <Card
      padding="p-6"
      className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-brand/30"
    >
      <div>
        <h3 className="text-xl font-bold text-white">Zona de peligro</h3>
        <p className="text-[13px] text-cream/60">
          Cerrar sesión o eliminar tu cuenta permanentemente.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
        <Button onClick={onLogout} variant="secondary">
          <LogOut className="w-4 h-4" aria-hidden="true" /> Cerrar sesión
        </Button>
        <Button onClick={onDelete} variant="primary">
          <AlertTriangle className="w-4 h-4" aria-hidden="true" /> Eliminar
          cuenta
        </Button>
      </div>
    </Card>
  );
}
