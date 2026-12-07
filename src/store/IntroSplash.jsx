import React, { useEffect, useRef, useState } from 'react';
import { useTheme, logoFor } from './theme';
import { RunningSneakers } from './Sneaker';

const seenIntro = () => {
  try { return sessionStorage.getItem('verzing_intro_seen') === '1'; } catch { return false; }
};
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Quita el logo estático que pone index.html mientras carga la app. */
function removeBoot(fade) {
  const boot = document.getElementById('boot');
  if (!boot) return;
  if (!fade) { boot.remove(); return; }
  boot.style.transition = 'opacity 0.35s ease';
  boot.style.opacity = '0';
  setTimeout(() => boot.remove(), 380);
}

/**
 * Intro de marca (una vez por visita, se salta con un toque):
 *  1. El logo de Verzing ya está en pantalla desde el primer instante (index.html).
 *  2. Un par de sneakers cruza corriendo a toda velocidad.
 *  3. El logo se borra justo detrás de ellos, como si se lo llevaran.
 *  4. La cortina sube y aparece la tienda.
 */
export default function IntroSplash({ onDone }) {
  const theme = useTheme();
  const [show, setShow] = useState(() => !seenIntro() && !reducedMotion());
  const [leaving, setLeaving] = useState(false);
  const logoRef = useRef(null);
  const runRef = useRef(null);
  // onDone llega como función nueva en cada render: se guarda aparte para no reiniciar la animación
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  // Cuánto lleva la animación del logo que empezó en index.html (para continuarla sin saltos)
  const [bootElapsed] = useState(() => Math.round(performance.now()));
  const runnerSize = typeof window !== 'undefined' ? Math.round(Math.min(200, Math.max(110, window.innerWidth * 0.26))) : 150;

  useEffect(() => {
    if (!show) {
      removeBoot(true);
      doneRef.current?.();
      return;
    }
    // La intro React queda exactamente debajo del logo estático: se cambia sin que se note
    removeBoot(false);
    try { sessionStorage.setItem('verzing_intro_seen', '1'); } catch { /* modo privado */ }

    const logo = logoRef.current;
    const run = runRef.current;
    const timers = [];
    const anims = [];
    // Total ≈ 4 s: 1,3 s el logo se pinta con brillo, 1,8 s de carrera y 0,9 s de salida brutal.
    // Los tiempos cuentan desde que abrió la página (el logo empezó a pintarse en index.html).
    const elapsed = Math.round(performance.now());
    const START = Math.max(250, 1300 - elapsed); // los zapatos salen cuando el logo ya está completo
    const DURATION = 1800; // cruce de la pantalla
    const W = window.innerWidth;
    const x0 = -runnerSize * 1.2;
    const x1 = W + runnerSize * 2.6; // también salen las líneas de velocidad
    const frontOffset = runnerSize; // la punta del zapato

    if (logo && run && run.animate) {
      anims.push(run.animate(
        [{ transform: `translate(${x0}px, -62%)` }, { transform: `translate(${x1}px, -62%)` }],
        { duration: DURATION, delay: START, easing: 'linear', fill: 'both' }
      ));
      // El logo se borra en el instante exacto en que la punta del zapato lo cruza
      const r = logo.getBoundingClientRect();
      const at = (x) => ((x - x0 - frontOffset) / (x1 - x0)) * DURATION;
      const t0 = Math.max(0, at(r.left));
      const t1 = Math.max(t0 + 60, at(r.right));
      anims.push(logo.animate(
        [
          { clipPath: 'inset(0 0 0 0%)', transform: 'translateX(0) skewX(0deg)', filter: 'blur(0px)' },
          { clipPath: 'inset(0 0 0 100%)', transform: 'translateX(18px) skewX(-8deg)', filter: 'blur(2px)' },
        ],
        { duration: t1 - t0, delay: START + t0, easing: 'linear', fill: 'forwards' }
      ));
    }
    timers.push(setTimeout(() => setLeaving(true), START + DURATION));
    timers.push(setTimeout(() => setShow(false), START + DURATION + 900));
    return () => {
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.cancel());
    };
  }, [show, runnerSize]);

  if (!show) return null;
  return (
    <div className={`intro ${leaving ? 'is-leaving' : ''}`} onClick={() => setShow(false)} aria-hidden="true">
      <img ref={logoRef} src={logoFor(theme)} alt="" className="intro__logo" style={{ animationDelay: `${150 - bootElapsed}ms` }} />
      <span className="intro__bar" style={{ animationDelay: `${200 - bootElapsed}ms` }} />
      <span className="intro__flash" />
      <div ref={runRef} className="intro__run">
        <RunningSneakers size={runnerSize} />
      </div>
    </div>
  );
}
