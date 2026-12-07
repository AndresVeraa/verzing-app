import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, Expand } from 'lucide-react';

/**
 * Galería de fotos: se desliza con el dedo (scroll-snap nativo), flechas en escritorio,
 * miniaturas y pantalla completa al tocar la foto.
 */
export default function ProductGallery({ images = [], alt = '', badge = null }) {
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const n = images.length;

  // Saber qué foto está a la vista mientras se desliza
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const goTo = (i) => {
    const el = trackRef.current;
    if (!el) return;
    const next = (i + n) % n;
    el.scrollTo({ left: next * el.clientWidth, behavior: 'smooth' });
    setIndex(next);
  };

  useEffect(() => {
    if (!full) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setFull(false);
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % n);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + n) % n);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full, n]);

  if (!n) return <div className="aspect-square rounded-3xl bg-surface-2" />;

  return (
    <div>
      <div className="relative group rounded-3xl overflow-hidden bg-[#ECEAE7]">
        <div
          ref={trackRef}
          className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar aspect-square"
          aria-roledescription="carrusel"
          aria-label={`Fotos de ${alt}`}
        >
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setFull(true)}
              className="relative shrink-0 w-full h-full snap-center cursor-zoom-in"
              aria-label={`Ver foto ${i + 1} de ${n} en grande`}
            >
              <img
                src={src}
                alt={`${alt} – foto ${i + 1}`}
                loading={i === 0 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>

        {badge && <div className="absolute top-3 left-3">{badge}</div>}
        <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center pointer-events-none">
          <Expand size={16} />
        </span>

        {n > 1 && (
          <>
            <button onClick={() => goTo(index - 1)} aria-label="Foto anterior" className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 text-black items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => goTo(index + 1)} aria-label="Foto siguiente" className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/90 text-black items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight size={20} />
            </button>
            <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5 pointer-events-none">
              {images.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? 'w-6 bg-brand' : 'w-1.5 bg-black/30'}`} />
              ))}
            </div>
          </>
        )}
      </div>

      {n > 1 && (
        <div className="hidden md:flex gap-2 mt-3">
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === index}
              className={`w-16 h-16 rounded-xl overflow-hidden ring-2 transition-all ${i === index ? 'ring-brand' : 'ring-transparent opacity-60 hover:opacity-100'}`}
            >
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Pantalla completa */}
      {full && (
        <div className="fixed inset-0 z-[300] bg-black flex items-center justify-center" role="dialog" aria-modal="true" aria-label="Foto en pantalla completa">
          <img src={images[index]} alt={`${alt} – foto ${index + 1}`} className="max-w-full max-h-full object-contain" style={{ touchAction: 'pinch-zoom' }} />
          <button onClick={() => setFull(false)} aria-label="Cerrar" className="absolute top-4 right-4 w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center"><X size={22} /></button>
          {n > 1 && (
            <>
              <button onClick={() => setIndex((i) => (i - 1 + n) % n)} aria-label="Foto anterior" className="absolute left-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center"><ChevronLeft size={22} /></button>
              <button onClick={() => setIndex((i) => (i + 1) % n)} aria-label="Foto siguiente" className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/15 text-white flex items-center justify-center"><ChevronRight size={22} /></button>
              <p className="absolute bottom-6 inset-x-0 text-center text-white/70 text-sm">{index + 1} / {n}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
