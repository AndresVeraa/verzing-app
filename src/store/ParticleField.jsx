import React, { useEffect, useRef } from 'react';
import { useTheme } from './theme';

/**
 * Campo de partículas de fondo que cambia de forma con el scroll:
 *  1. Portada  → las partículas forman la "V" de Verzing.
 *  2. Catálogo → se estiran en una ola que se mueve sola.
 *  3. Final    → se juntan en un anillo que gira.
 * Con el mouse se apartan. Sin animación si el usuario pidió "reducir movimiento".
 */
export default function ParticleField() {
  const canvasRef = useRef(null);
  const theme = useTheme();
  const themeRef = useRef(theme);
  useEffect(() => { themeRef.current = theme; }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const mobile = window.innerWidth < 768;
    const N = mobile ? 900 : 2400;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let W = 0;
    let H = 0;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Cada partícula guarda números al azar para ubicarse en cada forma
    const P = Array.from({ length: N }, (_, i) => ({
      a: Math.random(),
      b: Math.random(),
      c: Math.random() * 2 - 1,
      size: Math.random() < 0.15 ? 2.6 : 1.4 + Math.random() * 0.9,
      orange: Math.random() < 0.28,
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      seed: i * 12.9898,
    }));

    // --- Formas -------------------------------------------------------------
    const shapeV = (p) => {
      // V en itálica, como la del logo (lado derecho en escritorio, centrada en celular)
      const cx = mobile ? W * 0.5 : W * 0.52;
      const h = Math.min(H * 0.8, mobile ? W * 0.95 : W * 0.5);
      const top = H * (mobile ? 0.2 : 0.18);
      const half = h * 0.5;
      const skew = h * 0.18;
      const left = p.a < 0.5;
      const t = left ? p.a * 2 : (p.a - 0.5) * 2;
      const thick = h * (left ? 0.12 : 0.07);
      const x0 = left ? cx - half + skew : cx + half + skew;
      const y0 = top;
      const x1 = cx - skew * 0.2;
      const y1 = top + h;
      const nx = (y1 - y0);
      const ny = -(x1 - x0);
      const len = Math.hypot(nx, ny) || 1;
      if (p.b < 0.12) {
        // polvo alrededor
        return [cx + p.c * h * 0.9, top + h * 0.5 + (p.a - 0.5) * h * 1.1];
      }
      return [x0 + (x1 - x0) * t + (nx / len) * p.c * thick, y0 + (y1 - y0) * t + (ny / len) * p.c * thick];
    };

    const shapeWave = (p, time) => {
      const x = (p.a * 1.2 - 0.1) * W;
      const strand = Math.floor(p.b * 4);
      const phase = time * 0.00035 + strand * 0.6;
      const amp = H * (0.1 + strand * 0.025);
      const y = H * 0.55 + Math.sin(x / W * Math.PI * 2.2 + phase) * amp + p.c * H * 0.05 - (x / W) * H * 0.18;
      return [x, y];
    };

    const shapeRing = (p, time) => {
      const ang = p.a * Math.PI * 2 + time * 0.00012;
      const R = Math.min(W, H) * (mobile ? 0.38 : 0.3) * (1 + p.c * 0.12);
      return [W * 0.5 + Math.cos(ang) * R * 1.25, H * 0.4 + Math.sin(ang) * R * 0.8];
    };

    // --- Progreso según el scroll ------------------------------------------
    const smooth = (t) => t * t * (3 - 2 * t);
    const clamp = (v) => Math.max(0, Math.min(1, v));
    let target = { v2w: 0, w2r: 0, alpha: 1 };
    const readScroll = () => {
      const y = window.scrollY;
      const catalog = document.getElementById('catalog');
      const footer = document.getElementById('contacto');
      const catTop = catalog ? catalog.offsetTop : H;
      const footTop = footer ? footer.offsetTop : document.body.scrollHeight;
      const v2w = clamp(y / Math.max(1, catTop - H * 0.3));
      const w2r = clamp((y + H - footTop + H * 0.2) / (H * 0.6));
      // Sobre el catálogo las partículas bajan de intensidad para no estorbar las fotos
      const alpha = 1 - 0.7 * v2w * (1 - w2r);
      target = { v2w: smooth(v2w), w2r: smooth(w2r), alpha };
    };
    readScroll();

    const mouse = { x: -9999, y: -9999 };
    const onMove = (e) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = -9999; mouse.y = -9999; };

    let raf = 0;
    let state = { ...target };
    const draw = (time) => {
      // Acercamiento suave al estado del scroll (efecto "líquido")
      state.v2w += (target.v2w - state.v2w) * 0.08;
      state.w2r += (target.w2r - state.w2r) * 0.08;
      state.alpha += (target.alpha - state.alpha) * 0.08;

      const light = themeRef.current === 'light';
      const base = light ? '20,20,20' : '245,245,245';
      ctx.clearRect(0, 0, W, H);

      for (const p of P) {
        const [vx, vy] = shapeV(p);
        const [wx, wy] = shapeWave(p, time);
        const [rx, ry] = shapeRing(p, time);
        let tx = vx + (wx - vx) * state.v2w;
        let ty = vy + (wy - vy) * state.v2w;
        tx += (rx - tx) * state.w2r;
        ty += (ry - ty) * state.w2r;
        // pequeño temblor vivo
        tx += Math.sin(time * 0.001 + p.seed) * 1.6;
        ty += Math.cos(time * 0.0012 + p.seed) * 1.6;
        // el mouse aparta las partículas
        const dx = p.x - mouse.x;
        const dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 120 * 120) {
          const f = (1 - Math.sqrt(d2) / 120) * 18;
          const d = Math.sqrt(d2) || 1;
          tx += (dx / d) * f;
          ty += (dy / d) * f;
        }
        p.x += (tx - p.x) * 0.09;
        p.y += (ty - p.y) * 0.09;
        ctx.fillStyle = p.orange
          ? `rgba(228,104,36,${(0.85 * state.alpha).toFixed(3)})`
          : `rgba(${base},${((light ? 0.4 : 0.75) * state.alpha).toFixed(3)})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };

    const onScroll = () => { readScroll(); if (reduce) draw(performance.now()); };
    const onResize = () => { resize(); readScroll(); if (reduce) draw(performance.now()); };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);
    if (reduce) {
      // Sin animación: se ubican directo en su forma
      P.forEach((p) => { const [x, y] = shapeV(p); p.x = x; p.y = y; });
      draw(0);
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="vz-field" aria-hidden="true" />;
}

const CHAPTERS = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'ofertas', label: 'Ofertas' },
  { id: 'catalog', label: 'Catálogo' },
  { id: 'contacto', label: 'Contacto' },
];

/** Puntos a la derecha (escritorio) para saltar entre secciones; marca dónde estás. */
export function ChapterNav() {
  const [active, setActive] = React.useState('inicio');
  const [present, setPresent] = React.useState(CHAPTERS);

  useEffect(() => {
    const update = () => {
      const list = CHAPTERS.filter((c) => document.getElementById(c.id));
      setPresent((prev) => (prev.length === list.length ? prev : list));
      const mid = window.scrollY + window.innerHeight * 0.4;
      let current = list[0]?.id;
      for (const c of list) {
        const el = document.getElementById(c.id);
        if (el && el.offsetTop <= mid) current = c.id;
      }
      // al llegar al fondo, el último
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = list[list.length - 1]?.id;
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const t = setInterval(update, 1500); // por si cambian las secciones (llegan productos)
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      clearInterval(t);
    };
  }, []);

  return (
    <nav className="chapters hidden lg:block fixed right-6 xl:right-10 top-1/2 -translate-y-1/2 z-30" aria-label="Secciones de la página">
      <ul className="flex flex-col items-end gap-4">
        {present.map((c) => (
          <li key={c.id}>
            <a
              href={`#${c.id}`}
              aria-current={active === c.id ? 'true' : undefined}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(c.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex items-center gap-3 py-1 group"
            >
              <span className="label text-[11px] font-bold uppercase tracking-[0.2em] text-muted group-hover:text-white">{c.label}</span>
              <span className="dot block w-2 h-2 rounded-full bg-white/30" />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
