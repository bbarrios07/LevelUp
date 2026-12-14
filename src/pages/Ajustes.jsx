import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';

export default function Ajustes() {
  const { user, loading } = useAuth();
  const { preferences, setTheme, setFontScale, resetPreferences } = usePreferences();
  const fontPercent = Math.round(preferences.fontScale * 100);

  if (loading) {
    return <main className="settings-page"><div className="settings-shell">Comprobando tu sesión...</div></main>;
  }

  if (!user) {
    return (
      <main className="settings-page">
        <div className="settings-shell">
          <section className="settings-locked-card">
            <span className="settings-icon"><i className="bi bi-person-lock" aria-hidden="true" /></span>
            <h1>Inicia sesión para personalizar tu experiencia</h1>
            <p>Los ajustes de apariencia y accesibilidad se guardan por cuenta en este navegador.</p>
            <Link to="/login" className="settings-primary-button">Iniciar sesión</Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="settings-page">
      <div className="settings-shell">
        <header className="settings-heading">
          <div>
            <span className="settings-eyebrow"><i className="bi bi-sliders" aria-hidden="true" /> PERSONALIZA LEVEL-UP</span>
            <h1>Ajustes y accesibilidad</h1>
            <p>Adapta la apariencia y el tamaño del texto para que la tienda sea más cómoda de usar.</p>
          </div>
          <div className="settings-account-chip">
            <i className="bi bi-person-circle" aria-hidden="true" />
            <span>{user.nombre || user.email || 'Tu cuenta'}</span>
          </div>
        </header>

        <section className="settings-section" aria-labelledby="settings-theme-heading">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><i className="bi bi-palette2" aria-hidden="true" /></span>
            <div>
              <h2 id="settings-theme-heading">Apariencia</h2>
              <p>Elige el aspecto que prefieras. El cambio se aplica en toda la tienda.</p>
            </div>
          </div>

          <div className="settings-theme-grid" role="group" aria-label="Seleccionar tema">
            <button
              type="button"
              className={`settings-theme-option settings-theme-light ${preferences.theme === 'light' ? 'is-selected' : ''}`}
              onClick={() => setTheme('light')}
              aria-pressed={preferences.theme === 'light'}
            >
              <span className="settings-theme-preview settings-preview-light" aria-hidden="true">
                <span className="preview-topbar" /><span className="preview-sidebar" /><span className="preview-card preview-card-one" /><span className="preview-card preview-card-two" />
              </span>
              <span className="settings-theme-label"><span><i className="bi bi-sun-fill" aria-hidden="true" /> Modo claro</span>{preferences.theme === 'light' && <i className="bi bi-check-circle-fill" aria-label="Seleccionado" />}</span>
              <small>Fondo suave en tonos menta y superficies claras, sin blanco brillante.</small>
            </button>

            <button
              type="button"
              className={`settings-theme-option settings-theme-dark ${preferences.theme === 'dark' ? 'is-selected' : ''}`}
              onClick={() => setTheme('dark')}
              aria-pressed={preferences.theme === 'dark'}
            >
              <span className="settings-theme-preview settings-preview-dark" aria-hidden="true">
                <span className="preview-topbar" /><span className="preview-sidebar" /><span className="preview-card preview-card-one" /><span className="preview-card preview-card-two" />
              </span>
              <span className="settings-theme-label"><span><i className="bi bi-moon-stars-fill" aria-hidden="true" /> Modo oscuro</span>{preferences.theme === 'dark' && <i className="bi bi-check-circle-fill" aria-label="Seleccionado" />}</span>
              <small>Fondos azul profundo y contraste suave para baja iluminación.</small>
            </button>
          </div>
        </section>

        <section className="settings-section" aria-labelledby="settings-font-heading">
          <div className="settings-section-heading">
            <span className="settings-section-icon"><i className="bi bi-universal-access" aria-hidden="true" /></span>
            <div>
              <h2 id="settings-font-heading">Tamaño del texto</h2>
              <p>Aumenta o reduce el tamaño de las letras. La distribución se adapta al espacio disponible.</p>
            </div>
          </div>

          <div className="settings-font-control">
            <div className="settings-font-scale-readout">
              <span>Escala actual</span>
              <strong>{fontPercent}%</strong>
            </div>
            <div className="settings-font-slider-row">
              <button
                type="button"
                className="settings-font-step settings-font-small"
                onClick={() => setFontScale(Math.max(0.9, preferences.fontScale - 0.1))}
                disabled={preferences.fontScale <= 0.9}
                aria-label="Reducir tamaño del texto"
              >A−</button>
              <input
                type="range"
                min="0.9"
                max="1.5"
                step="0.1"
                value={preferences.fontScale}
                onChange={(event) => setFontScale(event.target.value)}
                aria-label="Escala del texto"
                aria-valuetext={`${fontPercent} por ciento`}
              />
              <button
                type="button"
                className="settings-font-step settings-font-large"
                onClick={() => setFontScale(Math.min(1.5, preferences.fontScale + 0.1))}
                disabled={preferences.fontScale >= 1.5}
                aria-label="Aumentar tamaño del texto"
              >A+</button>
            </div>
            <div className="settings-font-range-labels"><span>Más pequeño</span><span>Más grande</span></div>
            <div className="settings-font-preview" aria-live="polite">
              <span>VISTA PREVIA</span>
              <strong style={{ fontSize: '1.1rem' }}>Tu próxima partida comienza aquí.</strong>
              <p style={{ fontSize: '0.95rem' }}>Así se verá el texto de LEVEL-UP con el tamaño seleccionado. Puedes volver a cambiarlo cuando quieras.</p>
            </div>
          </div>
        </section>

        <div className="settings-footer-actions">
          <p><i className="bi bi-info-circle" aria-hidden="true" /> Los ajustes se guardan individualmente para esta cuenta en este navegador.</p>
          <button type="button" className="settings-reset-button" onClick={resetPreferences}><i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Restablecer ajustes</button>
        </div>
      </div>
    </main>
  );
}
