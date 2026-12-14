import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatCLP, getProductPrice, resolveProductImage } from '../lib/storage';

const featuredGames = [
  { title: 'Midnight Club: Los Angeles', productName: 'Midnight club', category: 'Carreras', image: '/imgtienda/Midnight_Club-Los_Angeles.jpg', description: 'Recorre la ciudad, gana carreras y construye tu reputación.' },
  { title: 'FIFA Street', productName: 'Fifa street 2', category: 'Deportes', image: '/imgtienda/fifastreet.jpg', description: 'El fútbol callejero se juega con técnica, ritmo y personalidad.' },
  { title: 'Dead by Daylight', productName: 'Dead by daylight', category: 'Terror', image: '/imgtienda/dbd.jpg', description: 'Sobrevive a la noche o conviértete en la pesadilla.' },
  { title: 'Need for Speed: SHIFT', productName: 'NFS: shift', category: 'Carreras', image: '/imgtienda/nfs shift.jpg', description: 'Siente cada curva en una experiencia de conducción intensa.' },
  { title: 'Grand Theft Auto VI', productName: 'GTA VI', category: 'Acción', image: '/imgtienda/gta6.webp', description: 'Prepárate para explorar un mundo abierto lleno de posibilidades.' },
  { title: 'Red Dead Redemption 2', productName: 'Red dead redemption 2', category: 'Aventura', image: '/imgtienda/rdr2.webp', description: 'Una aventura de mundo abierto que merece un lugar en tu colección.' },
];

function ProductCard({ product }) {
  const price = getProductPrice(product);
  const onSale = Boolean(product.enOferta) && price < Number(product.precio || 0);
  const image = resolveProductImage(product.imagen);
  const href = `/tienda?juego=${encodeURIComponent(product.nombre)}`;

  return (
    <article className="home-vault-card">
      <Link className="home-vault-art" to={href} aria-label={`Ver ${product.nombre}`}>
        <img src={image} alt={`Portada de ${product.nombre}`} loading="lazy" onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = '/imgtienda/peak.jpg'; }} />
        {onSale && <span className="home-vault-badge"><i className="bi bi-tag-fill" aria-hidden="true" /> Oferta</span>}
        <span className="home-vault-open"><i className="bi bi-arrow-up-right" aria-hidden="true" /></span>
      </Link>
      <div className="home-vault-info">
        <span className="home-vault-category">{product.categoria || 'Videojuegos'}</span>
        <Link className="home-vault-title" to={href}>{product.nombre}</Link>
        <div className="home-vault-bottom">
          <div className="home-vault-price">
            {onSale && <del>{formatCLP(product.precio)}</del>}
            <strong>{formatCLP(price)}</strong>
          </div>
          <Link to={href} className="home-vault-view" aria-label={`Ver detalles de ${product.nombre}`}><i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
      </div>
    </article>
  );
}

