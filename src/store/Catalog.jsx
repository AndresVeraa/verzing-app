import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X, ArrowUpDown } from 'lucide-react';
import { SneakerLoader } from './Sneaker';
import { coverOf, imagesOf, money, isPromoActive, discountPct, priceOf, normalize, sizesOf, useReveal } from './shared';

const GENDERS = ['Todos', 'Hombre', 'Dama', 'Unisex', 'Niños'];
const SORTS = [
  { id: 'new', label: 'Más nuevos' },
  { id: 'price-asc', label: 'Precio: menor a mayor' },
  { id: 'price-desc', label: 'Precio: mayor a menor' },
  { id: 'promo', label: 'Ofertas primero' },
];

// ---------------------------------------------------------------------------
// Tarjeta de producto
// ---------------------------------------------------------------------------
export function ProductCard({ product, onOpen, index = 0 }) {
  const [ref, visible] = useReveal();
  const imgs = imagesOf(product);
  const promo = isPromoActive(product);
  const soldOut = Boolean(product.soldOut);

  return (
    <article
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} group`}
      style={{ '--reveal-delay': `${(index % 4) * 70}ms` }}
    >
      <button
        onClick={() => onOpen(product)}
        className="block w-full text-left rounded-3xl focus-visible:outline-offset-4"
        aria-label={`${product.name}, ${money(priceOf(product))}${soldOut ? ', agotado' : ''}`}
      >
        <div className="relative aspect-[4/5] rounded-3xl overflow-hidden bg-[#ECEAE7] ring-1 ring-white/5 transition-all duration-500 group-hover:ring-2 group-hover:ring-brand group-hover:-translate-y-1.5 group-hover:shadow-[0_24px_60px_-20px_rgba(228,104,36,0.55)]">
          <img
            src={coverOf(product)}
            alt={product.name}
            loading={index < 4 ? 'eager' : 'lazy'}
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${imgs.length > 1 ? 'md:group-hover:opacity-0' : ''} ${soldOut ? 'grayscale opacity-60' : ''}`}
          />
          {/* Segunda foto al pasar el mouse (sólo escritorio) */}
          {imgs.length > 1 && (
            <img
              src={imgs[1]}
              alt=""
              aria-hidden
              loading="lazy"
              decoding="async"
              className="hidden md:block absolute inset-0 w-full h-full object-cover opacity-0 scale-105 transition-all duration-700 group-hover:opacity-100 group-hover:scale-100"
            />
          )}

          <span className="absolute top-3 left-3 bg-black/75 backdrop-blur text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
            {String(product.brand || '').trim()}
          </span>
          {promo && !soldOut && (
            <span className="absolute top-3 right-3 bg-brand text-white text-[11px] font-black px-2.5 py-1 rounded-full">
              -{discountPct(product)}%
            </span>
          )}
          {soldOut && (
            <span className="absolute inset-x-3 bottom-3 bg-black/85 text-white text-xs font-black uppercase tracking-widest text-center py-2 rounded-xl">
              Agotado
            </span>
          )}
        </div>

        <div className="pt-3 px-1">
          <h3 className="font-bold text-[15px] sm:text-base leading-snug line-clamp-2 group-hover:text-brand-light transition-colors">{product.name}</h3>
          <p className="text-xs text-muted mt-0.5">{[product.gender, product.vibe].filter(Boolean).join(' · ')}</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className={`font-black text-base sm:text-lg ${promo ? 'text-brand' : 'text-white'}`}>{money(priceOf(product))}</span>
            {promo && <span className="text-xs text-muted line-through">{money(product.price)}</span>}
          </div>
          {/* Tallas disponibles, como en la etiqueta de una caja de zapatos */}
          {!soldOut && sizesOf(product).length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1" aria-label={`Tallas: ${sizesOf(product).join(', ')}`}>
              {[...sizesOf(product)].sort((a, b) => parseFloat(a) - parseFloat(b)).slice(0, 5).map((s) => (
                <span key={s} className="min-w-7 h-6 px-1.5 rounded-md border border-line text-[11px] font-semibold text-white/70 flex items-center justify-center">{s}</span>
              ))}
              {sizesOf(product).length > 5 && <span className="h-6 px-1.5 text-[11px] font-semibold text-muted flex items-center">+{sizesOf(product).length - 5}</span>}
            </div>
          )}
        </div>
      </button>
    </article>
  );
}

function CardSkeleton() {
  return (
    <div>
      <div className="aspect-[4/5] rounded-3xl bg-surface-2 animate-pulse" />
      <div className="h-4 w-3/4 bg-surface-2 rounded mt-3 animate-pulse" />
      <div className="h-4 w-1/3 bg-surface-2 rounded mt-2 animate-pulse" />
    </div>
  );
}

