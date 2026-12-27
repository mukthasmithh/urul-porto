import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Minus,
  MoveHorizontal,
  Pause,
  Play,
  Plus,
  X,
} from 'lucide-react';
import {
  EDITING_STAGES,
  PROJECT_CATEGORIES,
  type PhotoItem,
  type ProjectItem,
  type VideoItem,
} from '../data/portfolioData';
import {
  DEFAULT_RESPONSIVE_LAYOUT,
  DEFAULT_SECTION_DEVICE_OVERRIDE,
  DEFAULT_SECTION_STYLE,
  type DeviceKey,
  type LayerId,
  type OverlayLayer,
  type PortfolioEditorState,
  type SectionDeviceOverride,
  type SectionKey,
  type SectionStyleConfig,
} from '../types/editorTypes';
import {
  buildColorGradientCss,
  buildColorGradientCssAtAngle,
  buildImageFilterCss,
  buildSectionBackgroundCss,
  buildSectionBackgroundCssAtAngle,
  buildTransparentGradientCss,
  getActiveDevice,
  getButtonRadiusPx,
  getContrastInk,
  getRadiusPx,
  hasCustomBackdrop,
  hexToRgba,
  interpolateScrollAngle,
  resolveOverlayForDevice,
} from '../utils/editorHelpers';
import {
  clampSlider,
  filterByCategory,
  validateContactForm,
  wrapIndex,
} from '../utils/portfolioHelpers';
import { Lanyard3D } from './Lanyard3D';
import { SafeImage } from './SafeImage';

interface EditableTextProps {
  value: string;
  onCommit?: (next: string) => void;
  editable: boolean;
  multiline?: boolean;
  className?: string;
  style?: React.CSSProperties;
  title?: string;
}

function EditableText({
  value,
  onCommit,
  editable,
  multiline = false,
  className = '',
  style,
  title = 'Klik untuk mengedit teks langsung',
}: EditableTextProps) {
  if (!editable || !onCommit) {
    return (
      <span className={className} style={style}>
        {value}
      </span>
    );
  }
  return (
    <span
      contentEditable
      suppressContentEditableWarning
      title={title}
      style={style}
      className={`${className} cursor-text rounded-[2px] outline-offset-2 transition-[outline] hover:outline hover:outline-1 hover:outline-dashed hover:outline-[#3B82F6]/75 focus:outline focus:outline-2 focus:outline-[#3B82F6]`}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          (e.currentTarget as HTMLElement).blur();
        }
        if (e.key === 'Escape') {
          e.currentTarget.textContent = value;
          (e.currentTarget as HTMLElement).blur();
        }
      }}
      onBlur={(e) => {
        const next = (e.currentTarget.textContent ?? '').replace(/\s+/g, multiline ? ' ' : ' ').trim();
        if (next !== value) {
          onCommit(next || value);
        }
      }}
    >
      {value}
    </span>
  );
}

interface LiveEditablePortfolioProps {
  state: PortfolioEditorState;
  isEditorCanvas?: boolean;
  selectedLayer?: LayerId | null;
  onSelectLayer?: (layer: LayerId) => void;
  onUpdateState?: (updater: (prev: PortfolioEditorState) => PortfolioEditorState) => void;
  viewportMode?: 'desktop' | 'tablet' | 'mobile';
}

