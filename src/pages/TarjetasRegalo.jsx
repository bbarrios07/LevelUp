import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { formatCLP } from '../lib/storage';
import { useAuth } from '../context/AuthContext';

function GiftCardArtwork({ amount, compact = false }) {
  return (
    <div className={`gift-card-artwork ${compact ? 'is-compact' : ''}`}>
      <div className="gift-card-art-glow" />
      <div className="gift-card-art-top"><span>LEVEL-UP</span><i className="bi bi-controller" /></div>
      <div className="gift-card-art-bottom"><small>GIFT CARD</small><strong>{formatCLP(amount)}</strong></div>
      <span className="gift-card-art-spark spark-one" />
      <span className="gift-card-art-spark spark-two" />
    </div>
  );
}

export default function TarjetasRegalo() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [addedAmount, setAddedAmount] = useState(null);

  useEffect(() => {
    let active = true;
    api.giftCardCatalog()
      .then((items) => { if (active) setCatalog(Array.isArray(items) ? items : []); })
      .catch((err) => { if (active) setError(err.message || 'No pudimos cargar las tarjetas de regalo.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function addGiftCard(amount) {
    if (authLoading || adding !== null) return;
    if (user && user.rol !== 'Cliente') {
      setError('Las tarjetas de regalo están disponibles para cuentas Cliente.');
      return;
    }
    setAdding(amount);
    setMessage('');
    setError('');
    setAddedAmount(null);
    try {
      const result = await api.addGiftCardCartItem(amount);
      setAddedAmount(amount);
      setMessage(result?.message || 'Tarjeta agregada al carrito. El código se generará al confirmar el pedido.');
    } catch (err) {
      setError(err.message || 'No se pudo agregar la tarjeta al carrito.');
    } finally {
      setAdding(null);
    }
  }

  return (
    <main className="gift-page container py-5">
      <header className="gift-page-heading gift-page-hero-v2">
        <div className="gift-page-hero-copy">
          <span className="gift-eyebrow"><i className="bi bi-stars me-2" />LEVEL-UP · REGALOS DIGITALES</span>
          <h1>Regala saldo.<br /><em>Desbloquea posibilidades.</em></h1>
          <p>Elige el monto, suma la tarjeta a tu carrito y paga junto con tus juegos. Tu código único se genera al confirmar el pedido y queda guardado en «Mis compras».</p>
          <div className="gift-hero-actions">
            <div className="gift-wallet-chip"><i className="bi bi-wallet2" /><span>Tu saldo</span><strong>{user ? formatCLP(user.saldo) : 'Disponible al iniciar sesión'}</strong></div>
            <Link to="/carrito" className="gift-hero-cart-link"><i className="bi bi-cart3 me-2" />Ver carrito</Link>
          </div>
        </div>
        <div className="gift-hero-visual">
          <div className="gift-hero-orbit gift-hero-orbit-a" />
          <div className="gift-hero-orbit gift-hero-orbit-b" />
          <div className="gift-hero-card-wrap"><GiftCardArtwork amount={50000} /></div>
          <span className="gift-hero-sticker"><i className="bi bi-lightning-charge-fill me-1" />CÓDIGO DIGITAL</span>
        </div>
      </header>

      {message && <div className="alert alert-success gift-alert" role="status"><i className="bi bi-check-circle-fill me-2" />{message}</div>}
      {error && <div className="alert alert-danger gift-alert" role="alert">{error}</div>}
      {addedAmount !== null && (
        <section className="gift-purchase-success" aria-live="polite">
          <div><span className="gift-eyebrow">AGREGADA AL CARRITO</span><h2>Tu tarjeta ya está en tu selección.</h2><p>El código se generará después de completar el pago y podrás verlo desde el recibo en «Mis compras».</p></div>
          <div className="gift-code-display"><strong>{formatCLP(addedAmount)}</strong><span>Tarjeta digital LEVEL-UP</span></div>
          <button type="button" className="gift-inline-link gift-inline-button" onClick={() => navigate('/carrito')}>Ir al carrito <i className="bi bi-arrow-right" /></button>
        </section>
      )}

      <section className="gift-howto-row gift-howto-row-v2">
        <div><i className="bi bi-1-circle-fill" /><strong>Elige el monto</strong><span>Agrega una o más tarjetas al carrito.</span></div>
        <div><i className="bi bi-2-circle-fill" /><strong>Confirma el pedido</strong><span>Paga junto con tus otros productos usando tu saldo.</span></div>
        <div><i className="bi bi-3-circle-fill" /><strong>Mira tu código</strong><span>Encuéntralo en «Mis compras», junto al recibo.</span></div>
      </section>

      <div className="gift-section-heading gift-catalog-heading"><div><span className="gift-eyebrow">ELIGE TU REGALO</span><h2>Encuentra el monto ideal</h2></div><span className="gift-section-note"><i className="bi bi-shield-check me-2" />Código único tras confirmar el pago</span></div>
      {loading ? <p className="text-center py-5">Cargando tarjetas...</p> : (
        <section className="gift-catalog-grid">
          {catalog.map((item) => (
            <article className="gift-product-card" key={item.monto}>
              <GiftCardArtwork amount={item.monto} />
              <div className="gift-product-info">
                <span className="gift-product-kicker">{item.nombre}</span>
                <h3>{formatCLP(item.monto)}</h3>
                <p>{item.descripcion}</p>
                <button type="button" className="gift-buy-button" onClick={() => addGiftCard(item.monto)} disabled={adding !== null || authLoading || (user && user.rol !== 'Cliente')}>
                  {adding === item.monto ? <><span className="spinner-border spinner-border-sm me-2" />Agregando...</> : <><i className="bi bi-cart-plus me-2" />Agregar al carrito</>}
                </button>
              </div>
            </article>
          ))}
          {!catalog.length && <div className="gift-empty">No hay tarjetas disponibles en este momento.</div>}
        </section>
      )}

      <div className="gift-receipt-note">
        <span className="gift-receipt-note-icon"><i className="bi bi-ticket-perforated-fill" /></span>
        <div><strong>¿Ya compraste una tarjeta?</strong><p>Ahora encontrarás todas tus tarjetas y sus códigos dentro de «Mis compras».</p></div>
        <Link to="/compras" className="gift-receipt-note-link">Ir a Mis compras <i className="bi bi-arrow-right ms-1" /></Link>
      </div>

      <p className="gift-demo-disclaimer"><i className="bi bi-info-circle me-2" />Tarjetas digitales de demostración. Se pagan con el saldo interno de LEVEL-UP; no se procesa ningún pago bancario. Cada código es único y de un solo uso.</p>
    </main>
  );
}
