import { Component, type ErrorInfo, type ReactNode } from "react";

interface AppErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: "",
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Erro inesperado ao renderizar a tela.",
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("AppErrorBoundary", {
      scope: this.props.scope ?? "app",
      error,
      errorInfo,
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen bg-slate-100 px-4 py-10">
          <div className="mx-auto max-w-3xl rounded-3xl border border-rose-200 bg-white p-6 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-500">
              Erro de renderização
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-950">
              A tela não conseguiu abrir
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              Escopo: {this.props.scope ?? "app"}
            </p>
            <pre className="mt-4 overflow-x-auto rounded-2xl bg-slate-950 p-4 text-sm text-slate-100">
              {this.state.errorMessage}
            </pre>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