export function LiveEditablePortfolio({
  state,
  isEditorCanvas = false,
  selectedLayer = null,
  onSelectLayer,
  onUpdateState,
  viewportMode = 'desktop',
}: LiveEditablePortfolioProps) {
  const { profile, hero, theme, lanyard, visibility, contact } = state;
  const isCompact = viewportMode === 'mobile';
  const isTablet = viewportMode === 'tablet';
  const activeDevice: DeviceKey = getActiveDevice(viewportMode);
  const resp = theme.responsive?.[activeDevice] || DEFAULT_RESPONSIVE_LAYOUT[activeDevice];
  const rootRef = useRef<HTMLDivElement>(null);
  const dragOverlayRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const [draggingOverlayId, setDraggingOverlayId] = useState<string | null>(null);
  const inlineEditable = Boolean(isEditorCanvas && onUpdateState);

  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoPct, setVideoPct] = useState(0);
  const [openServiceIdx, setOpenServiceIdx] = useState(0);
  const [sliderPct, setSliderPct] = useState(50);
  const [activeStageIdx, setActiveStageIdx] = useState(4);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [formState, setFormState] = useState({ name: '', email: '', message: '' });
  const [formErrors, setFormErrors] = useState<
    Partial<Record<'name' | 'email' | 'message', string>>
  >({});
  const [formSent, setFormSent] = useState(false);

  const globalFilter = useMemo(
    () => buildImageFilterCss(theme.globalImageEffects),
    [theme.globalImageEffects]
  );

  const accentInk = useMemo(() => getContrastInk(theme.accent), [theme.accent]);
  const cardRadius = useMemo(() => getRadiusPx(theme.borderRadius), [theme.borderRadius]);
  const btnRadius = useMemo(() => getButtonRadiusPx(theme.borderRadius), [theme.borderRadius]);

  const colorGradientCss = useMemo(() => buildColorGradientCss(theme), [theme]);
  const transparentGradientCss = useMemo(
    () => buildTransparentGradientCss(theme),
    [theme]
  );
  const customBackdrop = hasCustomBackdrop(theme);
  const sectionAlpha = Math.max(0, Math.min(1, theme.backgroundImage.sectionOpacity / 100));
  // Zero milky white haze: when custom backdrop is active and sectionOpacity is 0, sections are 100% transparent!
  const effectiveHeroBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.background, sectionAlpha)
      : 'transparent'
    : theme.background;
  const effectiveBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.background, sectionAlpha)
      : 'transparent'
    : theme.background;
  const effectiveSurface = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.surface, sectionAlpha)
      : 'transparent'
    : theme.surface;
  const effectiveNavBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.background, Math.min(1, sectionAlpha + 0.12))
      : hexToRgba(getContrastInk(theme.ink) === '#F5F5F2' ? '#FFFFFF' : '#0B0B0D', 0.88)
    : theme.background;

  const getSecStyle = (key: SectionKey): SectionStyleConfig => {
    const raw = state.sectionStyles?.[key];
    return {
      ...DEFAULT_SECTION_STYLE,
      ...(raw || {}),
      desktop: {
        ...DEFAULT_SECTION_DEVICE_OVERRIDE,
        ...(raw?.desktop || {}),
      },
      mobile: {
        ...DEFAULT_SECTION_DEVICE_OVERRIDE,
        ...(raw?.mobile || {}),
      },
    };
  };

  const getSecDevice = (key: SectionKey): SectionDeviceOverride =>
    getSecStyle(key)[activeDevice];

  const getSecLayoutStyle = (key: SectionKey): React.CSSProperties => {
    const dev = getSecDevice(key);
    const py = dev.paddingY !== null ? dev.paddingY : resp.sectionPaddingY;
    return {
      paddingTop: `${py}px`,
      paddingBottom: `${py}px`,
      textAlign: dev.textAlign === 'inherit' ? undefined : dev.textAlign,
    };
  };

  const getContainerStyle = (): React.CSSProperties => ({
    paddingLeft: `${resp.containerPaddingX}px`,
    paddingRight: `${resp.containerPaddingX}px`,
  });

  const isSectionVisibleForDevice = (key: SectionKey): boolean => {
    if (!visibility[key]) return false;
    if (isEditorCanvas) return true;
    return !getSecDevice(key).hidden;
  };

  const getSecHiddenClass = (key: SectionKey): string =>
    isEditorCanvas && getSecDevice(key).hidden ? 'opacity-35 grayscale' : '';

  const getSecMotionScrollAttrs = (key: SectionKey) => {
    const s = getSecStyle(key);
    if (s.gradientEnabled && s.scrollRotateEnabled) {
      return { 'data-scroll-grad-sec': key };
    }
    return {};
  };

  // Zero-re-render scroll progress + rotating gradient angles (2° -> 90° default)
  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    const scrollHost: HTMLElement | Window = isEditorCanvas
      ? rootEl.closest('main') || window
      : window;

    let rafId = 0;

    const applyScrollFrame = () => {
      rafId = 0;
      let scrollTop = 0;
      let maxScroll = 1;
      if (scrollHost === window) {
        scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
        maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
      } else {
        const el = scrollHost as HTMLElement;
        scrollTop = el.scrollTop;
        maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      }

      const p = Math.max(0, Math.min(1, scrollTop / maxScroll));
      rootEl.style.setProperty('--scroll-p', p.toFixed(4));

      if (theme.colorGradient?.enabled && theme.colorGradient?.scrollRotateEnabled) {
        const globalGradEl = rootEl.querySelector<HTMLElement>(
          '[data-scroll-global-grad="true"]'
        );
        if (globalGradEl) {
          const angle = interpolateScrollAngle(
            theme.colorGradient.scrollAngleStart,
            theme.colorGradient.scrollAngleEnd,
            p
          );
          globalGradEl.style.backgroundImage = buildColorGradientCssAtAngle(theme, angle);
        }
      }

      const secGradEls = rootEl.querySelectorAll<HTMLElement>('[data-scroll-grad-sec]');
      secGradEls.forEach((secEl) => {
        const key = secEl.getAttribute('data-scroll-grad-sec') as SectionKey | null;
        if (!key) return;
        const s = state.sectionStyles?.[key];
        if (!s || !s.gradientEnabled || !s.scrollRotateEnabled) return;
        const merged: SectionStyleConfig = { ...DEFAULT_SECTION_STYLE, ...s };
        const angle = interpolateScrollAngle(
          merged.scrollAngleStart,
          merged.scrollAngleEnd,
          p
        );
        secEl.style.backgroundImage = buildSectionBackgroundCssAtAngle(merged, angle);
      });
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyScrollFrame);
      }
    };

    applyScrollFrame();
    scrollHost.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      scrollHost.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [
    isEditorCanvas,
    theme,
    state.sectionStyles,
    viewportMode,
  ]);

  const getSecAccent = (key: SectionKey): string =>
    getSecStyle(key).accentColor.trim() || theme.accent;

  const getSecInk = (key: SectionKey): string =>
    getSecStyle(key).textColor.trim() || theme.ink;

  const getSecMuted = (key: SectionKey): string => {
    const custom = getSecStyle(key).textColor.trim();
    return custom ? hexToRgba(custom, 0.78) : theme.muted;
  };

  const getSecBgProps = (
    key: SectionKey,
    fallbackBg: string,
    fallbackInk?: string
  ): React.CSSProperties => {
    const s = getSecStyle(key);
    const grad = buildSectionBackgroundCss(s);
    const base: React.CSSProperties = { borderColor: theme.border };
    if (grad !== 'none') {
      base.backgroundImage = grad;
      base.backgroundColor = s.gradientStart;
    } else if (s.bgColor.trim()) {
      base.backgroundColor = s.bgColor;
    } else {
      base.backgroundColor = fallbackBg;
    }
    if (s.textColor.trim()) {
      base.color = s.textColor;
    } else if (fallbackInk) {
      base.color = fallbackInk;
    }
    return base;
  };

  const getSecHeadingStyle = (
    key: SectionKey,
    base: React.CSSProperties
  ): React.CSSProperties => {
    const s = getSecStyle(key);
    const next: React.CSSProperties = { ...base };
    if (s.textColor.trim()) {
      next.color = s.textColor;
      if (theme.headlineEffect === 'outline') {
        next.WebkitTextStroke = `2px ${s.textColor}`;
        next.color = 'transparent';
      }
    }
    if (s.textBgEnabled) {
      next.display = 'inline-block';
      next.backgroundColor = s.textBgColor;
      next.color = getContrastInk(s.textBgColor);
      next.WebkitTextStroke = undefined;
      next.padding = '0.1em 0.34em';
      next.borderRadius = '10px';
    }
    return next;
  };

  const getSecMotionProps = (key: SectionKey, immediate = false) => {
    const s = getSecStyle(key);
    if (theme.reducedMotion || !theme.futuristicMotion || s.animation === 'none') {
      return {};
    }
    let initial: Record<string, string | number> = { opacity: 0, y: 26 };
    let target: Record<string, string | number> = { opacity: 1, y: 0 };
    if (s.animation === 'kinetic-wipe') {
      initial = { opacity: 0.15, y: 22, clipPath: 'inset(0 0 14% 0)' };
      target = { opacity: 1, y: 0, clipPath: 'inset(0 0 0% 0)' };
    } else if (s.animation === 'tilt-3d') {
      initial = { opacity: 0, y: 28, rotateX: 8, scale: 0.98 };
      target = { opacity: 1, y: 0, rotateX: 0, scale: 1 };
    } else if (s.animation === 'blur-reveal') {
      initial = { opacity: 0, filter: 'blur(10px)', scale: 0.985 };
      target = { opacity: 1, filter: 'blur(0px)', scale: 1 };
    } else if (s.animation === 'slide-left') {
      initial = { opacity: 0, x: -30 };
      target = { opacity: 1, x: 0 };
    } else if (s.animation === 'scale-pop') {
      initial = { opacity: 0, scale: 0.94 };
      target = { opacity: 1, scale: 1 };
    } else if (s.animation === 'futuristic-glow') {
      initial = { opacity: 0, y: 18 };
      target = { opacity: 1, y: 0 };
    }
    return immediate
      ? {
          initial,
          animate: target,
          transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
        }
      : {
          initial,
          whileInView: target,
          viewport: { once: true, amount: 0.06 },
          transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
        };
  };

  const itemMotionProps = (idx: number) => {
    if (theme.reducedMotion || !theme.futuristicMotion) {
      return {};
    }
    return {
      initial: { opacity: 0, y: 24, scale: 0.98 },
      whileInView: { opacity: 1, y: 0, scale: 1 },
      viewport: { once: true, amount: 0.08 },
      transition: {
        duration: 0.55,
        delay: Math.min(0.28, idx * 0.06),
        ease: [0.22, 1, 0.36, 1] as const,
      },
    };
  };

  const cardInteractiveClass =
    theme.futuristicMotion && !theme.reducedMotion ? 'mg-card-interactive' : '';

  const renderFuturisticFx = (key: SectionKey) => {
    const s = getSecStyle(key);
    if (theme.reducedMotion || !theme.futuristicMotion || s.animation !== 'futuristic-glow') {
      return null;
    }
    const accent = getSecAccent(key);
    return (
      <>
        <div
          aria-hidden="true"
          className="futuristic-scan-line z-[1]"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="futuristic-glow-frame pointer-events-none absolute inset-x-0 top-0 z-[1] h-px"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${accent} 50%, transparent 100%)`,
          }}
        />
      </>
    );
  };

  const lanyardTexConfig = useMemo(
    () => ({
      template: lanyard.template || 'editorial-pass',
      fullName: lanyard.cardName?.trim() || profile.fullName,
      role: lanyard.cardRole?.trim() || profile.role,
      tagline: profile.tagline,
      badgeLabel: lanyard.badgeLabel,
      badgeYear: lanyard.badgeYear,
      strapText: lanyard.strapText,
      strapBgColor: lanyard.strapBgColor || '#151515',
      strapTextColor: lanyard.strapTextColor || '#F5F5F2',
      strapAccentColor: lanyard.strapAccentColor || theme.accent,
      clipColor: lanyard.clipColor || '#D0D4D8',
      accentColor: theme.accent,
      cardBg: lanyard.cardBg,
      cardText: lanyard.cardText,
      backBg: lanyard.backBg,
      cardBgOpacity: lanyard.cardBgOpacity ?? 45,
      cardBgBlur: lanyard.cardBgBlur ?? 0,
      cardCustomLine1: lanyard.cardCustomLine1 || '',
      cardCustomLine2: lanyard.cardCustomLine2 || '',
      backTitle: lanyard.backTitle || 'ALL ACCESS CREATIVE',
      backNote: lanyard.backNote || '',
      email: profile.email,
      whatsapp: profile.whatsapp,
      location: profile.location,
      editionCode: profile.editionCode,
      disciplines: lanyard.cardTagline?.trim() || profile.disciplines,
    }),
    [profile, lanyard, theme.accent]
  );

  useEffect(() => {
    if (!draggingOverlayId) return;
    const handleMove = (e: PointerEvent) => {
      const d = dragOverlayRef.current;
      if (!d || !onUpdateState) return;
      const dxPct = ((e.clientX - d.startClientX) / Math.max(1, d.rectW)) * 100;
      const dyPct = ((e.clientY - d.startClientY) / Math.max(1, d.rectH)) * 100;
      const nextX = Number(Math.max(0, Math.min(100, d.origX + dxPct)).toFixed(1));
      const nextY = Number(Math.max(0, Math.min(100, d.origY + dyPct)).toFixed(1));
      onUpdateState((prev) => ({
        ...prev,
        overlays: prev.overlays.map((ov) => {
          if (ov.id !== d.id) return ov;
          if (activeDevice === 'mobile') {
            const baseMob = ov.mobile || {
              x: ov.x,
              y: ov.y,
              width: Math.min(ov.width, 180),
              rotation: ov.rotation,
              visible: ov.visible,
            };
            return { ...ov, mobile: { ...baseMob, x: nextX, y: nextY } };
          }
          return { ...ov, x: nextX, y: nextY };
        }),
      }));
    };
    const handleUp = () => {
      dragOverlayRef.current = null;
      setDraggingOverlayId(null);
    };
    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [draggingOverlayId, onUpdateState, activeDevice]);

  const startOverlayDrag = (e: React.PointerEvent, ov: OverlayLayer) => {
    if (!inlineEditable || ov.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const rect = rootRef.current?.getBoundingClientRect();
    if (!rect) return;
    handleSelect('overlays');
    const resolved = resolveOverlayForDevice(ov, activeDevice);
    dragOverlayRef.current = {
      id: ov.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: resolved.x,
      origY: resolved.y,
      rectW: rect.width,
      rectH: rect.height,
    };
    setDraggingOverlayId(ov.id);
  };

  const visibleProjects = filterByCategory(state.projects, activeCategory);
  const selectedProjIdx = state.projects.findIndex((p) => p.id === selectedProjectId);
  const selectedProject: ProjectItem | null =
    selectedProjIdx >= 0 ? state.projects[selectedProjIdx] : null;
  const activePhoto: PhotoItem | null =
    lightboxIdx !== null ? state.photos[lightboxIdx] || null : null;
  const activeStage = EDITING_STAGES[activeStageIdx];

  useEffect(() => {
    if (!activeVideo || !videoPlaying) return;
    const t = window.setInterval(() => {
      setVideoPct((p) => (p >= 100 ? 0 : p + 0.9));
    }, 120);
    return () => window.clearInterval(t);
  }, [activeVideo, videoPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProjectId(null);
        setLightboxIdx(null);
        setActiveVideo(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(`canvas-sec-${sectionId}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelect = (layer: LayerId) => {
    if (isEditorCanvas && onSelectLayer) {
      onSelectLayer(layer);
    }
  };

  const headlineStyle: React.CSSProperties = {
    fontFamily: theme.headingFont,
    letterSpacing: `${theme.headingTracking}em`,
    textTransform: theme.headlineEffect === 'uppercase' ? 'uppercase' : undefined,
    textShadow:
      theme.headlineEffect === 'shadow' ? '0 12px 32px rgba(17,17,17,0.16)' : undefined,
    color: theme.headlineEffect === 'outline' ? 'transparent' : theme.ink,
    WebkitTextStroke:
      theme.headlineEffect === 'outline' ? `2px ${theme.ink}` : undefined,
  };

  const sectionWrapperClass = (layer: LayerId) =>
    isEditorCanvas
      ? `relative transition-shadow ${
          selectedLayer === layer ? 'ring-2 ring-inset ring-[#3B82F6]' : ''
        }`
      : 'relative';

  const selectBadge = (layer: LayerId, label: string) => {
    if (!isEditorCanvas) return null;
    const devHidden =
      (layer === 'hero' ||
        layer === 'about' ||
        layer === 'work' ||
        layer === 'photography' ||
        layer === 'videography' ||
        layer === 'services' ||
        layer === 'experience' ||
        layer === 'process' ||
        layer === 'values' ||
        layer === 'contact') &&
      getSecDevice(layer).hidden;
    return (
      <div className="pointer-events-none absolute top-2.5 left-3 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSelect(layer);
          }}
          className={`pointer-events-auto rounded px-2 py-0.5 font-mono text-[10px] font-semibold transition-opacity ${
            selectedLayer === layer
              ? 'bg-[#3B82F6] text-white opacity-100'
              : 'bg-[#111111]/75 text-[#F5F5F2] opacity-0 group-hover/sec:opacity-100 hover:bg-[#3B82F6]'
          }`}
        >
          {label}
        </button>
        {devHidden && (
          <span className="rounded bg-amber-500/90 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-[#111111]">
            Disembunyikan di {activeDevice === 'mobile' ? 'HP' : 'Desktop'}
          </span>
        )}
      </div>
    );
  };

  const combineFilter = (itemFilter?: string) => {
    const parts = [];
    if (globalFilter && globalFilter !== 'none') parts.push(globalFilter);
    if (itemFilter && itemFilter !== 'none') parts.push(itemFilter);
    return parts.length > 0 ? parts.join(' ') : undefined;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateContactForm(formState);
    if (!res.valid) {
      setFormErrors(res.errors);
      setFormSent(false);
      return;
    }
    setFormErrors({});
    setFormSent(true);
    setFormState({ name: '', email: '', message: '' });
  };

  return (
    <div
      ref={rootRef}
      data-portfolio-root="true"
      style={{
        backgroundColor: theme.background,
        color: theme.ink,
        fontFamily: theme.bodyFont,
        fontSize: `${Math.round((resp.bodyScale || 1) * 100)}%`,
        perspective: theme.futuristicMotion && !theme.reducedMotion ? '1200px' : undefined,
      }}
      className="relative min-h-full w-full overflow-x-clip"
    >
      {/* Layered Custom Backdrop: Color Gradient + Background Image + Transparent Gradient */}
      {customBackdrop && (
        <div
          aria-hidden="true"
          className={
            isEditorCanvas
              ? 'pointer-events-none absolute inset-0 z-0'
              : 'pointer-events-none fixed inset-0 z-0 overflow-hidden'
          }
        >
          <div
            className={
              isEditorCanvas
                ? 'sticky top-0 h-[160vh] min-h-[1200px] w-full overflow-hidden'
                : 'absolute inset-0 overflow-hidden'
            }
          >
            {colorGradientCss !== 'none' && (
              <div
                data-scroll-global-grad="true"
                className="absolute inset-0 will-change-[background-image]"
                style={{ backgroundImage: colorGradientCss }}
              />
            )}
            {theme.backgroundImage.enabled && theme.backgroundImage.src && (
              <div
                className="absolute -inset-6"
                style={{
                  backgroundImage: `url("${theme.backgroundImage.src.replace(/"/g, '\\"')}")`,
                  backgroundSize: theme.backgroundImage.size,
                  backgroundPosition: theme.backgroundImage.position,
                  backgroundRepeat: theme.backgroundImage.repeat,
                  opacity: theme.backgroundImage.opacity / 100,
                  filter:
                    theme.backgroundImage.blur > 0
                      ? `blur(${theme.backgroundImage.blur}px)`
                      : undefined,
                  mixBlendMode: theme.backgroundImage.blendMode,
                }}
              />
            )}
            {transparentGradientCss !== 'none' && (
              <div
                className="absolute inset-0"
                style={{ backgroundImage: transparentGradientCss }}
              />
            )}
          </div>
        </div>
      )}

      <div className="relative z-10">
      {/* Top Navbar */}
      <header
        style={{
          backgroundColor: effectiveNavBg,
          borderColor: theme.border,
        }}
        className="sticky top-0 z-30 border-b"
      >
        <div
          className={`mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 ${
            isCompact ? 'px-4' : 'px-6 md:px-10'
          }`}
        >
          <a
            href="#canvas-sec-hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            style={{ fontFamily: theme.headingFont, color: theme.ink }}
            className="whitespace-nowrap shrink-0 text-lg font-extrabold tracking-tight"
          >
            <EditableText
              value={profile.brandWordmark}
              editable={inlineEditable}
              onCommit={(brandWordmark) =>
                onUpdateState?.((p) => ({ ...p, profile: { ...p.profile, brandWordmark } }))
              }
            />
          </a>

          {!isCompact && (
            <nav
              aria-label="Navigasi portofolio"
              style={{ color: theme.muted }}
              className="flex items-center gap-6 text-xs font-medium"
            >
              {visibility.hero && (
                <button
                  type="button"
                  onClick={() => scrollToSection('hero')}
                  className="whitespace-nowrap shrink-0 hover:opacity-70"
                >
                  Home
                </button>
              )}
              {visibility.work && (
                <button
                  type="button"
                  onClick={() => scrollToSection('work')}
                  className="whitespace-nowrap shrink-0 hover:opacity-70"
                >
                  Work
                </button>
              )}
              {visibility.about && (
                <button
                  type="button"
                  onClick={() => scrollToSection('about')}
                  className="whitespace-nowrap shrink-0 hover:opacity-70"
                >
                  About
                </button>
              )}
              {visibility.services && (
                <button
                  type="button"
                  onClick={() => scrollToSection('services')}
                  className="whitespace-nowrap shrink-0 hover:opacity-70"
                >
                  Services
                </button>
              )}
              {visibility.experience && (
                <button
                  type="button"
                  onClick={() => scrollToSection('experience')}
                  className="whitespace-nowrap shrink-0 hover:opacity-70"
                >
                  Experience
                </button>
              )}
            </nav>
          )}

          <button
            type="button"
            onClick={() => scrollToSection('contact')}
            style={{
              backgroundColor: theme.ink,
              color: theme.background,
              borderRadius: btnRadius,
            }}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap px-3.5 py-1.5 text-[11px] font-semibold transition-opacity hover:opacity-85"
          >
            Contact
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
        {theme.futuristicMotion && !theme.reducedMotion && (
          <div
            aria-hidden="true"
            className="mg-scroll-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px]"
            style={{ backgroundColor: theme.accent }}
          />
        )}
      </header>

      {/* HERO SECTION WITH LIVE 3D LANYARD */}
      {isSectionVisibleForDevice('hero') && (
        <motion.section
          id="canvas-sec-hero"
          {...getSecMotionScrollAttrs('hero')}
          onClick={() => handleSelect('hero')}
          className={`group/sec overflow-hidden ${sectionWrapperClass('hero')} ${getSecHiddenClass('hero')}`}
          style={{
            ...getSecBgProps('hero', effectiveHeroBg),
            textAlign:
              getSecDevice('hero').textAlign === 'inherit'
                ? undefined
                : getSecDevice('hero').textAlign,
          }}
          {...getSecMotionProps('hero', true)}
        >
          {renderFuturisticFx('hero')}
          {selectBadge('hero', 'Hero')}
          <div
            style={getContainerStyle()}
            className={`mx-auto grid max-w-[1440px] items-stretch gap-6 ${
              isCompact
                ? 'grid-cols-1 py-6'
                : isTablet
                ? 'grid-cols-1 py-8'
                : 'min-h-[680px] grid-cols-12'
            }`}
          >
            <div
              className={`flex flex-col justify-center ${
                isCompact || isTablet ? 'order-2 pb-6' : 'order-1 col-span-6 py-12'
              }`}
            >
              <p
                style={{ color: getSecStyle('hero').textColor.trim() ? getSecAccent('hero') : getSecMuted('hero') }}
                className="mb-4 font-mono text-[11px] tracking-wide"
              >
                <EditableText
                  value={hero.tagline}
                  editable={inlineEditable}
                  onCommit={(tagline) =>
                    onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, tagline } }))
                  }
                />
              </p>

              <h1
                style={{
                  ...getSecHeadingStyle('hero', headlineStyle),
                  fontSize: `calc(${isCompact ? '2.25rem' : isTablet ? '3rem' : 'clamp(2.8rem,5.4vw,4.9rem)'} * ${
                    (resp.headingScale || 1) * (getSecDevice('hero').headingScale || 1)
                  })`,
                }}
                className="font-extrabold leading-[0.94]"
              >
                <EditableText
                  value={hero.headlineLine1}
                  editable={inlineEditable}
                  className="block"
                  onCommit={(headlineLine1) =>
                    onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, headlineLine1 } }))
                  }
                />
                <EditableText
                  value={hero.headlineLine2}
                  editable={inlineEditable}
                  className="block"
                  onCommit={(headlineLine2) =>
                    onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, headlineLine2 } }))
                  }
                />
              </h1>

              <p
                style={{ color: getSecMuted('hero') }}
                className="mt-5 max-w-md text-sm leading-relaxed md:text-base"
              >
                <EditableText
                  value={hero.subheadline}
                  editable={inlineEditable}
                  multiline
                  onCommit={(subheadline) =>
                    onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, subheadline } }))
                  }
                />
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToSection('work');
                  }}
                  style={{
                    backgroundColor: getSecStyle('hero').textColor.trim()
                      ? getSecAccent('hero')
                      : theme.ink,
                    color: getSecStyle('hero').textColor.trim()
                      ? getContrastInk(getSecAccent('hero'))
                      : theme.background,
                    borderRadius: btnRadius,
                  }}
                  className="inline-flex items-center gap-2 whitespace-nowrap px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-85 md:text-sm"
                >
                  <EditableText
                    value={hero.primaryCta}
                    editable={inlineEditable}
                    onCommit={(primaryCta) =>
                      onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, primaryCta } }))
                    }
                  />
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    scrollToSection('contact');
                  }}
                  style={{ borderColor: getSecInk('hero'), color: getSecInk('hero') }}
                  className="whitespace-nowrap border-b pb-0.5 text-xs font-semibold hover:opacity-70 md:text-sm"
                >
                  <EditableText
                    value={hero.secondaryCta}
                    editable={inlineEditable}
                    onCommit={(secondaryCta) =>
                      onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, secondaryCta } }))
                    }
                  />
                </button>
              </div>

              <p style={{ color: getSecMuted('hero') }} className="mt-8 font-mono text-[10px]">
                <EditableText
                  value={hero.hintText}
                  editable={inlineEditable}
                  multiline
                  onCommit={(hintText) =>
                    onUpdateState?.((p) => ({ ...p, hero: { ...p.hero, hintText } }))
                  }
                />
              </p>
            </div>

            <div
              onClick={(e) => {
                e.stopPropagation();
                handleSelect('lanyard');
              }}
              className={`relative ${
                isCompact
                  ? 'order-1'
                  : isTablet
                  ? 'order-1'
                  : 'order-2 col-span-6'
              }`}
              style={{
                height: `${resp.lanyardHeight}px`,
              }}
            >
              <Lanyard3D
                reducedMotion={theme.reducedMotion}
                textureConfig={lanyardTexConfig}
                portraitSrc={profile.portrait}
                cardBgSrc={lanyard.cardBgImage}
                imageFilter={globalFilter}
                physicsConfig={{
                  gravity: lanyard.gravity,
                  damping: lanyard.damping,
                  segmentLength: lanyard.segmentLength,
                }}
              />
            </div>
          </div>

          <div
            style={{
              borderColor: getSecStyle('hero').textColor.trim()
                ? hexToRgba(getSecInk('hero'), 0.2)
                : theme.border,
            }}
            className="border-t"
          >
            <div
              className={`mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 py-3.5 font-mono text-[10px] ${
                isCompact ? 'px-4' : 'px-10'
              }`}
              style={{ color: getSecMuted('hero') }}
            >
              <div className="flex flex-wrap items-center gap-3">
                <span style={{ color: getSecInk('hero') }} className="font-semibold">
                  {profile.location}
                </span>
                <span aria-hidden="true">·</span>
                <span>{profile.availability}</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToSection('about');
                }}
                style={{ color: getSecInk('hero') }}
                className="inline-flex items-center gap-1 whitespace-nowrap font-medium hover:opacity-70"
              >
                {hero.scrollLabel}
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.section>
      )}

      {/* ABOUT */}
      {isSectionVisibleForDevice('about') && (
        <motion.section
          id="canvas-sec-about"
          {...getSecMotionScrollAttrs('about')}
          onClick={() => handleSelect('about')}
          style={{ ...getSecBgProps('about', effectiveSurface), ...getSecLayoutStyle('about') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('about')} ${getSecHiddenClass('about')}`}
          {...getSecMotionProps('about')}
        >
          {renderFuturisticFx('about')}
          {selectBadge('about', 'About')}
          <div
            style={getContainerStyle()}
            className={`mx-auto grid max-w-[1440px] items-stretch gap-10 ${
              isCompact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
            }`}
          >
            <div className={isCompact ? '' : 'lg:col-span-5'}>
              <div
                style={{ borderRadius: cardRadius }}
                className="overflow-hidden bg-[#DCDCD6]"
              >
                <SafeImage
                  src={profile.portrait}
                  alt={profile.fullName}
                  style={{ filter: combineFilter() }}
                  className="aspect-[3/4] w-full object-cover object-top"
                />
              </div>
            </div>
            <div className={`flex flex-col justify-between ${isCompact ? '' : 'lg:col-span-7'}`}>
              <div>
                <p style={{ color: theme.muted }} className="mb-3 font-mono text-xs">
                  01. Tentang Kreator
                </p>
                <h2
                  style={getSecHeadingStyle('about', headlineStyle)}
                  className="text-3xl font-extrabold leading-[1.02] md:text-5xl"
                >
                  <EditableText
                    value={profile.aboutHeading}
                    editable={inlineEditable}
                    onCommit={(aboutHeading) =>
                      onUpdateState?.((p) => ({ ...p, profile: { ...p.profile, aboutHeading } }))
                    }
                  />
                </h2>
                <div style={{ color: theme.muted }} className="mt-6 max-w-xl space-y-4 text-sm leading-relaxed md:text-base">
                  {profile.aboutParagraphs.map((para, idx) => (
                    <p key={idx}>
                      <EditableText
                        value={para}
                        editable={inlineEditable}
                        multiline
                        onCommit={(val) =>
                          onUpdateState?.((prev) => {
                            const next = [...prev.profile.aboutParagraphs];
                            next[idx] = val;
                            return { ...prev, profile: { ...prev.profile, aboutParagraphs: next } };
                          })
                        }
                      />
                    </p>
                  ))}
                </div>
              </div>
              <dl
                style={{ borderColor: theme.border }}
                className="mt-10 grid grid-cols-1 gap-5 border-t pt-6 sm:grid-cols-3"
              >
                <div>
                  <dt style={{ color: theme.muted }} className="font-mono text-[10px]">
                    Mulai Berkarya
                  </dt>
                  <dd
                    style={{ fontFamily: theme.headingFont }}
                    className="mt-1 text-2xl font-bold tabular-nums"
                  >
                    {profile.startedYear}
                  </dd>
                </div>
                <div>
                  <dt style={{ color: theme.muted }} className="font-mono text-[10px]">
                    Bidang
                  </dt>
                  <dd className="mt-1 text-xs font-semibold">{profile.disciplines}</dd>
                </div>
                <div>
                  <dt style={{ color: theme.muted }} className="font-mono text-[10px]">
                    Lokasi
                  </dt>
                  <dd className="mt-1 text-xs font-semibold">{profile.location}</dd>
                </div>
              </dl>
            </div>
          </div>
        </motion.section>
      )}

      {/* SELECTED WORKS */}
      {isSectionVisibleForDevice('work') && (
        <motion.section
          id="canvas-sec-work"
          {...getSecMotionScrollAttrs('work')}
          onClick={() => handleSelect('work')}
          style={{ ...getSecBgProps('work', effectiveBg), ...getSecLayoutStyle('work') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('work')} ${getSecHiddenClass('work')}`}
          {...getSecMotionProps('work')}
        >
          {renderFuturisticFx('work')}
          {selectBadge('work', 'Selected Works')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <div
              style={{ borderColor: theme.border }}
              className="flex flex-col justify-between gap-4 border-b pb-8 md:flex-row md:items-end"
            >
              <div>
                <p style={{ color: theme.muted }} className="mb-2 font-mono text-xs">
                  02. Portofolio Pilihan
                </p>
                <h2
                  style={getSecHeadingStyle('work', headlineStyle)}
                  className="text-4xl font-extrabold leading-[0.96] md:text-6xl"
                >
                  Selected Works
                </h2>
              </div>
              <p style={{ color: theme.muted }} className="max-w-xs text-xs leading-relaxed md:text-sm">
                Pilihan karya dari berbagai eksplorasi visual dan proses kreatif.
              </p>
            </div>

            <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
              {PROJECT_CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveCategory(cat.id);
                    }}
                    style={{
                      backgroundColor: active ? theme.ink : theme.surface,
                      color: active ? theme.background : theme.ink,
                      borderRadius: btnRadius,
                    }}
                    className="whitespace-nowrap shrink-0 px-3.5 py-1.5 text-[11px] font-semibold transition-opacity hover:opacity-85"
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div
              className={`mt-10 grid gap-8 ${
                isCompact
                  ? resp.gridCols === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-1'
                  : 'grid-cols-1 md:grid-cols-12'
              }`}
            >
              {visibleProjects.map((project, idx) => {
                const span =
                  isCompact
                    ? ''
                    : activeCategory !== 'ALL'
                    ? 'md:col-span-6'
                    : idx % 3 === 0
                    ? 'md:col-span-7'
                    : idx % 3 === 1
                    ? 'md:col-span-5'
                    : 'md:col-span-12';
                const ratio =
                  activeCategory !== 'ALL'
                    ? 'aspect-[4/3]'
                    : idx % 3 === 2
                    ? 'aspect-[16/8]'
                    : idx % 3 === 0
                    ? 'aspect-[4/3]'
                    : 'aspect-[3/4]';

                return (
                  <motion.article
                    key={project.id}
                    {...itemMotionProps(idx)}
                    className={`${span} group flex flex-col ${cardInteractiveClass}`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProjectId(project.id);
                      }}
                      style={{
                        borderRadius: cardRadius,
                        backgroundColor: theme.surface,
                      }}
                      className="block w-full overflow-hidden text-left"
                    >
                      <div className={`w-full overflow-hidden ${ratio}`}>
                        <SafeImage
                          src={project.image}
                          alt={project.title}
                          style={{ filter: combineFilter(project.imageFilter) }}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                        />
                      </div>
                    </button>
                    <div
                      style={{ borderColor: theme.border }}
                      className="mt-4 flex flex-col justify-between gap-2 border-b pb-4 sm:flex-row sm:items-end"
                    >
                      <div>
                        <p style={{ color: theme.muted }} className="font-mono text-[10px]">
                          {project.number} / {project.category} · {project.year}
                        </p>
                        <h3
                          style={{ fontFamily: theme.headingFont }}
                          className="mt-1 text-xl font-bold md:text-2xl"
                        >
                          {project.title}
                        </h3>
                        <p style={{ color: theme.muted }} className="mt-1 text-xs leading-relaxed">
                          {project.shortDescription}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedProjectId(project.id);
                        }}
                        style={{
                          borderColor: theme.ink,
                          color: theme.ink,
                          borderRadius: btnRadius,
                        }}
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap self-start border px-3 py-1.5 text-[11px] font-semibold transition-colors hover:opacity-75 sm:self-end"
                      >
                        View
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </motion.section>
      )}

      {/* PHOTOGRAPHY */}
      {isSectionVisibleForDevice('photography') && (
        <motion.section
          id="canvas-sec-photography"
          {...getSecMotionScrollAttrs('photography')}
          onClick={() => handleSelect('photography')}
          style={{ ...getSecBgProps('photography', effectiveSurface), ...getSecLayoutStyle('photography') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('photography')} ${getSecHiddenClass('photography')}`}
          {...getSecMotionProps('photography')}
        >
          {renderFuturisticFx('photography')}
          {selectBadge('photography', 'Photography')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <div style={{ borderColor: theme.border }} className="border-b pb-8">
              <p style={{ color: getSecStyle('photography').accentColor.trim() || theme.muted }} className="mb-2 font-mono text-xs">
                03. Arsip Fotografi
              </p>
              <h2
                style={getSecHeadingStyle('photography', headlineStyle)}
                className="text-4xl font-extrabold md:text-5xl"
              >
                Capturing Moments.
              </h2>
            </div>
            <div
              className={`mt-10 gap-5 ${
                isCompact
                  ? resp.gridCols === 2
                    ? 'columns-2'
                    : 'columns-1'
                  : 'columns-2 lg:columns-3'
              }`}
            >
              {state.photos.map((photo, idx) => (
                <motion.figure
                  key={photo.id}
                  {...itemMotionProps(idx)}
                  className={`mb-6 break-inside-avoid ${cardInteractiveClass}`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxIdx(idx);
                    }}
                    style={{ borderRadius: cardRadius }}
                    className="group block w-full overflow-hidden bg-[#DCDCD6]"
                  >
                    <SafeImage
                      src={photo.src}
                      alt={photo.title}
                      style={{ filter: combineFilter(photo.filter) }}
                      className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${photo.aspectClass}`}
                    />
                  </button>
                  <figcaption className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold">{photo.title}</span>
                    <span style={{ color: theme.muted }} className="font-mono text-[10px]">
                      {photo.genre}
                    </span>
                  </figcaption>
                </motion.figure>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* VIDEOGRAPHY */}
      {isSectionVisibleForDevice('videography') && (
        <motion.section
          id="canvas-sec-videography"
          {...getSecMotionScrollAttrs('videography')}
          onClick={() => handleSelect('videography')}
          style={{ ...getSecBgProps('videography', theme.darkSection, '#F5F5F2'), ...getSecLayoutStyle('videography') }}
          className={`group/sec overflow-hidden text-[#F5F5F2] ${sectionWrapperClass('videography')} ${getSecHiddenClass('videography')}`}
          {...getSecMotionProps('videography')}
        >
          {renderFuturisticFx('videography')}
          {selectBadge('videography', 'Videography')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <div className="border-b border-white/15 pb-8">
              <p style={{ color: getSecAccent('videography') }} className="mb-2 font-mono text-xs">
                04. Sinematografi &amp; Video
              </p>
              <h2
                style={getSecHeadingStyle('videography', {
                  fontFamily: theme.headingFont,
                  letterSpacing: `${theme.headingTracking}em`,
                })}
                className="text-4xl font-extrabold md:text-5xl"
              >
                Every Frame Tells a Story.
              </h2>
            </div>
            <div
              className={`mt-10 grid gap-6 ${
                isCompact ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'
              }`}
            >
              {state.videos.map((video, idx) => (
                <motion.article
                  key={video.id}
                  {...itemMotionProps(idx)}
                  className={`${
                    isCompact
                      ? ''
                      : video.aspect === '9:16'
                      ? 'lg:col-span-4'
                      : idx === 0
                      ? 'lg:col-span-8'
                      : 'lg:col-span-12'
                  } ${cardInteractiveClass}`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveVideo(video);
                      setVideoPlaying(true);
                      setVideoPct(0);
                    }}
                    style={{ borderRadius: cardRadius }}
                    className={`group relative block w-full overflow-hidden bg-black text-left ${
                      video.aspect === '9:16'
                        ? 'aspect-[9/16] max-h-[460px]'
                        : idx === 0
                        ? 'aspect-[16/9]'
                        : 'aspect-[21/9]'
                    }`}
                  >
                    <SafeImage
                      src={video.thumbnail}
                      alt={video.title}
                      style={{ filter: combineFilter(video.filter) }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span
                        style={{ backgroundColor: theme.accent, color: accentInk }}
                        className="flex h-12 w-12 items-center justify-center rounded-full transition-transform group-hover:scale-110"
                      >
                        <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                      <div>
                        <p style={{ color: theme.accent }} className="font-mono text-[10px]">
                          {video.aspect} · {video.category}
                        </p>
                        <h3 className="text-lg font-bold text-[#F5F5F2]">{video.title}</h3>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums">{video.duration}</span>
                    </div>
                  </button>
                </motion.article>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* SERVICES */}
      {isSectionVisibleForDevice('services') && (
        <motion.section
          id="canvas-sec-services"
          {...getSecMotionScrollAttrs('services')}
          onClick={() => handleSelect('services')}
          style={{ ...getSecBgProps('services', effectiveBg), ...getSecLayoutStyle('services') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('services')} ${getSecHiddenClass('services')}`}
          {...getSecMotionProps('services')}
        >
          {renderFuturisticFx('services')}
          {selectBadge('services', 'Services')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <p style={{ color: getSecStyle('services').accentColor.trim() || theme.muted }} className="mb-2 font-mono text-xs">
              05. Layanan Kreatif
            </p>
            <h2
              style={getSecHeadingStyle('services', headlineStyle)}
              className="mb-8 text-4xl font-extrabold md:text-5xl"
            >
              Creative Services
            </h2>
            <div style={{ borderColor: theme.ink }} className="border-t">
              {state.services.map((s, idx) => {
                const open = openServiceIdx === idx;
                return (
                  <div
                    key={`${s.number}-${idx}`}
                    style={{ borderColor: theme.border }}
                    className="border-b"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenServiceIdx(open ? -1 : idx);
                      }}
                      className="flex w-full items-center justify-between gap-4 py-6 text-left"
                    >
                      <div className="flex items-baseline gap-4 md:gap-8">
                        <span
                          style={{ color: theme.muted, fontFamily: theme.headingFont }}
                          className="text-2xl font-extrabold tabular-nums md:text-4xl"
                        >
                          {s.number}
                        </span>
                        <span
                          style={{ fontFamily: theme.headingFont }}
                          className="text-xl font-extrabold md:text-3xl"
                        >
                          {s.title}
                        </span>
                      </div>
                      <span
                        style={{
                          backgroundColor: open ? theme.accent : 'transparent',
                          color: open ? accentInk : theme.ink,
                          borderColor: theme.ink,
                        }}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
                      >
                        {open ? (
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                    {open && (
                      <div className="grid grid-cols-1 gap-4 pb-6 md:grid-cols-12">
                        <p
                          style={{ color: theme.muted }}
                          className="text-sm leading-relaxed md:col-start-2 md:col-span-6"
                        >
                          {s.description}
                        </p>
                        <p className="text-xs font-semibold md:col-span-5 md:text-right">
                          {s.deliverables}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>
      )}

      {/* EXPERIENCE */}
      {isSectionVisibleForDevice('experience') && (
        <motion.section
          id="canvas-sec-experience"
          {...getSecMotionScrollAttrs('experience')}
          onClick={() => handleSelect('experience')}
          style={{ ...getSecBgProps('experience', effectiveSurface), ...getSecLayoutStyle('experience') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('experience')} ${getSecHiddenClass('experience')}`}
          {...getSecMotionProps('experience')}
        >
          {renderFuturisticFx('experience')}
          {selectBadge('experience', 'Experience')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <p style={{ color: getSecStyle('experience').accentColor.trim() || theme.muted }} className="mb-2 font-mono text-xs">
              06. Organisasi &amp; Kontribusi
            </p>
            <h2
              style={getSecHeadingStyle('experience', headlineStyle)}
              className="mb-10 text-4xl font-extrabold md:text-5xl"
            >
              Experience &amp; Contribution
            </h2>
            <div className="space-y-10">
              {state.experience.map((item, idx) => (
                <motion.article
                  key={item.id}
                  {...itemMotionProps(idx)}
                  style={{ borderColor: theme.border }}
                  className="grid grid-cols-1 gap-5 border-b pb-10 md:grid-cols-12"
                >
                  <div className="md:col-span-3">
                    <p className="font-mono text-xs font-semibold tabular-nums">{item.period}</p>
                    <p style={{ color: theme.muted }} className="mt-1 font-mono text-[11px]">
                      {item.role}
                    </p>
                  </div>
                  <div className="md:col-span-5">
                    <h3
                      style={{ fontFamily: theme.headingFont }}
                      className="text-xl font-bold md:text-2xl"
                    >
                      {item.organization}
                    </h3>
                    <p style={{ color: theme.muted }} className="mt-2 text-sm leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="md:col-span-4">
                    <div style={{ borderRadius: cardRadius }} className="overflow-hidden">
                      <SafeImage
                        src={item.image}
                        alt={item.organization}
                        style={{ filter: combineFilter() }}
                        className="aspect-[16/10] w-full object-cover"
                      />
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* EDITING PROCESS */}
      {isSectionVisibleForDevice('process') && (
        <motion.section
          id="canvas-sec-process"
          {...getSecMotionScrollAttrs('process')}
          onClick={() => handleSelect('process')}
          style={{ ...getSecBgProps('process', effectiveBg), ...getSecLayoutStyle('process') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('process')} ${getSecHiddenClass('process')}`}
          {...getSecMotionProps('process')}
        >
          {renderFuturisticFx('process')}
          {selectBadge('process', 'Editing Process')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <p style={{ color: getSecStyle('process').accentColor.trim() || theme.muted }} className="mb-2 font-mono text-xs">
              07. Proses Kreatif
            </p>
            <h2
              style={getSecHeadingStyle('process', headlineStyle)}
              className="text-4xl font-extrabold md:text-5xl"
            >
              <EditableText
                value={state.processHeading}
                editable={inlineEditable}
                onCommit={(processHeading) =>
                  onUpdateState?.((p) => ({ ...p, processHeading }))
                }
              />
            </h2>
            <p style={{ color: theme.muted }} className="mt-3 max-w-lg text-sm">
              <EditableText
                value={state.processDescription}
                editable={inlineEditable}
                multiline
                onCommit={(processDescription) =>
                  onUpdateState?.((p) => ({ ...p, processDescription }))
                }
              />
            </p>

            <div
              style={{ borderRadius: cardRadius }}
              className="relative mt-8 aspect-[16/9] w-full select-none overflow-hidden bg-black"
            >
              <SafeImage
                src={state.processCompareImage}
                alt={`Tahap ${activeStage.title}`}
                style={{
                  filter: combineFilter(
                    activeStage.filterCss === 'none' ? undefined : activeStage.filterCss
                  ),
                }}
                className="h-full w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
              >
                <SafeImage
                  src={state.processCompareImage}
                  alt="RAW before editing"
                  style={{ filter: EDITING_STAGES[0].filterCss }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div
                aria-hidden="true"
                style={{ left: `${sliderPct}%`, backgroundColor: theme.accent }}
                className="pointer-events-none absolute top-0 bottom-0 z-10 w-[2px] -translate-x-1/2"
              >
                <div
                  style={{ backgroundColor: theme.accent, color: accentInk }}
                  className="absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-lg"
                >
                  <MoveHorizontal className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderPct}
                onChange={(e) => setSliderPct(clampSlider(Number(e.target.value)))}
                onClick={(e) => e.stopPropagation()}
                aria-label="Slider before dan after editing"
                className="compare-slider absolute inset-0 z-20 h-full w-full opacity-0"
              />
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
              {EDITING_STAGES.map((stage, idx) => {
                const active = activeStageIdx === idx;
                return (
                  <button
                    key={stage.number}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveStageIdx(idx);
                    }}
                    style={{
                      backgroundColor: active ? theme.ink : theme.surface,
                      color: active ? theme.background : theme.ink,
                      borderRadius: cardRadius,
                    }}
                    className="p-3.5 text-left transition-colors"
                  >
                    <span
                      style={{ color: active ? theme.accent : theme.muted }}
                      className="font-mono text-[10px] font-semibold"
                    >
                      {stage.number} · {stage.badgeText}
                    </span>
                    <h3 className="mt-1.5 text-xs font-bold">{stage.title}</h3>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.section>
      )}

      {/* VALUES */}
      {isSectionVisibleForDevice('values') && (
        <motion.section
          id="canvas-sec-values"
          {...getSecMotionScrollAttrs('values')}
          onClick={() => handleSelect('values')}
          style={{ ...getSecBgProps('values', effectiveSurface), ...getSecLayoutStyle('values') }}
          className={`group/sec overflow-hidden border-t ${sectionWrapperClass('values')} ${getSecHiddenClass('values')}`}
          {...getSecMotionProps('values')}
        >
          {renderFuturisticFx('values')}
          {selectBadge('values', 'Values')}
          <div style={getContainerStyle()} className="mx-auto max-w-[1440px]">
            <p style={{ color: getSecStyle('values').accentColor.trim() || theme.muted }} className="mb-2 font-mono text-xs">
              08. Nilai &amp; Prinsip
            </p>
            <h2
              style={getSecHeadingStyle('values', headlineStyle)}
              className="mb-10 text-4xl font-extrabold md:text-5xl"
            >
              <EditableText
                value={state.valuesHeading}
                editable={inlineEditable}
                onCommit={(valuesHeading) =>
                  onUpdateState?.((p) => ({ ...p, valuesHeading }))
                }
              />
            </h2>
            <div
              style={{ borderColor: theme.ink }}
              className="grid grid-cols-1 gap-8 border-t pt-8 md:grid-cols-2"
            >
              {state.values.map((v, idx) => (
                <motion.div
                  key={v.number}
                  {...itemMotionProps(idx)}
                  style={{ borderColor: theme.border }}
                  className={`border-b pb-6 ${cardInteractiveClass}`}
                >
                  <span style={{ color: theme.muted }} className="font-mono text-xs tabular-nums">
                    {v.number}
                  </span>
                  <h3
                    style={{ fontFamily: theme.headingFont }}
                    className="mt-2 text-2xl font-extrabold md:text-3xl"
                  >
                    {v.title}
                  </h3>
                  <p style={{ color: theme.muted }} className="mt-2 text-sm leading-relaxed">
                    {v.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* CONTACT */}
      {isSectionVisibleForDevice('contact') && (
        <motion.section
          id="canvas-sec-contact"
          {...getSecMotionScrollAttrs('contact')}
          onClick={() => handleSelect('contact')}
          style={{
            ...getSecBgProps('contact', theme.darkSection, '#F5F5F2'),
            textAlign:
              getSecDevice('contact').textAlign === 'inherit'
                ? undefined
                : getSecDevice('contact').textAlign,
          }}
          className={`group/sec overflow-hidden pt-8 text-[#F5F5F2] ${sectionWrapperClass('contact')} ${getSecHiddenClass('contact')}`}
          {...getSecMotionProps('contact')}
        >
          {renderFuturisticFx('contact')}
          {selectBadge('contact', 'Contact')}
          <div className="border-y border-white/15 py-3" aria-hidden="true">
            <div className="animate-marquee flex w-max whitespace-nowrap">
              <span
                style={{ color: getSecAccent('contact'), fontFamily: theme.headingFont }}
                className="text-xl font-extrabold md:text-3xl"
              >
                {contact.marqueeText.repeat(3)}
              </span>
              <span
                style={{ color: getSecAccent('contact'), fontFamily: theme.headingFont }}
                className="text-xl font-extrabold md:text-3xl"
              >
                {contact.marqueeText.repeat(3)}
              </span>
            </div>
          </div>

          <div
            className={`mx-auto grid max-w-[1440px] gap-12 py-16 md:py-24 ${
              isCompact ? 'grid-cols-1 px-4' : 'grid-cols-1 px-8 lg:grid-cols-12 lg:px-10'
            }`}
          >
            <div className={isCompact ? '' : 'lg:col-span-6'}>
              <p style={{ color: getSecAccent('contact') }} className="mb-3 font-mono text-xs">
                09. Kolaborasi &amp; Kontak
              </p>
              <h2
                style={getSecHeadingStyle('contact', {
                  fontFamily: theme.headingFont,
                  letterSpacing: `${theme.headingTracking}em`,
                })}
                className="text-4xl font-extrabold leading-[0.96] md:text-5xl"
              >
                <EditableText
                  value={contact.heading}
                  editable={inlineEditable}
                  onCommit={(heading) =>
                    onUpdateState?.((p) => ({ ...p, contact: { ...p.contact, heading } }))
                  }
                />
              </h2>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-[#B8B8B2]">
                <EditableText
                  value={contact.description}
                  editable={inlineEditable}
                  multiline
                  onCommit={(description) =>
                    onUpdateState?.((p) => ({ ...p, contact: { ...p.contact, description } }))
                  }
                />
              </p>
              <div className="mt-8 space-y-4 border-t border-white/15 pt-6">
                <div className="flex items-center justify-between gap-3">
                  <EditableText
                    value={profile.email}
                    editable={inlineEditable}
                    className="font-bold md:text-xl"
                    onCommit={(email) =>
                      onUpdateState?.((p) => ({ ...p, profile: { ...p.profile, email } }))
                    }
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyEmail();
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-white/25 px-3 py-1 font-mono text-[10px]"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="font-mono text-xs text-[#A8A8A2]">
                  <EditableText
                    value={profile.whatsapp}
                    editable={inlineEditable}
                    onCommit={(whatsapp) =>
                      onUpdateState?.((p) => ({ ...p, profile: { ...p.profile, whatsapp } }))
                    }
                  />
                </p>
              </div>
            </div>

            <div className={isCompact ? '' : 'lg:col-span-6'}>
              <form
                onSubmit={handleFormSubmit}
                onClick={(e) => e.stopPropagation()}
                noValidate
                style={{ borderRadius: cardRadius }}
                className="border border-white/15 bg-white/[0.04] p-6"
              >
                <div className="space-y-4">
                  <input
                    type="text"
                    placeholder="Nama lengkap"
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder:text-[#777]"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-[#FFB3B3]">{formErrors.name}</p>
                  )}
                  <input
                    type="email"
                    placeholder="Email"
                    value={formState.email}
                    onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                    className="w-full rounded-lg border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder:text-[#777]"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-[#FFB3B3]">{formErrors.email}</p>
                  )}
                  <textarea
                    rows={3}
                    placeholder="Ceritakan singkat proyek Anda..."
                    value={formState.message}
                    onChange={(e) => setFormState((s) => ({ ...s, message: e.target.value }))}
                    className="w-full resize-none rounded-lg border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-[#F5F5F2] placeholder:text-[#777]"
                  />
                  {formErrors.message && (
                    <p className="text-xs text-[#FFB3B3]">{formErrors.message}</p>
                  )}
                </div>
                <button
                  type="submit"
                  style={{
                    backgroundColor: theme.accent,
                    color: accentInk,
                    borderRadius: btnRadius,
                  }}
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold"
                >
                  {contact.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                {formSent && (
                  <p className="mt-3 text-xs" style={{ color: theme.accent }}>
                    Terima kasih — pesan Anda telah tercatat.
                  </p>
                )}
              </form>
            </div>
          </div>

          <footer className="border-t border-white/15 py-5">
            <div
              className={`mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#A3A39D] ${
                isCompact ? 'px-4' : 'px-8 lg:px-10'
              }`}
            >
              <span>
                © {new Date().getFullYear()} {profile.fullName}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  scrollToSection('hero');
                }}
                className="inline-flex items-center gap-1 text-[#F5F5F2]"
              >
                Back to top
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          </footer>
        </motion.section>
      )}
      </div>

      {/* Floating Image Overlay Layers */}
      {state.overlays && state.overlays.length > 0 && (
        <div
          aria-label="Overlay layers"
          className="pointer-events-none absolute inset-0 z-[35] overflow-hidden"
        >
          {state.overlays
            .map((ov) => ({ ov, layout: resolveOverlayForDevice(ov, activeDevice) }))
            .filter(({ ov, layout }) => layout.visible && ov.src)
            .sort((a, b) => a.ov.zIndex - b.ov.zIndex)
            .map(({ ov, layout }) => {
              const isSelected = isEditorCanvas && selectedLayer === 'overlays';
              const isDragging = draggingOverlayId === ov.id;
              return (
                <div
                  key={ov.id}
                  onPointerDown={(e) => startOverlayDrag(e, ov)}
                  title={
                    inlineEditable
                      ? ov.locked
                        ? `${ov.name} (terkunci)`
                        : `Seret untuk memindahkan ${ov.name} (${activeDevice === 'mobile' ? 'HP' : 'Desktop'})`
                      : undefined
                  }
                  className={`absolute select-none ${
                    inlineEditable && !ov.locked
                      ? 'pointer-events-auto cursor-move'
                      : 'pointer-events-none'
                  } ${
                    isSelected && !ov.locked
                      ? 'ring-2 ring-[#3B82F6] ring-offset-2 ring-offset-transparent'
                      : inlineEditable && !ov.locked
                      ? 'hover:ring-1 hover:ring-[#3B82F6]/80'
                      : ''
                  } ${isDragging ? 'ring-2 ring-[#C7FF45]' : ''}`}
                  style={{
                    left: `${layout.x}%`,
                    top: `${layout.y}%`,
                    width: `${layout.width}px`,
                    zIndex: ov.zIndex,
                    transform: `translate(-50%, -50%) rotate(${layout.rotation}deg)`,
                    opacity: ov.opacity / 100,
                    mixBlendMode: ov.blendMode,
                    borderRadius: `${ov.borderRadius}px`,
                    boxShadow: ov.shadow
                      ? '0 22px 48px rgba(0, 0, 0, 0.28)'
                      : undefined,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    className={
                      theme.futuristicMotion && !theme.reducedMotion && !isDragging
                        ? 'mg-parallax-shift animate-futuristic-float'
                        : ''
                    }
                    style={{
                      animationDelay: `${(ov.zIndex % 5) * 0.6}s`,
                    }}
                  >
                    <img
                      src={ov.src}
                      alt={ov.name}
                      draggable={false}
                      style={{
                        filter:
                          ov.filter && ov.filter !== 'none'
                            ? ov.filter
                            : undefined,
                      }}
                      className="block h-auto w-full object-cover"
                    />
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Project Detail Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="proj-modal"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ backgroundColor: theme.background, color: theme.ink }}
            className="fixed inset-0 z-[80] overflow-y-auto"
          >
            <div
              style={{ borderColor: theme.border, backgroundColor: theme.background }}
              className="sticky top-0 z-10 flex h-14 items-center justify-between border-b px-6"
            >
              <span className="font-mono text-xs">
                {selectedProject.number} / {selectedProject.category}
              </span>
              <button
                type="button"
                onClick={() => setSelectedProjectId(null)}
                className="inline-flex items-center gap-1 rounded-full border border-current px-3.5 py-1 text-xs font-semibold"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Tutup
              </button>
            </div>
            <div className="mx-auto max-w-5xl px-6 py-10">
              <p style={{ color: theme.muted }} className="font-mono text-xs">
                {selectedProject.client} · {selectedProject.year}
              </p>
              <h3 style={headlineStyle} className="mt-2 text-4xl font-extrabold md:text-6xl">
                {selectedProject.title}
              </h3>
              <div
                style={{ borderRadius: cardRadius, backgroundColor: theme.surface }}
                className="mt-8 overflow-hidden"
              >
                <SafeImage
                  src={selectedProject.image}
                  alt={selectedProject.title}
                  style={{ filter: combineFilter(selectedProject.imageFilter) }}
                  className={
                    selectedProject.aspect === 'portrait'
                      ? 'mx-auto max-h-[68vh] w-auto object-contain py-6'
                      : 'max-h-[64vh] w-full object-cover'
                  }
                />
              </div>
              <p className="mt-8 text-base leading-relaxed">{selectedProject.overview}</p>
              <div className="mt-10 flex justify-between border-t pt-6" style={{ borderColor: theme.border }}>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedProjectId(
                      state.projects[wrapIndex(selectedProjIdx - 1, state.projects.length)].id
                    )
                  }
                  className="inline-flex items-center gap-2 font-bold"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedProjectId(
                      state.projects[wrapIndex(selectedProjIdx + 1, state.projects.length)].id
                    )
                  }
                  className="inline-flex items-center gap-2 font-bold"
                >
                  Next
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photography Lightbox */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <motion.div
            key="lb"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[90] flex flex-col justify-between bg-black/95 p-6 text-white"
          >
            <div className="flex justify-between" onClick={(e) => e.stopPropagation()}>
              <span className="font-mono text-xs">
                {lightboxIdx + 1} / {state.photos.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Tutup lightbox"
                className="rounded-full border border-white/25 p-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="relative flex flex-1 items-center justify-center" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setLightboxIdx(wrapIndex(lightboxIdx - 1, state.photos.length))}
                className="absolute left-0 rounded-full bg-white/10 p-3"
                aria-label="Foto sebelumnya"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <SafeImage
                src={activePhoto.src}
                alt={activePhoto.title}
                style={{ filter: combineFilter(activePhoto.filter) }}
                className="max-h-[72vh] max-w-[80vw] rounded-lg object-contain"
              />
              <button
                type="button"
                onClick={() => setLightboxIdx(wrapIndex(lightboxIdx + 1, state.photos.length))}
                className="absolute right-0 rounded-full bg-white/10 p-3"
                aria-label="Foto berikutnya"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="text-center font-mono text-xs text-white/70">{activePhoto.title}</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Player Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            key="vid-modal"
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex flex-col justify-between bg-black/96 p-6 text-white"
          >
            <div className="flex justify-between">
              <span className="font-mono text-xs">{activeVideo.title}</span>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Tutup video"
                className="rounded-full border border-white/25 p-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="my-4 flex flex-1 items-center justify-center">
              <div
                className={`relative overflow-hidden rounded-xl bg-black ${
                  activeVideo.aspect === '9:16'
                    ? 'aspect-[9/16] h-[68vh]'
                    : 'aspect-[16/9] w-full max-w-4xl'
                }`}
              >
                <SafeImage
                  src={activeVideo.thumbnail}
                  alt={activeVideo.title}
                  style={{ filter: combineFilter(activeVideo.filter) }}
                  className={`h-full w-full object-cover animate-ken-burns ${
                    videoPlaying ? '' : 'animate-ken-burns-paused'
                  }`}
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVideoPlaying((p) => !p)}
                    style={{ backgroundColor: theme.accent, color: accentInk }}
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    aria-label={videoPlaying ? 'Jeda' : 'Putar'}
                  >
                    {videoPlaying ? (
                      <Pause className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Play className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                  <div className="h-1 flex-1 overflow-hidden rounded bg-white/25">
                    <div
                      style={{
                        transform: `scaleX(${videoPct / 100})`,
                        backgroundColor: theme.accent,
                      }}
                      className="h-full origin-left"
                    />
                  </div>
                </div>
              </div>
            </div>
            <p className="font-mono text-xs text-white/60">{activeVideo.description}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
