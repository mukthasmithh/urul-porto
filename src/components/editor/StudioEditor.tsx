import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  Camera,
  Download,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Layers,
  Mail,
  Monitor,
  Palette,
  PanelLeft,
  PanelRight,
  Play,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Type,
  Undo2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  STORAGE_KEY,
  createInitialEditorState,
  type LayerId,
  type PortfolioEditorState,
  type SectionVisibility,
} from '../../types/editorTypes';
import {
  createHistory,
  pushHistory,
  redoHistory,
  undoHistory,
  validateImportedState,
  type HistoryStack,
} from '../../utils/editorHelpers';
import { LiveEditablePortfolio } from '../LiveEditablePortfolio';
import { ExportModal } from './ExportModal';
import { InspectorPanel } from './InspectorPanel';
import { idbDelete, idbGet, idbSet } from '../../utils/siteStorage';

type ViewportMode = 'desktop' | 'tablet' | 'mobile';
type ZoomMode = 'fit' | 0.75 | 1;

const LAYER_ITEMS: {
  id: LayerId;
  label: string;
  sectionKey?: keyof SectionVisibility;
  icon: typeof Palette;
}[] = [
  { id: 'theme', label: 'Theme & Style', icon: Palette },
  { id: 'lanyard', label: '3D Lanyard', icon: Sparkles },
  { id: 'overlays', label: 'Overlay Layers', icon: ImagePlus },
  { id: 'hero', label: 'Hero Section', sectionKey: 'hero', icon: Type },
  { id: 'about', label: 'About & Profile', sectionKey: 'about', icon: User },
  { id: 'work', label: 'Selected Works', sectionKey: 'work', icon: Briefcase },
  { id: 'photography', label: 'Photography', sectionKey: 'photography', icon: Camera },
  { id: 'videography', label: 'Videography', sectionKey: 'videography', icon: Film },
  { id: 'services', label: 'Services', sectionKey: 'services', icon: Wrench },
  { id: 'experience', label: 'Experience', sectionKey: 'experience', icon: Layers },
  { id: 'process', label: 'Editing Process', sectionKey: 'process', icon: SlidersHorizontal },
  { id: 'values', label: 'Creative Values', sectionKey: 'values', icon: Sparkles },
  { id: 'contact', label: 'Contact & Footer', sectionKey: 'contact', icon: Mail },
];

function loadInitialState(): PortfolioEditorState {
  const fallback = createInitialEditorState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const res = validateImportedState(parsed, fallback);
    return res.ok ? res.state : fallback;
  } catch {
    return fallback;
  }
}

