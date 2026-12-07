import React from 'react';
import { ArrowDown, MessageCircle, Truck, ShieldCheck, Zap } from 'lucide-react';
import { whatsappLink } from './shared';

const DEFAULTS = {
  dropText: 'Drop 2026',
  titleMain: 'SNEAKERS\nQUE HABLAN\nPOR TI.',
  subtitle: 'Calzado Triple A seleccionado a mano. Pide por WhatsApp y recíbelo en toda Colombia.',
};

/** Portada: el texto sale de inmediato (no espera a Firestore); sólo la foto tiene carga. */
export default function Hero({ cmsTextos, heroImage, brands = [], onShop }) {
  const t = { ...DEFAULTS, ...(cmsTextos || {}) };
  const lines = String(t.titleMain || DEFAULTS.titleMain).split('\n');

  return (
    <section id="inicio" className="relative overflow-hidden pt-24 md:pt-28">
      {/* Resplandor naranja de fondo */}
      <div aria-hidden className="pointer-events-none absolute -top-40 -right-40 w-[38rem] h-[38rem] rounded-full bg-brand/25 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute top-1/2 -left-48 w-[28rem] h-[28rem] rounded-full bg-brand/10 blur-[110px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid md:grid-cols-[1.1fr_1fr] gap-10 md:gap-6 items-center pb-12 md:pb-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 text-brand-light px-3 py-1 text-xs font-bold uppercase tracking-widest mb-5 fade-in-up" style={{ animationDelay: '0.1s' }}>
            <Zap size={12} className="fill-current" /> {t.dropText}
          </p>

          <h1 className="font-display font-black uppercase leading-[0.88] text-[13vw] sm:text-7xl lg:text-8xl">
            {lines.map((line, i) => (
              <span key={i} className="block overflow-hidden">
                <span
                  className={`block hero-line ${i === 1 ? 'text-brand' : ''}`}
                  style={{ animationDelay: `${0.25 + i * 0.12}s` }}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <p className="mt-6 text-base sm:text-lg text-white/75 max-w-md leading-relaxed fade-in-up" style={{ animationDelay: '0.7s' }}>
            {t.subtitle}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 fade-in-up" style={{ animationDelay: '0.85s' }}>
            <button onClick={onShop} className="shine h-14 px-8 rounded-full bg-brand hover:bg-brand-light text-white font-bold flex items-center justify-center gap-2 transition-colors">
              Ver catálogo <ArrowDown size={18} />
            </button>
            <a href={whatsappLink('Hola Verzing! Quiero asesoría para elegir mis tenis 👟')} target="_blank" rel="noopener noreferrer" className="h-14 px-8 rounded-full border border-line hover:border-white text-white font-semibold flex items-center justify-center gap-2 transition-colors">
              <MessageCircle size={18} /> Asesoría por WhatsApp
            </a>
          </div>

          <ul className="mt-8 grid grid-cols-3 gap-3 max-w-md text-xs text-muted fade-in-up" style={{ animationDelay: '1s' }}>
            <li className="flex flex-col gap-1.5"><Truck size={18} className="text-brand" /> Envíos a toda Colombia</li>
            <li className="flex flex-col gap-1.5"><ShieldCheck size={18} className="text-brand" /> Calidad Triple A</li>
            <li className="flex flex-col gap-1.5"><MessageCircle size={18} className="text-brand" /> Atención directa</li>
          </ul>
        </div>

        {/* Foto del hero (editable desde el admin) */}
        <div className="relative fade-in-up" style={{ animationDelay: '0.4s' }}>
          <div className="relative aspect-[4/5] max-w-md mx-auto rounded-[2rem] overflow-hidden bg-surface border border-line shadow-[0_40px_120px_-30px_rgba(228,104,36,0.45)]">
            {heroImage ? (
              <img src={heroImage} alt="Sneakers destacados de Verzing" className="w-full h-full object-cover hero-zoom" fetchPriority="high" />
            ) : (
              <div className="w-full h-full animate-pulse bg-surface-2" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          </div>
          <div aria-hidden className="hidden md:block absolute -bottom-6 -left-6 w-28 h-28 rounded-3xl border-2 border-brand/60 animate-float" />
        </div>
      </div>

      {/* Cinta de marcas en movimiento */}
      {brands.length > 0 && (
        <div className="relative border-y border-line bg-surface/60 py-4 overflow-hidden" aria-label="Marcas disponibles">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
            {[0, 1].map((k) => (
              <div key={k} className="flex shrink-0" aria-hidden={k === 1}>
                {[...brands, ...brands].map((b, i) => (
                  <span key={`${k}-${i}`} className="font-display font-black uppercase text-2xl sm:text-3xl px-6 text-white/80 flex items-center gap-6">
                    {b} <span className="w-2 h-2 rounded-full bg-brand inline-block" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
