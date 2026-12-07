import React from 'react';
import { Instagram, MessageCircle, ArrowUp, Truck, ShieldCheck } from 'lucide-react';
import { INSTAGRAM_URL, whatsappLink } from './shared';
import { useTheme, logoFor } from './theme';
import { RunningSneakers } from './Sneaker';

export default function Footer({ onNavigate }) {
  const theme = useTheme();
  return (
    <footer id="contacto" className="relative z-[1] border-t border-line bg-surface/40 pb-24 md:pb-0">
      {/* Un par de sneakers que recorre el borde del pie de página */}
      <div aria-hidden className="pointer-events-none absolute -top-[42px] inset-x-0 h-[42px] overflow-hidden">
        <div className="footer-runner absolute bottom-0"><RunningSneakers size={64} /></div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid gap-10 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <img src={logoFor(theme)} alt="Verzing.co" className="h-9 w-auto" />
          <p className="text-muted text-sm mt-4 max-w-sm leading-relaxed">
            Sneakers Triple A seleccionados a mano. Escríbenos, te asesoramos con la talla y te lo enviamos a toda Colombia.
          </p>
          <div className="flex gap-3 mt-6">
            <a href={whatsappLink('Hola Verzing! 👋')} target="_blank" rel="noopener noreferrer" className="h-11 px-5 rounded-full bg-emerald-600 hover:bg-emerald-500 font-semibold text-sm flex items-center gap-2 transition-colors">
              <MessageCircle size={18} /> WhatsApp
            </a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram de Verzing" className="w-11 h-11 rounded-full border border-line hover:border-white flex items-center justify-center transition-colors">
              <Instagram size={18} />
            </a>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand mb-4">Navega</p>
          <ul className="space-y-3 text-sm text-white/75">
            <li><button onClick={() => onNavigate('shop')} className="hover:text-white">Catálogo</button></li>
            <li><button onClick={() => onNavigate('sizes')} className="hover:text-white">Guía de tallas</button></li>
            <li><button onClick={() => onNavigate('about')} className="hover:text-white">Sobre nosotros</button></li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand mb-4">Compra tranquilo</p>
          <ul className="space-y-3 text-sm text-white/75">
            <li className="flex gap-2"><Truck size={18} className="text-brand shrink-0" /> Envíos a toda Colombia</li>
            <li className="flex gap-2"><ShieldCheck size={18} className="text-brand shrink-0" /> Calidad Triple A revisada</li>
            <li className="flex gap-2"><MessageCircle size={18} className="text-brand shrink-0" /> Atención directa por WhatsApp</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between text-xs text-muted">
          <span>© {new Date().getFullYear()} Verzing.co</span>
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-1.5 hover:text-white">
            Volver arriba <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
