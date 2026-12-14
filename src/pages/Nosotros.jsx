export default function Nosotros() {
  return (
    <main className="levelup-about container py-5">
      <section className="levelup-about-hero text-center">
        <img src="/img/level-up-gamer.png" alt="LEVEL-UP GAMER" className="levelup-about-logo" />
        <span className="eyebrow">DE JUGADORES, PARA JUGADORES</span>
        <h1>Bienvenido a LEVEL-UP GAMER</h1>
        <p>
          Somos un proyecto creado por dos personas unidas por la pasión por los videojuegos.
          Queremos acercarte grandes títulos, clásicos inolvidables y nuevas experiencias
          en un solo lugar.
        </p>
      </section>

      <section className="levelup-about-grid" aria-label="Conoce LEVEL-UP GAMER">
        <article className="levelup-about-card">
          <span className="levelup-about-icon"><i className="bi bi-controller" aria-hidden="true" /></span>
          <h2>Nuestra historia</h2>
          <p>
            LEVEL-UP nace de una idea sencilla: compartir nuestra afición por los videojuegos
            y crear una tienda cercana, donde cada jugador pueda encontrar algo que le entusiasme.
          </p>
        </article>
        <article className="levelup-about-card">
          <span className="levelup-about-icon"><i className="bi bi-joystick" aria-hidden="true" /></span>
          <h2>Nuestro objetivo</h2>
          <p>
            Construir un catálogo variado, con juegos para distintas plataformas y generaciones,
            cuidando que explorar, elegir y comprar sea una experiencia clara y sencilla.
          </p>
        </article>
        <article className="levelup-about-card">
          <span className="levelup-about-icon"><i className="bi bi-lightning-charge" aria-hidden="true" /></span>
          <h2>Nuestro compromiso</h2>
          <p>
            Queremos entregarte una atención cercana, información transparente y una selección
            de títulos que valga la pena descubrir. Bueno, bonito y gamer.
          </p>
        </article>
      </section>
    </main>
  );
}
