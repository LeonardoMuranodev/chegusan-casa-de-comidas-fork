import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import CatalogoPage from './pages/CatalogoPage'
import CartPage from './pages/CartPage'
import SeguimientoPage from './pages/SeguimientoPage'
import PedidosPage from './pages/PedidosPage'
import LoginPage from './pages/LoginPage'
import RegistroPage from './pages/RegistroPage'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/catalogo" element={<CatalogoPage />} />
          <Route path="/carrito" element={<CartPage />} />
          <Route path="/seguimiento" element={<SeguimientoPage />} />
          <Route path="/seguimiento/:id" element={<SeguimientoPage />} />
          <Route path="/pedidos" element={<PedidosPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/registro" element={<RegistroPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
