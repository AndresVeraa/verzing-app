import React from 'react';

/**
 * Sneaker de perfil (diseño propio de Verzing: una V naranja al costado).
 * La punta mira a la derecha. `tone` = 'light' (blanco) o 'dark' (negro).
 */
export function Sneaker({ tone = 'light', className = '', style }) {
  const upper = tone === 'light' ? '#F4F2EE' : '#1C1C1C';
  const shade = tone === 'light' ? '#D9D5CE' : '#0E0E0E';
  const line = tone === 'light' ? '#2A2A2A' : '#E8E6E2';
  return (
    <svg viewBox="0 0 120 60" className={className} style={style} aria-hidden="true">
      {/* Suela */}
      <path d="M3 43 C3 50 8 54 16 54 L105 54 C113 54 118 50 117 43 Z" fill="#FFFFFF" />
      <rect x="6" y="50.5" width="108" height="3.5" rx="1.75" fill="#E46824" />
      <path d="M3 43 L117 43" stroke={line} strokeOpacity="0.25" strokeWidth="1" />
      {/* Capellada */}
      <path
        d="M5 43 L5 26 C5 19 10 16 16 17 C22 18 28 23 34 24 C38 17 42 11 48 10 C53 9 56 12 57 16 C67 21 81 27 96 31 C108 34 117 37 117 43 Z"
        fill={upper}
      />
      {/* Puntera y talón con sombra */}
      <path d="M96 31 C108 34 117 37 117 43 L92 43 C94 38 95 35 96 31 Z" fill={shade} />
      <path d="M5 43 L5 26 C5 21 8 18 12 17.5 L14 43 Z" fill={shade} />
      {/* Cordones */}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${50 + i * 5} ${15 + i * 3} l6 3`} stroke={line} strokeWidth="2" strokeLinecap="round" />
      ))}
      {/* La V de Verzing */}
      <path d="M26 27 L42 41 L74 22 L66 22 L42 35 L33 27 Z" fill="#E46824" />
      {/* Costuras */}
      <path d="M8 38 C30 39 60 39 112 40" stroke={line} strokeOpacity="0.25" strokeWidth="0.8" strokeDasharray="2 2" fill="none" />
    </svg>
  );
}

/**
 * Par de sneakers "corriendo": los dos pies se alternan como en una zancada,
 * con líneas de velocidad y polvo. El movimiento horizontal lo pone quien lo usa.
 */
export function RunningSneakers({ className = '', size = 150 }) {
  return (
    <div className={`runner ${className}`} style={{ '--runner-w': `${size}px` }} aria-hidden="true">
      <span className="runner__lines">
        <i /><i /><i />
      </span>
      <Sneaker tone="dark" className="runner__shoe runner__shoe--back" />
      <Sneaker tone="light" className="runner__shoe runner__shoe--front" />
      <span className="runner__dust" />
    </div>
  );
}

/** Indicador de carga con un sneaker corriendo en su sitio. */
export function SneakerLoader({ label = 'Cargando modelos…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-muted" role="status">
      <RunningSneakers size={110} className="runner--inplace" />
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}
