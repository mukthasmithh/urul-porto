import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7F5] px-6 text-center text-[#0B0B0C]">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Terjadi gangguan saat memuat halaman
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#52524E]">
            Data lokal Anda tetap aman. Silakan muat ulang halaman untuk mencoba kembali.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-[#0B0B0C] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-85"
          >
            Muat Ulang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