export function StudioEditor() {
  const [history, setHistory] = useState<HistoryStack<PortfolioEditorState>>(() =>
    createHistory(loadInitialState())
  );
  const state = history.present;

  const [selectedLayer, setSelectedLayer] = useState<LayerId>('theme');
  const [viewportMode, setViewportMode] = useState<ViewportMode>('desktop');
  const [zoomMode, setZoomMode] = useState<ZoomMode>('fit');
  const [isPreview, setIsPreview] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('preview') === '1';
    } catch {
      return false;
    }
  });
  const [exportOpen, setExportOpen] = useState(false);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const innerContentRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const [canvasAvailWidth, setCanvasAvailWidth] = useState(960);
  const [innerHeight, setInnerHeight] = useState(0);

  const isHydratedRef = useRef(false);
  const userEditedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  // Hydrate Studio Editor state (including uploaded photos) from IndexedDB
  useEffect(() => {
    let cancelled = false;
    idbGet<unknown>(STORAGE_KEY).then((stored) => {
      if (cancelled) return;
      if (stored && typeof stored === 'object' && !userEditedRef.current) {
        const res = validateImportedState(stored, createInitialEditorState());
        if (res.ok) {
          setHistory(createHistory(res.state));
        }
      }
      isHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist editor state (including large uploaded images) to IndexedDB
  useEffect(() => {
    if (!isHydratedRef.current || !userEditedRef.current) return;
    const timer = window.setTimeout(() => {
      idbSet(STORAGE_KEY, state).catch(() => {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
          showToast('Penyimpanan browser penuh. Gunakan tombol Export JSON.');
        }
      });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [state, showToast]);

  // Measure available canvas area for Fit zoom calculation
  useEffect(() => {
    const el = canvasScrollRef.current;
    if (!el) return;
    let rafId = 0;
    const update = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const nextWidth = Math.max(320, el.clientWidth - 48);
        setCanvasAvailWidth((prev) => (prev === nextWidth ? prev : nextWidth));
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [leftOpen, rightOpen, isPreview]);

  // Measure inner portfolio height so CSS transform scale never leaves empty void
  useEffect(() => {
    const el = innerContentRef.current;
    if (!el) return;
    let rafId = 0;
    const update = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const nextHeight = el.offsetHeight;
        setInnerHeight((prev) => (prev === nextHeight ? prev : nextHeight));
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [viewportMode, isPreview, state.visibility]);

  const updateState = useCallback(
    (updater: (prev: PortfolioEditorState) => PortfolioEditorState) => {
      userEditedRef.current = true;
      setHistory((prev) => {
        const next = updater(prev.present);
        if (next === prev.present) return prev;
        return pushHistory(prev, next);
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    userEditedRef.current = true;
    setHistory((prev) => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    userEditedRef.current = true;
    setHistory((prev) => redoHistory(prev));
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape') {
        if (exportOpen) {
          setExportOpen(false);
        } else if (isPreview) {
          setIsPreview(false);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isEditingText) {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportOpen, isPreview, handleUndo, handleRedo]);

  const handleSelectLayer = useCallback((layer: LayerId) => {
    setSelectedLayer(layer);
    const scroller = canvasScrollRef.current;
    if (!scroller) return;
    const sectionMap: Partial<Record<LayerId, string>> = {
      hero: 'hero',
      lanyard: 'hero',
      about: 'about',
      work: 'work',
      photography: 'photography',
      videography: 'videography',
      services: 'services',
      experience: 'experience',
      process: 'process',
      values: 'values',
      contact: 'contact',
    };
    const targetId = sectionMap[layer];
    if (!targetId) return;
    const el = scroller.querySelector(`#canvas-sec-${targetId}`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const toggleVisibility = (key: keyof SectionVisibility) => {
    updateState((prev) => ({
      ...prev,
      visibility: {
        ...prev.visibility,
        [key]: !prev.visibility[key],
      },
    }));
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = validateImportedState(parsed, createInitialEditorState());
        if (res.ok) {
          userEditedRef.current = true;
          setHistory((prev) => pushHistory(prev, res.state));
          showToast('Konfigurasi JSON berhasil dimuat.');
        } else {
          showToast(res.error);
        }
      } catch {
        showToast('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAll = () => {
    userEditedRef.current = false;
    const fresh = createInitialEditorState();
    setHistory((prev) => pushHistory(prev, fresh));
    void idbDelete(STORAGE_KEY);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast('Workspace dikembalikan ke setelan awal.');
  };

  const handleResetTheme = () => {
    const fresh = createInitialEditorState();
    updateState((prev) => ({
      ...prev,
      theme: fresh.theme,
      lanyard: {
        ...prev.lanyard,
        cardBg: fresh.lanyard.cardBg,
        cardText: fresh.lanyard.cardText,
        backBg: fresh.lanyard.backBg,
      },
    }));
    showToast('Tema & warna dikembalikan ke awal.');
  };

  const frameWidth = viewportMode === 'desktop' ? 1280 : viewportMode === 'tablet' ? 768 : 390;

  const scale = useMemo(() => {
    if (zoomMode === 'fit') {
      return Math.min(1, Number((canvasAvailWidth / frameWidth).toFixed(3)));
    }
    return zoomMode;
  }, [zoomMode, canvasAvailWidth, frameWidth]);

  if (isPreview) {
    return (
      <div className="relative min-h-screen w-full overflow-x-clip">
        <LiveEditablePortfolio state={state} isEditorCanvas={false} viewportMode="desktop" />
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full border border-white/15 bg-[#161616] px-2 py-1.5 text-white shadow-2xl">
          <button
            type="button"
            onClick={() => setIsPreview(false)}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-neutral-200 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
            Back to Editor
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPreview(false);
              setExportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#C7FF45] px-3 py-1 text-xs font-semibold text-[#111111] hover:brightness-95"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0E0E0E] text-neutral-100">
      {/* Top Framer-style Studio Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#161616] px-3">
        {/* Left: Brand & Panel Toggle & Undo/Redo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftOpen((v) => !v)}
            className={`rounded-md p-1.5 transition-colors ${
              leftOpen ? 'bg-white/10 text-white' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
            }`}
            aria-label="Toggle layers sidebar"
            title="Layers"
          >
            <PanelLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2 pr-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#C7FF45] text-[11px] font-extrabold text-[#111111]">
              F
            </span>
            <span className="hidden text-xs font-semibold tracking-tight text-white sm:inline">
              Folio Studio
            </span>
          </div>
          <div className="hidden h-4 w-px bg-white/10 md:block" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.past.length === 0}
              className="rounded-md p-1.5 text-neutral-300 transition-colors hover:bg-white/10 disabled:opacity-30"
              aria-label="Undo"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={history.future.length === 0}
              className="rounded-md p-1.5 text-neutral-300 transition-colors hover:bg-white/10 disabled:opacity-30"
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Breakpoint & Zoom controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-white/10 bg-[#101012] p-0.5">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop 1280px', short: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet 768px', short: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'HP Mobile 390px', short: 'HP' },
              ] as const
            ).map((bp) => {
              const Icon = bp.icon;
              const active = viewportMode === bp.id;
              return (
                <button
                  key={bp.id}
                  type="button"
                  onClick={() => setViewportMode(bp.id)}
                  title={bp.label}
                  aria-label={bp.label}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    active ? 'bg-[#C7FF45] text-[#111111]' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">{bp.short}</span>
                </button>
              );
            })}
          </div>

          <select
            value={String(zoomMode)}
            onChange={(e) => {
              const v = e.target.value;
              setZoomMode(v === 'fit' ? 'fit' : (parseFloat(v) as ZoomMode));
            }}
            aria-label="Canvas Zoom"
            className="hidden rounded-md border border-white/10 bg-[#101012] px-2 py-1 font-mono text-[11px] text-neutral-200 focus:border-blue-500 focus:outline-none sm:block"
          >
            <option value="fit">Fit ({Math.round(scale * 100)}%)</option>
            <option value="0.75">75%</option>
            <option value="1">100%</option>
          </select>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="hidden items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-neutral-200 hover:bg-white/10 lg:inline-flex"
            title="Import JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setIsPreview(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-neutral-200 hover:bg-white/10"
          >
            <Play className="h-3 w-3" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#C7FF45] px-3 py-1.5 text-[11px] font-semibold text-[#111111] hover:brightness-95"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>

          <button
            type="button"
            onClick={() => setRightOpen((v) => !v)}
            className={`rounded-md p-1.5 transition-colors ${
              rightOpen ? 'bg-white/10 text-white' : 'text-neutral-400 hover:bg-white/5 hover:text-white'
            }`}
            aria-label="Toggle inspector sidebar"
            title="Inspector"
          >
            <PanelRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main 3-Pane IDE Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Left Sidebar: Pages & Layers */}
        {leftOpen && (
          <aside className="flex h-full w-[228px] shrink-0 flex-col border-r border-white/10 bg-[#161616]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300">
                Pages &amp; Layers
              </span>
              <span className="font-mono text-[10px] text-neutral-500">
                {LAYER_ITEMS.length}
              </span>
            </div>

            <nav className="flex-1 space-y-0.5 overflow-y-auto p-2" aria-label="Editor layers">
              {LAYER_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = selectedLayer === item.id;
                const isVisible = item.sectionKey ? state.visibility[item.sectionKey] : true;

                return (
                  <div
                    key={item.id}
                    className={`group flex items-center justify-between rounded-md transition-colors ${
                      active
                        ? 'bg-blue-500/20 text-white'
                        : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectLayer(item.id)}
                      className={`flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-[12px] ${
                        !isVisible ? 'opacity-45' : ''
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-blue-400' : 'text-neutral-400'
                        }`}
                      />
                      <span className="truncate font-medium">{item.label}</span>
                      {item.id === 'overlays' && state.overlays.length > 0 && (
                        <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-neutral-300">
                          {state.overlays.length}
                        </span>
                      )}
                    </button>

                    {item.sectionKey && (
                      <button
                        type="button"
                        onClick={() => toggleVisibility(item.sectionKey!)}
                        className="mr-1 rounded p-1 text-neutral-500 hover:bg-white/10 hover:text-white"
                        aria-label={
                          isVisible ? `Sembunyikan ${item.label}` : `Tampilkan ${item.label}`
                        }
                        title={isVisible ? 'Hide section' : 'Show section'}
                      >
                        {isVisible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-neutral-600" />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="border-t border-white/10 p-3">
              <button
                type="button"
                onClick={handleResetAll}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-neutral-300 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Workspace
              </button>
            </div>
          </aside>
        )}

        {/* Center Dot-Grid Live Canvas */}
        <main
          ref={canvasScrollRef}
          className="relative flex-1 overflow-auto bg-[#0E0E0E] p-6"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="mx-auto flex flex-col items-center">
            <div className="mb-2 flex w-full items-center justify-between px-1 font-mono text-[10px] text-neutral-500" style={{ maxWidth: frameWidth * scale }}>
              <span className="uppercase">{viewportMode} — {frameWidth}px</span>
              <span>{Math.round(scale * 100)}%</span>
            </div>

            <div
              className="origin-top overflow-hidden rounded-lg border border-white/15 bg-white shadow-[0_24px_80px_rgba(0,0,0,0.6)] transition-[width] duration-200"
              style={{
                width: frameWidth * scale,
                height: scale < 1 && innerHeight > 0 ? innerHeight * scale : undefined,
              }}
            >
              <div
                ref={innerContentRef}
                className="origin-top-left"
                style={{
                  width: frameWidth,
                  transform: scale < 1 ? `scale(${scale})` : undefined,
                }}
              >
                <LiveEditablePortfolio
                  state={state}
                  isEditorCanvas
                  selectedLayer={selectedLayer}
                  onSelectLayer={setSelectedLayer}
                  onUpdateState={updateState}
                  viewportMode={viewportMode}
                />
              </div>
            </div>
          </div>
        </main>

        {/* Right Sidebar: Inspector Panel */}
        {rightOpen && (
          <InspectorPanel
            state={state}
            selectedLayer={selectedLayer}
            onChange={updateState}
            onResetTheme={handleResetTheme}
            viewportMode={viewportMode}
            onChangeViewportMode={setViewportMode}
          />
        )}
      </div>

      {/* Export Modal */}
      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        state={state}
      />

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#1B1B1E] px-4 py-2 text-xs font-medium text-neutral-100 shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
