import { useEffect, useRef } from 'react';
import { createOrb } from '../utils/particleEngine';

const modes = { listening: 1, writing: 2, speaking: 2, thinking: 3 };
const duration = 5.1;

export default function NeuralSphere({ estado, audioLevelRef, stageRef, settings, starting, finishIntro }) {
  const canvasRef = useRef(null);
  const engine = useRef(null);
  const state = useRef({});

  // La sección del chat es un hermano posterior. Esperar al montaje de todo el árbol.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) { finishIntro(); return; }
    let disposed = false, observer, orb;
    function cleanup() {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer?.disconnect();
      document.removeEventListener('visibilitychange', restart);
      motion.removeEventListener('change', restart);
      engine.current = null;
      state.current.wake = undefined;
    }
    function fail(error) {
      if (disposed) return;
      cleanup();
      canvas.hidden = true;
      console.error('[ALICE] Error del avatar. El chat seguirá disponible.', error);
      finishIntro();
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let observedStage = null;
    let frameId, last = null, geometry, dirty = true;
    function resize() {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const stage = stageRef.current;
      if (stage !== observedStage) {
        if (observedStage) observer.unobserve(observedStage);
        if (stage) observer.observe(stage);
        observedStage = stage;
      }
      const rect = stage?.getBoundingClientRect() ?? { top: 0, height };
      geometry = { h: rect.height / height, y: (rect.top + rect.height / 2) / height };
      orb.resize(width, height, window.devicePixelRatio || 1);
      dirty = true;
    }
    function draw(now) {
      if (disposed) return;
      try {
        if (observedStage !== stageRef.current) resize();
        renderFrame(now);
      } catch (error) { fail(error); }
    }
    function renderFrame(now) {
      const s = state.current;
      const elapsed = last === null ? 0 : (now - last) / 1000;
      last = now;
      const reduced = motion.matches;
      if (s.starting) {
        s.seconds += elapsed;
        if (reduced || s.seconds >= duration) {
          s.starting = false;
          finishIntro();
        }
      }
      const mode = s.starting ? 0 : s.mode;
      if (geometry && (!reduced || dirty || s.changed)) {
        orb.setMode(mode);
        orb.volume(mode === 1 ? audioLevelRef.current : 0);
        orb.frame(reduced ? 0.6 : Math.min(0.1, elapsed), s.starting ? s.seconds : 6, geometry, reduced);
        s.changed = dirty = false;
      }
      if (!reduced && !document.hidden) frameId = requestAnimationFrame(draw);
    }
    function restart() {
      cancelAnimationFrame(frameId);
      last = null;
      dirty = true;
      if (!document.hidden) frameId = requestAnimationFrame(draw);
    }
    try {
      canvas.hidden = false;
      orb = createOrb(canvas, canvas.clientWidth < 700 ? 5900 : 9200);
      engine.current = orb;
      observer = new ResizeObserver(() => {
        if (disposed) return;
        try {
          resize();
          if (motion.matches) restart();
        } catch (error) { fail(error); }
      });
      observer.observe(canvas);
      resize();
      document.addEventListener('visibilitychange', restart);
      motion.addEventListener('change', restart);
      state.current.wake = () => { if (motion.matches) restart(); };
      restart();
    } catch (error) { fail(error); }
    return cleanup;
  }, [audioLevelRef, stageRef, finishIntro]);

  useEffect(() => {
    if (!engine.current) {
      if (starting) finishIntro();
      return;
    }
    const s = state.current;
    s.mode = modes[estado] ?? 0;
    if (starting !== s.starting) s.seconds = 0;
    s.starting = starting;
    engine.current.spacing(settings.gap / 100);
    engine.current.recolor(settings.colors);
    s.changed = true;
    s.wake();
  }, [estado, starting, settings, finishIntro]);

  // Si el navegador suspende el lienzo, la interfaz no debe permanecer inerte.
  useEffect(() => {
    if (!starting) return;
    const timeout = window.setTimeout(finishIntro, 7500);
    return () => window.clearTimeout(timeout);
  }, [starting, finishIntro]);

  function move(e) {
    const el = e.currentTarget;
    if (!engine.current || !el.hasPointerCapture(e.pointerId)) return;
    const area = stageRef.current?.getBoundingClientRect() ?? el.getBoundingClientRect();
    engine.current.move(e.clientX / el.clientWidth, .5 + (e.clientY - area.top - area.height / 2) / el.clientHeight);
    state.current.wake();
  }

  return (
    <canvas className="alice-particles" ref={canvasRef} aria-label="Esfera de ALICE"
      onPointerDown={e => {
        if (!engine.current || !e.isPrimary || e.button !== 0 || starting) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        engine.current.hold(true);
        move(e);
      }}
      onPointerMove={move}
      onLostPointerCapture={() => engine.current?.hold(false)}
      onDoubleClick={() => { engine.current?.move(.5, .5); state.current.wake?.(); }}
    />
  );
}