export default function Inicio() {
  const [active, setActive] = useState(0);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    let mounted = true;
    api.products()
      .then((rows) => { if (mounted && Array.isArray(rows)) setProducts(rows); })
      .catch(() => { if (mounted) setProducts([]); });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const secretWord = 'daytona';
    let typedKeys = '';
    let lastKeyTime = 0;

    function handleSecretWord(event) {
      if (event.ctrlKey || event.altKey || event.metaKey || event.key.length !== 1 || !/[a-z]/i.test(event.key)) return;
      const now = Date.now();
      if (now - lastKeyTime > 2500) typedKeys = '';
      lastKeyTime = now;
      typedKeys = `${typedKeys}${event.key.toLowerCase()}`.slice(-secretWord.length);
      if (typedKeys === secretWord) window.location.assign('/daytona/index.html');
    }

    window.addEventListener('keydown', handleSecretWord);
    return () => window.removeEventListener('keydown', handleSecretWord);
  }, []);

  const categories = useMemo(() => {
    const values = products.map((product) => String(product.categoria || '').trim()).filter(Boolean);
    return [...new Set(values)].slice(0, 6);
  }, [products]);
  const offers = useMemo(
    () => products.filter((product) => Boolean(product.enOferta) && getProductPrice(product) < Number(product.precio || 0)).slice(0, 4),
    [products],
  );
  const popularProducts = products.slice(0, 8);
  const activeGame = featuredGames[active];
  const move = (direction) => setActive((current) => (current + direction + featuredGames.length) % featuredGames.length);

  return (
    <main className="home-refresh">
      <div className="home-refresh-shell">
        <div className="home-edition-line">
          <span><i className="bi bi-controller" aria-hidden="true" /> LEVEL-UP GAMER</span>
          <span>Tu próxima partida comienza aquí</span>
          <Link to="/tienda">Explorar tienda <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
        </div>

        <section className="home-feature-stage" aria-label="Juego destacado">
          <div className="home-feature-copy">
            <span className="home-feature-overline"><i className="bi bi-stars" aria-hidden="true" /> LA SELECCIÓN DE LEVEL-UP</span>
            <span className="home-feature-genre">{activeGame.category}</span>
            <h1>{activeGame.title}</h1>
            <p>{activeGame.description}</p>
            <div className="home-feature-actions">
              <Link className="home-feature-primary" to={`/tienda?juego=${encodeURIComponent(activeGame.productName)}`}>Ver juego <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
              <Link className="home-feature-secondary" to="/tienda">Ir al catálogo <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
            </div>
            <div className="home-feature-index">
              <button type="button" onClick={() => move(-1)} aria-label="Juego destacado anterior"><i className="bi bi-arrow-left" /></button>
              <span><strong>{String(active + 1).padStart(2, '0')}</strong><i />{String(featuredGames.length).padStart(2, '0')}</span>
              <button type="button" onClick={() => move(1)} aria-label="Siguiente juego destacado"><i className="bi bi-arrow-right" /></button>
            </div>
          </div>

          <div className="home-feature-art-wrap">
            <div className="home-feature-art-frame">
              <img key={activeGame.image} src={activeGame.image} alt={activeGame.title} onError={(event) => { event.currentTarget.style.opacity = '0'; }} />
              <span className="home-feature-art-sticker"><i className="bi bi-lightning-charge-fill" aria-hidden="true" /> JUEGO DESTACADO</span>
              <div className="home-feature-art-bottom"><span>LEVEL-UP <b>SELECT</b></span><span>{activeGame.category.toUpperCase()}</span></div>
            </div>
            <div className="home-feature-dots" aria-label="Elegir juego destacado">
              {featuredGames.map((game, index) => (
                <button key={game.title} type="button" className={index === active ? 'is-active' : ''} onClick={() => setActive(index)} aria-label={`Mostrar ${game.title}`} aria-pressed={index === active} />
              ))}
            </div>
          </div>
          <div className="home-stage-decoration" aria-hidden="true">PLAY<br />MORE</div>
        </section>

        <section className="home-explore-row" aria-label="Accesos rápidos">
          <div className="home-explore-heading"><span>EMPIEZA A EXPLORAR</span><strong>¿Qué te gustaría jugar?</strong></div>
          <div className="home-explore-links">
            {(categories.length ? categories : ['Acción', 'Carreras', 'Aventura', 'Deportes', 'Terror']).map((category, index) => {
              const icons = ['bi-crosshair2', 'bi-speedometer2', 'bi-compass', 'bi-trophy', 'bi-moon-stars', 'bi-controller'];
              return <Link key={category} to={`/tienda?categoria=${encodeURIComponent(category)}`} className="home-explore-chip"><i className={`bi ${icons[index % icons.length]}`} aria-hidden="true" /><span>{category}</span><i className="bi bi-arrow-up-right home-explore-arrow" aria-hidden="true" /></Link>;
            })}
          </div>
        </section>

        {offers.length > 0 && (
          <section className="home-refresh-section">
            <div className="home-refresh-section-head">
              <div><span className="home-refresh-kicker">BUENAS PARTIDAS, MEJORES PRECIOS</span><h2>Ofertas para aprovechar</h2><p>Encuentra tu próximo favorito sin salirte del presupuesto.</p></div>
              <Link to="/tienda?ofertas=1" className="home-refresh-more">Ver todas las ofertas <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
            </div>
            <div className="home-vault-grid home-vault-grid-offers">{offers.map((product) => <ProductCard key={product.id ?? product.nombre} product={product} />)}</div>
          </section>
        )}

        <section className="home-gift-feature">
          <div className="home-gift-symbol"><i className="bi bi-gift-fill" aria-hidden="true" /><span>GIFT<br />CARD</span></div>
          <div className="home-gift-copy"><span>UN REGALO QUE SIEMPRE SUBE DE NIVEL</span><h2>Que elijan su próxima aventura.</h2><p>Regala saldo LEVEL-UP con tarjetas digitales disponibles en distintos montos.</p></div>
          <Link to="/tarjetas-regalo" className="home-gift-link">Ver tarjetas regalo <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          <span className="home-gift-spark" aria-hidden="true">✳</span>
        </section>

        <section className="home-refresh-section home-library-section">
          <div className="home-refresh-section-head">
            <div><span className="home-refresh-kicker">DESCUBRE ALGO NUEVO</span><h2>Juegos para tu colección</h2><p>Revisa el catálogo y encuentra ese título que estabas buscando.</p></div>
            <Link to="/tienda" className="home-refresh-more">Explorar catálogo <i className="bi bi-arrow-up-right" aria-hidden="true" /></Link>
          </div>
          {popularProducts.length > 0 ? (
            <div className="home-vault-grid">{popularProducts.map((product) => <ProductCard key={product.id ?? product.nombre} product={product} />)}</div>
          ) : (
            <div className="home-fallback-featured">{featuredGames.slice(0, 3).map((game) => <Link key={game.title} to={`/tienda?juego=${encodeURIComponent(game.productName)}`}><img src={game.image} alt="" /><span>{game.title}<i className="bi bi-arrow-up-right" /></span></Link>)}</div>
          )}
        </section>

        <section className="home-bottom-callout">
          <div><span>LEVEL-UP GAMER / EST. FOR PLAYERS</span><h2>Tu biblioteca merece algo épico.</h2><p>Explora el catálogo, encuentra clásicos y descubre nuevas formas de jugar.</p></div>
          <Link to="/tienda">Descubrir juegos <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </section>
      </div>
    </main>
  );
}
