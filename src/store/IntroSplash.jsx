import React, { useEffect, useState } from 'react';
import { useTheme, logoFor } from './theme';

const seenIntro = () => {
  try { return sessionStorage.getItem('verzing_intro_seen') === '1'; } catch { return false; }
};

/**
 * Intro de marca: el logo de Verzing se "pinta" de izquierda a derecha con un brillo naranja
 * y luego la cortina sube. Sale una vez por sesión, dura ~2 s y se salta con un toque.
 * Llama a onDone cuando termina (para que la portada empiece a animarse).
 */
export default function IntroSplash({ onDone }) {
  const theme = useTheme();
  const [show, setShow] = useState(() => !seenIntro());

  useEffect(() => {
    if (!show) { onDone?.(); return; }
    try { sessionStorage.setItem('verzing_intro_seen', '1'); } catch { /* modo privado */ }
    const t = setTimeout(() => setShow(false), 2250);
    return () => clearTimeout(t);
  }, [show, onDone]);

  if (!show) return null;
  return (
    <div className="intro" onClick={() => setShow(false)} aria-hidden="true">
      <img src={logoFor(theme)} alt="" className="intro__logo" />
      <span className="intro__bar" />
    </div>
  );
}
