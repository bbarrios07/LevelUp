import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCLP, resolveProductImage } from '../lib/storage';
import { api } from '../lib/api';

const isGiftCard = (item) => item?.tipoArticulo === 'TARJETA_REGALO';

export default function Carrito() {
  const navigate = useNavigate();
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [updating, setUpdating] = useState({});
  const total = useMemo(() => cart.reduce((sum, item) => sum + Number(item.precio) * Number(item.cantidad), 0), [cart]);
  const invalidStock = cart.some((item) => !isGiftCard(item) && (Number(item.stock ?? 0) < 1 || Number(item.cantidad) > Number(item.stock ?? 0)));
  const itemCount = cart.reduce((sum, item) => sum + Number(item.cantidad || 0), 0);
  const requiresShipping = cart.some((item) => !isGiftCard(item));

  async function refreshCart() {
    const rows = await api.getCart();
    setCart(rows);
  }

  useEffect(() => {
    let active = true;
    api.getCart().then((rows) => { if (active) setCart(rows); })
      .catch((error) => { if (active) setApiError(`No se pudo consultar el carrito: ${error.message}`); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function removeItem(item) {
    try {
      if (isGiftCard(item)) await api.removeGiftCardCartItem(item.id);
      else await api.removeCartItem(item.productoId);
      await refreshCart();
      setCheckoutError(''); setApiError('');
    } catch (error) { setApiError(error.message); }
  }

  async function changeQuantity(item, nextQuantity) {
    if (nextQuantity < 1) return;
    const giftCard = isGiftCard(item);
    const stock = Math.max(0, Number(item.stock ?? 0));
    if (nextQuantity > stock) {
      setCheckoutError(giftCard ? 'Puedes agregar hasta 10 tarjetas del mismo monto.' : `Solo quedan ${stock} unidades de ${item.nombre}.`);
      return;
    }
    setUpdating((current) => ({ ...current, [item.id]: true }));
    try {
      if (giftCard) await api.updateGiftCardCartItem(item.id, nextQuantity);
      else await api.updateCartItem(item.productoId, nextQuantity);
      await refreshCart();
      setCheckoutError(''); setApiError('');
    } catch (error) {
      setApiError(error.message || 'No se pudo actualizar la cantidad.');
      if (error.status === 409) await refreshCart().catch(() => {});
    } finally {
      setUpdating((current) => ({ ...current, [item.id]: false }));
    }
  }

  async function clearCart() {
    try { await api.clearCart(); setCart([]); setCheckoutError(''); setApiError(''); }
    catch (error) { setApiError(error.message); }
  }

  function goToAddress() {
    if (!cart.length) { setCheckoutError('Tu carrito está vacío. Agrega al menos un producto para proceder al pago.'); return; }
    if (invalidStock) { setCheckoutError('Hay productos sin stock suficiente. Ajusta las cantidades o quítalos del carrito antes de continuar.'); return; }
    setCheckoutError('');
    navigate(requiresShipping ? '/direccion' : '/resumen');
  }

  return (
    <main className="yakarta-cart container py-5">
      <header className="cart-heading">
        <div><span className="cart-eyebrow">LEVEL-UP / TU SELECCIÓN</span><h1>Tu carrito</h1><p>Revisa tus juegos y productos digitales antes de confirmar el pedido.</p></div>
        <Link to="/tienda" className="cart-continue-link"><i className="bi bi-arrow-left me-2" />Seguir comprando</Link>
      </header>

      {apiError && <div className="alert alert-danger" role="alert">{apiError}</div>}
      {checkoutError && <div className="cart-alert" role="alert"><i className="bi bi-exclamation-triangle-fill" />{checkoutError}</div>}

      <div className="cart-layout">
        <section className="cart-items-panel" aria-label="Productos del carrito">
          <div className="cart-panel-heading"><h2>Productos</h2><span>{itemCount} {itemCount === 1 ? 'unidad' : 'unidades'}</span></div>
          {loading ? <div className="cart-empty-state">Cargando tu carrito...</div> : cart.length === 0 ? (
            <div className="cart-empty-state"><i className="bi bi-cart-x" /><h3>Tu carrito está vacío</h3><p>Explora la tienda y agrega los juegos o tarjetas de regalo que quieras.</p><Link to="/tienda" className="cart-primary-link">Explorar juegos</Link></div>
          ) : cart.map((item) => {
            const quantity = Number(item.cantidad || 0);
            const giftCard = isGiftCard(item);
            const stock = Math.max(0, Number(item.stock ?? 0));
            const insufficient = !giftCard && (stock < 1 || quantity > stock);
            const subtotal = Number(item.precio) * quantity;
            const busy = Boolean(updating[item.id]);
            return (
              <article className={`cart-item ${insufficient ? 'has-stock-warning' : ''}`} key={item.id}>
                {giftCard ? (
                  <div className="cart-item-image cart-gift-thumbnail"><i className="bi bi-gift-fill" /><span>LEVEL-UP</span></div>
                ) : (
                  <img className="cart-item-image" src={resolveProductImage(item.imagen)} alt={`Portada de ${item.nombre}`} />
                )}
                <div className="cart-item-main">
                  <div className="cart-item-title-row"><h3>{item.nombre}</h3><span className="cart-unit-price">{formatCLP(item.precio)} <small>/ unidad</small></span></div>
                  <div className="cart-stock-line">
                    {giftCard ? <><i className="bi bi-cloud-check" />Producto digital · el código se generará al confirmar el pago</> : <><i className={`bi ${insufficient ? 'bi-exclamation-circle' : 'bi-box-seam'}`} />{insufficient ? (stock < 1 ? 'Sin stock disponible' : `Solo quedan ${stock} unidades; ajusta tu cantidad`) : `Stock disponible: ${stock} ${stock === 1 ? 'unidad' : 'unidades'}`}</>}
                  </div>
                  <div className="cart-item-controls">
                    <div className="cart-quantity-control" aria-label={`Cantidad de ${item.nombre}`}>
                      <button type="button" onClick={() => changeQuantity(item, quantity - 1)} disabled={busy || quantity <= 1} aria-label={`Disminuir cantidad de ${item.nombre}`}><i className="bi bi-dash-lg" /></button>
                      <span>{quantity}</span>
                      <button type="button" onClick={() => changeQuantity(item, quantity + 1)} disabled={busy || quantity >= stock} aria-label={`Aumentar cantidad de ${item.nombre}`}><i className="bi bi-plus-lg" /></button>
                    </div>
                    <button type="button" className="cart-remove-button" onClick={() => removeItem(item)} disabled={busy}><i className="bi bi-trash3 me-1" />Quitar</button>
                  </div>
                </div>
                <div className="cart-item-subtotal"><small>Subtotal</small><strong>{formatCLP(subtotal)}</strong></div>
              </article>
            );
          })}
          {cart.length > 0 && <button type="button" className="cart-clear-button" onClick={clearCart} disabled={loading}><i className="bi bi-trash3 me-2" />Vaciar carrito</button>}
        </section>

        <aside className="cart-summary-panel">
          <span className="cart-eyebrow">RESUMEN</span><h2>Tu compra</h2>
          <div className="cart-summary-row"><span>Unidades</span><strong>{itemCount}</strong></div>
          <div className="cart-summary-row"><span>Productos distintos</span><strong>{cart.length}</strong></div>
          <div className="cart-summary-total"><span>Total</span><strong>{formatCLP(total)}</strong></div>
          <p className="cart-summary-note"><i className="bi bi-shield-check me-2" />Los códigos de tarjetas se generan después de confirmar y pagar el pedido.{requiresShipping ? ' Los juegos requieren datos de despacho.' : ' Tu pedido es completamente digital y no necesita despacho.'}</p>
          <button type="button" onClick={goToAddress} className="cart-checkout-button" disabled={loading || !cart.length || invalidStock}>{requiresShipping ? 'Continuar al despacho' : 'Continuar al pago'} <i className="bi bi-arrow-right ms-2" /></button>
          {invalidStock && <p className="cart-summary-warning">Corrige las cantidades de los productos sin stock para continuar.</p>}
          <Link to="/tienda" className="cart-back-link">Volver a la tienda</Link>
        </aside>
      </div>
    </main>
  );
}