function Chip({ active, onClick, children, count }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 h-10 px-4 rounded-full text-sm font-semibold border transition-all active:scale-95 ${active ? 'bg-white text-black border-white' : 'bg-surface border-line text-white/75 hover:border-white/40'}`}
    >
      {children}
      {count != null && <span className={`ml-1.5 text-xs ${active ? 'text-black/50' : 'text-muted'}`}>{count}</span>}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Catálogo con buscador, filtros y orden
// ---------------------------------------------------------------------------
export default function Catalog({ products, isLoading, onOpenProduct, searchFocusSignal, preset }) {
  // preset: filtro elegido desde la portada (Hombre, Dama, Ofertas, una marca…)
  const [q, setQ] = useState('');
  const [gender, setGender] = useState(preset?.gender || 'Todos');
  const [brand, setBrand] = useState(preset?.brand || 'Todas');
  const [size, setSize] = useState(() => {
    try { return localStorage.getItem('verzing_my_size') || ''; } catch { return ''; }
  });
  const [sort, setSort] = useState(preset?.promo ? 'promo' : 'new');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchRef = useRef(null);

  // El botón de lupa del menú enfoca el buscador
  useEffect(() => {
    if (!searchFocusSignal) return;
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    const t = setTimeout(() => searchRef.current?.focus({ preventScroll: true }), 450);
    return () => clearTimeout(t);
  }, [searchFocusSignal]);

  // Recordar "mi talla" para la próxima visita
  useEffect(() => {
    try { size ? localStorage.setItem('verzing_my_size', size) : localStorage.removeItem('verzing_my_size'); } catch { /* */ }
  }, [size]);

  const brands = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => {
      const b = String(p.brand || '').trim();
      if (b) counts.set(b, (counts.get(b) || 0) + 1);
    });
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const allSizes = useMemo(() => {
    const set = new Set();
    products.forEach((p) => sizesOf(p).forEach((s) => set.add(s)));
    return [...set].sort((a, b) => parseFloat(a) - parseFloat(b));
  }, [products]);

  const results = useMemo(() => {
    const nq = normalize(q);
    const list = products.filter((p) => {
      if (gender !== 'Todos' && p.gender !== gender) return false;
      if (brand !== 'Todas' && String(p.brand || '').trim() !== brand) return false;
      if (size && !sizesOf(p).includes(size)) return false;
      if (nq && !normalize(`${p.name} ${p.brand} ${p.vibe} ${p.gender}`).includes(nq)) return false;
      return true;
    });
    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === 'price-desc') sorted.sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === 'promo') sorted.sort((a, b) => Number(isPromoActive(b)) - Number(isPromoActive(a)));
    // Agotados siempre al final
    sorted.sort((a, b) => Number(Boolean(a.soldOut)) - Number(Boolean(b.soldOut)));
    return sorted;
  }, [products, q, gender, brand, size, sort]);

  const activeCount = (brand !== 'Todas') + Boolean(size) + (sort !== 'new');
  const clearAll = () => { setQ(''); setGender('Todos'); setBrand('Todas'); setSize(''); setSort('new'); };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Mi talla (EU)</p>
        <div className="flex flex-wrap gap-2">
          <Chip active={!size} onClick={() => setSize('')}>Todas</Chip>
          {allSizes.map((s) => <Chip key={s} active={size === s} onClick={() => setSize(size === s ? '' : s)}>{s}</Chip>)}
        </div>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Marca</p>
        <div className="flex flex-wrap gap-2">
          <Chip active={brand === 'Todas'} onClick={() => setBrand('Todas')}>Todas</Chip>
          {brands.map(([b, n]) => <Chip key={b} active={brand === b} count={n} onClick={() => setBrand(brand === b ? 'Todas' : b)}>{b}</Chip>)}
        </div>
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Ordenar</p>
        <div className="flex flex-wrap gap-2">
          {SORTS.map((s) => <Chip key={s.id} active={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</Chip>)}
        </div>
      </div>
    </div>
  );

  return (
    <section id="catalog" className="py-12 md:py-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display font-black uppercase text-4xl sm:text-6xl leading-none">The <span className="text-brand">Drop</span></h2>
            <p className="text-muted text-sm mt-2" aria-live="polite">
              {isLoading ? 'Cargando modelos…' : `${results.length} ${results.length === 1 ? 'modelo' : 'modelos'}${size ? ` en talla ${size}` : ''}`}
            </p>
          </div>
        </div>

        {/* Barra fija: buscador + filtros */}
        <div className="sticky top-16 md:top-20 z-40 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-ink/85 backdrop-blur-xl border-b border-line">
          <div className="flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Buscar tenis</span>
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
              <input
                ref={searchRef}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar: Jordan, AF1, Samba…"
                className="w-full h-12 pl-11 pr-10 rounded-full bg-surface-2 border border-line focus:border-brand outline-none text-[15px] placeholder:text-muted transition-colors"
              />
              {q && (
                <button onClick={() => setQ('')} aria-label="Borrar búsqueda" className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center">
                  <X size={16} />
                </button>
              )}
            </label>
            <button
              onClick={() => setFiltersOpen(true)}
              className="md:hidden relative h-12 px-4 rounded-full bg-surface-2 border border-line flex items-center gap-2 text-sm font-semibold"
            >
              <SlidersHorizontal size={18} /> Filtros
              {activeCount > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-brand text-[11px] font-black flex items-center justify-center">{activeCount}</span>}
            </button>
            <label className="hidden md:flex relative items-center">
              <span className="sr-only">Ordenar</span>
              <ArrowUpDown size={16} className="absolute left-4 text-muted pointer-events-none" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="h-12 pl-10 pr-4 rounded-full bg-surface-2 border border-line text-sm font-semibold outline-none focus:border-brand appearance-none cursor-pointer">
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {/* Género: siempre a la vista */}
          <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
            {GENDERS.map((g) => <Chip key={g} active={gender === g} onClick={() => setGender(g)}>{g}</Chip>)}
            {/* Talla rápida en escritorio */}
            <div className="hidden md:flex gap-2 pl-3 ml-1 border-l border-line">
              {allSizes.map((s) => <Chip key={s} active={size === s} onClick={() => setSize(size === s ? '' : s)}>{s}</Chip>)}
            </div>
          </div>
        </div>

        <div className="md:grid md:grid-cols-[220px_1fr] md:gap-10 mt-6">
          {/* Marcas en escritorio */}
          <aside className="hidden md:block">
            <div className="sticky top-48 space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-muted mb-3">Marcas</p>
              {[['Todas', products.length], ...brands].map(([b, n]) => (
                <button
                  key={b}
                  onClick={() => setBrand(b)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${brand === b ? 'bg-brand/15 text-brand-light font-bold' : 'text-white/75 hover:bg-surface'}`}
                >
                  {b} <span className="text-xs text-muted">{n}</span>
                </button>
              ))}
            </div>
          </aside>

          <div>
            {activeCount + (gender !== 'Todos') + Boolean(q) > 0 && !isLoading && (
              <div className="flex flex-wrap items-center gap-2 mb-5 text-sm">
                {q && <Pill label={`"${q}"`} onClear={() => setQ('')} />}
                {gender !== 'Todos' && <Pill label={gender} onClear={() => setGender('Todos')} />}
                {brand !== 'Todas' && <Pill label={brand} onClear={() => setBrand('Todas')} />}
                {size && <Pill label={`Talla ${size}`} onClear={() => setSize('')} />}
                <button onClick={clearAll} className="text-brand-light font-semibold hover:underline ml-1">Limpiar todo</button>
              </div>
            )}

            {isLoading && <SneakerLoader label="Trayendo los modelos…" />}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 sm:gap-x-5 gap-y-8">
              {isLoading
                ? [...Array(6)].map((_, i) => <CardSkeleton key={i} />)
                : results.map((p, i) => <ProductCard key={p.id} product={p} index={i} onOpen={onOpenProduct} />)}
            </div>

            {!isLoading && results.length === 0 && (
              <div className="text-center py-20 border border-dashed border-line rounded-3xl">
                <p className="text-lg font-bold">No encontramos ese modelo 😕</p>
                <p className="text-muted text-sm mt-1">Prueba con otra talla o marca, o pregúntanos por WhatsApp.</p>
                <button onClick={clearAll} className="mt-5 h-11 px-6 rounded-full bg-white text-black font-bold">Ver todo el catálogo</button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Hoja de filtros en celular */}
      <div className={`md:hidden fixed inset-0 z-[170] transition-opacity duration-300 ${filtersOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} role="dialog" aria-modal="true" aria-label="Filtros">
        <div className="absolute inset-0 bg-black/70" onClick={() => setFiltersOpen(false)} />
        <div className={`absolute bottom-0 inset-x-0 max-h-[85vh] flex flex-col bg-surface rounded-t-3xl border-t border-line transition-transform duration-300 ${filtersOpen ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="flex items-center justify-between p-5 pb-3">
            <p className="font-display font-black uppercase text-2xl">Filtros</p>
            <button onClick={() => setFiltersOpen(false)} aria-label="Cerrar filtros" className="w-10 h-10 rounded-full bg-surface-2 flex items-center justify-center"><X size={18} /></button>
          </div>
          <div className="overflow-y-auto px-5 pb-4">{filterPanel}</div>
          <div className="p-5 pt-3 border-t border-line flex gap-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <button onClick={clearAll} className="h-12 px-5 rounded-full border border-line font-semibold">Limpiar</button>
            <button onClick={() => setFiltersOpen(false)} className="flex-1 h-12 rounded-full bg-brand text-white font-bold">
              Ver {results.length} {results.length === 1 ? 'modelo' : 'modelos'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pill({ label, onClear }) {
  return (
    <span className="inline-flex items-center gap-1 h-8 pl-3 pr-1 rounded-full bg-surface-2 border border-line">
      {label}
      <button onClick={onClear} aria-label={`Quitar ${label}`} className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center"><X size={14} /></button>
    </span>
  );
}
