import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatCLP, getProductPrice, resolveProductImage } from '../lib/storage';
import { findLegacyDescription, findLegacyPreviewImages, normalizeCatalogName } from '../lib/catalogMetadata';

const normalize = normalizeCatalogName;

export default function Tienda() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [successMessage, setSuccessMessage] = useState('');
  const [apiError, setApiError] = useState('');
  const [categoryFilter, setCategoryFilter] = useState(() => searchParams.get('categoria') || 'Todas');
  const [offerOnly, setOfferOnly] = useState(() => searchParams.get('ofertas') === '1');
  const [search, setSearch] = useState(() => searchParams.get('buscar') || '');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [activeShot, setActiveShot] = useState(0);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;
    const loadProducts = () => {
      setLoadingProducts(true);
      api.products().then((rows) => {
        if (!active) return;
        const mapped = rows.map((p) => ({ ...p, stock: Math.max(0, Number(p.stock ?? 0)), enOferta: Boolean(p.enOferta), precioOferta: p.precioOferta == null ? null : Number(p.precioOferta), precio: Number(p.precio) }));
        setProducts(mapped);
        setApiError('');
      }).catch((error) => {
        if (active) setApiError(`No se pudo cargar el catálogo desde MySQL: ${error.message}`);
      }).finally(() => { if (active) setLoadingProducts(false); });
    };
    const refreshWhenVisible = () => { if (document.visibilityState === 'visible') loadProducts(); };
    loadProducts();
    window.addEventListener('focus', loadProducts);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener('focus', loadProducts);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  useEffect(() => {
    setSearch(searchParams.get('buscar') || '');
    setCategoryFilter(searchParams.get('categoria') || 'Todas');
    setOfferOnly(searchParams.get('ofertas') === '1');
  }, [searchParams]);

  useEffect(() => {
    const requested = normalize(searchParams.get('juego') || '');
    if (!requested || !products.length) return;

    // Prioriza la coincidencia exacta para evitar abrir otro producto con un
    // nombre parecido; la coincidencia parcial queda como compatibilidad.
    const found = products.find((product) => normalize(product.nombre) === requested)
      || products.find((product) => normalize(product.nombre).includes(requested));

    if (found) {
      setSelectedProduct(found);
      setActiveShot(0);
    }
  }, [products, searchParams]);

  const categories = useMemo(() => ['Todas', ...new Set(products.map((product) => product.categoria || 'Otros'))], [products]);
  const visibleProducts = products.filter((product) =>
    (categoryFilter === 'Todas' || normalize(product.categoria || '') === normalize(categoryFilter))
    && (!offerOnly || product.enOferta)
    && (!normalize(search) || normalize(product.nombre).includes(normalize(search)) || normalize(product.categoria || '').includes(normalize(search)))
  );

  function getShots(product) {
    const customShots = Array.isArray(product.imagenesPreview)
      ? product.imagenesPreview.map(image => resolveProductImage(image, '')).filter(Boolean)
      : [];
    const shots = customShots.length ? customShots : findLegacyPreviewImages(product.nombre);
    return [resolveProductImage(product.imagen), ...shots]
      .filter((src, index, list) => src && list.indexOf(src) === index);
  }

  function getPlatforms(product) {
    return Array.isArray(product.plataformas) && product.plataformas.length ? product.plataformas : ['PC'];
  }

  function renderPlatformTag(product, compact = false) {
    const platforms = getPlatforms(product);
    const includesPc = platforms.includes('PC');
    const includesConsole = platforms.some(platform => platform !== 'PC');
    return (
      <span className={`store-platform-tag ${compact ? 'compact' : ''}`} title={platforms.join(', ')}>
        {includesPc && <i className="bi bi-pc-display" aria-hidden="true" />}
        {includesConsole && <i className="bi bi-controller" aria-hidden="true" />}
        <span>{compact ? platforms.join(' · ') : platforms.join(' / ')}</span>
      </span>
    );
  }

  function getProductDescription(product, detail = false) {
    const customDescription = String(product.descripcion || '').trim();
    if (customDescription) return customDescription;
    return findLegacyDescription(product.nombre) || (detail
      ? `Explora ${product.nombre}, un título de ${String(product.categoria || 'videojuegos').toLowerCase()} que merece un lugar en tu colección. Revisa sus imágenes y añádelo al carrito cuando estés listo.`
      : `Descubre ${product.nombre}, una experiencia de ${String(product.categoria || 'videojuegos').toLowerCase()} que puedes sumar a tu colección.`);
  }

  function getAvailableStock(product) {
    return Math.max(0, Number(product?.stock ?? 0));
  }

  async function addToCart(product, goToCart = false) {
    if (getAvailableStock(product) < 1) {
      setApiError(`${product.nombre} está fuera de stock en este momento.`);
      setSuccessMessage('');
      return;
    }
    try {
      await api.addCartItem(product.id, 1);
      setApiError('');
      setSuccessMessage(`${product.nombre} se agregó al carrito.`);
      if (goToCart) navigate('/carrito');
    } catch (error) {
      setApiError(error.message || 'No se pudo agregar el producto al carrito.');
      setSuccessMessage('');
    }
  }

  function closePreview() {
    setSelectedProduct(null);
    if (searchParams.has('juego')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('juego');
      setSearchParams(nextParams, { replace: true });
    }
  }

  return (
    <main className="store-refresh-page">
      <div className="store-refresh-shell">
        <section className="store-refresh-hero">
          <div className="store-refresh-hero-copy">
            <span className="store-refresh-kicker"><i className="bi bi-controller" aria-hidden="true" /> LEVEL-UP / GAME STORE</span>
            <h1>Tu próxima partida <em>está aquí.</em></h1>
            <p>Busca entre clásicos, aventuras y grandes títulos. Revisa sus detalles y suma nuevos juegos a tu colección.</p>
            <div className="store-refresh-hero-actions">
              <a href="#catalogo-level-up" className="store-refresh-primary">Ver catálogo <i className="bi bi-arrow-down-right" aria-hidden="true" /></a>
              <button type="button" className="store-refresh-cart-link" onClick={() => navigate('/carrito')}><i className="bi bi-bag" aria-hidden="true" /> Abrir carrito</button>
            </div>
          </div>
          <div className="store-refresh-hero-stamp" aria-hidden="true">
            <span className="store-stamp-ring">LEVEL-UP · PLAY MORE · LEVEL-UP · PLAY MORE ·</span>
            <i className="bi bi-joystick" />
            <strong>PLAY<br />YOUR<br /><b>WAY</b></strong>
          </div>
          <div className="store-refresh-hero-foot"><span>DESCUBRE · ELIGE · JUEGA</span><span>{products.length} títulos en el catálogo</span></div>
        </section>

        {apiError && <div className="alert alert-warning mt-3" role="alert">{apiError}</div>}
        {successMessage && <div className="store-refresh-notice" role="status"><i className="bi bi-check-circle-fill" />{successMessage}<button type="button" aria-label="Cerrar mensaje" onClick={() => setSuccessMessage('')}>×</button></div>}

        <section className="store-refresh-controls" id="catalogo-level-up" aria-label="Buscar y filtrar juegos">
          <div className="store-refresh-controls-heading"><div><span>LA BIBLIOTECA</span><h2>Explora el catálogo</h2></div><strong>{visibleProducts.length} <small>{visibleProducts.length === 1 ? 'juego' : 'juegos'}</small></strong></div>
          <div className="store-refresh-toolbar">
            <label className="store-refresh-search"><i className="bi bi-search" aria-hidden="true" /><input aria-label="Buscar juego" placeholder="Busca por nombre o categoría..." value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>Buscar</kbd></label>
            <label className="store-refresh-sale-toggle"><input type="checkbox" checked={offerOnly} onChange={(event) => setOfferOnly(event.target.checked)} /><span><i className="bi bi-tag-fill" aria-hidden="true" /> Solo ofertas</span></label>
          </div>
          <div className="store-refresh-category-row" aria-label="Categorías">
            {categories.map((category) => <button key={category} type="button" className={categoryFilter === category ? 'is-active' : ''} onClick={() => setCategoryFilter(category)} aria-pressed={categoryFilter === category}>{category === 'Todas' ? 'Todos los juegos' : category}</button>)}
            {(search || categoryFilter !== 'Todas' || offerOnly) && <button type="button" className="store-refresh-clear" onClick={() => { setSearch(''); setCategoryFilter('Todas'); setOfferOnly(false); }}>Limpiar filtros <i className="bi bi-x-circle" /></button>}
          </div>
        </section>

        {loadingProducts && <div className="store-refresh-loading" role="status"><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Cargando catálogo desde MySQL...</div>}
        <section className="store-refresh-grid" aria-label="Catálogo de juegos">
          {visibleProducts.map((product) => {
            const price = getProductPrice(product);
            const shots = getShots(product);
            const onSale = product.enOferta && price < product.precio;
            const stock = getAvailableStock(product);
            const outOfStock = stock === 0;
            return <article className={`store-refresh-card ${outOfStock ? 'is-out-of-stock' : ''}`} key={product.id ?? product.nombre}>
              <button className="store-refresh-cover" type="button" onClick={() => { setSelectedProduct(product); setActiveShot(0); }} aria-label={`Ver detalles de ${product.nombre}`}>
                <img src={resolveProductImage(product.imagen)} alt={`Portada de ${product.nombre}`} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = shots.find((shot) => shot !== resolveProductImage(product.imagen)) || '/imgtienda/peak.jpg'; }} />
                {onSale && <span className="store-refresh-sale-badge"><i className="bi bi-lightning-fill" /> Oferta</span>}
                {outOfStock && <span className="store-refresh-stock-overlay">Agotado</span>}
                <span className="store-refresh-quickview"><i className="bi bi-eye" /> Vista rápida</span>
              </button>
              <div className="store-refresh-card-body">
                <div className="store-refresh-card-meta"><span>{product.categoria || 'Otros'}</span>{onSale && <b>PRECIO ESPECIAL</b>}</div>
                <button type="button" className="store-refresh-title" onClick={() => { setSelectedProduct(product); setActiveShot(0); }}>{product.nombre}</button>
                <p className="store-refresh-description">{getProductDescription(product)}</p>
                <div className="store-refresh-platforms">{renderPlatformTag(product, true)}</div>
                <div className="store-refresh-card-bottom">
                  <div className="store-refresh-price">{onSale && <del>{formatCLP(product.precio)}</del>}<strong>{formatCLP(price)}</strong></div>
                  <button type="button" className="store-refresh-add" onClick={() => addToCart(product)} disabled={outOfStock} aria-label={outOfStock ? `${product.nombre} fuera de stock` : `Agregar ${product.nombre} al carrito`}><i className={`bi ${outOfStock ? 'bi-ban' : 'bi-plus-lg'}`} /><span>{outOfStock ? 'Agotado' : 'Añadir'}</span></button>
                </div>
              </div>
            </article>;
          })}
          {!loadingProducts && !visibleProducts.length && <div className="store-refresh-empty"><div><i className="bi bi-controller" /></div><span>NO HAY RESULTADOS</span><h2>No encontramos ese juego.</h2><p>Prueba con otro nombre o cambia los filtros.</p><button type="button" onClick={() => { setSearch(''); setCategoryFilter('Todas'); setOfferOnly(false); }}>Ver todo el catálogo</button></div>}
        </section>
      {selectedProduct && (() => {
        const shots = getShots(selectedProduct);
        const price = getProductPrice(selectedProduct);
        const onSale = selectedProduct.enOferta && price < selectedProduct.precio;
        const stock = getAvailableStock(selectedProduct);
        const outOfStock = stock === 0;
        return <div className="store-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closePreview(); }}>
          <section className="store-detail-modal" role="dialog" aria-modal="true" aria-labelledby="store-detail-title">
            <button type="button" className="store-modal-close" onClick={closePreview} aria-label="Cerrar vista del juego">×</button>
            <div className="store-detail-layout">
              <div className="store-detail-media"><div className="store-main-shot"><img src={shots[activeShot] || shots[0]} alt={`Captura ${activeShot + 1} de ${selectedProduct.nombre}`} onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = resolveProductImage(selectedProduct.imagen); }} /></div><div className="store-shot-strip">{shots.map((shot, index) => <button key={shot} type="button" className={activeShot === index ? 'is-active' : ''} onClick={() => setActiveShot(index)} aria-label={`Mostrar captura ${index + 1}`}><img src={shot} alt="" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = resolveProductImage(selectedProduct.imagen); }} /></button>)}</div></div>
              <div className="store-detail-copy"><span className="store-eyebrow">{selectedProduct.categoria || 'VIDEOJUEGO'} / DETALLES</span><h2 id="store-detail-title">{selectedProduct.nombre}</h2><p>{getProductDescription(selectedProduct, true)}</p><div className="store-detail-tags">{renderPlatformTag(selectedProduct)}<span><i className="bi bi-images me-1" />{shots.length} imágenes</span><span className={`store-stock-badge ${outOfStock ? 'is-empty' : stock <= 3 ? 'is-low' : 'is-available'}`}><i className={`bi ${outOfStock ? 'bi-slash-circle' : 'bi-box-seam'} me-1`} />{outOfStock ? 'Fuera de stock' : `Stock disponible: ${stock} ${stock === 1 ? 'unidad' : 'unidades'}`}</span></div><div className="store-detail-purchase"><div className="store-price">{onSale && <del>{formatCLP(selectedProduct.precio)}</del>}<strong>{formatCLP(price)}</strong></div><button type="button" className="store-buy-btn" onClick={() => addToCart(selectedProduct, true)} disabled={outOfStock}><i className={`bi ${outOfStock ? 'bi-ban' : 'bi-bag-check'} me-2`} />{outOfStock ? 'No disponible' : 'Comprar ahora'}</button><button type="button" className="store-add-wide" onClick={() => addToCart(selectedProduct)} disabled={outOfStock}><i className="bi bi-cart-plus me-2" />Agregar al carrito</button></div><p className="store-detail-note">{outOfStock ? 'Este juego volverá a estar disponible cuando se reponga el inventario.' : 'El stock se actualiza automáticamente al confirmar una compra.'}</p></div>
            </div>
          </section>
        </div>;
      })()}
      </div>
    </main>
  );
}
