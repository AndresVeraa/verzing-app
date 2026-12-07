// Utilidades compartidas de la tienda Verzing
import { useEffect, useRef, useState } from 'react';

export const WHATSAPP_NUMBER = '573004371955'; // con 57 (Colombia) adelante
export const INSTAGRAM_URL = 'https://www.instagram.com/verzing.co/';
export const whatsappLink = (text = '') =>
  `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const LOGO_SRC = '/verzing-logo.png';

/** Fotos de un producto como arreglo. */
export const imagesOf = (p) => (Array.isArray(p?.image) ? p.image : p?.image ? [p.image] : []).filter(Boolean);

/** Foto de portada liviana (miniatura de Storage si existe). */
export const coverOf = (p) => p?.thumb || imagesOf(p)[0];

export const money = (n) => `$${Number(n || 0).toLocaleString('es-CO')}`;

/** Promo vigente (con fecha futura o sin fecha). */
export const isPromoActive = (p) =>
  Boolean(p?.isPromo && p?.promoPrice && (!p.promoUntil || new Date(p.promoUntil) > new Date()));

export const priceOf = (p) => (isPromoActive(p) ? Number(p.promoPrice) : Number(p.price));

export const discountPct = (p) =>
  isPromoActive(p) && p.price ? Math.round((1 - Number(p.promoPrice) / Number(p.price)) * 100) : 0;

/** Texto sin tildes y en minúsculas, para buscar. */
export const normalize = (s) =>
  String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export const sizesOf = (p) => (Array.isArray(p?.sizes) ? p.sizes : []).map(String);

/** Agrega la clase is-visible cuando el elemento entra en pantalla. */
export function useReveal() {
  const ref = useRef(null);
  // Sin IntersectionObserver (navegadores muy viejos) se muestra de una vez
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    let io;
    const show = () => { setVisible(true); io?.disconnect(); window.removeEventListener('scroll', check); };
    // Respaldo: revisa la posición al hacer scroll, para que nunca se quede invisible
    function check() {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.95) show();
    }
    io = new IntersectionObserver(([entry]) => {
      // También si ya quedó arriba (scroll rápido o salto al catálogo)
      if (entry.isIntersecting || entry.boundingClientRect.top < 0) show();
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    io.observe(el);
    window.addEventListener('scroll', check, { passive: true });
    check();
    return () => { io.disconnect(); window.removeEventListener('scroll', check); };
  }, [visible]);
  return [ref, visible];
}

/** Animación: un punto naranja vuela desde un elemento hasta el ícono del carrito. */
export function flyToCart(fromEl) {
  // El ícono del carrito que esté visible (el de escritorio o el de móvil)
  const target = [...document.querySelectorAll('[data-cart-target]')].find((el) => el.offsetParent !== null);
  const to = target?.getBoundingClientRect();
  const from = fromEl?.getBoundingClientRect();
  if (!to || !from || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    window.dispatchEvent(new Event('verzing:cart-bump'));
    return;
  }
  const dot = document.createElement('div');
  dot.className = 'fly-dot';
  const x0 = from.left + from.width / 2 - 9;
  const y0 = from.top + from.height / 2 - 9;
  const x1 = to.left + to.width / 2 - 9;
  const y1 = to.top + to.height / 2 - 9;
  dot.style.left = `${x0}px`;
  dot.style.top = `${y0}px`;
  document.body.appendChild(dot);
  const anim = dot.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: `translate(${(x1 - x0) * 0.5}px, ${Math.min(y1, y0) - y0 - 120}px) scale(1.3)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${x1 - x0}px, ${y1 - y0}px) scale(0.4)`, opacity: 0.6 },
    ],
    { duration: 750, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }
  );
  anim.onfinish = () => {
    dot.remove();
    window.dispatchEvent(new Event('verzing:cart-bump'));
  };
}
