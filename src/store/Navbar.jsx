import React, { useEffect, useState } from 'react';
import { ShoppingBag, Search, User, LogIn, LogOut, Home, Ruler, Info, Menu, X, Instagram, MessageCircle, Gift, LayoutDashboard } from 'lucide-react';
import { INSTAGRAM_URL, whatsappLink } from './shared';
import { useTheme, logoFor } from './theme';
import ThemeToggle from './ThemeToggle';

const NAV = [
  { id: 'shop', label: 'Tienda', icon: Home },
  { id: 'sizes', label: 'Tallas', icon: Ruler },
  { id: 'about', label: 'Nosotros', icon: Info },
];

/** Icono del carrito con contador que "salta" cuando se agrega algo. */
function CartButton({ count, onClick, className = '' }) {
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const onBump = () => setBump((b) => b + 1);
    window.addEventListener('verzing:cart-bump', onBump);
    return () => window.removeEventListener('verzing:cart-bump', onBump);
  }, []);
  return (
    <button
      onClick={onClick}
      data-cart-target
      aria-label={`Carrito, ${count} productos`}
      className={`relative w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors ${className}`}
    >
      <ShoppingBag key={bump} size={20} className={bump ? 'animate-pop' : ''} />
      {count > 0 && (
        <span key={`c${bump}`} className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 bg-brand text-white text-[11px] rounded-full flex items-center justify-center font-black animate-pop">
          {count}
        </span>
      )}
    </button>
  );
}

