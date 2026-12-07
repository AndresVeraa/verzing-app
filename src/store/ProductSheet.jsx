import React, { useEffect, useRef, useState } from 'react';
import { X, ShoppingBag, MessageCircle, Gift, Check, Share2, Ruler, Truck, CreditCard, ShieldCheck } from 'lucide-react';
import ProductGallery from './ProductGallery';
import { imagesOf, money, isPromoActive, discountPct, sizesOf, whatsappLink, flyToCart } from './shared';

const COUPON_RATE = 0.85; // 15% OFF de bienvenida

/**
 * Ficha de producto. En celular sube desde abajo a pantalla completa y deja
 * el botón de compra fijo abajo; en escritorio es un modal de dos columnas.
 */
export default function ProductSheet({ product, onClose, addToCart, userProfile, onUseCoupon, cart = [], cmsTextos, onOpenSizeGuide }) {
  const [size, setSize] = useState(null);
  const [added, setAdded] = useState(false);
  const [needSize, setNeedSize] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [copied, setCopied] = useState(false);
  const sizesRef = useRef(null);

  // Cerrar con Escape y bloquear el scroll de fondo
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  if (!product) return null;

  const promo = isPromoActive(product);
  const soldOut = Boolean(product.soldOut);
  const basePrice = promo ? Number(product.promoPrice) : Number(product.price);
  const cartHasCoupon = cart.some((i) => i.hasCouponApplied);
  const hasCoupon = userProfile?.hasCoupon === true && !promo && !cartHasCoupon;
  const finalPrice = hasCoupon ? Math.round(basePrice * COUPON_RATE) : basePrice;
  const sizes = sizesOf(product).sort((a, b) => parseFloat(a) - parseFloat(b));

  const requireSize = () => {
    if (size) return true;
    setNeedSize(true);
    sizesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setNeedSize(false), 1200);
    return false;
  };

  const handleAdd = (e) => {
    const btn = e?.currentTarget;
    if (soldOut || !requireSize()) return;
    const ok = addToCart(product, size, hasCoupon);
    if (ok) {
      flyToCart(btn);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    }
  };

  const handleWhatsApp = async () => {
    if (soldOut || !requireSize() || redeeming) return;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    // En computador se abre la pestaña antes de esperar el cupón (si no, el navegador la bloquea)
    const win = !mobile && hasCoupon ? window.open('', '_blank') : null;
    if (hasCoupon && onUseCoupon) {
      setRedeeming(true);
      const ok = await onUseCoupon();
      setRedeeming(false);
      if (!ok) { win?.close(); alert('Tu cupón ya fue utilizado. Los precios se actualizaron.'); return; }
    }
    let msg = `Hola Verzing! 👋\n\nMe interesa el modelo *${product.name}*\n*Talla:* ${size}\n`;
    if (hasCoupon) {
      msg += `\n🎟️ *Cupón de bienvenida (15% OFF)*\nPrecio normal: ${money(basePrice)}\n*Precio con cupón: ${money(finalPrice)}*\n`;
    } else {
      msg += `*Precio:* ${money(finalPrice)}${promo ? ' (oferta)' : ''}\n`;
    }
    msg += `\n¿Está disponible?`;
    const url = whatsappLink(msg);
    if (mobile) window.location.assign(url);
    else if (win) win.location.href = url;
    else window.open(url, '_blank', 'noopener');
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?p=${encodeURIComponent(product.id)}`;
    const data = { title: `${product.name} | Verzing`, text: `Mira estos ${product.name} en Verzing 👟`, url };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* el usuario canceló */ }
  };

  const info = [
    { icon: Truck, title: 'Envío', text: cmsTextos?.shippingMethods || 'Enviamos a toda Colombia.' },
    { icon: CreditCard, title: 'Pago', text: cmsTextos?.paymentMethods || 'Coordinas el pago por WhatsApp.' },
    { icon: ShieldCheck, title: 'Calidad', text: 'Calzado Triple A revisado antes de enviarse.' },
  ];

  return (
    <div className="fixed inset-0 z-[200] flex md:items-center md:justify-center md:p-6" role="dialog" aria-modal="true" aria-label={product.name}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm sheet-fade" onClick={onClose} />

      <div className="relative w-full md:max-w-5xl h-full md:h-auto md:max-h-[90vh] bg-ink md:bg-surface md:rounded-[2rem] md:border md:border-line overflow-hidden flex flex-col sheet-up">
        {/* Barra superior */}
        <div className="absolute top-0 inset-x-0 z-10 flex justify-between p-3 md:p-4 pointer-events-none">
          <button onClick={share} aria-label="Compartir" className="pointer-events-auto w-11 h-11 rounded-full bg-black/60 backdrop-blur text-white flex items-center justify-center">
            {copied ? <Check size={18} /> : <Share2 size={18} />}
          </button>
          <button onClick={onClose} aria-label="Cerrar" className="pointer-events-auto w-11 h-11 rounded-full bg-black/60 backdrop-blur text-white flex items-center justify-center">
            <X size={20} />
          </button>
        </div>
        {copied && <p className="absolute top-16 left-3 z-10 bg-white text-black text-xs font-bold px-3 py-1.5 rounded-full">¡Link copiado!</p>}

        <div className="flex-1 overflow-y-auto overscroll-contain md:grid md:grid-cols-2 md:gap-8 md:p-8">
          <div className="md:sticky md:top-0 md:self-start">
            <ProductGallery
              images={imagesOf(product)}
              alt={product.name}
              badge={hasCoupon ? (
                <span className="bg-emerald-500 text-white text-xs font-black px-3 py-1.5 rounded-full flex items-center gap-1.5"><Gift size={13} /> 15% OFF</span>
              ) : promo ? (
                <span className="bg-brand text-white text-xs font-black px-3 py-1.5 rounded-full">-{discountPct(product)}%</span>
              ) : null}
            />
          </div>

          <div className="p-5 md:p-0 pb-32 md:pb-0">
            <p className="text-brand-light text-sm font-bold">{String(product.brand || '').trim()} · {product.gender}</p>
            <h2 className="font-display font-black uppercase text-3xl sm:text-4xl leading-none mt-1">{product.name}</h2>

            {/* Precio */}
            <div className="mt-4 flex items-baseline gap-3 flex-wrap">
              <span className={`text-3xl font-black ${hasCoupon ? 'text-emerald-400' : promo ? 'text-brand' : 'text-white'}`}>{money(finalPrice)}</span>
              {(hasCoupon || promo) && <span className="text-muted line-through">{money(hasCoupon ? basePrice : product.price)}</span>}
            </div>
            {hasCoupon && <p className="text-emerald-400 text-sm mt-1 flex items-center gap-1.5"><Gift size={14} /> Tu cupón de bienvenida se aplica a este par</p>}
            {!hasCoupon && cartHasCoupon && userProfile?.hasCoupon && !promo && (
              <p className="text-brand-light text-sm mt-1 flex items-center gap-1.5"><Gift size={14} /> Tu cupón ya está reservado en otro par del carrito</p>
            )}

            {/* Tallas */}
            <div ref={sizesRef} className="mt-7">
              <div className="flex items-center justify-between mb-3">
                <p className={`text-sm font-bold transition-colors ${needSize ? 'text-brand' : ''}`}>
                  {needSize ? 'Elige tu talla 👇' : size ? `Talla ${size}` : 'Elige tu talla (EU)'}
                </p>
                {onOpenSizeGuide && (
                  <button onClick={onOpenSizeGuide} className="text-sm text-muted hover:text-white flex items-center gap-1.5"><Ruler size={14} /> Guía de tallas</button>
                )}
              </div>
              <div className={`grid grid-cols-5 gap-2 ${needSize ? 'animate-[shake_0.4s_ease]' : ''}`}>
                {sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    disabled={soldOut}
                    aria-pressed={size === s}
                    className={`h-12 rounded-xl text-sm font-bold border transition-all active:scale-95 disabled:opacity-40 ${size === s ? 'bg-white text-black border-white scale-105' : 'border-line bg-surface-2 hover:border-white/40'}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Acciones (escritorio) */}
            <div className="hidden md:flex gap-3 mt-7">
              <BuyButtons {...{ soldOut, added, redeeming, handleAdd, handleWhatsApp }} />
            </div>

            {/* Información útil */}
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {info.map((it) => (
                <li key={it.title} className="flex gap-3 py-4">
                  <it.icon size={20} className="text-brand shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm">{it.title}</p>
                    <p className="text-sm text-muted leading-relaxed">{it.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Acciones fijas abajo (celular) */}
        <div className="md:hidden absolute bottom-0 inset-x-0 bg-ink/95 backdrop-blur-xl border-t border-line p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex gap-2">
          <BuyButtons {...{ soldOut, added, redeeming, handleAdd, handleWhatsApp }} />
        </div>
      </div>
    </div>
  );
}

function BuyButtons({ soldOut, added, redeeming, handleAdd, handleWhatsApp }) {
  if (soldOut) {
    return (
      <a href={whatsappLink('Hola Verzing! Vi un modelo agotado, ¿les llega de nuevo?')} target="_blank" rel="noopener noreferrer" className="flex-1 h-14 rounded-full bg-surface-2 border border-line font-bold flex items-center justify-center gap-2">
        Agotado · Pregúntanos por WhatsApp
      </a>
    );
  }
  return (
    <>
      <button
        onClick={handleAdd}
        className={`shine flex-1 h-14 rounded-full font-bold flex items-center justify-center gap-2 transition-colors ${added ? 'bg-emerald-500 text-white' : 'bg-white text-black hover:bg-white/85'}`}
      >
        {added ? <><Check size={18} /> ¡Agregado!</> : <><ShoppingBag size={18} /> Agregar al carrito</>}
      </button>
      <button
        onClick={handleWhatsApp}
        disabled={redeeming}
        aria-label="Pedir por WhatsApp"
        className="h-14 px-5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
      >
        <MessageCircle size={20} /> <span className="hidden sm:inline">Pedir</span>
      </button>
    </>
  );
}
