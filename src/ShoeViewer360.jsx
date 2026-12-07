import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { Hand, RotateCw, Box, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Visor interactivo de sneakers.
 *
 * Modos (se eligen solos según lo que subió el admin):
 *  - '3d'   → si el producto trae `model3d` (URL a un .glb). Usa <model-viewer> (rotación libre + AR en celular).
 *  - 'spin' → si hay 8 o más fotos: giro 360° real tipo StockX. Las fotos deben subirse EN ORDEN,
 *             caminando alrededor del zapato (misma distancia, misma altura, mismo fondo).
 *  - 'turn' → con 1 a 7 fotos: el par se inclina en 3D al arrastrar y, al girarlo de lado,
 *             "voltea" y muestra la siguiente foto. Funciona con las fotos actuales del catálogo.
 */

const SPIN_MIN_FRAMES = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (n, m) => ((n % m) + m) % m;

export default function ShoeViewer360({ images = [], model3d = null, alt = 'Sneaker', badge = null, onIndexChange }) {
  // `images` viene del producto (referencia estable), así que memoizar por referencia basta
  const frames = useMemo(() => (Array.isArray(images) ? images : [images]).filter(Boolean), [images]);
  const mode = model3d ? '3d' : frames.length >= SPIN_MIN_FRAMES ? 'spin' : 'turn';

  if (mode === '3d') return <ModelViewer3D src={model3d} poster={frames[0]} alt={alt} badge={badge} />;
  return <PhotoViewer frames={frames} mode={mode} alt={alt} badge={badge} onIndexChange={onIndexChange} />;
}

// ---------------------------------------------------------------------------
// Visor basado en fotos ('spin' y 'turn')
// ---------------------------------------------------------------------------
function PhotoViewer({ frames, mode, alt, badge, onIndexChange }) {
  const n = Math.max(frames.length, 1);
  const stageRef = useRef(null);
  const state = useRef({ ry: 0, rx: 0, vy: 0, dragging: false, lastX: 0, lastY: 0, lastT: 0, touched: false });
  const rafRef = useRef(0);
  const [view, setView] = useState({ ry: 0, rx: 0 }); // ángulo visible (copia del ref para el render)
  const [hint, setHint] = useState(true);
  const [zoom, setZoom] = useState(null); // {x,y} en % cuando hay zoom
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Precargar todas las fotos para que el giro no parpadee
  useEffect(() => {
    frames.forEach((src) => { const i = new Image(); i.src = src; });
  }, [frames]);

  const render = useCallback(() => setView({ ry: state.current.ry, rx: state.current.rx }), []);

  // Grados por foto: en 'spin' toda la vuelta (360°) se reparte entre las fotos;
  // en 'turn' cada media vuelta (180°) es una foto nueva.
  const degPerFrame = mode === 'spin' ? 360 / n : 180;
  const segment = Math.round(view.ry / degPerFrame);
  const index = mod(segment, n);
  const local = view.ry - segment * degPerFrame; // ángulo dentro de la foto actual

  useEffect(() => { onIndexChange?.(index); }, [index, onIndexChange]);

  // Parámetros actuales para el bucle de animación (se leen desde fuera del render)
  const params = useRef({ degPerFrame, mode, n, reduceMotion });
  useEffect(() => { params.current = { degPerFrame, mode, n, reduceMotion }; });

  // Bucle de animación: inercia + "imán" hacia la foto más cercana + giro de muestra inicial
  const step = useCallback(() => {
    const { degPerFrame, mode, n, reduceMotion } = params.current;
    const s = state.current;
    let moving = false;
    if (!s.dragging) {
      if (!s.touched && !reduceMotion) {
        // Giro de presentación: una vuelta suave hasta que el cliente toque
        s.ry += mode === 'spin' ? 0.9 : 0.6;
        moving = true;
        if (mode === 'turn' && Math.abs(s.ry) > (n > 1 ? 180 * n : 35)) { s.touched = true; }
        if (mode === 'spin' && s.ry > 360) { s.touched = true; }
      } else if (Math.abs(s.vy) > 0.05) {
        s.ry += s.vy;
        s.vy *= 0.92;
        moving = true;
      } else {
        s.vy = 0;
        // En 'turn' volver suavemente a la foto de frente; en 'spin' quedarse donde está
        const target = mode === 'turn' ? Math.round(s.ry / degPerFrame) * degPerFrame : s.ry;
        const dy = target - s.ry;
        if (Math.abs(dy) > 0.1) { s.ry += dy * 0.15; moving = true; } else { s.ry = target; }
      }
      if (n === 1 && mode === 'turn') s.ry = clamp(s.ry, -40, 40);
      if (Math.abs(s.rx) > 0.1) { s.rx *= 0.88; moving = true; } else { s.rx = 0; }
    }
    render();
    return moving || s.dragging;
  }, [render]);

  const kick = useCallback(() => {
    if (rafRef.current) return;
    const loop = () => { rafRef.current = step() ? requestAnimationFrame(loop) : 0; };
    rafRef.current = requestAnimationFrame(loop);
  }, [step]);

  // Arranca el giro de presentación. (Para otro producto el padre usa key={product.id} y el visor se monta de nuevo.)
  useEffect(() => {
    state.current = { ry: 0, rx: 0, vy: 0, dragging: false, lastX: 0, lastY: 0, lastT: 0, touched: reduceMotion };
    kick();
    return () => { cancelAnimationFrame(rafRef.current); rafRef.current = 0; };
  }, [frames, kick, reduceMotion]);

  const onPointerDown = (e) => {
    if (zoom) return;
    const s = state.current;
    s.dragging = true; s.touched = true; s.vy = 0;
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = performance.now();
    stageRef.current?.setPointerCapture?.(e.pointerId);
    setHint(false);
    kick();
  };

  const onPointerMove = (e) => {
    const s = state.current;
    if (zoom) {
      const r = stageRef.current.getBoundingClientRect();
      setZoom({ x: clamp(((e.clientX - r.left) / r.width) * 100, 0, 100), y: clamp(((e.clientY - r.top) / r.height) * 100, 0, 100) });
      return;
    }
    if (!s.dragging) return;
    const width = stageRef.current?.clientWidth || 400;
    // Sensibilidad: arrastrar todo el ancho = una vuelta completa en 'spin', media vuelta en 'turn'
    const degPerPx = (mode === 'spin' ? 360 : 220) / width;
    const dx = e.clientX - s.lastX;
    const dy = e.clientY - s.lastY;
    const now = performance.now();
    s.ry += dx * degPerPx;
    s.rx = clamp(s.rx - dy * 0.25, -18, 18);
    s.vy = (dx * degPerPx) / Math.max(1, (now - s.lastT) / 16);
    s.lastX = e.clientX; s.lastY = e.clientY; s.lastT = now;
  };

  const onPointerUp = (e) => {
    state.current.dragging = false;
    stageRef.current?.releasePointerCapture?.(e.pointerId);
    kick();
  };

  const onKeyDown = (e) => {
    const s = state.current;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      s.touched = true; setHint(false);
      s.ry = (Math.round(s.ry / degPerFrame) + (e.key === 'ArrowRight' ? 1 : -1)) * degPerFrame;
      render();
    }
  };

  const toggleZoom = (e) => {
    if (zoom) { setZoom(null); return; }
    const r = stageRef.current.getBoundingClientRect();
    const cx = e?.clientX ?? r.left + r.width / 2;
    const cy = e?.clientY ?? r.top + r.height / 2;
    state.current.touched = true; setHint(false);
    setZoom({ x: ((cx - r.left) / r.width) * 100, y: ((cy - r.top) / r.height) * 100 });
  };

  // Transformaciones visuales
  const turnAngle = mode === 'turn' ? local : 0; // en 'spin' la foto ya muestra el ángulo real
  const tiltY = mode === 'spin' ? 0 : turnAngle;
  const edge = Math.abs(tiltY) / 90; // 0 de frente → 1 de canto
  const glossX = 50 - tiltY * 0.9;
  const shadowScale = 1 - edge * 0.35;

  if (!frames.length) {
    return <div className="aspect-square bg-neutral-100 rounded-2xl sm:rounded-3xl" />;
  }

  return (
    <div className="select-none">
      <div
        ref={stageRef}
        role="img"
        aria-roledescription="visor 360"
        aria-label={`${alt}. Arrastra o usa las flechas para girar. Foto ${index + 1} de ${n}.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={toggleZoom}
        className={`relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${zoom ? 'cursor-zoom-out' : 'cursor-grab active:cursor-grabbing'}`}
        style={{
          touchAction: zoom ? 'none' : 'pan-y',
          perspective: '1100px',
          background: 'radial-gradient(120% 90% at 50% 15%, #ffffff 0%, #f4f2ef 55%, #e7e3de 100%)',
        }}
      >
        {/* Sombra de piso que reacciona al giro */}
        <div
          className="absolute left-1/2 bottom-[7%] h-[9%] w-[70%] rounded-[50%] pointer-events-none"
          style={{
            transform: `translateX(-50%) scaleX(${shadowScale})`,
            background: 'radial-gradient(closest-side, rgba(0,0,0,0.28), rgba(0,0,0,0))',
            filter: 'blur(6px)',
          }}
        />

        {/* El "par" */}
        <div
          className="absolute inset-[6%] will-change-transform"
          style={{
            transformStyle: 'preserve-3d',
            transform: zoom
              ? 'none'
              : `rotateX(${view.rx}deg) rotateY(${tiltY}deg) translateZ(${-edge * 40}px)`,
          }}
        >
          <img
            src={frames[index]}
            alt={`${alt} – vista ${index + 1}`}
            draggable={false}
            className="w-full h-full object-cover rounded-xl sm:rounded-2xl shadow-[0_30px_60px_-20px_rgba(0,0,0,0.35)] transition-transform duration-300"
            style={zoom ? { transform: 'scale(2.2)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
          {/* Brillo especular que se mueve con el ángulo */}
          {!zoom && (
            <div
              className="absolute inset-0 rounded-xl sm:rounded-2xl pointer-events-none mix-blend-soft-light"
              style={{
                background: `linear-gradient(105deg, rgba(255,255,255,0) ${glossX - 25}%, rgba(255,255,255,0.55) ${glossX}%, rgba(255,255,255,0) ${glossX + 25}%)`,
                opacity: 0.35 + edge * 0.5,
              }}
            />
          )}
        </div>

        {badge && <div className="absolute top-3 left-3 z-10">{badge}</div>}

        {/* Etiqueta de modo */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-black/75 text-white backdrop-blur px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
          <RotateCw size={12} /> {mode === 'spin' ? '360°' : '3D'}
        </div>

        {/* Botón de zoom */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); toggleZoom(); }}
          aria-label={zoom ? 'Quitar zoom' : 'Hacer zoom'}
          className="absolute bottom-3 right-3 z-10 w-10 h-10 rounded-full bg-white/90 shadow-md flex items-center justify-center"
        >
          {zoom ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
        </button>

        {/* Pista de interacción */}
        {hint && !zoom && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 bg-white/90 backdrop-blur px-3 py-1.5 rounded-full shadow text-[11px] font-bold text-neutral-800 pointer-events-none whitespace-nowrap">
            <Hand size={14} className="animate-pulse" /> Arrastra para girar
          </div>
        )}
      </div>

      {/* Indicador de ángulo / foto */}
      {n > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {mode === 'spin' ? (
            <div className="w-40 h-1.5 bg-neutral-200 rounded-full overflow-hidden">
              <div className="h-full bg-amber-600 rounded-full" style={{ width: `${((index + 1) / n) * 100}%` }} />
            </div>
          ) : (
            frames.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-amber-600' : 'w-1.5 bg-neutral-300'}`} />
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Modelo 3D real (.glb) con <model-viewer> — se carga sólo si se necesita
// ---------------------------------------------------------------------------
const MODEL_VIEWER_SRC = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@3.5.0/dist/model-viewer.min.js';
let modelViewerPromise = null;
function loadModelViewer() {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.customElements?.get('model-viewer')) return Promise.resolve();
  if (!modelViewerPromise) {
    modelViewerPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = MODEL_VIEWER_SRC;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  return modelViewerPromise;
}

function ModelViewer3D({ src, poster, alt, badge }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { loadModelViewer().then(() => setReady(true)).catch(() => setFailed(true)); }, []);

  if (failed) {
    return <img src={poster} alt={alt} className="w-full aspect-square object-cover rounded-2xl sm:rounded-3xl" />;
  }

  return (
    <div className="relative aspect-square rounded-2xl sm:rounded-3xl overflow-hidden" style={{ background: 'radial-gradient(120% 90% at 50% 15%, #fff 0%, #f4f2ef 55%, #e7e3de 100%)' }}>
      {ready ? (
        <model-viewer
          src={src}
          poster={poster}
          alt={alt}
          camera-controls
          auto-rotate
          auto-rotate-delay="0"
          rotation-per-second="25deg"
          shadow-intensity="1"
          exposure="1.05"
          interaction-prompt="auto"
          ar
          ar-modes="webxr scene-viewer quick-look"
          touch-action="pan-y"
          style={{ width: '100%', height: '100%' }}
        >
          <button slot="ar-button" className="absolute bottom-3 left-1/2 -translate-x-1/2 bg-black text-white px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-2">
            <Box size={14} /> Ver en tu espacio
          </button>
        </model-viewer>
      ) : (
        poster && <img src={poster} alt={alt} className="w-full h-full object-cover opacity-60 animate-pulse" />
      )}
      {badge && <div className="absolute top-3 left-3 z-10">{badge}</div>}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-black/75 text-white px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
        <Box size={12} /> 3D
      </div>
    </div>
  );
}
