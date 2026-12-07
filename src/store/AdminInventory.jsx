import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, X, Pencil, Copy, Trash2, Upload, Star, ChevronLeft, ChevronRight, Check, Loader2, PackageX, Tag } from 'lucide-react';
import { fileToPreviewDataUrl, uploadProductImages, uploadHeroImage, uploadConfigImage, deleteStorageUrls, storageErrorMessage, isDataUrl } from '../imageUpload';
import { imagesOf, coverOf, money, isPromoActive, normalize } from './shared';
import { db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const BRANDS = ['Nike', 'Jordan', 'Adidas', 'New Balance', 'Asics', 'Puma', 'Vans', 'Converse', 'On Cloud', 'Reebok', 'Under Armour', 'Skechers', 'Lacoste', 'Hugo Boss', 'Louis Vuitton', 'Dolce & Gabbana', 'Amiri', 'Off White', 'Fila', 'Le coq sportif'];
const GENDERS = ['Hombre', 'Dama', 'Unisex', 'Niños'];
const STYLES = ['Streetwear', 'Retro', 'Limited', 'Deportivo', 'Casual', 'Para Salir'];
const ALL_SIZES = ['34', '35', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46'];
const range = (a, b) => ALL_SIZES.filter((s) => +s >= a && +s <= b);
const SIZE_PRESETS = [
  { label: 'Hombre 38–44', sizes: range(38, 44) },
  { label: 'Dama 35–40', sizes: range(35, 40) },
  { label: 'Completo 36–45', sizes: range(36, 45) },
];

// Detecta la marca a partir del nombre ("Jordan 4 Retro" → Jordan)
const BRAND_HINTS = [
  [/jordan|retro \d/, 'Jordan'], [/nike|air force|af1|dunk|air max|uptempo|zoom|sb /, 'Nike'],
  [/adidas|samba|gazelle|campus|forum|yeezy|superstar|ultraboost|bounce|adi/, 'Adidas'],
  [/new balance|\bnb\b|550|9060|2002r/, 'New Balance'], [/asics|kayano|gel/, 'Asics'], [/puma|suede/, 'Puma'],
  [/vans/, 'Vans'], [/converse|chuck/, 'Converse'], [/on cloud|cloudmonster/, 'On Cloud'], [/lacoste/, 'Lacoste'],
  [/boss/, 'Hugo Boss'], [/louis|\blv\b/, 'Louis Vuitton'], [/dolce|d&g/, 'Dolce & Gabbana'], [/amiri/, 'Amiri'], [/off.?white/, 'Off White'],
];
const guessBrand = (name) => BRAND_HINTS.find(([re]) => re.test(normalize(name)))?.[1] || null;

const EMPTY = { name: '', price: '', promoPrice: '', promoUntil: '', brand: '', gender: 'Hombre', vibe: 'Streetwear', sizes: [], images: [], soldOut: false };

const fromProduct = (p) => ({
  name: p.name || '',
  price: p.price ?? '',
  promoPrice: p.isPromo && p.promoPrice ? p.promoPrice : '',
  promoUntil: p.isPromo && p.promoUntil ? String(p.promoUntil).slice(0, 16) : '',
  brand: String(p.brand || '').trim(),
  gender: p.gender || 'Hombre',
  vibe: p.vibe || 'Streetwear',
  sizes: (Array.isArray(p.sizes) ? p.sizes : []).map(String),
  images: imagesOf(p),
  soldOut: Boolean(p.soldOut),
});

// ===========================================================================
export default function AdminInventory({ products, createProduct, updateProduct, deleteProduct, usingFirestore, heroImage, setHeroImage, onNotify }) {
  const [q, setQ] = useState('');
  const [view, setView] = useState('all'); // all | promo | soldout
  const [editor, setEditor] = useState(null); // { id|null, form }
  const [migration, setMigration] = useState('');

  const notify = (m) => onNotify && onNotify(m);

  // Guardar sólo los campos que cambian (en modo local se guarda el producto completo)
  const quickUpdate = async (p, patch) => {
    const { id, ...rest } = p;
    try {
      await updateProduct(id, usingFirestore ? { ...patch, updatedAt: new Date().toISOString() } : { ...rest, ...patch });
    } catch (err) {
      console.error(err);
      notify('❌ No se pudo guardar el cambio');
    }
  };

  const handleDelete = async (p) => {
    if (!confirm(`¿Eliminar "${p.name}"? No se puede deshacer.`)) return;
    try {
      await deleteProduct(p.id);
      deleteStorageUrls([...imagesOf(p), p.thumb].filter(Boolean));
      notify({ action: 'delete', id: p.id, message: 'Producto eliminado' });
    } catch (err) {
      console.error(err);
    }
  };

  const stats = useMemo(() => ({
    total: products.length,
    promo: products.filter(isPromoActive).length,
    soldOut: products.filter((p) => p.soldOut).length,
  }), [products]);

  const list = useMemo(() => {
    const nq = normalize(q);
    return products.filter((p) => {
      if (view === 'promo' && !isPromoActive(p)) return false;
      if (view === 'soldout' && !p.soldOut) return false;
      return !nq || normalize(`${p.name} ${p.brand}`).includes(nq);
    });
  }, [products, q, view]);

  // --- Migración de fotos base64 → Storage ---------------------------------
  const pending = useMemo(() => products.filter((p) => imagesOf(p).some(isDataUrl)), [products]);
  const migrate = async () => {
    if (!confirm(`Se subirán las fotos de ${pending.length} productos a Firebase Storage. ¿Continuar?`)) return;
    let ok = 0;
    let done = 0;
    let fatal = null;
    const failed = [];
    const queue = [...pending];
    const FATAL = ['storage/unauthorized', 'storage/unknown', 'storage/bucket-not-found', 'storage/project-not-found', 'permission-denied'];
    setMigration(`Migrando 0/${queue.length}…`);
    // 3 productos a la vez: bastante más rápido que uno por uno
    const worker = async () => {
      while (queue.length && !fatal) {
        const p = queue.shift();
        try {
          const { image, thumb } = await uploadProductImages(String(p.id), imagesOf(p), { currentThumb: p.thumb && !isDataUrl(p.thumb) ? p.thumb : null });
          await updateProduct(p.id, { image, thumb: thumb || null });
          ok++;
        } catch (err) {
          console.error('Migración falló en', p.id, err);
          failed.push(p.name || p.id);
          if (FATAL.includes(err?.code)) fatal = err;
        }
        done++;
        setMigration(`Migrando ${done}/${pending.length}…`);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    if (fatal) {
      setMigration('');
      alert(`❌ ${fatal.code === 'permission-denied' ? 'La base de datos rechazó el cambio: entra con tu cuenta de administrador (Google) y publica las reglas.' : storageErrorMessage(fatal)}

Migrados antes del error: ${ok}.`);
      return;
    }
    if (isDataUrl(heroImage)) {
      try {
        setMigration('Migrando portada…');
        const url = await uploadHeroImage(heroImage);
        await setDoc(doc(db, 'configuracion', 'hero'), { imageUrl: url, updatedAt: new Date().toISOString() }, { merge: true });
        setHeroImage(url);
        localStorage.setItem('verzing_hero_image', url);
      } catch (err) {
        console.error(err);
        failed.push('Imagen de portada');
      }
    }
    // Imagen de "Sobre nosotros" guardada dentro de los textos (hace lenta la carga)
    try {
      const snap = await getDoc(doc(db, 'configuracion', 'textos_web'));
      const img = snap.exists() ? snap.data().designImage : '';
      if (isDataUrl(img)) {
        setMigration('Migrando imagen de Nosotros…');
        const url = await uploadConfigImage(img, 'nosotros');
        await setDoc(doc(db, 'configuracion', 'textos_web'), { designImage: url }, { merge: true });
      }
    } catch (err) {
      console.error(err);
      failed.push('Imagen de Nosotros');
    }
    setMigration('');
    alert(failed.length ? `Migrados: ${ok}. Fallaron ${failed.length}: ${failed.slice(0, 5).join(', ')}. Puedes reintentar.` : `✅ Listo: ${ok} productos migrados.`);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-24">
      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Inventario</h1>
          <p className="text-sm text-neutral-500 mt-1">{stats.total} modelos · {stats.promo} en oferta · {stats.soldOut} agotados</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditor({ id: null, form: { ...EMPTY } })} className="h-11 px-5 rounded-full bg-[#E46824] hover:bg-[#cf5b1c] text-white text-sm font-bold flex items-center gap-2">
            <Plus size={18} /> Nuevo modelo
          </button>
        </div>
      </div>

      {/* Aviso grande: fotos dentro de la base de datos = tienda lenta */}
      {usingFirestore && (pending.length > 0 || isDataUrl(heroImage)) && (
        <div className="mb-6 rounded-2xl border-2 border-[#E46824] bg-orange-50 p-4 sm:p-5 flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[220px]">
            <p className="font-black text-lg">Tu tienda está cargando lento</p>
            <p className="text-sm text-neutral-600 mt-1">
              {pending.length} modelos tienen las fotos guardadas dentro de la base de datos y cada cliente las descarga todas al entrar.
              Pulsa el botón una sola vez: las fotos se pasan a Storage y la tienda carga mucho más rápido. Tarda unos minutos; no cierres la página.
            </p>
          </div>
          <button onClick={migrate} disabled={Boolean(migration)} className="h-12 px-5 rounded-full bg-[#E46824] hover:bg-[#cf5b1c] text-white text-sm font-bold disabled:opacity-70 flex items-center gap-2">
            {migration ? <><Loader2 size={16} className="animate-spin" /> {migration}</> : <><Upload size={16} /> Acelerar la tienda</>}
          </button>
        </div>
      )}

      {/* Buscador y vistas */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <label className="relative flex-1">
          <span className="sr-only">Buscar en el inventario</span>
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar modelo o marca…" className="w-full h-11 pl-11 pr-4 rounded-full border border-neutral-200 bg-white outline-none focus:border-[#E46824]" />
        </label>
        <div className="flex gap-1 p-1 bg-neutral-100 rounded-full self-start">
          {[['all', 'Todos'], ['promo', 'En oferta'], ['soldout', 'Agotados']].map(([id, label]) => (
            <button key={id} onClick={() => setView(id)} className={`h-9 px-4 rounded-full text-sm font-semibold ${view === id ? 'bg-white shadow text-black' : 'text-neutral-500'}`}>{label}</button>
          ))}
        </div>
      </div>

      {/* Lista con edición rápida */}
      <ul className="divide-y divide-neutral-200 bg-white rounded-2xl border border-neutral-200 overflow-hidden">
        {list.map((p) => (
          <li key={p.id} className="flex flex-wrap md:flex-nowrap items-center gap-x-3 gap-y-2 p-3 sm:p-4 hover:bg-neutral-50">
            <button onClick={() => setEditor({ id: p.id, form: fromProduct(p) })} className="shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-neutral-100" aria-label={`Editar ${p.name}`}>
              <img src={coverOf(p)} alt="" loading="lazy" className={`w-full h-full object-cover ${p.soldOut ? 'grayscale opacity-60' : ''}`} />
            </button>

            <div className="flex-1 min-w-0">
              <p className="font-bold truncate">{p.name}</p>
              <p className="text-xs text-neutral-500 truncate">
                {String(p.brand || '').trim()} · {p.gender} · {(p.sizes || []).length} tallas
                {isPromoActive(p) && <span className="ml-2 text-[#E46824] font-bold">Oferta {money(p.promoPrice)}</span>}
              </p>
            </div>

            {/* Precio editable en línea (escritorio) */}
            <div className="hidden md:block"><PriceInput value={p.price} onSave={(price) => quickUpdate(p, { price })} /></div>

            <div className="hidden md:block"><SoldOutToggle soldOut={p.soldOut} onToggle={() => quickUpdate(p, { soldOut: !p.soldOut })} /></div>

            <div className="flex shrink-0">
              <IconBtn label="Editar" onClick={() => setEditor({ id: p.id, form: fromProduct(p) })}><Pencil size={16} /></IconBtn>
              <IconBtn label="Duplicar (otro color)" onClick={() => setEditor({ id: null, form: { ...fromProduct(p), images: [], soldOut: false } })}><Copy size={16} /></IconBtn>
              <IconBtn label="Eliminar" danger onClick={() => handleDelete(p)}><Trash2 size={16} /></IconBtn>
            </div>

            {/* En el celular: precio y agotado en una fila aparte */}
            <div className="basis-full flex items-center gap-2 pl-[68px] md:hidden">
              <PriceInput value={p.price} onSave={(price) => quickUpdate(p, { price })} />
              <SoldOutToggle soldOut={p.soldOut} onToggle={() => quickUpdate(p, { soldOut: !p.soldOut })} />
            </div>
          </li>
        ))}
        {!list.length && <li className="p-10 text-center text-neutral-500">No hay modelos con ese filtro.</li>}
      </ul>

      {editor && (
        <ProductEditor
          key={editor.id || 'new'}
          initial={editor.form}
          editingId={editor.id}
          products={products}
          createProduct={createProduct}
          updateProduct={updateProduct}
          onClose={() => setEditor(null)}
          onSaved={(msg, again) => {
            notify(msg);
            if (again) setEditor({ id: null, form: { ...again } });
            else setEditor(null);
          }}
        />
      )}
    </div>
  );
}

function IconBtn({ label, onClick, danger, children }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className={`w-9 h-9 rounded-full flex items-center justify-center text-neutral-500 ${danger ? 'hover:bg-rose-50 hover:text-rose-600' : 'hover:bg-neutral-100 hover:text-black'}`}>
      {children}
    </button>
  );
}

function SoldOutToggle({ soldOut, onToggle }) {
  return (
    <button
      onClick={onToggle}
      title={soldOut ? 'Marcar como disponible' : 'Marcar como agotado'}
      className={`h-9 px-3 rounded-full text-xs font-bold flex items-center gap-1.5 border whitespace-nowrap ${soldOut ? 'bg-neutral-900 text-white border-neutral-900' : 'border-emerald-300 text-emerald-700 bg-emerald-50'}`}
    >
      {soldOut ? <><PackageX size={14} /> Agotado</> : <><Check size={14} /> Disponible</>}
    </button>
  );
}

function PriceInput({ value, onSave }) {
  const [v, setV] = useState(String(value ?? ''));
  const [saved, setSaved] = useState(false);
  const commit = async () => {
    const n = Number(String(v).replace(/\D/g, ''));
    if (!n || n === Number(value)) { setV(String(value ?? '')); return; }
    await onSave(n);
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  };
  return (
    <label className="relative block">
      <span className="sr-only">Precio</span>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 text-sm">$</span>
      <input
        inputMode="numeric"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`w-28 md:w-32 h-9 pl-6 pr-7 rounded-lg border text-sm font-semibold text-right outline-none transition-colors ${saved ? 'border-emerald-400 bg-emerald-50' : 'border-neutral-200 focus:border-[#E46824]'}`}
      />
      {saved && <Check size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-emerald-600" />}
    </label>
  );
}

// ===========================================================================
// Editor de producto (panel lateral)
// ===========================================================================
function ProductEditor({ initial, editingId, products, createProduct, updateProduct, onClose, onSaved }) {
  const [form, setForm] = useState(initial);
  const [brandTouched, setBrandTouched] = useState(Boolean(initial.brand));
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const previous = editingId ? products.find((p) => String(p.id) === String(editingId)) : null;

  const addFiles = useCallback(async (files) => {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    setBusy('Preparando fotos…');
    try {
      const urls = await Promise.all(imgs.map(fileToPreviewDataUrl));
      setForm((f) => ({ ...f, images: [...f.images, ...urls] }));
    } finally {
      setBusy('');
    }
  }, []);

  // Pegar fotos con Ctrl+V
  useEffect(() => {
    const onPaste = (e) => {
      const files = [...(e.clipboardData?.files || [])];
      if (files.length) { e.preventDefault(); addFiles(files); }
    };
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('paste', onPaste); window.removeEventListener('keydown', onKey); };
  }, [addFiles, onClose]);

  const onName = (name) => {
    const patch = { name };
    if (!brandTouched) {
      const b = guessBrand(name);
      if (b) patch.brand = b;
    }
    set(patch);
  };

  const move = (i, dir) => setForm((f) => {
    const imgs = [...f.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return f;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    return { ...f, images: imgs };
  });
  const makeCover = (i) => setForm((f) => {
    const imgs = [...f.images];
    const [img] = imgs.splice(i, 1);
    return { ...f, images: [img, ...imgs] };
  });

  const toggleSize = (s) => set({ sizes: form.sizes.includes(s) ? form.sizes.filter((x) => x !== s) : [...form.sizes, s].sort((a, b) => a - b) });

  const save = async (again) => {
    setError('');
    if (!form.name.trim()) return setError('Escribe el nombre del modelo.');
    if (!Number(form.price)) return setError('Escribe el precio.');
    if (!form.images.length) return setError('Agrega al menos una foto.');
    if (!form.sizes.length) return setError('Elige al menos una talla.');
    if (form.promoPrice && Number(form.promoPrice) >= Number(form.price)) return setError('El precio de oferta debe ser menor al precio normal.');

    const productId = editingId ? String(editingId) : String(Date.now());
    let uploaded;
    try {
      uploaded = await uploadProductImages(productId, form.images, {
        currentThumb: previous?.thumb || null,
        onProgress: (done, total) => setBusy(`Subiendo fotos ${Math.min(done + 1, total)}/${total}…`),
      });
    } catch (err) {
      console.error(err);
      setBusy('');
      return setError(storageErrorMessage(err));
    }

    setBusy('Guardando…');
    const isPromo = Boolean(Number(form.promoPrice));
    const data = {
      name: form.name.trim(),
      brand: form.brand.trim() || 'Otra',
      price: Number(form.price),
      gender: form.gender,
      vibe: form.vibe,
      sizes: form.sizes,
      image: uploaded.image,
      thumb: uploaded.thumb || null,
      isPromo,
      promoPrice: isPromo ? Number(form.promoPrice) : null,
      promoUntil: isPromo && form.promoUntil ? form.promoUntil : null,
      soldOut: Boolean(form.soldOut),
      updatedAt: new Date().toISOString(),
    };

    try {
      if (editingId) {
        await updateProduct(editingId, data);
        const removed = imagesOf(previous).filter((u) => !uploaded.image.includes(u));
        if (previous?.thumb && previous.thumb !== uploaded.thumb) removed.push(previous.thumb);
        deleteStorageUrls(removed);
      } else {
        await createProduct({ ...data, id: productId });
      }
      setBusy('');
      // "Guardar y crear otro": conserva marca, género, estilo, tallas y precio
      onSaved(editingId ? '✅ Cambios guardados' : '✅ Modelo publicado', again ? { ...EMPTY, brand: form.brand, gender: form.gender, vibe: form.vibe, sizes: form.sizes, price: form.price } : null);
    } catch (err) {
      console.error(err);
      setBusy('');
      setError('No se pudo guardar el producto. Revisa tu conexión e intenta de nuevo.');
    }
  };

  const brandOptions = useMemo(() => {
    const all = new Set([...BRANDS, ...products.map((p) => String(p.brand || '').trim()).filter(Boolean)]);
    return [...all].sort();
  }, [products]);

  const field = 'w-full h-12 px-4 rounded-xl border border-neutral-200 bg-white outline-none focus:border-[#E46824] text-[15px]';
  const label = 'block text-xs font-bold uppercase tracking-wider text-neutral-500 mb-2';

  return (
    <div className="fixed inset-0 z-[250] text-neutral-900" role="dialog" aria-modal="true" aria-label={editingId ? 'Editar modelo' : 'Nuevo modelo'}>
      <div className="absolute inset-0 bg-black/50" onClick={() => !busy && onClose()} />
      <div className="absolute inset-y-0 right-0 w-full max-w-xl bg-[#FAFAF9] shadow-2xl flex flex-col sheet-up">
        <div className="flex items-center justify-between px-5 h-16 border-b border-neutral-200 bg-white">
          <h2 className="text-lg font-black">{editingId ? 'Editar modelo' : 'Nuevo modelo'}</h2>
          <button onClick={onClose} disabled={Boolean(busy)} aria-label="Cerrar" className="w-10 h-10 rounded-full hover:bg-neutral-100 flex items-center justify-center"><X size={20} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Fotos: arrastrar, elegir o pegar */}
          <section>
            <p className={label}>Fotos · la primera es la portada</p>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
              onClick={() => fileRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${dragging ? 'border-[#E46824] bg-orange-50' : 'border-neutral-300 hover:border-neutral-400 bg-white'}`}
            >
              <Upload className="mx-auto text-neutral-400" />
              <p className="font-semibold mt-2">Arrastra las fotos aquí o toca para elegir</p>
              <p className="text-xs text-neutral-500 mt-1">También puedes pegarlas con Ctrl+V. Se optimizan solas.</p>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
            </div>

            {form.images.length > 0 && (
              <div className="grid grid-cols-4 gap-2 mt-3">
                {form.images.map((src, i) => (
                  <div key={`${i}-${src.slice(-24)}`} className={`relative aspect-square rounded-xl overflow-hidden bg-neutral-100 ${i === 0 ? 'ring-2 ring-[#E46824]' : ''}`}>
                    <img src={src} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                    {i === 0 && <span className="absolute top-1 left-1 bg-[#E46824] text-white text-[10px] font-bold px-1.5 py-0.5 rounded">Portada</span>}
                    <button onClick={() => set({ images: form.images.filter((_, k) => k !== i) })} aria-label="Quitar foto" className="absolute top-1 right-1 w-6 h-6 rounded-full bg-white/95 text-rose-600 flex items-center justify-center shadow"><X size={14} /></button>
                    <div className="absolute bottom-1 inset-x-1 flex justify-between">
                      <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Mover antes" className="w-6 h-6 rounded-full bg-white/95 flex items-center justify-center shadow disabled:opacity-0"><ChevronLeft size={14} /></button>
                      {i !== 0 && <button onClick={() => makeCover(i)} aria-label="Usar como portada" className="w-6 h-6 rounded-full bg-white/95 flex items-center justify-center shadow"><Star size={12} /></button>}
                      <button onClick={() => move(i, 1)} disabled={i === form.images.length - 1} aria-label="Mover después" className="w-6 h-6 rounded-full bg-white/95 flex items-center justify-center shadow disabled:opacity-0"><ChevronRight size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className={label} htmlFor="pe-name">Nombre</label>
              <input id="pe-name" autoFocus value={form.name} onChange={(e) => onName(e.target.value)} placeholder="Ej: Jordan 4 Retro Black Cat" className={field} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={label} htmlFor="pe-brand">Marca {!brandTouched && form.brand && <span className="normal-case font-medium text-[#E46824]">· detectada</span>}</label>
              <input id="pe-brand" list="pe-brands" value={form.brand} onChange={(e) => { setBrandTouched(true); set({ brand: e.target.value }); }} placeholder="Nike, Adidas…" className={field} />
              <datalist id="pe-brands">{brandOptions.map((b) => <option key={b} value={b} />)}</datalist>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className={label} htmlFor="pe-price">Precio</label>
              <input id="pe-price" inputMode="numeric" value={form.price} onChange={(e) => set({ price: e.target.value.replace(/\D/g, '') })} placeholder="185000" className={field} />
              {Number(form.price) > 0 && <p className="text-xs text-neutral-500 mt-1">{money(form.price)}</p>}
            </div>
          </section>

          <section>
            <p className={label}>Género</p>
            <Segmented options={GENDERS} value={form.gender} onChange={(gender) => set({ gender })} />
          </section>

          <section>
            <p className={label}>Estilo</p>
            <Segmented options={STYLES} value={form.vibe} onChange={(vibe) => set({ vibe })} />
          </section>

          <section>
            <div className="flex items-center justify-between mb-2">
              <p className={label + ' !mb-0'}>Tallas ({form.sizes.length})</p>
              <button onClick={() => set({ sizes: [] })} className="text-xs text-neutral-500 hover:text-black">Limpiar</button>
            </div>
            <div className="flex flex-wrap gap-2 mb-3">
              {SIZE_PRESETS.map((pr) => (
                <button key={pr.label} onClick={() => set({ sizes: pr.sizes })} className="h-8 px-3 rounded-full bg-neutral-900 text-white text-xs font-semibold hover:bg-[#E46824]">{pr.label}</button>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {ALL_SIZES.map((s) => (
                <button key={s} onClick={() => toggleSize(s)} aria-pressed={form.sizes.includes(s)} className={`h-11 rounded-xl text-sm font-bold border transition-colors ${form.sizes.includes(s) ? 'bg-black text-white border-black' : 'bg-white border-neutral-200 text-neutral-500 hover:border-neutral-400'}`}>{s}</button>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 grid grid-cols-2 gap-3">
            <p className="col-span-2 text-sm font-bold flex items-center gap-2"><Tag size={16} className="text-[#E46824]" /> Oferta (opcional)</p>
            <div>
              <label className={label} htmlFor="pe-promo">Precio oferta</label>
              <input id="pe-promo" inputMode="numeric" value={form.promoPrice} onChange={(e) => set({ promoPrice: e.target.value.replace(/\D/g, '') })} placeholder="Vacío = sin oferta" className={field} />
            </div>
            <div>
              <label className={label} htmlFor="pe-until">Hasta</label>
              <input id="pe-until" type="datetime-local" value={form.promoUntil} onChange={(e) => set({ promoUntil: e.target.value })} className={field} />
            </div>
          </section>

          <label className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-white p-4 cursor-pointer">
            <span>
              <span className="font-bold block">Agotado</span>
              <span className="text-sm text-neutral-500">Se muestra en gris y no se puede pedir.</span>
            </span>
            <input type="checkbox" checked={form.soldOut} onChange={(e) => set({ soldOut: e.target.checked })} className="w-6 h-6 accent-[#E46824]" />
          </label>
        </div>

        <div className="border-t border-neutral-200 bg-white p-4 space-y-2">
          {error && <p role="alert" className="text-sm text-rose-600 font-semibold">{error}</p>}
          <div className="flex gap-2">
            {!editingId && (
              <button onClick={() => save(true)} disabled={Boolean(busy)} className="h-12 px-4 rounded-full border border-neutral-300 font-semibold text-sm disabled:opacity-50">
                Guardar y crear otro
              </button>
            )}
            <button onClick={() => save(false)} disabled={Boolean(busy)} className="flex-1 h-12 rounded-full bg-[#E46824] hover:bg-[#cf5b1c] text-white font-bold flex items-center justify-center gap-2 disabled:opacity-70">
              {busy ? <><Loader2 size={18} className="animate-spin" /> {busy}</> : editingId ? 'Guardar cambios' : 'Publicar modelo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} aria-pressed={value === o} className={`h-10 px-4 rounded-full text-sm font-semibold border transition-colors ${value === o ? 'bg-black text-white border-black' : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>{o}</button>
      ))}
    </div>
  );
}
