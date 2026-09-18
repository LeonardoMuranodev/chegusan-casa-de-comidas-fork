import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import AdminRoute from "./components/AdminRoute";
import AdminLayout from "./components/admin/AdminLayout";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";

const CatalogoPage = lazy(() => import("./pages/CatalogoPage"));
const ProductoPage = lazy(() => import("./pages/ProductoPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const SeguimientoPage = lazy(() => import("./pages/SeguimientoPage"));
const PedidosPage = lazy(() => import("./pages/PedidosPage"));
const SignInPage = lazy(() => import("./pages/SignInPage"));
const SignUpPage = lazy(() => import("./pages/SignUpPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminUsuariosPage = lazy(() => import("./pages/admin/AdminUsuariosPage"));
const AdminUsuarioFormPage = lazy(() => import("./pages/admin/AdminUsuarioFormPage"));
const AdminRolesPage = lazy(() => import("./pages/admin/AdminRolesPage"));
const AdminPromocionesPage = lazy(() => import("./pages/admin/AdminPromocionesPage"));
const AdminPromocionFormPage = lazy(() => import("./pages/admin/AdminPromocionFormPage"));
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
            path="/nosotros"
            element={
              <Suspense fallback={<PageLoader />}>
                <AboutPage />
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
              path="roles"
              element={
                <Suspense fallback={<PageLoader />}>
                  <AdminRolesPage />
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
    </BrowserRouter>
  );
}

export default App;
