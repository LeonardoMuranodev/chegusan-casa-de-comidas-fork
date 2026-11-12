import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import AdminRoute from "./components/AdminRoute";
import RequireNoAdmin from "./components/guards/RequireNoAdmin";
import RequireCustomer from "./components/guards/RequireCustomer";
import RequireGuest from "./components/guards/RequireGuest";
import AdminLayout from "./components/admin/AdminLayout";
import ScrollToTop from "./components/ScrollToTop";
import NotificationToastContainer from "./components/notifications/NotificationToastContainer";
import Button from "./components/ui/Button";
import { ModalProvider } from "./context/ModalContext";
import HomePage from "./pages/HomePage";

const CatalogoPage = lazy(() => import("./pages/CatalogoPage"));
const ProductoPage = lazy(() => import("./pages/ProductoPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const SeguimientoPage = lazy(() => import("./pages/SeguimientoPage"));
const PedidosPage = lazy(() => import("./pages/PedidosPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
const AdminSignInPage = lazy(() => import("./pages/admin/AdminSignInPage"));
const SignUpPage = lazy(() => import("./pages/SignUpPage"));
const ForgotPasswordPage = lazy(
  () => import("./pages/auth/ForgotPasswordPage"),
);
const ResetPasswordPage = lazy(() => import("./pages/auth/ResetPasswordPage"));
const PerfilPage = lazy(() => import("./pages/PerfilPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ReclamoFormPage = lazy(() => import("./pages/ReclamoFormPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminUsuariosPage = lazy(() => import("./pages/admin/AdminUsuariosPage"));
const AdminUsuarioFormPage = lazy(
  () => import("./pages/admin/AdminUsuarioFormPage"),
);
const AdminProfilePage = lazy(() => import("./pages/admin/AdminProfilePage"));
const AdminReclamosPage = lazy(() => import("./pages/admin/AdminReclamosPage"));
const AdminReclamoDetailPage = lazy(
  () => import("./pages/admin/AdminReclamoDetailPage"),
);
const AdminPedidosPage = lazy(() => import("./pages/admin/AdminPedidosPage"));
const AdminOrderDetailPage = lazy(
  () => import("./pages/admin/AdminOrderDetailPage"),
);
const AdminTicketPage = lazy(() => import("./pages/admin/AdminTicketPage"));
const AdminPromocionesPage = lazy(
  () => import("./pages/admin/AdminPromocionesPage"),
);
const AdminPromocionFormPage = lazy(
  () => import("./pages/admin/AdminPromocionFormPage"),
);
const AdminSucursalesPage = lazy(
  () => import("./pages/admin/AdminSucursalesPage"),
);
const AdminSucursalFormPage = lazy(
  () => import("./pages/admin/AdminSucursalFormPage"),
);
const AdminCategoriasPage = lazy(
  () => import("./pages/admin/AdminCategoriasPage"),
);
const AdminCategoriaFormPage = lazy(
  () => import("./pages/admin/AdminCategoriaFormPage"),
);
const AdminEstadosPedidoPage = lazy(
  () => import("./pages/admin/AdminEstadosPedidoPage"),
);
const AdminEstadoPedidoFormPage = lazy(
  () => import("./pages/admin/AdminEstadoPedidoFormPage"),
);
const AdminProductosPage = lazy(
  () => import("./pages/admin/AdminProductosPage"),
);
const AdminProductoFormPage = lazy(
  () => import("./pages/admin/AdminProductoFormPage"),
);
const AdminIngredientesPage = lazy(
  () => import("./pages/admin/AdminIngredientesPage"),
);
const AdminIngredienteFormPage = lazy(
  () => import("./pages/admin/AdminIngredienteFormPage"),
);
const AdminParametrosPage = lazy(() => import("./pages/admin/AdminParametrosPage"));
const AdminCuponesPage = lazy(() => import("./pages/admin/AdminCuponesPage"));
const AdminStockPage = lazy(
  () => import("./pages/admin/AdminStockPage"),
);
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function PageLoader() {
  return (
    <div role="status" aria-label="Cargando…" className="max-w-7xl mx-auto px-4 sm:px-8 py-8">
      <div className="animate-pulse motion-reduce:animate-none bg-cream/6 rounded-3xl h-64" />
    </div>
  );
}

function StoreOnly({ children }: { children: React.ReactNode }) {
  return (
    <RequireNoAdmin>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </RequireNoAdmin>
  );
}

function CustomerOnly({ children }: { children: React.ReactNode }) {
  return (
    <RequireCustomer>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </RequireCustomer>
  );
}

function AdminNotFound() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-4 text-center">
      <span className="font-display font-extrabold text-120 sm:text-160 leading-none text-brand select-none">
        404
      </span>
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-cream mt-4 text-balance">
        Página no encontrada
      </h1>
      <p className="text-white/60 mt-2 max-w-md">
        La sección de administración que buscás no existe o fue movida a otro
        lugar.
      </p>
      <Button to="/admin" variant="primary" size="lg" className="mt-8">
        Volver al dashboard
      </Button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ModalProvider>
      <ScrollToTop />
      <NotificationToastContainer />
      <Routes>
        {/* Portal de administración: pantalla completa, fuera del Layout de tienda. */}
        <Route
          path="/admin/login"
          element={
            <RequireGuest>
              <Suspense fallback={<PageLoader />}>
                <AdminSignInPage />
              </Suspense>
            </RequireGuest>
          }
        />
        {/* Autenticación de cliente: pantalla completa, fuera del Layout de tienda. */}
        <Route
          path="/login"
          element={
            <StoreOnly>
              <SignInPage />
            </StoreOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <StoreOnly>
              <SignUpPage />
            </StoreOnly>
          }
        />
        {/* Rama tienda/cliente: Header cliente + Footer. Bloqueada para admin. */}
        <Route element={<Layout />}>
          <Route
            path="/"
            element={
              <RequireNoAdmin>
                <HomePage />
              </RequireNoAdmin>
            }
          />
          <Route
            path="/catalogo"
            element={
              <StoreOnly>
                <CatalogoPage />
              </StoreOnly>
            }
          />
          <Route
            path="/producto/:id"
            element={
              <StoreOnly>
                <ProductoPage />
              </StoreOnly>
            }
          />
          <Route
            path="/carrito"
            element={
              <CustomerOnly>
                <CartPage />
              </CustomerOnly>
            }
          />
          <Route
            path="/seguimiento/:id"
            element={
              <CustomerOnly>
                <SeguimientoPage />
              </CustomerOnly>
            }
          />
          <Route
            path="/pedidos"
            element={
              <CustomerOnly>
                <PedidosPage />
              </CustomerOnly>
            }
          />
          <Route
            path="/recuperar-contrasenia"
            element={
              <StoreOnly>
                <ForgotPasswordPage />
              </StoreOnly>
            }
          />
          <Route
            path="/reset-password"
            element={
              <StoreOnly>
                <ResetPasswordPage />
              </StoreOnly>
            }
          />
          <Route
            path="/perfil"
            element={
              <CustomerOnly>
                <PerfilPage />
              </CustomerOnly>
            }
          />
          <Route
            path="/nosotros"
            element={
              <StoreOnly>
                <AboutPage />
              </StoreOnly>
            }
          />
          <Route
            path="/reclamos"
            element={
              <StoreOnly>
                <ReclamoFormPage />
              </StoreOnly>
            }
          />
          <Route
            path="*"
            element={
              <Suspense fallback={<PageLoader />}>
                <NotFoundPage />
              </Suspense>
            }
          />
        </Route>
        {/* Rama admin: Header admin (mismos estilos, links admin), sin Footer. Home del admin = /admin. */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminDashboardPage />
              </Suspense>
            }
          />
          <Route
            path="usuarios"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminUsuariosPage />
              </Suspense>
            }
          />
          <Route
            path="usuarios/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminUsuarioFormPage />
              </Suspense>
            }
          />
          <Route
            path="profile"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminProfilePage />
              </Suspense>
            }
          />
          <Route
            path="reclamos"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminReclamosPage />
              </Suspense>
            }
          />
          <Route
            path="reclamos/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminReclamoDetailPage />
              </Suspense>
            }
          />
          <Route
            path="pedidos"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminPedidosPage />
              </Suspense>
            }
          />
          <Route
            path="pedidos/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminOrderDetailPage />
              </Suspense>
            }
          />
          <Route
            path="pedidos/:id/ticket"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminTicketPage />
              </Suspense>
            }
          />
          <Route
            path="promociones"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminPromocionesPage />
              </Suspense>
            }
          />
          <Route
            path="promociones/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminPromocionFormPage />
              </Suspense>
            }
          />
          <Route
            path="promociones/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminPromocionFormPage />
              </Suspense>
            }
          />
          <Route
            path="sucursales"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminSucursalesPage />
              </Suspense>
            }
          />
          <Route
            path="sucursales/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminSucursalFormPage />
              </Suspense>
            }
          />
          <Route
            path="sucursales/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminSucursalFormPage />
              </Suspense>
            }
          />
          <Route
            path="categorias"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminCategoriasPage />
              </Suspense>
            }
          />
          <Route
            path="categorias/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminCategoriaFormPage />
              </Suspense>
            }
          />
          <Route
            path="categorias/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminCategoriaFormPage />
              </Suspense>
            }
          />
          <Route
            path="estados-pedidos"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminEstadosPedidoPage />
              </Suspense>
            }
          />
          <Route
            path="estados-pedidos/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminEstadoPedidoFormPage />
              </Suspense>
            }
          />
          <Route
            path="estados-pedidos/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminEstadoPedidoFormPage />
              </Suspense>
            }
          />
          <Route
            path="productos"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminProductosPage />
              </Suspense>
            }
          />
          <Route
            path="productos/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminProductoFormPage />
              </Suspense>
            }
          />
          <Route
            path="productos/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminProductoFormPage />
              </Suspense>
            }
          />
          <Route
            path="ingredientes"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminIngredientesPage />
              </Suspense>
            }
          />
          <Route
            path="ingredientes/nuevo"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminIngredienteFormPage />
              </Suspense>
            }
          />
          <Route
            path="ingredientes/:id/editar"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminIngredienteFormPage />
              </Suspense>
            }
          />
          <Route
            path="stock"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminStockPage />
              </Suspense>
            }
          />
          <Route
            path="parametros"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminParametrosPage />
              </Suspense>
            }
          />
          <Route
            path="cupones"
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminCuponesPage />
              </Suspense>
            }
          />
                <Route path="*" element={<AdminNotFound />} />
        </Route>
      </Routes>
      </ModalProvider>
    </BrowserRouter>
  );
}

export default App;

