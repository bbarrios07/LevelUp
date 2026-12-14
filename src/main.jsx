import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './styles.css';
import './levelup.css';

import PageLayout from './components/PageLayout';
import { AuthProvider } from './context/AuthContext';
import Inicio from './pages/Inicio';
import Blogs from './pages/Blogs';
import BlogDeadByDaylight from './pages/BlogDeadByDaylight';
import BlogNeedForSpeed from './pages/BlogNeedForSpeed';
import MidnightClub from './pages/MidnightClub';
import Nosotros from './pages/Nosotros';
import Tienda from './pages/Tienda';
import Carrito from './pages/Carrito';
import Compras from './pages/Compras';
import Contacto from './pages/Contacto';
import Direccion from './pages/Direccion';
import IniciarSesion from './pages/IniciarSesion';
import OAuthCallback from './pages/OAuthCallback';
import Registro from './pages/Registro';
import Resumen from './pages/Resumen';
import Administracion from './pages/Administracion';
import Fondos from './pages/Fondos';
import TarjetasRegalo from './pages/TarjetasRegalo';
import CanjearTarjeta from './pages/CanjearTarjeta';
import Ajustes from './pages/Ajustes';
import { PreferencesProvider } from './context/PreferencesContext';

// Aplica la última preferencia guardada antes del primer render para evitar
// que la interfaz parpadee entre el tema claro y el tema elegido por la cuenta.
try {
  const root = document.documentElement;
  const lastIdentity = window.localStorage.getItem('levelup.preferences.v1:last-user') || 'guest';
  const storageKey = `levelup.preferences.v1:${encodeURIComponent(lastIdentity)}`;
  const stored = JSON.parse(window.localStorage.getItem(storageKey) || '{}');
  const theme = stored.theme === 'dark' ? 'dark' : 'light';
  const scale = Number.isFinite(Number(stored.fontScale))
    ? Math.min(1.5, Math.max(0.9, Number(stored.fontScale)))
    : 1;
  root.dataset.levelupTheme = theme;
  root.dataset.levelupFontScale = String(scale);
  root.style.setProperty('--levelup-font-scale', String(scale));
} catch {
  document.documentElement.dataset.levelupTheme = 'light';
  document.documentElement.dataset.levelupFontScale = '1';
}

function Layout({ children }) {
  return <PageLayout>{children}</PageLayout>;
}

function Routed({ component, layout = true }) {
  return layout ? <Layout>{component}</Layout> : component;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Routed component={<Inicio />} />} />
        <Route path="/blogs" element={<Routed component={<Blogs />} />} />
        <Route path="/blogs/dead-by-daylight" element={<Routed component={<BlogDeadByDaylight />} />} />
        <Route path="/blogs/need-for-speed-shift" element={<Routed component={<BlogNeedForSpeed />} />} />
        <Route path="/midnight-club" element={<Routed component={<MidnightClub />} />} />
        <Route path="/somos" element={<Routed component={<Nosotros />} />} />
        <Route path="/tienda" element={<Routed component={<Tienda />} />} />
        <Route path="/fondos" element={<Routed component={<Fondos />} />} />
        <Route path="/tarjetas-regalo" element={<Routed component={<TarjetasRegalo />} />} />
        <Route path="/canjear-tarjeta" element={<Routed component={<CanjearTarjeta />} />} />
        <Route path="/ajustes" element={<Routed component={<Ajustes />} />} />
        <Route path="/carrito" element={<Routed component={<Carrito />} />} />
        <Route path="/compras" element={<Routed component={<Compras />} />} />
        <Route path="/contactanos" element={<Routed component={<Contacto />} />} />
        <Route path="/direccion" element={<Routed component={<Direccion />} />} />
        <Route path="/login" element={<Routed component={<IniciarSesion />} />} />
        <Route path="/oauth/callback" element={<Routed component={<OAuthCallback />} />} />
        <Route path="/registro" element={<Routed component={<Registro />} />} />
        <Route path="/resumen" element={<Routed component={<Resumen />} />} />
        <Route path="/admin" element={<Routed component={<Administracion />} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(
  <AuthProvider>
    <PreferencesProvider>
      <App />
    </PreferencesProvider>
  </AuthProvider>,
);
