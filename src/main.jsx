import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css' // Importante: Esto carga los estilos definidos en el Canvas

// Minimal error overlay so runtime errors are visible on the page
function showErrorOverlay(title, details) {
  try {
    let el = document.getElementById('error-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'error-overlay';
      el.style.position = 'fixed';
      el.style.inset = '0';
      el.style.padding = '24px';
      el.style.background = 'rgba(0,0,0,0.85)';
      el.style.color = '#fff';
      el.style.zIndex = '99999';
      el.style.overflow = 'auto';
      el.style.fontFamily = 'system-ui,Segoe UI,Roboto,Arial,monospace';
      el.style.whiteSpace = 'pre-wrap';
      document.body.appendChild(el);
    }
    el.innerHTML = `<h2 style="margin:0 0 8px 0;color:#ff9f1c">${title}</h2><pre style="margin:0;font-size:13px;line-height:1.4;">${(details||'').toString()}</pre>`;
  } catch (e) {
    // fallback to console
    // eslint-disable-next-line no-console
    console.error('Error overlay failed', e);
  }
}

// La pantalla de errores técnicos es solo para desarrollo: al cliente no se le tapa la tienda
if (import.meta.env.DEV) {
  window.addEventListener('error', (e) => {
    showErrorOverlay('Runtime Error', (e.error && (e.error.stack || e.error.message)) || e.message || String(e));
  });
  window.addEventListener('unhandledrejection', (e) => {
    const reason = e.reason || e;
    showErrorOverlay('Unhandled Rejection', (reason && (reason.stack || reason.message)) || String(reason));
  });
}

// Import the app after overlay is ready so we can capture module errors
import('./App.jsx').then(({ default: App }) => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}).catch(err => {
  document.getElementById('boot')?.remove();
  if (import.meta.env.DEV) showErrorOverlay('Failed to load app', err && (err.stack || err.message) || String(err));
  else document.getElementById('root').innerHTML = '<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;background:#0A0A0A;color:#fff;font-family:system-ui,sans-serif"><div><p style="font-weight:800;font-size:20px;margin:0 0 8px">No pudimos cargar la tienda</p><p style="color:#9A9A9A;margin:0 0 16px">Revisa tu conexión e inténtalo de nuevo.</p><button onclick="location.reload()" style="background:#E46824;color:#fff;border:0;border-radius:999px;padding:12px 22px;font-weight:700">Recargar</button></div></div>';
  // eslint-disable-next-line no-console
  console.error('Failed to import App:', err);
});