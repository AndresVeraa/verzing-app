// Modo claro / oscuro con transición de círculo que se expande desde el botón.
import { useSyncExternalStore } from 'react';

const KEY = 'verzing_theme';
const EVENT = 'verzing:theme';

export const getTheme = () =>
  (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function subscribe(cb) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme, () => 'dark');

function applyTheme(next) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.style.colorScheme = next;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'light' ? '#F6F4F1' : '#0A0A0A');
  try { localStorage.setItem(KEY, next); } catch { /* */ }
  window.dispatchEvent(new Event(EVENT));
}

/** Cambia el tema. Si el navegador lo permite, el nuevo color se revela en un círculo desde el botón. */
export function toggleTheme(fromEl) {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduce || !fromEl) {
    applyTheme(next);
    return;
  }
  const r = fromEl.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const root = document.documentElement;
  root.classList.add('theme-switching');
  const vt = document.startViewTransition(() => applyTheme(next));
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
  vt.finished.finally(() => root.classList.remove('theme-switching'));
}

/** Logo según el tema (letras blancas en oscuro, letras negras en claro). */
export const logoFor = (theme) => (theme === 'light' ? '/verzing-logo-dark.png' : '/verzing-logo.png');

