import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Erro inesperado ao renderizar a Ella Ribeiro:', error, info.componentStack);
  }

  private handleReload = () => window.location.reload();

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-[#0d0f12] text-slate-100 flex items-center justify-center p-6">
          <section className="max-w-md w-full rounded-2xl border border-white/10 bg-white/5 p-6 text-center shadow-2xl">
            <h1 className="text-xl font-semibold mb-2">A Ella encontrou um problema</h1>
            <p className="text-sm text-slate-400 mb-5">
              A interface não conseguiu carregar corretamente. Recarregue a página para tentar novamente.
            </p>
            <button onClick={this.handleReload} className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-medium text-white">
              Recarregar aplicação
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
