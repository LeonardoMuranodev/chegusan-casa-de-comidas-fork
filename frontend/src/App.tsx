import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./components/admin/AdminLayout";
import ScrollToTop from "./components/ScrollToTop";
import { ModalProvider } from "./context/ModalContext";
import { AdminMenuProvider } from "./context/AdminMenuContext";
import HomePage from "./pages/HomePage";

const CatalogoPage = lazy(() => import("./pages/CatalogoPage"));
const ProductoPage = lazy(() => import("./pages/ProductoPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const SeguimientoPage = lazy(() => import("./pages/SeguimientoPage"));
const PedidosPage = lazy(() => import("./pages/PedidosPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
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
const AdminReclamosPage = lazy(() => import("./pages/admin/AdminReclamosPage"));
const AdminRolesPage = lazy(() => import("./pages/admin/AdminRolesPage"));
const AdminPedidosPage = lazy(() => import("./pages/admin/AdminPedidosPage"));
const AdminOrderDetailPage = lazy(
  () => import("./pages/admin/AdminOrderDetailPage"),
);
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
const AdminProductosPage = lazy(
  () => import("./pages/admin/AdminProductosPage"),
);
const AdminProductoFormPage = lazy(
  () => import("./pages/admin/AdminProductoFormPage"),
);
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function PageLoader() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="animate-pulse bg-cream/6 rounded-3xl h-64" />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ModalProvider>
      <AdminMenuProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/catalogo"
            element={
              <Suspense fallback={<PageLoader />}>
                <CatalogoPage />
              </Suspense>
            }
          />
          <Route
            path="/producto/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <ProductoPage />
              </Suspense>
            }
          />
          <Route
            path="/carrito"
            element={
              <Suspense fallback={<PageLoader />}>
                <CartPage />
              </Suspense>
            }
          />
          <Route
            path="/seguimiento/:id"
            element={
              <Suspense fallback={<PageLoader />}>
                <SeguimientoPage />
              </Suspense>
            }
          />
          <Route
            path="/pedidos"
            element={
              <Suspense fallback={<PageLoader />}>
                <PedidosPage />
              </Suspense>
            }
          />
          <Route
            path="/login"
            element={
              <Suspense fallback={<PageLoader />}>
                <SignInPage />
              </Suspense>
            }
          />
          <Route
            path="/signup"
            element={
              <Suspense fallback={<PageLoader />}>
                <SignUpPage />
              </Suspense>
            }
          />
          <Route
            path="/recuperar-contrasenia"
            element={
              <Suspense fallback={<PageLoader />}>
                <ForgotPasswordPage />
              </Suspense>
            }
          />
          <Route
            path="/reset-password"
            element={
              <Suspense fallback={<PageLoader />}>
                <ResetPasswordPage />
              </Suspense>
            }
          />
          <Route
            path="/perfil"
            element={
              <Suspense fallback={<PageLoader />}>
                <PerfilPage />
              </Suspense>
            }
          />
          <Route
            path="/nosotros"
            element={
              <Suspense fallback={<PageLoader />}>
                <AboutPage />
              </Suspense>
            }
          />
          <Route
            path="/reclamos"
            element={
              <Suspense fallback={<PageLoader />}>
                <ReclamoFormPage />
              </Suspense>
            }
          />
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
              path="usuarios/:id/editar"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AdminUsuarioFormPage />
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
              path="roles"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AdminRolesPage />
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
          </Route>
          <Route
            path="*"
            element={
              <Suspense fallback={<PageLoader />}>
                <NotFoundPage />
              </Suspense>
            }
          />
        </Route>
      </Routes>
      </AdminMenuProvider>
      </ModalProvider>
    </BrowserRouter>
  );
}

export default App;
