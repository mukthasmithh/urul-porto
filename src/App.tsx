import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LanyardDesignerPortfolio } from './components/LanyardDesignerPortfolio';
import { StudioEditor } from './components/editor/StudioEditor';

export default function App() {
  const isAdminMode = (() => {
    try {
      return new URLSearchParams(window.location.search).get('admin') === '1';
    } catch {
      return false;
    }
  })();

  const [mode, setMode] = useState<'portfolio' | 'studio'>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('admin') === '1' && params.get('studio') === '1'
        ? 'studio'
        : 'portfolio';
    } catch {
      return 'portfolio';
    }
  });

  if (mode === 'studio' && isAdminMode) {
    return (
      <ErrorBoundary>
        <div className="relative h-screen w-screen overflow-hidden">
          <StudioEditor />
          <button
            type="button"
            onClick={() => setMode('portfolio')}
            className="fixed bottom-4 left-4 z-[60] inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#111113] px-3.5 py-2 text-xs font-semibold text-white shadow-xl transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Portfolio
          </button>
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <LanyardDesignerPortfolio
        isAdminMode={isAdminMode}
        onOpenStudioEditor={isAdminMode ? () => setMode('studio') : undefined}
      />
    </ErrorBoundary>
  );
}
