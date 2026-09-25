import {
  ClipboardList,
  KeyRound,
  LayoutGrid,
  MessageSquareWarning,
  Store,
  Tag,
  Users,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import StatsGrid from "../components/pedidos/StatsGrid";
import Card from "../components/ui/Card";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";

const MODULES = [
  {
    icon: ClipboardList,
    label: "Pedidos",
    description: "Gestión de pedidos",
    to: "/admin/pedidos",
  },
  {
    icon: Store,
    label: "Sucursales",
    description: "Puntos de venta",
    to: "/admin/sucursales",
  },
  {
    icon: LayoutGrid,
    label: "Categorías",
    description: "Organización del catálogo",
    to: "/admin/categorias",
  },
  {
    icon: Utensils,
    label: "Productos",
    description: "Platos y bebidas del local",
    to: "/admin/productos",
  },
  {
    icon: Tag,
    label: "Promociones",
    description: "Ofertas y descuentos",
    to: "/admin/promociones",
  },
  {
    icon: Users,
    label: "Usuarios",
    description: "Usuarios con acceso al panel",
    to: "/admin/usuarios",
  },
  {
    icon: KeyRound,
    label: "Roles",
    description: "Roles y accesos",
    to: "/admin/roles",
  },
  {
    icon: MessageSquareWarning,
    label: "Reclamos",
    description: "Quejas y sugerencias",
    to: "/admin/reclamos",
  },
];

function AdminDashboardPage() {
  const { user } = useAuth();

  return (
    <>
      <SectionHeader
        level="h1"
        title={`Hola, ${user?.first_name ?? "Admin"}.`}
        subtitle="Bienvenido al panel de administración central."
      />

      <div className="mt-8">
        <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
          Estadísticas
        </h2>
        <StatsGrid />
      </div>

      <div className="mt-8">
        <h2 className="font-display font-bold text-xl text-cream tracking-tight mb-2">
          Módulos del panel
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES.map(({ icon: Icon, label, description, to }) => {
            const cardContent = (
              <>
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-brand/15 border-1.5 border-brand/25 text-brand flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="font-body font-extrabold text-sm text-white">
                      {label}
                    </div>
                    <div className="text-xs text-white/50">{description}</div>
                  </div>
                </div>
                <div className="mt-3 text-[11px] font-bold tracking-widest uppercase text-sun/80">
                  {to ? "Ir →" : "Próximamente"}
                </div>
              </>
            );

            if (to) {
              return (
                <Link
                  key={label}
                  to={to}
                  className="block rounded-20 p-5 hover:border-brand/40 transition-colors bg-cream/10 backdrop-blur-xl border-1.5 border-cream/15"
                >
                  {cardContent}
                </Link>
              );
            }

            return (
              <Card
                key={label}
                className="rounded-20 p-5 hover:border-brand/40 transition-colors"
                padding="p-5"
              >
                {cardContent}
              </Card>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default AdminDashboardPage;
