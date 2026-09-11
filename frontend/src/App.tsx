import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";

const CatalogoPage = lazy(() => import("./pages/CatalogoPage"));
const ProductoPage = lazy(() => import("./pages/ProductoPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const SeguimientoPage = lazy(() => import("./pages/SeguimientoPage"));
const PedidosPage = lazy(() => import("./pages/PedidosPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegistroPage = lazy(() => import("./pages/RegistroPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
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
                <LoginPage />
              </Suspense>
            }
          />
          <Route
            path="/registro"
            element={
              <Suspense fallback={<PageLoader />}>
                <RegistroPage />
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
