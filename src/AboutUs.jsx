import React from 'react';
import { Truck, CreditCard, Target, Eye, Search, Ruler, MessageCircle, PackageCheck, ArrowRight } from 'lucide-react';
import { useReveal, whatsappLink, INSTAGRAM_URL } from './store/shared';

const DEFAULTS = {
  aboutMission: 'Ofrecer calzado de la más alta calidad, seleccionado a mano para quienes valoran el estilo.',
  aboutVision: 'Ser la referencia en sneakers Triple A en Colombia, impulsando la cultura urbana.',
  shippingMethods: 'Enviamos a toda Colombia.',
  paymentMethods: 'Coordinas el pago por WhatsApp.',
  welcomeMessage: 'Sneakers Triple A seleccionados a mano. Te asesoramos con la talla y te los enviamos a toda Colombia.',
  designImage: '',
};

const STEPS = [
  { icon: Search, title: 'Elige tu par', text: 'Busca por marca, talla o estilo en el catálogo.' },
  { icon: Ruler, title: 'Escoge tu talla', text: 'Si tienes dudas, usa la guía de tallas o pregúntanos.' },
  { icon: MessageCircle, title: 'Pide por WhatsApp', text: 'Te confirmamos disponibilidad, pago y envío.' },
  { icon: PackageCheck, title: 'Recíbelo en casa', text: 'Revisado antes de salir y enviado a tu ciudad.' },
];

function Reveal({ children, delay = 0, className = '' }) {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref} className={`reveal ${visible ? 'is-visible' : ''} ${className}`} style={{ '--reveal-delay': `${delay}ms` }}>
      {children}
    </div>
  );
}

/** Sobre nosotros: quiénes somos, cómo comprar y cómo pagamos/enviamos. */
export default function AboutUs({ cmsTextos }) {
  // cmsTextos puede llegar vacío mientras carga: nunca debe romper la página
  const t = { ...DEFAULTS, ...(cmsTextos || {}) };
  const pick = (v, d) => (typeof v === 'string' && v.trim() ? v : d);

  const cards = [
    { icon: Target, title: 'Misión', text: pick(t.aboutMission, DEFAULTS.aboutMission) },
    { icon: Eye, title: 'Visión', text: pick(t.aboutVision, DEFAULTS.aboutVision) },
    { icon: Truck, title: 'Envíos', text: pick(t.shippingMethods, DEFAULTS.shippingMethods) },
    { icon: CreditCard, title: 'Pagos', text: pick(t.paymentMethods, DEFAULTS.paymentMethods) },
  ];

  return (
    <section className="relative pt-28 md:pt-32 pb-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        {/* Encabezado */}
        <div className="grid md:grid-cols-[1.2fr_1fr] gap-10 items-center mb-16">
          <div>
            <p className="text-brand font-bold uppercase tracking-[0.3em] text-xs mb-4">Conoce Verzing</p>
            <h1 className="font-display font-black uppercase leading-[0.9] text-5xl sm:text-6xl md:text-7xl">
              Sobre <span className="text-brand">nosotros</span>
            </h1>
            <p className="mt-6 text-lg text-white/70 max-w-xl leading-relaxed">{pick(t.welcomeMessage, DEFAULTS.welcomeMessage)}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={whatsappLink('Hola Verzing! Quiero más información 👟')} target="_blank" rel="noreferrer" className="h-12 px-6 rounded-full bg-brand hover:bg-brand-dark text-white font-bold inline-flex items-center gap-2 transition-colors">
                <MessageCircle size={18} /> Escríbenos
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="h-12 px-6 rounded-full border border-line hover:border-white/40 font-bold inline-flex items-center gap-2 transition-colors">
                Instagram <ArrowRight size={16} />
              </a>
            </div>
          </div>

          {t.designImage ? (
            <div className="relative rounded-[2rem] overflow-hidden ring-1 ring-white/10 aspect-[4/3] bg-surface">
              <img src={t.designImage} alt="Verzing" loading="lazy" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {[['100%', 'Revisado'], ['AAA', 'Calidad'], ['COL', 'Envíos']].map(([n, l]) => (
                <div key={l} className="rounded-3xl bg-surface ring-1 ring-white/5 p-5 text-center">
                  <p className="font-display font-black text-3xl text-brand">{n}</p>
                  <p className="text-xs uppercase tracking-widest text-muted mt-1">{l}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Misión, visión, envíos, pagos */}
        <div className="grid sm:grid-cols-2 gap-4 mb-20">
          {cards.map(({ icon, title, text }, i) => { const Icon = icon; return (
            <Reveal key={title} delay={i * 80}>
              <div className="h-full rounded-3xl bg-surface ring-1 ring-white/5 p-6 sm:p-8 transition-all duration-300 hover:ring-brand/60 hover:-translate-y-1">
                <div className="w-12 h-12 rounded-2xl bg-brand/15 text-brand flex items-center justify-center mb-5">
                  <Icon size={22} />
                </div>
                <h3 className="font-display font-black uppercase text-2xl mb-2">{title}</h3>
                <p className="text-white/70 leading-relaxed">{text}</p>
              </div>
            </Reveal>
          ); })}
        </div>

        {/* Cómo comprar */}
        <h2 className="font-display font-black uppercase text-3xl sm:text-4xl mb-8">
          Cómo <span className="text-brand">comprar</span>
        </h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map(({ icon, title, text }, i) => { const Icon = icon; return (
            <Reveal key={title} delay={i * 90}>
              <li className="h-full rounded-3xl bg-surface ring-1 ring-white/5 p-6 relative overflow-hidden">
                <span className="absolute -right-2 -top-4 font-display font-black text-8xl text-white/5 select-none">{i + 1}</span>
                <Icon size={24} className="text-brand mb-4" />
                <p className="font-bold text-lg">{title}</p>
                <p className="text-sm text-muted mt-1">{text}</p>
              </li>
            </Reveal>
          ); })}
        </ol>
      </div>
    </section>
  );
}
