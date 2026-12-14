import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatCLP } from '../lib/storage';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { createReceiptPdf, downloadReceiptPdf, printReceipt } from '../lib/receipt';
import { resolveProductImage } from '../lib/storage';

function ReceiptActions({ purchase, user, compact = false }) {
  return (
    <div className={`d-flex flex-wrap gap-2 ${compact ? '' : 'mt-3'}`}>
      <button type="button" className="btn btn-outline-success btn-sm" onClick={() => downloadReceiptPdf(purchase, user)}>
        <i className="bi bi-file-earmark-pdf me-1" />Descargar boleta
      </button>
      <button type="button" className="btn btn-outline-light btn-sm" onClick={() => printReceipt(purchase, user)}>
        <i className="bi bi-printer me-1" />Imprimir boleta
      </button>
    </div>
  );
}

export default function Compras() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [selected, setSelected] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [error, setError] = useState('');
  const [loadingPurchases, setLoadingPurchases] = useState(true);
  const [sendingReceipt, setSendingReceipt] = useState(false);
  const [receiptEmailMessage, setReceiptEmailMessage] = useState('');
  const [receiptEmailError, setReceiptEmailError] = useState('');
  const [revealedCodes, setRevealedCodes] = useState({});
  const [codeMessage, setCodeMessage] = useState('');

  useEffect(() => {
    let active = true;
    if (user) {
      api.orders()
        .then((rows) => {
          if (!active) return;
          setPurchases((rows || []).map((purchase) => ({
            ...purchase,
            productos: (purchase.productos || []).map((detail) => ({
              productoId: detail.productoId,
              nombre: detail.nombre,
              cantidad: Number(detail.cantidad || 0),
              precio: Number(detail.precio || 0),
              imagen: detail.imagen || '',
              tipoArticulo: detail.tipoArticulo || 'PRODUCTO',
              tarjetasRegalo: Array.isArray(detail.tarjetasRegalo) ? detail.tarjetasRegalo : [],
            })),
          })));
        })
        .catch((err) => { if (active) setError(err.message); })
        .finally(() => { if (active) setLoadingPurchases(false); });
    } else if (!authLoading) {
      setLoadingPurchases(false);
    }
    return () => { active = false; };
  }, [user, authLoading]);

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [navigate, user, authLoading]);

  if (authLoading || !user) return null;

  async function sendReceiptCopy() {
    if (!selected || user.authProvider !== 'GOOGLE') return;
    setSendingReceipt(true);
    setReceiptEmailMessage('');
    setReceiptEmailError('');
    try {
      const pdf = await createReceiptPdf(selected, user);
      const result = await api.sendReceiptEmail(selected.id, pdf);
      if (result?.acceptedBySmtp !== true) {
        throw new Error(result?.message || 'El servidor de correo no confirmó la aceptación del mensaje.');
      }
      const recipient = result.recipient || result.email || user.email;
      const sender = result.sender ? ` Remitente: ${result.sender}.` : '';
      const messageId = result.messageId ? ` Identificador del mensaje: ${result.messageId}.` : '';
      setReceiptEmailMessage(
        `El servidor SMTP aceptó el correo para ${recipient}.${sender} Esto confirma la aceptación del servidor, no la llegada a Recibidos. Revisa Spam, Promociones, Todos los correos y la carpeta Enviados del remitente.${messageId}`
      );
    } catch (err) {
      setReceiptEmailError(err.message || 'No se pudo enviar la boleta.');
    } finally {
      setSendingReceipt(false);
    }
  }

  function toggleGiftCode(cardId) {
    setRevealedCodes((current) => ({ ...current, [cardId]: !current[cardId] }));
    setCodeMessage('');
  }

  async function copyGiftCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCodeMessage('Código copiado al portapapeles.');
    } catch {
      setCodeMessage(`No se pudo copiar automáticamente. Código: ${code}`);
    }
  }

  const purchasedGiftCards = purchases.flatMap((purchase) =>
    (purchase.productos || []).flatMap((product) => {
      if (product.tipoArticulo !== 'TARJETA_REGALO') return [];
      return (product.tarjetasRegalo || []).map((card) => ({
        ...card,
        monto: Number(card.monto ?? product.precio ?? 0),
        pedidoId: purchase.id,
        fechaPedido: purchase.fecha,
        nombreProducto: product.nombre,
      }));
    })
  );

  return (
    <div className="container my-5 purchases-page">
      {error && <div className="alert alert-warning" role="alert">{error}</div>}
      <section className="purchases-hero">
        <div className="purchases-hero-copy">
          <span className="purchases-eyebrow"><i className="bi bi-controller me-2" />CENTRO DE ACTIVIDAD LEVEL-UP</span>
          <h1>Mis compras</h1>
          <p>Todo lo que has sumado a tu colección, tus recibos y tus tarjetas digitales en un solo lugar.</p>
          <Link to="/tienda" className="purchases-hero-cta"><i className="bi bi-shop me-2" />Seguir comprando</Link>
        </div>
        <div className="purchases-hero-stats" aria-label="Resumen de compras">
          <div className="purchases-stat-card"><span>Pedidos realizados</span><strong>{purchases.length}</strong><i className="bi bi-bag-check" /></div>
          <div className="purchases-stat-card"><span>Tarjetas digitales</span><strong>{purchasedGiftCards.length}</strong><i className="bi bi-gift" /></div>
        </div>
        <span className="purchases-hero-orbit purchases-hero-orbit-one" />
        <span className="purchases-hero-orbit purchases-hero-orbit-two" />
      </section>

      {codeMessage && <div className="alert alert-info purchase-code-feedback" role="status">{codeMessage}</div>}

      <section className="purchased-gift-section">
          <div className="purchases-section-heading">
            <div>
              <span className="purchases-section-eyebrow">TUS REGALOS DIGITALES</span>
              <h2>Tarjetas que compraste</h2>
              <p>Los códigos se generan al confirmar el pedido. Puedes consultarlos o copiarlos desde aquí.</p>
            </div>
            <Link to="/tarjetas-regalo" className="purchases-section-link">Ver tarjetas regalo <i className="bi bi-arrow-up-right ms-1" /></Link>
          </div>
          {purchasedGiftCards.length > 0 ? (
            <div className="purchased-gift-grid">
            {purchasedGiftCards.map((card, index) => {
              const revealed = Boolean(revealedCodes[card.id]);
              const isRedeemed = String(card.estado || '').toUpperCase() === 'CANJEADA';
              return (
                <article className="purchased-gift-card" key={card.id ?? `${card.pedidoId}-${index}`}>
                  <div className="purchased-gift-art">
                    <div className="purchased-gift-art-top"><strong>LEVEL-UP</strong><i className="bi bi-controller" /></div>
                    <div className="purchased-gift-art-bottom"><small>GIFT CARD</small><strong>{formatCLP(card.monto)}</strong></div>
                    <span className="purchased-gift-art-orbit" />
                  </div>
                  <div className="purchased-gift-info">
                    <div className="purchased-gift-meta">
                      <span className={`purchased-gift-status ${isRedeemed ? 'is-redeemed' : 'is-active'}`}>
                        <i className={`bi ${isRedeemed ? 'bi-check-circle-fill' : 'bi-lightning-charge-fill'} me-1`} />
                        {isRedeemed ? 'Canjeada' : 'Disponible'}
                      </span>
                      <span className="purchased-gift-order">Pedido #{card.pedidoId}</span>
                    </div>
                    <h3>Tarjeta digital {formatCLP(card.monto)}</h3>
                    <p>Comprada el {card.fechaPedido || '—'}</p>
                    <div className="purchased-gift-code-actions">
                      <button type="button" className="purchased-gift-reveal" onClick={() => toggleGiftCode(card.id)} disabled={!card.codigo} aria-expanded={revealed}>
                        <i className={`bi ${revealed ? 'bi-eye-slash' : 'bi-eye'} me-2`} />{revealed ? 'Ocultar código' : 'Mirar código'}
                      </button>
                      {revealed && card.codigo && (
                        <div className="purchased-gift-code-row">
                          <code>{card.codigo}</code>
                          <button type="button" className="purchased-gift-copy" onClick={() => copyGiftCode(card.codigo)} aria-label="Copiar código">
                            <i className="bi bi-copy" />
                          </button>
                        </div>
                      )}
                      {!card.codigo && <small className="text-secondary">Código no disponible para este registro.</small>}
                    </div>
                  </div>
                </article>
              );
            })}
            </div>
          ) : (
            <div className="purchased-gift-empty">
              <span><i className="bi bi-gift" /></span>
              <div><strong>Todavía no tienes tarjetas de regalo</strong><p>Cuando compres una tarjeta y se confirme tu pedido, su código aparecerá aquí.</p></div>
              <Link to="/tarjetas-regalo">Explorar tarjetas <i className="bi bi-arrow-right ms-1" /></Link>
            </div>
          )}
        </section>

      <div className="purchases-section-heading purchases-orders-heading">
        <div>
          <span className="purchases-section-eyebrow">HISTORIAL Y COMPROBANTES</span>
          <h2>Pedidos y recibos</h2>
          <p>Consulta el detalle, descarga o imprime la boleta de cada compra.</p>
        </div>
      </div>
      <div className="row g-3">
        {loadingPurchases ? (
          <div className="col-12 text-center py-5 text-secondary">Cargando tus compras...</div>
        ) : purchases.length === 0 ? (
          <div className="col-12 text-center py-5">
            <i className="bi bi-bag-x display-1 text-secondary" />
            <h4 className="mt-3">Aún no has realizado ninguna compra</h4>
            <p className="text-secondary">Explora nuestro catálogo y agrega tus juegos favoritos al carrito.</p>
            <Link to="/tienda" className="btn btn-primary mt-2">Ir a la Tienda</Link>
          </div>
        ) : purchases.map((purchase) => (
          <div className="col-12" key={purchase.id}>
            <div className="card card-compra purchase-order-card p-3 rounded-3">
              <div className="purchase-order-topline">
                <div className="purchase-order-reference">
                  <span className="purchase-order-number">PEDIDO #{purchase.id}</span>
                  <span><i className="bi bi-calendar3 me-1" />{purchase.fecha}</span>
                </div>
                <div className="purchase-order-total">
                  <span className="purchase-order-status">{purchase.estado}</span>
                  <strong>{formatCLP(purchase.total)}</strong>
                </div>
              </div>
              <div className="purchase-order-bottomline">
                <span><i className="bi bi-box-seam me-2" />{purchase.productos.length} producto(s) en este pedido</span>
                <button type="button" className="purchase-detail-button" onClick={() => {
                  setSelected(purchase);
                  setReceiptEmailMessage('');
                  setReceiptEmailError('');
                  setRevealedCodes({});
                  setCodeMessage('');
                }}>
                  <i className="bi bi-arrow-up-right-square me-2" />Ver detalle
                </button>
                </div>
              <ReceiptActions purchase={purchase} user={user} />
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="modal fade show d-block" tabIndex="-1" role="dialog" aria-modal="true" onClick={(event) => event.target === event.currentTarget && setSelected(null)}>
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content bg-dark text-white">
              <div className="modal-header">
                <h5 className="modal-title">Boleta / Pedido #{selected.id}</h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => setSelected(null)} aria-label="Cerrar" />
              </div>
              <div className="modal-body">
                <div className="receipt-modal-brand text-center mb-4">
                  <img
                    src="/img/level-up-gamer.png"
                    alt="Logo de LEVEL-UP GAMER"
                    width="72"
                    height="72"
                    style={{ width: 72, height: 72, maxWidth: 72, maxHeight: 72, objectFit: 'contain', display: 'block', margin: '0 auto' }}
                  />
                  <div className="small text-secondary mt-2">BOLETA DE COMPRA · #{selected.id}</div>
                </div>
                <p><strong>Fecha:</strong> {selected.fecha}</p>
                <p><strong>Estado:</strong> <span className="badge bg-success">{selected.estado}</span></p>
                {selected.direccion && <div className="mb-3"><strong>Despacho:</strong><div>{selected.direccion.nombre}</div><div>{selected.direccion.calle}, {selected.direccion.comuna}</div><div>{selected.direccion.telefono}</div></div>}
                <div className="table-responsive">
                  <table className="table table-dark table-striped align-middle mt-3">
                    <thead><tr><th>Producto</th><th className="text-center">Cant.</th><th className="text-end">Precio unit.</th><th className="text-end">Subtotal</th></tr></thead>
                    <tbody>{selected.productos.map((product, index) => (
                      <tr key={`${product.productoId ?? product.nombre}-${index}`}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            {product.tipoArticulo === 'TARJETA_REGALO' ? (
                              <div className="receipt-product-thumbnail receipt-product-placeholder receipt-gift-thumbnail"><i className="bi bi-gift-fill" /></div>
                            ) : product.imagen ? (
                              <img
                                src={resolveProductImage(product.imagen, '')}
                                alt={product.nombre || 'Miniatura del juego'}
                                className="receipt-product-thumbnail"
                                onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
                              />
                            ) : (
                              <div className="receipt-product-thumbnail receipt-product-placeholder"><i className="bi bi-controller" /></div>
                            )}
                            <div className="d-flex flex-column gap-2">
                              <span>{product.nombre}</span>
                              {product.tipoArticulo === 'TARJETA_REGALO' && (
                                <div className="d-flex flex-column align-items-start gap-2">
                                  {(product.tarjetasRegalo || []).map((card) => (
                                    <div className="receipt-gift-code-row" key={card.id}>
                                      <button type="button" className="btn btn-outline-info btn-sm" onClick={() => toggleGiftCode(card.id)}>
                                        <i className={`bi ${revealedCodes[card.id] ? 'bi-eye-slash' : 'bi-eye'} me-1`} />{revealedCodes[card.id] ? 'Ocultar código' : 'Mirar código'}
                                      </button>
                                      {revealedCodes[card.id] && <><code className="receipt-gift-code">{card.codigo}</code><button type="button" className="btn btn-link btn-sm p-0" onClick={() => copyGiftCode(card.codigo)}><i className="bi bi-copy me-1" />Copiar</button></>}
                                    </div>
                                  ))}
                                  {!(product.tarjetasRegalo || []).length && <small className="text-secondary">Código no disponible para este registro anterior.</small>}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="text-center">{product.cantidad}</td>
                        <td className="text-end">{formatCLP(product.precio)}</td>
                        <td className="text-end">{formatCLP(product.precio * product.cantidad)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
                {codeMessage && <div className="alert alert-info py-2" role="status">{codeMessage}</div>}
                <div className="text-end mt-3"><h5 className="fw-bold">Total: <span className="text-warning">{formatCLP(selected.total)}</span></h5></div>
                <ReceiptActions purchase={selected} user={user} />
                {user.authProvider === 'GOOGLE' && (
                  <div className="receipt-email-panel mt-4 p-3 rounded-3">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                      <div>
                        <strong><i className="bi bi-envelope-check me-2" />Enviar copia al correo de Google</strong>
                        <div className="small text-secondary mt-1">Destinatario verificado: {user.email}</div>
                      </div>
                      <button type="button" className="btn btn-outline-info" onClick={sendReceiptCopy} disabled={sendingReceipt}>
                        {sendingReceipt ? <><span className="spinner-border spinner-border-sm me-2" />Enviando…</> : <><i className="bi bi-send me-2" />Enviar boleta</>}
                      </button>
                    </div>
                    {receiptEmailMessage && <div className="alert alert-info mt-3 mb-0 py-2" role="status">{receiptEmailMessage}</div>}
                    {receiptEmailError && <div className="alert alert-danger mt-3 mb-0 py-2" role="alert">{receiptEmailError}</div>}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
