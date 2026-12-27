import { useEffect, useRef } from 'react';
import {
  hexToRgbaSafe,
  type SiteBackgroundConfig,
} from '../types/siteContentTypes';

// Exact normalized coordinates of the sharp focused eye in the background portrait (1080x1350)
const EYE_ANCHOR = { x: 0.5944, y: 0.5463 };
const MAX_SCROLL_ZOOM = 2.6;
const LERP_FACTOR = 0.095;

interface ScrollZoomBackgroundProps {
  background: SiteBackgroundConfig;
  reducedMotion?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function ScrollZoomBackground({
  background,
}: ScrollZoomBackgroundProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const imgRatioRef = useRef<number>(1080 / 1350);

  // Read real natural dimensions of the active background image
  useEffect(() => {
    if (!background.imageSrc) return;
    let cancelled = false;
    const probe = new Image();
    probe.onload = () => {
      if (cancelled) return;
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
        imgRatioRef.current = probe.naturalWidth / probe.naturalHeight;
      }
    };
    probe.src = background.imageSrc;
    return () => {
      cancelled = true;
    };
  }, [background.imageSrc]);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    let currentP = 0;
    let targetP = 0;
    let rafId: number | null = null;
    let active = true;

    const readScrollProgress = (): number => {
      const scrollTop =
        window.scrollY ||
        window.pageYOffset ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      const docHeight = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      );
      const maxScroll = Math.max(1, docHeight - window.innerHeight);
      return clamp(scrollTop / maxScroll, 0, 1);
    };

    const applyFrame = (p: number) => {
      if (!layerRef.current) return;
      const node = layerRef.current;
      const w = node.clientWidth || window.innerWidth;
      const h = node.clientHeight || window.innerHeight;
      if (!w || !h) return;

      // Ease-out curve so zoom responds right as you begin scrolling down
      const eased = 1 - Math.pow(1 - clamp(p, 0, 1), 1.65);
      const scale = 1 + (MAX_SCROLL_ZOOM - 1) * eased;

      if (background.size === 'cover') {
        const imgRatio = imgRatioRef.current;
        const vpAspect = w / h;
        let renderedW: number;
        let renderedH: number;
        let offsetX: number;
        let offsetY: number;

        if (vpAspect > imgRatio) {
          renderedW = w;
          renderedH = w / imgRatio;
          offsetX = 0;
          offsetY =
            background.position === 'top'
              ? 0
              : background.position === 'bottom'
                ? h - renderedH
                : (h - renderedH) / 2;
        } else {
          renderedH = h;
          renderedW = h * imgRatio;
          offsetX = (w - renderedW) / 2;
          offsetY = 0;
        }

        const eyeX = offsetX + EYE_ANCHOR.x * renderedW;
        const eyeY = offsetY + EYE_ANCHOR.y * renderedH;

        // Smoothly drift the eye straight into viewport center as zoom deepens
        const targetTx = (w * 0.5 - eyeX) * eased;
        const targetTy = (h * 0.5 - eyeY) * eased;

        // Clamp so scaled photo always covers 100% of viewport with zero gaps
        const maxTx = (eyeX - offsetX) * scale - eyeX;
        const minTx = w - eyeX - (offsetX + renderedW - eyeX) * scale;
        const maxTy = (eyeY - offsetY) * scale - eyeY;
        const minTy = h - eyeY - (offsetY + renderedH - eyeY) * scale;

        const tx = clamp(targetTx, minTx, maxTx);
        const ty = clamp(targetTy, minTy, maxTy);

        node.style.transformOrigin = `${eyeX.toFixed(2)}px ${eyeY.toFixed(2)}px`;
        node.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      } else {
        node.style.transformOrigin = `${(EYE_ANCHOR.x * 100).toFixed(2)}% ${(EYE_ANCHOR.y * 100).toFixed(2)}%`;
        node.style.transform = `translate3d(0, 0, 0) scale(${scale.toFixed(4)})`;
      }
    };

    const tick = () => {
      if (!active) return;
      targetP = readScrollProgress();
      const diff = targetP - currentP;
      if (Math.abs(diff) < 0.0004) {
        currentP = targetP;
        applyFrame(currentP);
        rafId = null;
        return;
      }
      currentP += diff * LERP_FACTOR;
      applyFrame(currentP);
      rafId = window.requestAnimationFrame(tick);
    };

    const kick = () => {
      targetP = readScrollProgress();
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    // Snap immediately on mount / resize
    currentP = readScrollProgress();
    targetP = currentP;
    applyFrame(currentP);

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    document.addEventListener('scroll', kick, { passive: true, capture: true });

    return () => {
      active = false;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      document.removeEventListener('scroll', kick, { capture: true });
    };
  }, [background.position, background.size, background.imageSrc]);

  const blurBleedClass = background.blur > 0 ? '-inset-6' : 'inset-0';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        ref={layerRef}
        className={`absolute ${blurBleedClass} will-change-transform`}
        style={{
          backgroundImage: `url("${background.imageSrc.replace(/"/g, '\\"')}")`,
          backgroundSize: background.size,
          backgroundPosition: background.position,
          backgroundRepeat: 'no-repeat',
          opacity: background.opacity / 100,
          filter: background.blur > 0 ? `blur(${background.blur}px)` : undefined,
          transformOrigin: `${EYE_ANCHOR.x * 100}% ${EYE_ANCHOR.y * 100}%`,
          transform: 'translate3d(0, 0, 0) scale(1)',
        }}
      />
      {background.overlayOpacity > 0 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: hexToRgbaSafe(
              background.overlayColor,
              background.overlayOpacity / 100
            ),
          }}
        />
      )}
    </div>
  );
}
