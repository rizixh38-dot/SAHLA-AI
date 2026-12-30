import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('SAHLA AI ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#090910] text-slate-100 p-6">
          <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#12121e] p-6 text-center">
            <h2 className="font-display text-xl font-semibold text-white">Something went wrong</h2>
            <p className="mt-2 text-sm text-slate-400">
              SAHLA AI encountered an unexpected display error. Reload to continue safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 sahla-gradient-bg rounded-xl px-5 py-2.5 text-sm font-medium text-white cursor-pointer hover:opacity-95 transition-opacity"
            >
              Reload app
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
