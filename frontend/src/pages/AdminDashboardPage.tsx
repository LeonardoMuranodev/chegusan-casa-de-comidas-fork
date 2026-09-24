import {
  LayoutDashboard,
  LayoutGrid,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Utensils,
} from "lucide-react";
import { Link } from "react-router-dom";
import StatsGrid from "../components/pedidos/StatsGrid";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import SectionHeader from "../components/ui/SectionHeader";
import { useAuth } from "../context/AuthContext";

const MODULES = [
  {
    icon: Utensils,
    label: "Productos",
    description: "ABM del menú",
    to: "/admin/productos",
  },
  {
    icon: LayoutGrid,
    label: "Categorías",
    description: "Organización del catálogo",
    to: "/admin/categorias",
  },
  {
    icon: Tag,
    label: "Promociones",
    description: "Ofertas y descuentos",
    to: "/admin/promociones",
  },
  {
    icon: Store,
    label: "Sucursales",
    description: "Puntos de venta",
    to: "/admin/sucursales",
  },
  {
    icon: ShoppingCart,
    label: "Órdenes",
    description: "Gestión de pedidos",
    to: "/admin/pedidos",
  },
  {
    icon: ShieldCheck,
    label: "Administradores",
    description: "Usuarios con acceso al panel",
    to: "/admin/usuarios",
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

      <StatsGrid />

      <div className="mt-8">
        <h2 className="font-display font-bold text-xl text-cream tracking-tight">
          Módulos del panel
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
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

      <div className="mt-8">
        <Card
          className="rounded-20 flex flex-col sm:flex-row items-center justify-between gap-4"
          padding="p-5"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-brand/15 border-1.5 border-brand/25 text-brand flex items-center justify-center">
              <LayoutDashboard className="w-5 h-5" />
            </span>
            <div>
              <div className="font-body font-extrabold text-sm text-white">
                Volver a la tienda
              </div>
              <div className="text-xs text-white/50">
                El administrador también puede usar la web como cualquier
                cliente.
              </div>
            </div>
          </div>
          <Button to="/catalogo" variant="primary" size="md">
            Ir al catálogo
          </Button>
        </Card>
      </div>
    </>
  );
}

export default AdminDashboardPage;
