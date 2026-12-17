import { useEffect, useRef, useState } from 'react';
import { Menu, Settings, ChevronRight, ArrowLeft, RotateCcw, X, Play } from 'lucide-react';
import { initialSettings } from '../hooks/useSphereSettings';

export default function AliceMenu({ settings, onSettings, onReplay }) {
  const [panel, setPanel] = useState(null);
  const root = useRef(null);
  const trigger = useRef(null);
  const first = useRef(null);

  function close() {
    setPanel(null);
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!panel) return;
    first.current?.focus({ preventScroll: true });
    const outside = e => { if (!root.current?.contains(e.target)) setPanel(null); };
    const escape = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [panel]);

  return (
    <div ref={root} className="orb-menu">
      <button type="button" ref={trigger} aria-label="Menú de ALICE" aria-expanded={!!panel}
        onClick={() => setPanel(panel ? null : 'main')}><Menu size={15} /></button>
      {panel === 'main' && (
        <div className="orb-panel" key="main">
          <button type="button" ref={first} onClick={() => setPanel('settings')}>
            <Settings size={17} /> Configuración de ALICE <ChevronRight size={15} />
          </button>
        </div>
      )}
      {panel === 'settings' && (
        <section className="orb-panel orb-prefs" aria-label="Configuración de ALICE" key="prefs">
          <div>
            <button type="button" ref={first} aria-label="Volver" onClick={() => setPanel('main')}><ArrowLeft size={17} /></button>
            <strong>Configuración de ALICE</strong>
            <button type="button" aria-label="Cerrar" onClick={close}><X size={17} /></button>
          </div>
          <label>Separación de partículas <output>{settings.gap} %</output>
            <input type="range" min="0" max="100" value={settings.gap}
              onChange={e => onSettings({ ...settings, gap: Number(e.target.value) })} />
          </label>
          {settings.colors.map((color, i) => (
            <label key={i}>
              <input type="color" value={color} onChange={e => {
                const colors = [...settings.colors];
                colors[i] = e.target.value;
                onSettings({ ...settings, colors });
              }} />
              Color {i + 1} <output>{color.toUpperCase()}</output>
            </label>
          ))}
          <button type="button" onClick={() => onSettings(initialSettings)}><RotateCcw size={15} /> Restablecer valores</button>
          <button type="button" onClick={() => { close(); onReplay(); }}><Play size={15} /> Repetir inicio</button>
        </section>
      )}
    </div>
  );
}
