import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { formatCLP } from '../lib/storage';
import { useAuth } from '../context/AuthContext';

export default function CanjearTarjeta() {
  const navigate = useNavigate();
  const { user, setUser, loading: authLoading } = useAuth();
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [redeemed, setRedeemed] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setRedeemed(null);
    const normalized = code.trim().toUpperCase().replace(/\s+/g, '');
    if (!normalized) {
      setError('Escribe el código de tu tarjeta.');
      return;
    }
    setRedeeming(true);
    try {
      const result = await api.redeemGiftCard(normalized);
      setRedeemed(result.tarjeta);
      setMessage(result.message || 'Tarjeta canjeada correctamente.');
      setCode('');
      if (result.user) setUser(result.user);
    } catch (err) {
      setError(err.message || 'No se pudo canjear la tarjeta.');
    } finally {
      setRedeeming(false);
    }
  }

  if (authLoading) return <main className="gift-page container py-5">Comprobando tu sesión...</main>;

  if (!user || user.rol !== 'Cliente') {
    return (
      <main className="gift-page container py-5">
        <section className="gift-redeem-panel gift-redeem-locked">
          <i className="bi bi-person-lock" />
          <h1>Inicia sesión para canjear.</h1>
          <p>El saldo de la tarjeta se acreditará directamente en tu cuenta LEVEL-UP.</p>
          <Link to="/login" className="gift-buy-button">Iniciar sesión</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="gift-page container py-5">
      <section className="gift-redeem-panel">
        <div className="gift-redeem-icon"><i className="bi bi-ticket-perforated-fill" /></div>
        <span className="gift-eyebrow">LEVEL-UP · CANJEAR</span>
        <h1>¿Tienes un código?</h1>
        <p>Introduce el código de tu tarjeta de regalo. Cuando sea válido, agregaremos su valor a tu saldo.</p>
        <div className="gift-redeem-balance"><span>Saldo actual</span><strong>{formatCLP(user.saldo)}</strong></div>
        {message && <div className="alert alert-success text-start" role="status"><i className="bi bi-check-circle-fill me-2" />{message}</div>}
        {error && <div className="alert alert-danger text-start" role="alert">{error}</div>}
        {redeemed && <div className="gift-redeem-result"><small>VALOR ACREDITADO</small><strong>+{formatCLP(redeemed.monto)}</strong><span>{redeemed.codigo}</span></div>}
        <form onSubmit={submit} className="gift-redeem-form">
          <label htmlFor="gift-code">Código de tarjeta</label>
          <input id="gift-code" type="text" autoComplete="off" spellCheck="false" placeholder="LUP-XXXX-XXXX-XXXX" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={32} />
          <button className="gift-buy-button" type="submit" disabled={redeeming || !code.trim()}>{redeeming ? <><span className="spinner-border spinner-border-sm me-2" />Validando...</> : <><i className="bi bi-gift me-2" />Canjear tarjeta</>}</button>
        </form>
        <p className="gift-redeem-footnote"><i className="bi bi-shield-check me-1" />Cada tarjeta puede canjearse una sola vez.</p>
        <button type="button" className="gift-inline-link gift-inline-button" onClick={() => navigate('/tarjetas-regalo')}>Ver tarjetas de regalo disponibles <i className="bi bi-arrow-right" /></button>
      </section>
    </main>
  );
}
