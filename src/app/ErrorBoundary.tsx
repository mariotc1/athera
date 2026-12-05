import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface State {
  error: Error | null;
}

/** Captura errores de render para que un fallo en una pantalla no deje la app en blanco. */
export class ErrorBoundary extends Component<{ children: ReactNode; inline?: boolean }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ATHÉRA] Error de interfaz', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return <ErrorScreen error={this.state.error} inline={this.props.inline} onRetry={() => this.setState({ error: null })} />;
  }
}

export function ErrorScreen({ error, onRetry, inline }: { error: unknown; onRetry?: () => void; inline?: boolean }) {
  const message = error instanceof Error ? error.message : String(error);
  return (
    <div className={inline ? 'px-6 py-16 text-center' : 'flex min-h-dvh flex-col items-center justify-center px-6 text-center'}>
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-danger-soft text-danger">
        <AlertTriangle className="size-6" />
      </div>
      <h1 className="text-title font-bold text-text">Algo no ha ido bien</h1>
      <p className="mx-auto mt-2 max-w-sm text-body text-text-2">
        Tus datos siguen guardados en este dispositivo. Puedes reintentar o recargar la aplicación.
      </p>
      <p className="mx-auto mt-3 max-w-sm rounded-xl bg-surface-2 px-3 py-2 font-mono text-[0.75rem] break-words text-text-3">{message}</p>
      <div className="mt-6 flex justify-center gap-2">
        {onRetry ? (
          <button type="button" className="h-11 rounded-[13px] bg-surface-2 px-4 font-semibold text-text" onClick={onRetry}>
            Reintentar
          </button>
        ) : null}
        <button type="button" className="h-11 rounded-[13px] bg-accent px-4 font-semibold text-accent-text" onClick={() => window.location.reload()}>
          Recargar
        </button>
      </div>
    </div>
  );
}
