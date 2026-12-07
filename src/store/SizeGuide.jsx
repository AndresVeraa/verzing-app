import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, Ruler, Footprints, PenLine, MessageCircle, ShoppingBag, X, Info } from 'lucide-react';
import { whatsappLink } from './shared';
import Tabladetallas from '../assets/Tallas/Tabladetallas.jpeg';
import Comomedir from '../assets/Tallas/Comomedir.jpeg';

// Largo del pie (cm) para cada talla. Basado en la tabla de Verzing.
const SIZE_TABLE = [
  { eu: 35, cm: 22.0, usM: 3.5, usW: 5 },
  { eu: 36, cm: 22.5, usM: 4, usW: 5.5 },
  { eu: 37, cm: 23.5, usM: 5, usW: 6.5 },
  { eu: 38, cm: 24.0, usM: 5.5, usW: 7 },
  { eu: 39, cm: 25.0, usM: 6.5, usW: 8 },
  { eu: 40, cm: 25.5, usM: 7, usW: 8.5 },
  { eu: 41, cm: 26.0, usM: 8, usW: 9.5 },
  { eu: 42, cm: 26.5, usM: 8.5, usW: 10 },
  { eu: 43, cm: 27.5, usM: 9.5, usW: 11 },
  { eu: 44, cm: 28.0, usM: 10, usW: 11.5 },
  { eu: 45, cm: 28.5, usM: 11, usW: 12.5 },
];
const MIN_CM = 21;
const MAX_CM = 29.5;
const RULER_CM = 32; // largo de la regla dibujada

/** Talla recomendada: la más pequeña cuyo largo cubre el pie. */
function sizeForCm(cm) {
  return SIZE_TABLE.find((s) => s.cm >= cm - 0.05) || SIZE_TABLE[SIZE_TABLE.length - 1];
}

