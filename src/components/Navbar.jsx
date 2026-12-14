import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCLP } from '../lib/storage';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  async function handleLogout() {
    try { await logout(); } finally { navigate('/'); }
  }

  function handleSearch(event) {
    event.preventDefault();
    const term = searchTerm.trim();
    navigate(term ? `/tienda?buscar=${encodeURIComponent(term)}` : '/tienda');
  }

  return (
    <header className="levelup-header">
      <div className="levelup-topline">
        <div className="levelup-topline-inner">
          <span><i className="bi bi-controller" aria-hidden="true" /> TU ESPACIO GAMER</span>
          <span className="levelup-topline-message">Clásicos inolvidables, nuevas aventuras y juegos para tu colección.</span>
          <Link to="/contactanos"><i className="bi bi-headset" aria-hidden="true" /> Atención al cliente</Link>
        </div>
      </div>

      <nav className="site-navbar" aria-label="Navegación principal">
        <div className="site-navbar-inner">
          <Link className="site-brand" to="/" aria-label="LEVEL-UP GAMER, inicio">
            <img src="/img/level-up-gamer.png" alt="" className="logo-navbar" />
            <span className="levelup-brand-copy"><strong>LEVEL-UP</strong><small>GAMING STORE</small></span>
          </Link>

          <form className="site-search" role="search" onSubmit={handleSearch}>
            <i className="bi bi-search" aria-hidden="true" />
            <input
              type="search"
              aria-label="Buscar juegos en LEVEL-UP"
              placeholder="Busca un juego, saga o categoría..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
            <button type="submit">Buscar</button>
          </form>

          <div className="site-header-actions">
            <Link className="site-icon-action" to="/carrito" aria-label="Ver carrito">
              <i className="bi bi-cart3" aria-hidden="true" />
              <span>Carrito</span>
            </Link>
            {user ? (
              <div className="dropdown">
                <button className="site-user-action dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <i className="bi bi-person-circle" aria-hidden="true" />
                  <span>{user.nombre}</span>
                </button>
                <ul className="dropdown-menu dropdown-menu-end shadow mt-2">
                  {user.rol === 'Administrador' ? (
                    <li><Link className="dropdown-item text-warning fw-bold" to="/admin"><i className="bi bi-shield-lock-fill me-2" />Panel Admin</Link></li>
                  ) : (
                    <>
                      <li><span className="dropdown-item-text text-success fw-bold"><i className="bi bi-wallet2 me-2" />Saldo: {formatCLP(user.saldo)}</span></li>
                      <li><Link className="dropdown-item text-info fw-bold" to="/fondos"><i className="bi bi-plus-circle me-2" />Agregar fondos</Link></li>
                      <li><button className="dropdown-item text-info fw-bold" type="button" onClick={() => navigate('/tarjetas-regalo')}><i className="bi bi-gift-fill me-2" />Comprar tarjetas regalo</button></li>
                      <li><button className="dropdown-item text-info fw-bold" type="button" onClick={() => navigate('/canjear-tarjeta')}><i className="bi bi-ticket-perforated-fill me-2" />Canjear tarjeta</button></li>
                      <li><Link className="dropdown-item text-info fw-bold" to="/compras"><i className="bi bi-bag-check-fill me-2" />Mis compras</Link></li>
                    </>
                  )}
                  <li><Link className="dropdown-item fw-bold" to="/ajustes"><i className="bi bi-sliders me-2" />Ajustes y accesibilidad</Link></li>
                  <li><hr className="dropdown-divider" /></li>
                  <li><button className="dropdown-item text-danger fw-bold" type="button" onClick={handleLogout}><i className="bi bi-box-arrow-right me-2" />Cerrar sesión</button></li>
                </ul>
              </div>
            ) : (
              <Link className="site-user-action" to="/login"><i className="bi bi-person" aria-hidden="true" /><span>Iniciar sesión</span></Link>
            )}
          </div>
        </div>
      </nav>

      <nav className="site-category-nav" aria-label="Explorar la tienda">
        <div className="site-category-inner">
          <Link className="site-category-main" to="/tienda"><i className="bi bi-grid-fill" aria-hidden="true" /> Explorar catálogo</Link>
          <div className="site-category-links">
            <Link to="/tienda">Todos los juegos</Link>
            <Link to="/tienda?ofertas=1"><i className="bi bi-tag-fill" aria-hidden="true" /> Ofertas</Link>
            <button className="site-category-link-button" type="button" onClick={() => navigate('/tarjetas-regalo')}><i className="bi bi-gift" aria-hidden="true" /> Tarjetas regalo</button>
            <Link to="/blogs">Novedades</Link>
            <Link to="/somos">Nosotros</Link>
            <Link to="/contactanos">Ayuda</Link>
          </div>
          <span className="site-category-note"><i className="bi bi-lightning-charge-fill" aria-hidden="true" /> Sube de nivel</span>
        </div>
      </nav>
    </header>
  );
}