export default function Navbar({
  cartCount, activeTab, onNavigate, onOpenCart, onOpenSearch,
  currentUser, userRole, onOpenLogin, onLogout, onOpenProfile, userProfile, topOffset = 0,
}) {
  const [scrolled, setScrolled] = useState(false);
  const theme = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  const go = (id) => { setMenuOpen(false); onNavigate(id); };

  return (
    <>
      <header
        className={`fixed inset-x-0 z-[100] transition-all duration-300 ${scrolled ? 'bg-ink/80 backdrop-blur-xl border-b border-line' : 'bg-transparent border-b border-transparent'}`}
        style={{ top: topOffset }}
      >
        <div className="max-w-7xl mx-auto h-16 md:h-20 px-4 sm:px-6 flex items-center gap-4">
          <button onClick={() => go('shop')} className="shrink-0 group" aria-label="Verzing, ir al inicio">
            <img src={logoFor(theme)} alt="Verzing.co" className="h-7 md:h-9 w-auto transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-1" />
          </button>

          {/* Escritorio */}
          <nav className="hidden md:flex items-center gap-1 ml-6" aria-label="Principal">
            {NAV.map((n) => (
              <button
                key={n.id}
                onClick={() => go(n.id)}
                aria-current={activeTab === n.id ? 'page' : undefined}
                className={`relative px-4 py-2 text-sm font-semibold transition-colors ${activeTab === n.id ? 'text-white' : 'text-muted hover:text-white'}`}
              >
                {n.label}
                <span className={`absolute left-4 right-4 -bottom-0.5 h-0.5 bg-brand rounded-full origin-left transition-transform duration-300 ${activeTab === n.id ? 'scale-x-100' : 'scale-x-0'}`} />
              </button>
            ))}
            {userRole === 'admin' && (
              <button
                onClick={() => go('admin')}
                className={`ml-2 px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition-colors ${activeTab === 'admin' ? 'bg-brand border-brand text-white' : 'border-brand/50 text-brand hover:bg-brand/10'}`}
              >
                <LayoutDashboard size={14} /> Admin
              </button>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
            <button onClick={onOpenSearch} aria-label="Buscar" className="w-11 h-11 rounded-full flex items-center justify-center hover:bg-white/10 transition-colors">
              <Search size={20} />
            </button>
            <CartButton count={cartCount} onClick={onOpenCart} />

            <div className="hidden md:flex items-center gap-2 ml-2">
              {currentUser ? (
                <>
                  <button onClick={onOpenProfile} className="relative h-10 px-4 rounded-full bg-surface-2 hover:bg-line text-sm font-semibold flex items-center gap-2 transition-colors">
                    <User size={16} /> Mi perfil
                    {userProfile?.hasCoupon && <span className="absolute -top-1 -right-1 bg-emerald-500 text-[10px] font-black px-1.5 rounded-full">%</span>}
                  </button>
                  <button onClick={onLogout} aria-label="Cerrar sesión" className="w-10 h-10 rounded-full hover:bg-white/10 text-muted hover:text-white flex items-center justify-center transition-colors">
                    <LogOut size={18} />
                  </button>
                </>
              ) : (
                <button onClick={onOpenLogin} className="shine h-10 px-5 rounded-full bg-brand hover:bg-brand-light text-white text-sm font-bold flex items-center gap-2 transition-colors">
                  <LogIn size={16} /> Ingresar
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Barra inferior en celular: lo importante a un toque del pulgar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-[100] bg-ink/90 backdrop-blur-xl border-t border-line pb-[env(safe-area-inset-bottom)]" aria-label="Navegación móvil">
        <div className="grid grid-cols-5 h-16">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              aria-current={activeTab === n.id ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${activeTab === n.id ? 'text-brand' : 'text-muted'}`}
            >
              <n.icon size={20} />
              {n.label}
            </button>
          ))}
          <button onClick={onOpenCart} className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted">
            <span className="relative" data-cart-target>
              <ShoppingBag size={20} />
              {cartCount > 0 && <span className="absolute -top-1.5 -right-2.5 min-w-4 h-4 px-1 bg-brand text-white text-[10px] rounded-full flex items-center justify-center font-black">{cartCount}</span>}
            </span>
            Carrito
          </button>
          <button onClick={() => setMenuOpen(true)} className="flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-muted">
            <Menu size={20} /> Más
          </button>
        </div>
      </nav>

      {/* Menú "Más" en celular */}
      <div className={`md:hidden fixed inset-0 z-[160] transition-opacity duration-300 ${menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} role="dialog" aria-modal="true" aria-label="Menú">
        <div className="absolute inset-0 bg-black/70" onClick={() => setMenuOpen(false)} />
        <div className={`absolute bottom-0 inset-x-0 bg-surface rounded-t-3xl border-t border-line p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] transition-transform duration-300 ${menuOpen ? 'translate-y-0' : 'translate-y-full'}`}>
          <div className="flex items-center justify-between mb-4">
            <img src={logoFor(theme)} alt="Verzing.co" className="h-6" />
            <button onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" className="w-10 h-10 rounded-full bg-surface-2 flex items-center justify-center"><X size={18} /></button>
          </div>
          <div className="space-y-2">
            {currentUser ? (
              <>
                <button onClick={() => { setMenuOpen(false); onOpenProfile(); }} className="w-full h-14 px-4 rounded-2xl bg-surface-2 flex items-center justify-between font-semibold">
                  <span className="flex items-center gap-3"><User size={18} /> Mi perfil</span>
                  {userProfile?.hasCoupon && <span className="bg-emerald-500 text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1"><Gift size={12} /> 15% OFF</span>}
                </button>
                {userRole === 'admin' && (
                  <button onClick={() => go('admin')} className="w-full h-14 px-4 rounded-2xl bg-brand/15 text-brand flex items-center gap-3 font-semibold">
                    <LayoutDashboard size={18} /> Panel de administración
                  </button>
                )}
                <button onClick={() => { setMenuOpen(false); onLogout(); }} className="w-full h-14 px-4 rounded-2xl bg-surface-2 text-rose-400 flex items-center gap-3 font-semibold">
                  <LogOut size={18} /> Cerrar sesión
                </button>
              </>
            ) : (
              <button onClick={() => { setMenuOpen(false); onOpenLogin(); }} className="w-full h-14 rounded-2xl bg-brand text-white font-bold flex items-center justify-center gap-2">
                <LogIn size={18} /> Ingresar o crear cuenta
              </button>
            )}
          </div>
          <div className="flex gap-3 mt-5">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex-1 h-12 rounded-2xl bg-surface-2 flex items-center justify-center gap-2 text-sm font-semibold">
              <Instagram size={18} /> Instagram
            </a>
            <a href={whatsappLink('Hola Verzing! 👋')} target="_blank" rel="noopener noreferrer" className="flex-1 h-12 rounded-2xl bg-emerald-600 flex items-center justify-center gap-2 text-sm font-semibold">
              <MessageCircle size={18} /> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
