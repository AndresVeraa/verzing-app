import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, MessageCircle, Truck, ShieldCheck, Zap, ArrowUpRight, Flame } from 'lucide-react';
import { whatsappLink, imagesOf, isPromoActive, money, priceOf, discountPct } from './shared';
import { SneakerLoader } from './Sneaker';

/** Vitrina de la portada: los zapatos reales del catálogo van rotando solos. */
function SneakerStage({ products, isLoading, heroImage, onOpenProduct }) {
  const featured = useMemo(() => {
    const ok = products.filter((p) => !p.soldOut && imagesOf(p).length);
    // Primero las ofertas, luego los más nuevos
    return [...ok].sort((a, b) => Number(isPromoActive(b)) - Number(isPromoActive(a))).slice(0, 6);
  }, [products]);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = featured.length;
  const current = count ? featured[idx % count] : null;

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % count), 3600);
    return () => clearInterval(t);
  }, [count, paused]);

  const frame = 'relative aspect-[4/5] max-w-md mx-auto rounded-[2rem] overflow-hidden bg-surface border border-line shadow-[0_40px_120px_-30px_rgba(228,104,36,0.45)]';

  if (!current) {
    return (
      <div className={frame}>
        {isLoading || !heroImage ? (
          <div className="w-full h-full grid place-items-center bg-surface-2"><SneakerLoader label="Preparando la vitrina…" /></div>
        ) : (
          <img src={heroImage} alt="Sneakers destacados de Verzing" className="w-full h-full object-cover hero-zoom" fetchPriority="high" />
        )}
      </div>
    );
  }

  const promo = isPromoActive(current);
  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <button onClick={() => onOpenProduct?.(current)} className={`${frame} block w-full text-left group`} aria-label={`Ver ${current.name}`}>
        <img
          key={current.id}
          src={imagesOf(current)[0]}
          alt={current.name}
          className="absolute inset-0 w-full h-full object-cover stage-in group-hover:scale-105 transition-transform duration-700"
          fetchPriority="high"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
        <div className="absolute top-4 left-4 right-4 flex justify-between keep-colors">
          <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur text-white text-xs font-bold uppercase tracking-wider">{String(current.brand || 'Verzing').trim()}</span>
          {promo && <span className="px-3 py-1 rounded-full bg-brand text-white text-xs font-black flex items-center gap-1"><Flame size={12} /> -{discountPct(current)}%</span>}
        </div>
        <div key={`t${current.id}`} className="absolute bottom-0 inset-x-0 p-5 keep-colors stage-text">
          <p className="text-white font-display font-black uppercase text-2xl leading-tight line-clamp-2">{current.name}</p>
          <div className="mt-2 flex items-center justify-between">
            <p className="text-white font-black text-xl">
              {money(priceOf(current))}
              {promo && <span className="ml-2 text-sm font-semibold text-white/60 line-through">{money(current.price)}</span>}
            </p>
            <span className="w-10 h-10 rounded-full bg-white text-black flex items-center justify-center group-hover:bg-brand group-hover:text-white transition-colors"><ArrowUpRight size={18} /></span>
          </div>
        </div>
      </button>
      {/* Barras de progreso / selector */}
      {count > 1 && (
        <div className="max-w-md mx-auto mt-4 flex gap-1.5">
          {featured.map((p, i) => (
            <button key={p.id} onClick={() => setIdx(i)} aria-label={`Ver ${p.name}`} className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <span
                key={i === idx % count ? `on-${idx}` : 'off'}
                className={`block h-full bg-brand rounded-full ${i === idx % count ? (paused ? 'w-full' : 'stage-progress') : i < idx % count ? 'w-full' : 'w-0'}`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const DEFAULTS = {
  dropText: 'Drop 2026',
  titleMain: 'SNEAKERS\nQUE HABLAN\nPOR TI.',
  subtitle: 'Calzado Triple A seleccionado a mano. Pide por WhatsApp y recíbelo en toda Colombia.',
};

/** Portada: el texto sale de inmediato (no espera a Firestore); sólo la foto tiene carga. */
export default function Hero({ cmsTextos, heroImage, brands = [], onShop, products = [], isLoading, onOpenProduct, onShopFilter }) {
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

          {/* Accesos rápidos al catálogo */}
          <div className="mt-6 -mx-4 px-4 sm:mx-0 sm:px-0 flex sm:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar fade-in-up" style={{ animationDelay: '0.95s' }}>
            <span className="shrink-0 text-xs font-bold uppercase tracking-widest text-muted mr-1">Explora</span>
            {[
              { label: 'Hombre', preset: { gender: 'Hombre' } },
              { label: 'Dama', preset: { gender: 'Dama' } },
              { label: '🔥 Ofertas', preset: { promo: true } },
              ...brands.slice(0, 3).map((b) => ({ label: b, preset: { brand: b } })),
            ].map((c) => (
              <button
                key={c.label}
                onClick={() => onShopFilter?.(c.preset)}
                className="shrink-0 h-9 px-4 rounded-full border border-line bg-surface/60 hover:border-brand hover:text-brand text-sm font-semibold transition-colors"
              >
                {c.label}
              </button>
            ))}
          </div>

          <ul className="mt-8 grid grid-cols-3 gap-3 max-w-md text-xs text-muted fade-in-up" style={{ animationDelay: '1s' }}>
            <li className="flex flex-col gap-1.5"><Truck size={18} className="text-brand" /> Envíos a toda Colombia</li>
            <li className="flex flex-col gap-1.5"><ShieldCheck size={18} className="text-brand" /> Calidad Triple A</li>
            <li className="flex flex-col gap-1.5"><MessageCircle size={18} className="text-brand" /> Atención directa</li>
          </ul>
        </div>

        {/* Foto del hero (editable desde el admin) */}
        <div className="relative fade-in-up" style={{ animationDelay: '0.4s' }}>
          <SneakerStage products={products} isLoading={isLoading} heroImage={heroImage} onOpenProduct={onOpenProduct} />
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
