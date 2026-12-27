import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileImage, FileJson, Globe, X } from 'lucide-react';
import type { PortfolioEditorState } from '../../types/editorTypes';
import {
  buildImageFilterCss,
  generateCssTokens,
  generateStandaloneHtml,
  generateTsDataModule,
  getContrastInk,
  inlineAssetsForHtmlExport,
  triggerFileDownload,
} from '../../utils/editorHelpers';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  state: PortfolioEditorState;
}

type ExportTab = 'html' | 'css' | 'json' | 'ts' | 'png';

const TABS: { id: ExportTab; label: string; ext: string; icon: typeof Globe }[] = [
  { id: 'html', label: 'HTML Web', ext: '.html', icon: Globe },
  { id: 'css', label: 'CSS Tokens', ext: '.css', icon: FileCode2 },
  { id: 'json', label: 'JSON Config', ext: '.json', icon: FileJson },
  { id: 'ts', label: 'TypeScript', ext: '.ts', icon: FileCode2 },
  { id: 'png', label: 'PNG Card', ext: '.png', icon: FileImage },
];

export function ExportModal({ open, onClose, state }: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('html');
  const [htmlView, setHtmlView] = useState<'preview' | 'code'>('preview');
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [embeddedHtml, setEmbeddedHtml] = useState<string>('');

  useEffect(() => {
    if (!open || tab !== 'html') return;
    let active = true;
    inlineAssetsForHtmlExport(state)
      .then((nextState) => {
        if (active) setEmbeddedHtml(generateStandaloneHtml(nextState));
      })
      .catch(() => {
        if (active) setEmbeddedHtml(generateStandaloneHtml(state));
      });
    return () => {
      active = false;
    };
  }, [open, tab, state]);

  const codeContent = useMemo(() => {
    if (tab === 'html') return generateStandaloneHtml(state);
    if (tab === 'css') return generateCssTokens(state);
    if (tab === 'ts') return generateTsDataModule(state);
    if (tab === 'json') return JSON.stringify(state, null, 2);
    return '';
  }, [tab, state]);

  const safeSlug = useMemo(
    () =>
      state.profile.fullName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'portfolio',
    [state.profile.fullName]
  );

  // Draw live PNG editorial card snapshot when PNG tab is active
  useEffect(() => {
    if (!open || tab !== 'png') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    const drawCard = (
      img?: HTMLImageElement,
      bgImg?: HTMLImageElement,
      cardBgImg?: HTMLImageElement
    ) => {
      const { theme, lanyard, profile, hero } = state;
      const strapAccent = lanyard.strapAccentColor || theme.accent;
      const strapAccentInk = getContrastInk(strapAccent);
      const displayName = lanyard.cardName?.trim() || profile.fullName;
      const displayRole = lanyard.cardRole?.trim() || profile.role;

      // 1. Solid outer backdrop
      ctx.fillStyle = theme.background;
      ctx.fillRect(0, 0, W, H);

      // 2. Color gradient backdrop
      if (theme.colorGradient.enabled) {
        const g = theme.colorGradient;
        const alpha = Math.max(0, Math.min(1, g.opacity / 100));
        const grad =
          g.type === 'radial'
            ? ctx.createRadialGradient(
                W * 0.5,
                H * 0.35,
                20,
                W * 0.5,
                H * 0.35,
                Math.max(W, H) * 0.8
              )
            : (() => {
                const rad = ((g.angle - 90) * Math.PI) / 180;
                const cx = W / 2;
                const cy = H / 2;
                const len = Math.max(W, H) * 0.72;
                return ctx.createLinearGradient(
                  cx - Math.cos(rad) * len,
                  cy - Math.sin(rad) * len,
                  cx + Math.cos(rad) * len,
                  cy + Math.sin(rad) * len
                );
              })();
        ctx.save();
        ctx.globalAlpha = alpha;
        grad.addColorStop(0, g.colorStart);
        if (g.useMidColor) grad.addColorStop(0.5, g.colorMid);
        grad.addColorStop(1, g.colorEnd);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 3. Background image layer
      if (theme.backgroundImage.enabled && bgImg) {
        const bi = theme.backgroundImage;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, bi.opacity / 100));
        if (bi.blur > 0) ctx.filter = `blur(${bi.blur}px)`;
        const s =
          bi.size === 'contain'
            ? Math.min(W / bgImg.width, H / bgImg.height)
            : Math.max(W / bgImg.width, H / bgImg.height);
        const dw = bgImg.width * s;
        const dh = bgImg.height * s;
        const dx = (W - dw) / 2;
        const dy =
          bi.position === 'top'
            ? 0
            : bi.position === 'bottom'
              ? H - dh
              : (H - dh) / 2;
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        ctx.restore();
      }

      // 4. Transparent gradient overlay
      if (theme.transparentGradient.enabled) {
        const t = theme.transparentGradient;
        const grad =
          t.type === 'radial'
            ? ctx.createRadialGradient(
                W / 2,
                H / 2,
                40,
                W / 2,
                H / 2,
                Math.max(W, H) * 0.72
              )
            : (() => {
                const rad = ((t.angle - 90) * Math.PI) / 180;
                const cx = W / 2;
                const cy = H / 2;
                const len = Math.max(W, H) * 0.72;
                return ctx.createLinearGradient(
                  cx - Math.cos(rad) * len,
                  cy - Math.sin(rad) * len,
                  cx + Math.cos(rad) * len,
                  cy + Math.sin(rad) * len
                );
              })();
        const clean = t.color.replace('#', '');
        const rgb = /^[0-9a-fA-F]{6}$/.test(clean)
          ? `${parseInt(clean.slice(0, 2), 16)}, ${parseInt(clean.slice(2, 4), 16)}, ${parseInt(clean.slice(4, 6), 16)}`
          : '17, 17, 17';
        const stop = Math.max(0.1, Math.min(1, t.midStop / 100));
        grad.addColorStop(0, `rgba(${rgb}, ${t.startOpacity / 100})`);
        grad.addColorStop(stop, `rgba(${rgb}, ${t.endOpacity / 100})`);
        grad.addColorStop(1, `rgba(${rgb}, ${t.endOpacity / 100})`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      // Subtle top strap
      ctx.fillStyle = lanyard.strapBgColor || '#161618';
      ctx.fillRect(W / 2 - 42, 0, 84, 118);
      ctx.fillStyle = strapAccent;
      ctx.beginPath();
      ctx.roundRect(W / 2 - 58, 102, 116, 26, 8);
      ctx.fill();

      // Main pass card
      const cardX = 110;
      const cardY = 128;
      const cardW = W - 220;
      const cardH = H - 220;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.16)';
      ctx.shadowBlur = 60;
      ctx.shadowOffsetY = 28;
      ctx.fillStyle = lanyard.cardBg;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 36);
      ctx.fill();
      ctx.restore();

      // Optional background photo inside the ID card
      if (cardBgImg) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardW, cardH, 36);
        ctx.clip();
        ctx.globalAlpha = Math.max(0, Math.min(1, (lanyard.cardBgOpacity ?? 45) / 100));
        if ((lanyard.cardBgBlur ?? 0) > 0) ctx.filter = `blur(${lanyard.cardBgBlur}px)`;
        const s = Math.max(cardW / cardBgImg.width, cardH / cardBgImg.height);
        const dw = cardBgImg.width * s;
        const dh = cardBgImg.height * s;
        ctx.drawImage(cardBgImg, cardX + (cardW - dw) / 2, cardY + (cardH - dh) / 2, dw, dh);
        ctx.restore();
      }

      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 36);
      ctx.stroke();

      // Top metadata row
      ctx.fillStyle = lanyard.cardText;
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(lanyard.badgeLabel.toUpperCase(), cardX + 52, cardY + 72);
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.muted;
      ctx.fillText(lanyard.badgeYear, cardX + cardW - 52, cardY + 72);
      ctx.textAlign = 'left';

      // Portrait frame
      const imgX = cardX + 52;
      const imgY = cardY + 106;
      const imgW = cardW - 104;
      const imgH = 650;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(imgX, imgY, imgW, imgH, 24);
      ctx.clip();

      if (img) {
        const filterStr = buildImageFilterCss(theme.globalImageEffects);
        if (filterStr !== 'none') ctx.filter = filterStr;
        const scale = Math.max(imgW / img.width, imgH / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) * 0.2, dw, dh);
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = theme.surface;
        ctx.fillRect(imgX, imgY, imgW, imgH);
      }
      ctx.restore();

      // Accent pill strip
      ctx.fillStyle = strapAccent;
      ctx.beginPath();
      ctx.roundRect(imgX, imgY + imgH + 28, imgW, 52, 12);
      ctx.fill();
      ctx.fillStyle = strapAccentInk;
      ctx.font = '700 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        (lanyard.cardTagline?.trim() || hero.tagline).toUpperCase(),
        W / 2,
        imgY + imgH + 62
      );
      ctx.textAlign = 'left';

      // Creator Name & Role
      ctx.fillStyle = lanyard.cardText;
      ctx.font = '800 58px "Bricolage Grotesque", sans-serif';
      ctx.fillText(displayName, imgX, imgY + imgH + 150);

      ctx.fillStyle = theme.muted;
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(displayRole, imgX, imgY + imgH + 196);
      if (lanyard.cardCustomLine1) {
        ctx.fillStyle = strapAccent;
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillText(lanyard.cardCustomLine1.toUpperCase(), imgX, imgY + imgH + 232);
      }

      // Footer line
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(imgX, cardY + cardH - 86);
      ctx.lineTo(imgX + imgW, cardY + cardH - 86);
      ctx.stroke();

      ctx.fillStyle = lanyard.cardText;
      ctx.font = '500 20px "JetBrains Mono", monospace';
      ctx.fillText(profile.email, imgX, cardY + cardH - 42);
      ctx.textAlign = 'right';
      ctx.fillText(profile.location, imgX + imgW, cardY + cardH - 42);
      ctx.textAlign = 'left';
    };

    let loadedPortrait: HTMLImageElement | undefined;
    let loadedBg: HTMLImageElement | undefined;
    let loadedCardBg: HTMLImageElement | undefined;

    drawCard();
    const img = new Image();
    img.onload = () => {
      loadedPortrait = img;
      drawCard(loadedPortrait, loadedBg, loadedCardBg);
    };
    img.src = state.profile.portrait;

    if (state.theme.backgroundImage.enabled && state.theme.backgroundImage.src) {
      const bg = new Image();
      bg.onload = () => {
        loadedBg = bg;
        drawCard(loadedPortrait, loadedBg, loadedCardBg);
      };
      bg.src = state.theme.backgroundImage.src;
    }

    if (state.lanyard.cardBgImage) {
      const cbg = new Image();
      cbg.onload = () => {
        loadedCardBg = cbg;
        drawCard(loadedPortrait, loadedBg, loadedCardBg);
      };
      cbg.src = state.lanyard.cardBgImage;
    }
  }, [open, tab, state]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleDownload = async () => {
    if (tab === 'html') {
      setDownloading(true);
      try {
        const embeddedState = await inlineAssetsForHtmlExport(state);
        const fullHtml = generateStandaloneHtml(embeddedState);
        triggerFileDownload(fullHtml, `${safeSlug}-portfolio.html`, 'text/html;charset=utf-8');
      } finally {
        setDownloading(false);
      }
    } else if (tab === 'css') {
      triggerFileDownload(codeContent, `${safeSlug}-theme.css`, 'text/css;charset=utf-8');
    } else if (tab === 'json') {
      triggerFileDownload(codeContent, `${safeSlug}-config.json`, 'application/json;charset=utf-8');
    } else if (tab === 'ts') {
      triggerFileDownload(codeContent, `${safeSlug}-data.ts`, 'text/typescript;charset=utf-8');
    } else if (tab === 'png' && canvasRef.current) {
      canvasRef.current.toBlob((blob) => {
        if (blob) triggerFileDownload(blob, `${safeSlug}-pass-card.png`, 'image/png');
      }, 'image/png');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Website & Files"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/15 bg-[#161616] text-neutral-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Export Website &amp; Files</h2>
            <p className="text-xs text-neutral-400">
              Ekspor hasil edit ke web HTML mandiri, token CSS, konfigurasi JSON, kode TypeScript, atau kartu PNG.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-neutral-400 hover:bg-white/10 hover:text-white"
            aria-label="Tutup modal export"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Format Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/10 bg-[#121214] px-5 py-2.5">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#C7FF45] bg-[#C7FF45] text-[#111111]'
                    : 'border-white/10 bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
                <span className={`font-mono text-[10px] ${active ? 'opacity-75' : 'text-neutral-500'}`}>
                  {item.ext}
                </span>
              </button>
            );
          })}
        </div>

        {/* Preview Body */}
        <div className="flex-1 overflow-auto bg-[#0E0E10] p-5">
          {tab === 'html' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="inline-flex rounded-md border border-white/10 bg-[#141416] p-0.5">
                  <button
                    type="button"
                    onClick={() => setHtmlView('preview')}
                    className={`rounded px-3 py-1 text-[11px] font-medium transition-colors ${
                      htmlView === 'preview'
                        ? 'bg-white/15 text-white'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Live Preview (Lanyard)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHtmlView('code')}
                    className={`rounded px-3 py-1 text-[11px] font-medium transition-colors ${
                      htmlView === 'code'
                        ? 'bg-white/15 text-white'
                        : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    Source HTML
                  </button>
                </div>
                <span className="font-mono text-[10px] text-neutral-400">
                  Interactive strap, clasp &amp; flip physics included
                </span>
              </div>

              {htmlView === 'preview' ? (
                <iframe
                  title="Preview Export HTML"
                  srcDoc={embeddedHtml || codeContent}
                  sandbox="allow-scripts"
                  className="h-[52vh] w-full rounded-lg border border-white/15 bg-white"
                />
              ) : (
                <pre className="max-h-[52vh] overflow-auto rounded-lg border border-white/10 bg-[#141416] p-4 font-mono text-[11px] leading-relaxed text-neutral-300">
                  <code>{codeContent}</code>
                </pre>
              )}
            </div>
          ) : tab === 'png' ? (
            <div className="flex flex-col items-center gap-3">
              <canvas
                ref={canvasRef}
                className="max-h-[54vh] w-auto rounded-lg border border-white/15 shadow-2xl"
              />
              <p className="font-mono text-[11px] text-neutral-400">
                1080 × 1350 px · Siap dibagikan atau dicetak
              </p>
            </div>
          ) : (
            <pre className="max-h-[54vh] overflow-auto rounded-lg border border-white/10 bg-[#141416] p-4 font-mono text-[11px] leading-relaxed text-neutral-300">
              <code>{codeContent}</code>
            </pre>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#161616] px-5 py-3.5">
          <span className="font-mono text-[11px] text-neutral-500">
            {tab === 'html' && 'Standalone HTML with interactive lanyard & embedded images'}
            {tab === 'css' && 'CSS custom properties & typography tokens'}
            {tab === 'json' && 'Full project state (can be re-imported later)'}
            {tab === 'ts' && 'TypeScript data module for React/Vite'}
            {tab === 'png' && 'Rendered studio pass snapshot with active filters'}
          </span>
          <div className="flex items-center gap-2">
            {tab !== 'png' && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/10"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#C7FF45]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Copy Code'}
              </button>
            )}
            <button
              type="button"
              disabled={downloading}
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#C7FF45] px-4 py-2 text-xs font-semibold text-[#111111] hover:brightness-95 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading
                ? 'Menyiapkan...'
                : `Download ${TABS.find((t) => t.id === tab)?.ext}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