const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Pie visto desde arriba, sobre una regla en centímetros. El pie crece según la medida. */
function FootOnRuler({ cm }) {
  const W = 640; // ancho del dibujo
  const pad = 20;
  const pxPerCm = (W - pad * 2) / RULER_CM;
  const footLen = cm * pxPerCm;
  const k = footLen / 100; // la silueta mide 100 de largo (proporción real de un pie)
  const PAPER = 250;

  return (
    <svg viewBox={`0 0 ${W} ${PAPER + 60}`} className="w-full h-auto select-none" role="img" aria-label={`Pie de ${fmt(cm)} centímetros sobre una regla`}>
      <defs>
        <linearGradient id="foot-fill" x1="0" x2="1">
          <stop offset="0" stopColor="#E46824" stopOpacity="0.9" />
          <stop offset="1" stopColor="#F2874A" stopOpacity="0.9" />
        </linearGradient>
        <pattern id="paper-grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="currentColor" strokeOpacity="0.06" />
        </pattern>
      </defs>

      {/* Hoja de papel con cuadrícula */}
      <rect x="0" y="0" width={W} height={PAPER} rx="18" fill="url(#paper-grid)" className="text-white" />
      {/* Pared (donde se apoya el talón) */}
      <rect x={pad - 6} y="10" width="6" height={PAPER - 20} rx="3" className="fill-white/25" />

      {/* Pie */}
      <g
        style={{ transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }}
        transform={`translate(${pad} ${PAPER / 2 - 23 * k}) scale(${k})`}
      >
        <path
          d="M3 25 C3 17 8 13 16 13 C26 13 34 17 44 16 C56 15 62 6 72 5 C80 4 85 7 86 12 C87 20 86 30 82 36 C76 41 66 40 56 38 C44 36 32 37 20 37 C9 37 3 32 3 25 Z"
          fill="url(#foot-fill)"
        />
        <ellipse cx="92.5" cy="11.5" rx="6.5" ry="5.4" fill="url(#foot-fill)" />
        <ellipse cx="91.5" cy="21.5" rx="4.3" ry="3.8" fill="url(#foot-fill)" />
        <ellipse cx="89" cy="29" rx="3.8" ry="3.3" fill="url(#foot-fill)" />
        <ellipse cx="85.5" cy="35.4" rx="3.3" ry="2.9" fill="url(#foot-fill)" />
        <ellipse cx="80.5" cy="40.2" rx="2.8" ry="2.4" fill="url(#foot-fill)" />
      </g>

      {/* Marca en la punta del dedo más largo */}
      <g style={{ transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)' }} transform={`translate(${pad + footLen} 0)`}>
        <line x1="0" y1="8" x2="0" y2={PAPER + 10} stroke="#fff" strokeWidth="2" strokeDasharray="4 4" />
        <rect x="-34" y="14" width="68" height="28" rx="14" fill="#E46824" />
        <text x="0" y="33" textAnchor="middle" className="fill-white" style={{ font: '800 14px Inter, sans-serif' }}>{fmt(cm)} cm</text>
      </g>

      {/* Regla */}
      <g transform={`translate(0 ${PAPER})`}>
        {Array.from({ length: RULER_CM * 2 + 1 }, (_, i) => {
          const x = pad + (i / 2) * pxPerCm;
          const whole = i % 2 === 0;
          const n = i / 2;
          return (
            <g key={i}>
              <line x1={x} y1="0" x2={x} y2={whole ? (n % 5 === 0 ? 14 : 9) : 5} className="stroke-white/50" strokeWidth={whole && n % 5 === 0 ? 1.6 : 1} />
              {whole && n % 5 === 0 && (
                <text x={x} y="27" textAnchor="middle" className="fill-white/50" style={{ font: '600 10px Inter, sans-serif' }}>{n}</text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

export default function SizeGuide({ onShopSize, onBack }) {
  const [cm, setCm] = useState(() => {
    try {
      const saved = Number(localStorage.getItem('verzing_foot_cm'));
      return saved >= MIN_CM && saved <= MAX_CM ? saved : 25.5;
    } catch { return 25.5; }
  });
  const [zoom, setZoom] = useState(null);
  const rec = useMemo(() => sizeForCm(cm), [cm]);
  const next = SIZE_TABLE[SIZE_TABLE.indexOf(rec) + 1];
  const tight = rec.cm - cm < 0.25; // muy justo: sugerir también la siguiente

  useEffect(() => {
    try { localStorage.setItem('verzing_foot_cm', String(cm)); } catch { /* */ }
  }, [cm]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e) => e.key === 'Escape' && setZoom(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);

  const step = (d) => setCm((v) => Math.min(MAX_CM, Math.max(MIN_CM, Math.round((v + d) * 10) / 10)));

  return (
    <section className="pt-28 md:pt-32 pb-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <p className="text-brand font-bold uppercase tracking-[0.3em] text-xs mb-3">Encuentra tu talla</p>
        <h1 className="font-display font-black uppercase leading-[0.9] text-5xl sm:text-6xl md:text-7xl">
          Guía de <span className="text-brand">tallas</span>
        </h1>
        <p className="mt-4 text-white/70 max-w-2xl">Mide tu pie y mueve el control hasta tu medida. Te decimos qué talla pedir.</p>

        <div className="mt-10 grid lg:grid-cols-[1.4fr_1fr] gap-6">
          {/* Medidor */}
          <div className="rounded-[2rem] bg-surface ring-1 ring-white/5 p-5 sm:p-8">
            <FootOnRuler cm={cm} />

            <div className="mt-6">
              <label htmlFor="foot-cm" className="flex items-center justify-between text-sm font-semibold mb-3">
                <span className="flex items-center gap-2"><Ruler size={16} className="text-brand" /> Largo de tu pie</span>
                <span className="font-display font-black text-2xl">{fmt(cm)} <span className="text-sm text-muted not-italic">cm</span></span>
              </label>
              <div className="flex items-center gap-3">
                <button onClick={() => step(-0.1)} className="w-11 h-11 shrink-0 rounded-full bg-surface-2 hover:bg-white/10 flex items-center justify-center" aria-label="Menos un milímetro"><Minus size={18} /></button>
                <input
                  id="foot-cm"
                  type="range"
                  min={MIN_CM}
                  max={MAX_CM}
                  step="0.1"
                  value={cm}
                  onChange={(e) => setCm(Number(e.target.value))}
                  className="flex-1 accent-[#E46824] h-2 cursor-pointer"
                />
                <button onClick={() => step(0.1)} className="w-11 h-11 shrink-0 rounded-full bg-surface-2 hover:bg-white/10 flex items-center justify-center" aria-label="Más un milímetro"><Plus size={18} /></button>
              </div>
            </div>

            {/* Tocar una talla también mueve el pie */}
            <div className="mt-6 flex flex-wrap gap-2">
              {SIZE_TABLE.map((s) => (
                <button
                  key={s.eu}
                  onClick={() => setCm(s.cm)}
                  className={`h-10 min-w-12 px-3 rounded-full text-sm font-bold transition-all ${rec.eu === s.eu ? 'bg-brand text-white scale-110 shadow-[0_8px_24px_-8px_rgba(228,104,36,0.8)]' : 'bg-surface-2 text-white/80 hover:bg-white/10'}`}
                >
                  {s.eu}
                </button>
              ))}
            </div>
          </div>

          {/* Resultado */}
          <div className="rounded-[2rem] bg-gradient-to-br from-brand to-brand-dark p-6 sm:p-8 text-white flex flex-col">
            <p className="uppercase tracking-[0.25em] text-xs font-bold text-white/80">Tu talla Verzing</p>
            <p key={rec.eu} className="font-display font-black text-[7rem] leading-none mt-2 animate-pop">{rec.eu}</p>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              {[['US H', rec.usM], ['US M', rec.usW], ['CM', fmt(rec.cm)]].map(([l, v]) => (
                <div key={l} className="rounded-2xl bg-black/20 py-3">
                  <p className="text-[10px] uppercase tracking-widest text-white/70">{l}</p>
                  <p className="font-bold text-lg">{v}</p>
                </div>
              ))}
            </div>
            {tight && next && (
              <p className="mt-4 text-sm bg-black/20 rounded-2xl p-3 flex gap-2">
                <Info size={16} className="shrink-0 mt-0.5" /> Tu pie queda justo. Si tienes el pie ancho o usas medias gruesas, pide la {next.eu}.
              </p>
            )}
            <div className="mt-auto pt-6 grid gap-2">
              <button onClick={() => onShopSize?.(String(rec.eu))} className="h-12 rounded-full bg-white text-black font-bold flex items-center justify-center gap-2 hover:bg-white/90">
                <ShoppingBag size={18} /> Ver modelos en talla {rec.eu}
              </button>
              <a
                href={whatsappLink(`Hola Verzing! Mi pie mide ${fmt(cm)} cm. ¿Me ayudan a confirmar mi talla? (la guía me sugiere ${rec.eu})`)}
                target="_blank"
                rel="noreferrer"
                className="h-12 rounded-full bg-black/25 hover:bg-black/35 font-bold flex items-center justify-center gap-2"
              >
                <MessageCircle size={18} /> Confirmar por WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Cómo medir */}
        <h2 className="font-display font-black uppercase text-3xl sm:text-4xl mt-16 mb-6">Cómo <span className="text-brand">medir</span> tu pie</h2>
        <ol className="grid sm:grid-cols-3 gap-4">
          {[
            [Footprints, 'Párate sobre una hoja', 'Con el talón pegado a la pared, de pie y con medias.'],
            [PenLine, 'Marca la punta', 'Marca dónde termina tu dedo más largo.'],
            [Ruler, 'Mide la distancia', 'De la pared a la marca, en centímetros. Mide los dos pies y usa el más largo.'],
          ].map(([icon, title, text], i) => { const Icon = icon; return (
            <li key={title} className="rounded-3xl bg-surface ring-1 ring-white/5 p-6">
              <div className="flex items-center gap-3 mb-3">
                <span className="w-9 h-9 rounded-full bg-brand/15 text-brand font-black flex items-center justify-center">{i + 1}</span>
                <Icon size={20} className="text-brand" />
              </div>
              <p className="font-bold text-lg">{title}</p>
              <p className="text-sm text-muted mt-1">{text}</p>
            </li>
          ); })}
        </ol>

        {/* Tabla completa */}
        <div className="mt-12 grid lg:grid-cols-[1.3fr_1fr] gap-6">
          <div className="rounded-[2rem] bg-surface ring-1 ring-white/5 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-widest text-muted">
                <tr>{['EU', 'US Hombre', 'US Mujer', 'Pie (cm)'].map((h) => <th key={h} className="text-left px-5 py-4 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {SIZE_TABLE.map((s) => (
                  <tr
                    key={s.eu}
                    onClick={() => setCm(s.cm)}
                    className={`cursor-pointer border-t border-line transition-colors ${rec.eu === s.eu ? 'bg-brand/15 text-white' : 'hover:bg-white/5 text-white/80'}`}
                  >
                    <td className="px-5 py-3 font-black">{s.eu}</td>
                    <td className="px-5 py-3">{s.usM}</td>
                    <td className="px-5 py-3">{s.usW}</td>
                    <td className="px-5 py-3">{fmt(s.cm)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[[Tabladetallas, 'Tabla de tallas'], [Comomedir, 'Cómo medir']].map(([src, alt]) => (
              <button key={alt} onClick={() => setZoom(src)} className="rounded-3xl overflow-hidden bg-white aspect-[3/4] group" aria-label={`Ampliar: ${alt}`}>
                <img src={src} alt={alt} loading="lazy" className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-500" />
              </button>
            ))}
          </div>
        </div>

        {onBack && (
          <button onClick={onBack} className="mt-10 text-sm text-muted hover:text-white underline underline-offset-4">Volver a la tienda</button>
        )}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-[300] bg-black/90 flex items-center justify-center p-4" onClick={() => setZoom(null)}>
          <button className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 flex items-center justify-center" aria-label="Cerrar"><X size={20} /></button>
          <img src={zoom} alt="" className="max-h-[90vh] max-w-full object-contain rounded-2xl" />
        </div>
      )}
    </section>
  );
}
