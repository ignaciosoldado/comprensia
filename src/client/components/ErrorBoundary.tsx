import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Error inesperado en la aplicación.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="max-w-2xl mx-auto my-12 p-6 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] space-y-4"
        >
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Se produjo un problema al cargar esta vista
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Puedes recargar la página o volver al modo público mientras revisamos la conexión.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-lg bg-[var(--interactive)] text-white text-sm font-semibold cursor-pointer"
          >
            Recargar aplicación
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
