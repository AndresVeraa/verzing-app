import React, { useEffect, useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { coverOf, money, discountPct, isPromoActive, useReveal } from './shared';

function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function Countdown({ until, now }) {
  const diff = Math.max(0, new Date(until).getTime() - now);
  const d = Math.floor(diff / 864e5);
  const h = Math.floor((diff % 864e5) / 36e5);
  const m = Math.floor((diff % 36e5) / 6e4);
  const s = Math.floor((diff % 6e4) / 1e3);
  const parts = [[d, 'd'], [h, 'h'], [m, 'm'], [s, 's']];
  return (
    <div className="flex gap-1" aria-label={`Termina en ${d} días ${h} horas ${m} minutos`}>
      {parts.map(([v, u]) => (
        <span key={u} className="min-w-9 text-center bg-black/70 rounded-md px-1.5 py-1 text-xs font-black tabular-nums">
          {String(v).padStart(2, '0')}{u}
        </span>
      ))}
    </div>
  );
}

/** Ofertas con cuenta regresiva, en una fila que se desliza. */
export default function PromoStrip({ products, onOpenProduct }) {
  const promos = useMemo(() => products.filter((p) => isPromoActive(p) && !p.soldOut), [products]);
  const now = useNow(promos.length > 0);
  const [ref, visible] = useReveal();
  if (!promos.length) return null;

  return (
    <section id="ofertas" ref={ref} className={`reveal ${visible ? 'is-visible' : ''} py-10 md:py-14`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-5">
          <h2 className="font-display font-black uppercase text-3xl sm:text-5xl leading-none flex items-center gap-3">
            <Flame className="text-brand fill-brand" size={34} /> Ofertas <span className="text-brand">flash</span>
          </h2>
          <p className="text-muted text-sm hidden sm:block">Por tiempo limitado</p>
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar px-4 sm:px-6 max-w-7xl mx-auto pb-2">
        {promos.map((p) => (
          <button
            key={p.id}
            onClick={() => onOpenProduct(p)}
            className="group snap-start shrink-0 w-[72vw] sm:w-72 text-left rounded-3xl bg-gradient-to-b from-brand/25 to-surface border border-brand/30 p-3 hover:border-brand transition-colors"
          >
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-[#ECEAE7]">
              <img src={coverOf(p)} alt={p.name} loading="lazy" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
              <span className="absolute top-2 right-2 bg-brand text-white text-sm font-black px-2.5 py-1 rounded-full">-{discountPct(p)}%</span>
              {p.promoUntil && <div className="absolute bottom-2 left-2"><Countdown until={p.promoUntil} now={now} /></div>}
            </div>
            <div className="px-1 pt-3 pb-1">
              <p className="font-bold leading-snug line-clamp-1">{p.name}</p>
              <p className="mt-1"><span className="text-brand font-black text-lg">{money(p.promoPrice)}</span> <span className="text-muted text-sm line-through ml-1">{money(p.price)}</span></p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
