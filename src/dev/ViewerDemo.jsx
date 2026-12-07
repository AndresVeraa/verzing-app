// Página de prueba del visor 3D/360 (sólo desarrollo: http://localhost:5173/viewer-demo.html)
/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import ReactDOM from 'react-dom/client';
import '../index.css';
import ShoeViewer360 from '../ShoeViewer360';
import lacoste1 from '../assets/lacoste1.jpeg';
import lacoste2 from '../assets/lacoste2.jpeg';
import lacoste3 from '../assets/lacoste3.jpeg';
import travis1 from '../assets/RETRO 1 X TRAVIS1.jpeg';

const PAIRS = [
  { title: 'Modo 3D con 3 fotos', images: [lacoste1, lacoste2, lacoste3] },
  { title: 'Modo 3D con 1 foto', images: [travis1] },
];

function Demo() {
  return (
    <main className="min-h-screen bg-[#FDFCFB] px-4 py-8">
      <h1 className="text-3xl font-black uppercase tracking-tighter text-center mb-8">Visor 3D · Demo</h1>
      <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-10">
        {PAIRS.map((p) => (
          <section key={p.title}>
            <h2 className="text-xs font-black uppercase tracking-widest text-neutral-500 mb-3">{p.title}</h2>
            <ShoeViewer360 images={p.images} alt={p.title} />
          </section>
        ))}
      </div>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Demo />);
