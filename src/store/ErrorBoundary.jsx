import React from 'react';

/** Si una sección falla, muestra un aviso amable en vez de dejar la página en blanco. */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Sección con error:', error, info?.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-6 pt-28 text-center">
        <div>
          <p className="font-display font-black uppercase text-3xl">Algo salió mal</p>
          <p className="text-muted mt-2">Esta sección no cargó bien. Intenta de nuevo.</p>
          <div className="mt-6 flex gap-3 justify-center">
            <button onClick={() => window.location.reload()} className="h-12 px-6 rounded-full bg-brand text-white font-bold">Recargar</button>
            {this.props.onHome && (
              <button onClick={this.props.onHome} className="h-12 px-6 rounded-full border border-line font-bold">Ir a la tienda</button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
