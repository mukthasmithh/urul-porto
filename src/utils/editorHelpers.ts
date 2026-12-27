import {
  DEFAULT_RESPONSIVE_LAYOUT,
  DEFAULT_SECTION_DEVICE_OVERRIDE,
  DEFAULT_SECTION_STYLE,
  SECTION_KEYS,
  type DeviceKey,
  type ImageEffects,
  type OverlayLayer,
  type PortfolioEditorState,
  type SectionKey,
  type SectionStyleConfig,
  type ThemeConfig,
} from '../types/editorTypes';

export interface HistoryStack<T> {
  past: T[];
  present: T;
  future: T[];
}

export function createHistory<T>(initial: T): HistoryStack<T> {
  return { past: [], present: initial, future: [] };
}

export function pushHistory<T>(
  stack: HistoryStack<T>,
  next: T,
  maxDepth = 30
): HistoryStack<T> {
  const past = [...stack.past, stack.present].slice(-maxDepth);
  return { past, present: next, future: [] };
}

export function undoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1];
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
  };
}

export function redoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const next = stack.future[0];
  return {
    past: [...stack.past, stack.present],
    present: next,
    future: stack.future.slice(1),
  };
}

export function buildImageFilterCss(effects: ImageEffects, extra?: string): string {
  const parts: string[] = [];
  if (effects.brightness !== 100) parts.push(`brightness(${effects.brightness}%)`);
  if (effects.contrast !== 100) parts.push(`contrast(${effects.contrast}%)`);
  if (effects.saturate !== 100) parts.push(`saturate(${effects.saturate}%)`);
  if (effects.grayscale > 0) parts.push(`grayscale(${effects.grayscale}%)`);
  if (effects.sepia > 0) parts.push(`sepia(${effects.sepia}%)`);
  if (effects.hueRotate !== 0) parts.push(`hue-rotate(${effects.hueRotate}deg)`);
  if (effects.blur > 0) parts.push(`blur(${effects.blur}px)`);
  if (extra && extra !== 'none') parts.push(extra);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function getRadiusPx(mode: ThemeConfig['borderRadius']): string {
  if (mode === 'sharp') return '0px';
  if (mode === 'rounded') return '24px';
  return '16px';
}

export function getButtonRadiusPx(mode: ThemeConfig['borderRadius']): string {
  if (mode === 'sharp') return '0px';
  return '9999px';
}

export function getContrastInk(hex: string): '#111111' | '#F5F5F2' {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#111111';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? '#111111' : '#F5F5F2';
}

export function hexToRgba(hex: string, alpha01: number): string {
  const clean = hex.replace('#', '').trim();
  const clamped = Math.max(0, Math.min(1, Number.isFinite(alpha01) ? alpha01 : 1));
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return hex;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${Number(clamped.toFixed(3))})`;
}

export function interpolateScrollAngle(
  startDeg: number,
  endDeg: number,
  progress01: number
): number {
  const p = Math.max(0, Math.min(1, Number.isFinite(progress01) ? progress01 : 0));
  const s = Number.isFinite(startDeg) ? startDeg : 2;
  const e = Number.isFinite(endDeg) ? endDeg : 90;
  return Number((s + (e - s) * p).toFixed(1));
}

export function buildColorGradientCssAtAngle(
  theme: ThemeConfig,
  angleDeg: number
): string {
  const g = theme.colorGradient;
  if (!g?.enabled) return 'none';
  const alpha = Math.max(0, Math.min(1, g.opacity / 100));
  const c1 = hexToRgba(g.colorStart, alpha);
  const c2 = hexToRgba(g.colorMid, alpha);
  const c3 = hexToRgba(g.colorEnd, alpha);
  const stops = g.useMidColor ? `${c1}, ${c2}, ${c3}` : `${c1}, ${c3}`;
  if (g.type === 'radial') {
    const shiftX = Math.round(25 + (angleDeg % 90) * 0.55);
    return `radial-gradient(circle at ${shiftX}% 35%, ${stops})`;
  }
  return `linear-gradient(${angleDeg}deg, ${stops})`;
}

export function buildColorGradientCss(theme: ThemeConfig): string {
  const g = theme.colorGradient;
  if (!g?.enabled) return 'none';
  const angle = g.scrollRotateEnabled ? g.scrollAngleStart : g.angle;
  return buildColorGradientCssAtAngle(theme, angle);
}

export function buildTransparentGradientCss(theme: ThemeConfig): string {
  const t = theme.transparentGradient;
  if (!t?.enabled) return 'none';
  const start = hexToRgba(t.color, t.startOpacity / 100);
  const end = hexToRgba(t.color, t.endOpacity / 100);
  const stop = Math.max(10, Math.min(100, t.midStop));
  if (t.type === 'radial') {
    return `radial-gradient(circle at center, ${start} 0%, ${end} ${stop}%)`;
  }
  return `linear-gradient(${t.angle}deg, ${start} 0%, ${end} ${stop}%)`;
}

export function hasCustomBackdrop(theme: ThemeConfig): boolean {
  return Boolean(
    theme.colorGradient?.enabled ||
      theme.transparentGradient?.enabled ||
      (theme.backgroundImage?.enabled && theme.backgroundImage?.src)
  );
}

export function buildSectionBackgroundCssAtAngle(
  style: SectionStyleConfig | null | undefined,
  angleDeg: number
): string {
  if (!style || !style.gradientEnabled) return 'none';
  const stops = style.useMidColor
    ? `${style.gradientStart}, ${style.gradientMid}, ${style.gradientEnd}`
    : `${style.gradientStart}, ${style.gradientEnd}`;
  if (style.gradientType === 'radial') {
    const shiftX = Math.round(25 + (angleDeg % 90) * 0.55);
    return `radial-gradient(circle at ${shiftX}% 35%, ${stops})`;
  }
  return `linear-gradient(${angleDeg}deg, ${stops})`;
}

export function buildSectionBackgroundCss(style?: SectionStyleConfig | null): string {
  if (!style) return 'none';
  const angle = style.scrollRotateEnabled ? style.scrollAngleStart : style.gradientAngle;
  return buildSectionBackgroundCssAtAngle(style, angle);
}

export function hasSectionCustomBg(style?: SectionStyleConfig | null): boolean {
  if (!style) return false;
  return Boolean(style.gradientEnabled || style.bgColor.trim());
}

export function getActiveDevice(
  viewportMode: 'desktop' | 'tablet' | 'mobile'
): DeviceKey {
  return viewportMode === 'mobile' ? 'mobile' : 'desktop';
}

export function resolveOverlayForDevice(
  ov: OverlayLayer,
  device: DeviceKey
): { x: number; y: number; width: number; rotation: number; visible: boolean } {
  if (device === 'mobile' && ov.mobile) {
    return {
      x: ov.mobile.x,
      y: ov.mobile.y,
      width: ov.mobile.width,
      rotation: ov.mobile.rotation,
      visible: ov.mobile.visible,
    };
  }
  return {
    x: ov.x,
    y: ov.y,
    width: ov.width,
    rotation: ov.rotation,
    visible: ov.visible,
  };
}

export function escapeHtml(str: string): string {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateImportedState(
  raw: unknown,
  fallback: PortfolioEditorState
): { ok: true; state: PortfolioEditorState } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'File JSON tidak valid.' };
  }
  const obj = raw as Partial<PortfolioEditorState>;
  if (!obj.profile || !obj.theme || !obj.hero) {
    return {
      ok: false,
      error: 'Struktur JSON tidak memiliki bagian profile, hero, atau theme.',
    };
  }
  const merged: PortfolioEditorState = {
    ...fallback,
    ...obj,
    profile: { ...fallback.profile, ...obj.profile },
    hero: { ...fallback.hero, ...obj.hero },
    theme: {
      ...fallback.theme,
      ...obj.theme,
      futuristicMotion:
        typeof obj.theme.futuristicMotion === 'boolean'
          ? obj.theme.futuristicMotion
          : fallback.theme.futuristicMotion,
      globalImageEffects: {
        ...fallback.theme.globalImageEffects,
        ...(obj.theme.globalImageEffects || {}),
      },
      colorGradient: {
        ...fallback.theme.colorGradient,
        ...(obj.theme.colorGradient || {}),
      },
      transparentGradient: {
        ...fallback.theme.transparentGradient,
        ...(obj.theme.transparentGradient || {}),
      },
      backgroundImage: {
        ...fallback.theme.backgroundImage,
        ...(obj.theme.backgroundImage || {}),
      },
      responsive: {
        desktop: {
          ...DEFAULT_RESPONSIVE_LAYOUT.desktop,
          ...(fallback.theme.responsive?.desktop || {}),
          ...(obj.theme.responsive?.desktop || {}),
        },
        mobile: {
          ...DEFAULT_RESPONSIVE_LAYOUT.mobile,
          ...(fallback.theme.responsive?.mobile || {}),
          ...(obj.theme.responsive?.mobile || {}),
        },
      },
    },
    lanyard: { ...fallback.lanyard, ...(obj.lanyard || {}) },
    visibility: { ...fallback.visibility, ...(obj.visibility || {}) },
    sectionStyles: SECTION_KEYS.reduce(
      (acc, key) => {
        const fbSec = fallback.sectionStyles?.[key] || DEFAULT_SECTION_STYLE;
        const inSec = obj.sectionStyles?.[key];
        acc[key] = {
          ...DEFAULT_SECTION_STYLE,
          ...fbSec,
          ...(inSec || {}),
          desktop: {
            ...DEFAULT_SECTION_DEVICE_OVERRIDE,
            ...(fbSec.desktop || {}),
            ...(inSec?.desktop || {}),
          },
          mobile: {
            ...DEFAULT_SECTION_DEVICE_OVERRIDE,
            ...(fbSec.mobile || {}),
            ...(inSec?.mobile || {}),
          },
        };
        return acc;
      },
      {} as Record<SectionKey, SectionStyleConfig>
    ),
    contact: { ...fallback.contact, ...(obj.contact || {}) },
    projects: Array.isArray(obj.projects) ? obj.projects : fallback.projects,
    photos: Array.isArray(obj.photos) ? obj.photos : fallback.photos,
    videos: Array.isArray(obj.videos) ? obj.videos : fallback.videos,
    services: Array.isArray(obj.services) ? obj.services : fallback.services,
    experience: Array.isArray(obj.experience) ? obj.experience : fallback.experience,
    values: Array.isArray(obj.values) ? obj.values : fallback.values,
    overlays: Array.isArray(obj.overlays) ? obj.overlays : fallback.overlays,
  };
  return { ok: true, state: merged };
}

export function generateCssTokens(state: PortfolioEditorState): string {
  const { theme } = state;
  const filterCss = buildImageFilterCss(theme.globalImageEffects);
  const gradCss = buildColorGradientCss(theme);
  const transGradCss = buildTransparentGradientCss(theme);
  const bgImg = theme.backgroundImage;
  const bgImgCss =
    bgImg.enabled && bgImg.src ? `url("${bgImg.src.replace(/"/g, '\\"')}")` : 'none';
  return `/* Generated by Folio Studio — ${state.profile.fullName} */
:root {
  --bg-canvas: ${theme.background};
  --bg-surface: ${theme.surface};
  --text-ink: ${theme.ink};
  --text-muted: ${theme.muted};
  --accent: ${theme.accent};
  --accent-ink: ${getContrastInk(theme.accent)};
  --bg-dark: ${theme.darkSection};
  --border-line: ${theme.border};
  --font-display: ${theme.headingFont};
  --font-body: ${theme.bodyFont};
  --heading-tracking: ${theme.headingTracking}em;
  --radius-card: ${getRadiusPx(theme.borderRadius)};
  --radius-button: ${getButtonRadiusPx(theme.borderRadius)};
  --media-filter: ${filterCss};
  --bg-color-gradient: ${gradCss};
  --bg-transparent-gradient: ${transGradCss};
  --bg-image: ${bgImgCss};
  --bg-image-opacity: ${bgImg.opacity / 100};
  --bg-image-blur: ${bgImg.blur}px;
  --section-opacity: ${bgImg.sectionOpacity / 100};
}

body {
  background-color: var(--bg-canvas);
  background-image: ${
    [transGradCss, gradCss].filter((v) => v !== 'none').join(', ') || 'none'
  };
  color: var(--text-ink);
  font-family: var(--font-body);
}

h1, h2, h3, .font-display {
  font-family: var(--font-display);
  letter-spacing: var(--heading-tracking);
}

img.portfolio-media {
  filter: var(--media-filter);
  border-radius: var(--radius-card);
}
`;
}

export function generateTsDataModule(state: PortfolioEditorState): string {
  return `// Auto-exported by Folio Studio — drop into src/data/portfolioData.ts
export const EXPORTED_PORTFOLIO = ${JSON.stringify(
    {
      profile: state.profile,
      hero: state.hero,
      theme: state.theme,
      lanyard: state.lanyard,
      projects: state.projects,
      photos: state.photos,
      videos: state.videos,
      services: state.services,
      experience: state.experience,
      values: state.values,
      contact: state.contact,
    },
    null,
    2
  )} as const;
`;
}

export function generateStandaloneHtml(state: PortfolioEditorState): string {
  const { profile, hero, theme, projects, services, experience, values, contact, visibility } = state;
  const accentInk = getContrastInk(theme.accent);
  const mediaFilter = buildImageFilterCss(theme.globalImageEffects);
  const radius = getRadiusPx(theme.borderRadius);
  const btnRadius = getButtonRadiusPx(theme.borderRadius);
  const headlineTransform = theme.headlineEffect === 'uppercase' ? 'uppercase' : 'none';
  const headlineShadow =
    theme.headlineEffect === 'shadow' ? '0 10px 30px rgba(0,0,0,0.16)' : 'none';
  const headlineOutline =
    theme.headlineEffect === 'outline'
      ? `-webkit-text-stroke: 2px ${theme.ink}; color: transparent;`
      : `color: ${theme.ink};`;

  const projectsHtml = projects
    .map(
      (p) => `
      <article class="card">
        <div class="media-wrap">
          <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" class="media" />
        </div>
        <p class="meta">${escapeHtml(p.number)} / ${escapeHtml(p.category)} · ${escapeHtml(p.year)}</p>
        <h3>${escapeHtml(p.title)}</h3>
        <p class="desc">${escapeHtml(p.shortDescription)}</p>
      </article>`
    )
    .join('\n');

  const servicesHtml = services
    .map(
      (s) => `
      <div class="service-row">
        <span class="num">${escapeHtml(s.number)}</span>
        <div>
          <h3>${escapeHtml(s.title)}</h3>
          <p class="desc">${escapeHtml(s.description)}</p>
        </div>
      </div>`
    )
    .join('\n');

  const expHtml = experience
    .map(
      (e) => `
      <div class="exp-row">
        <div class="meta">${escapeHtml(e.period)} · ${escapeHtml(e.role)}</div>
        <h3>${escapeHtml(e.organization)}</h3>
        <p class="desc">${escapeHtml(e.description)}</p>
      </div>`
    )
    .join('\n');

  const valuesHtml = values
    .map(
      (v) => `
      <div class="val-card">
        <span class="meta">${escapeHtml(v.number)}</span>
        <h3>${escapeHtml(v.title)}</h3>
        <p class="desc">${escapeHtml(v.description)}</p>
      </div>`
    )
    .join('\n');

  const gradCss = buildColorGradientCss(theme);
  const transGradCss = buildTransparentGradientCss(theme);
  const bgImg = theme.backgroundImage;
  const customBackdrop = hasCustomBackdrop(theme);
  const sectionAlpha = Math.max(0, Math.min(1, bgImg.sectionOpacity / 100));
  // Zero white haze: when a custom backdrop is active and sectionOpacity is 0, keep sections completely transparent
  const surfaceBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.surface, sectionAlpha)
      : 'transparent'
    : theme.surface;
  const baseSectionBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.background, sectionAlpha)
      : 'transparent'
    : 'transparent';
  const navBg = customBackdrop
    ? sectionAlpha > 0
      ? hexToRgba(theme.background, Math.min(1, sectionAlpha + 0.15))
      : hexToRgba(getContrastInk(theme.ink) === '#F5F5F2' ? '#FFFFFF' : '#0B0B0D', 0.88)
    : 'var(--bg)';
  const bgLayersHtml = customBackdrop
    ? `<div class="backdrop-stack" aria-hidden="true">${
        gradCss !== 'none' ? `<div class="backdrop-color-grad" id="scrollGlobalGrad"></div>` : ''
      }${
        bgImg.enabled && bgImg.src
          ? `<div class="backdrop-img"></div>`
          : ''
      }${
        transGradCss !== 'none' ? `<div class="backdrop-trans-grad"></div>` : ''
      }</div>`
    : '';

  const secStyleOf = (key: SectionKey): SectionStyleConfig => ({
    ...DEFAULT_SECTION_STYLE,
    ...(state.sectionStyles?.[key] || {}),
  });
  const secInlineStyle = (key: SectionKey, defaultDark = false): string => {
    const s = secStyleOf(key);
    const parts: string[] = [];
    const grad = buildSectionBackgroundCss(s);
    if (grad !== 'none') {
      parts.push(`background-image:${grad}`);
      parts.push(`background-color:${s.gradientStart}`);
    } else if (s.bgColor.trim()) {
      parts.push(`background-color:${escapeHtml(s.bgColor)}`);
    } else if (defaultDark) {
      parts.push('background-color:var(--dark)');
    }
    if (s.textColor.trim()) {
      parts.push(`color:${escapeHtml(s.textColor)}`);
      parts.push(`--sec-muted:${escapeHtml(hexToRgba(s.textColor, 0.78))}`);
    } else if (defaultDark) {
      parts.push('color:#F5F5F2');
      parts.push('--sec-muted:rgba(245,245,242,0.78)');
    }
    if (s.accentColor.trim()) {
      parts.push(`--sec-accent:${escapeHtml(s.accentColor)}`);
    }
    if (s.desktop?.paddingY != null) {
      parts.push(`padding-top:${s.desktop.paddingY}px;padding-bottom:${s.desktop.paddingY}px`);
    }
    if (s.desktop?.textAlign && s.desktop.textAlign !== 'inherit') {
      parts.push(`text-align:${s.desktop.textAlign}`);
    }
    return parts.join(';');
  };
  const secDataAttrs = (key: SectionKey): string => {
    const s = secStyleOf(key);
    if (!s.gradientEnabled || !s.scrollRotateEnabled) return '';
    return ` data-sg-type="${s.gradientType}" data-sg-start="${s.scrollAngleStart}" data-sg-end="${s.scrollAngleEnd}" data-sg-c1="${escapeHtml(s.gradientStart)}" data-sg-c2="${escapeHtml(s.useMidColor ? s.gradientMid : '')}" data-sg-c3="${escapeHtml(s.gradientEnd)}"`;
  };
  const respDesktop = theme.responsive?.desktop || DEFAULT_RESPONSIVE_LAYOUT.desktop;
  const respMobile = theme.responsive?.mobile || DEFAULT_RESPONSIVE_LAYOUT.mobile;
  const secMobileCss = SECTION_KEYS.map((key) => {
    const s = secStyleOf(key);
    const rules: string[] = [];
    if (s.mobile?.hidden) rules.push('display:none!important;');
    if (s.mobile?.paddingY != null)
      rules.push(`padding-top:${s.mobile.paddingY}px!important;padding-bottom:${s.mobile.paddingY}px!important;`);
    if (s.mobile?.textAlign && s.mobile.textAlign !== 'inherit')
      rules.push(`text-align:${s.mobile.textAlign}!important;`);
    return rules.length > 0 ? `.sec-${key}{${rules.join('')}}` : '';
  })
    .filter(Boolean)
    .join('\n      ');
  const secDesktopHideCss = SECTION_KEYS.filter((k) => secStyleOf(k).desktop?.hidden)
    .map((k) => `.sec-${k}{display:none!important;}`)
    .join('\n    ');
  const overlayMobileCss = (state.overlays || [])
    .filter((ov) => ov.mobile)
    .map(
      (ov) =>
        `.ov-${ov.id.replace(/[^a-zA-Z0-9_-]/g, '')}{left:${ov.mobile!.x}%!important;top:${ov.mobile!.y}%!important;width:${ov.mobile!.width}px!important;transform:translate(-50%,-50%) rotate(${ov.mobile!.rotation}deg)!important;${ov.mobile!.visible ? '' : 'display:none!important;'}}`
    )
    .join('\n      ');
  const secHeadingStyle = (key: SectionKey): string => {
    const s = secStyleOf(key);
    if (!s.textBgEnabled) return '';
    const ink = getContrastInk(s.textBgColor);
    return `display:inline-block;background:${escapeHtml(s.textBgColor)};color:${ink};padding:0.14em 0.38em;border-radius:10px;`;
  };
  const secAnimClass = (key: SectionKey): string => {
    if (theme.reducedMotion || !theme.futuristicMotion) return '';
    const anim = secStyleOf(key).animation;
    return anim && anim !== 'none' ? ` fx-${escapeHtml(anim)}` : '';
  };

  const ly = state.lanyard;
  const templateId = ly.template || 'editorial-pass';
  const strapBg = ly.strapBgColor || '#151515';
  const strapTextClr = ly.strapTextColor || '#F5F5F2';
  const strapAccent = ly.strapAccentColor || theme.accent;
  const strapAccentInk = getContrastInk(strapAccent);
  const clipClr = ly.clipColor || '#D0D4D8';
  const displayName = ly.cardName?.trim() || profile.fullName;
  const displayRole = ly.cardRole?.trim() || profile.role;
  const displayTagline = ly.cardTagline?.trim() || profile.disciplines;
  const backInk = getContrastInk(ly.backBg);
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'ID';
  const strapRepeat = `${ly.strapText}   ✦   `.repeat(4);

  const overlaysHtml = (state.overlays || [])
    .filter((ov) => ov.visible && ov.src)
    .sort((a, b) => a.zIndex - b.zIndex)
    .map(
      (ov) =>
        `<div class="overlay-layer ov-${escapeHtml(ov.id.replace(/[^a-zA-Z0-9_-]/g, ''))}" style="--ov-rot:${ov.rotation}deg;left:${ov.x}%;top:${ov.y}%;width:${ov.width}px;z-index:${
          ov.zIndex + 20
        };transform:translate(-50%,-50%) rotate(${ov.rotation}deg);opacity:${
          ov.opacity / 100
        };mix-blend-mode:${ov.blendMode};border-radius:${ov.borderRadius}px;${
          ov.shadow ? 'box-shadow:0 22px 48px rgba(0,0,0,0.28);' : ''
        }"><img src="${escapeHtml(ov.src)}" alt="${escapeHtml(ov.name)}" style="${
          ov.filter ? `filter:${escapeHtml(ov.filter)};` : ''
        }" /></div>`
    )
    .join('\n  ');

  const cardBgHtml = ly.cardBgImage
    ? `<div class="lanyard-card-bg" style="background-image:url('${escapeHtml(
        ly.cardBgImage
      )}');opacity:${(ly.cardBgOpacity ?? 45) / 100};filter:blur(${
        ly.cardBgBlur ?? 0
      }px);"></div>`
    : '';

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(profile.fullName)} — ${escapeHtml(profile.role)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=JetBrains+Mono:wght@400;500;700&family=Playfair+Display:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: ${theme.background};
      --surface: ${surfaceBg};
      --ink: ${theme.ink};
      --muted: ${theme.muted};
      --accent: ${theme.accent};
      --accent-ink: ${accentInk};
      --dark: ${theme.darkSection};
      --border: ${theme.border};
      --radius: ${radius};
      --btn-radius: ${btnRadius};
      --filter: ${mediaFilter};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { position: relative; background: var(--bg); color: var(--ink); font-family: ${theme.bodyFont}; line-height: 1.6; overflow-x: hidden; }
    .backdrop-stack { position: fixed; inset: 0; z-index: -1; pointer-events: none; overflow: hidden; }
    .backdrop-color-grad { position: absolute; inset: 0; background: ${gradCss}; }
    .backdrop-img { position: absolute; inset: -24px; background-image: url("${escapeHtml(bgImg.src)}"); background-size: ${bgImg.size}; background-position: ${bgImg.position}; background-repeat: ${bgImg.repeat}; opacity: ${bgImg.opacity / 100}; filter: blur(${bgImg.blur}px); mix-blend-mode: ${bgImg.blendMode}; }
    .backdrop-trans-grad { position: absolute; inset: 0; background: ${transGradCss}; }
    a { color: inherit; text-decoration: none; }
    .container { max-width: 1280px; margin: 0 auto; padding: 0 24px; }
    header { position: sticky; top: 0; background: ${navBg}; border-bottom: 1px solid var(--border); z-index: 40; }
    .nav { display: flex; justify-content: space-between; align-items: center; height: 68px; }
    .brand { font-family: ${theme.headingFont}; font-weight: 800; font-size: 1.25rem; }
    .btn { display: inline-flex; align-items: center; padding: 12px 24px; border-radius: var(--btn-radius); font-weight: 600; font-size: 0.9rem; background: var(--ink); color: var(--bg); transition: 0.2s; }
    .btn:hover { background: var(--accent); color: var(--accent-ink); }
    .hero-band { position: relative; overflow: hidden; }
    .hero-band .desc { color: var(--sec-muted, var(--muted)); }
    .hero-band .meta { color: var(--sec-accent, var(--sec-muted, var(--muted))); }
    .hero { padding: 0 0 56px; display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 36px; align-items: center; min-height: min(680px, calc(100vh - 68px)); }
    .hero-copy { padding: 64px 0 32px; }
    .hero h1 { font-family: ${theme.headingFont}; font-size: clamp(2.8rem, 6vw, 5rem); line-height: 0.96; letter-spacing: ${theme.headingTracking}em; text-transform: ${headlineTransform}; text-shadow: ${headlineShadow}; ${headlineOutline} }

    /* Interactive Hanging Lanyard Stage */
    .lanyard-stage { position: relative; width: 100%; height: 590px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; overflow: hidden; user-select: none; -webkit-user-select: none; touch-action: none; }
    .lanyard-rig { position: absolute; inset: 0; pointer-events: none; }
    .lanyard-strap {
      position: absolute;
      top: -120px;
      left: 50%;
      width: 34px;
      height: 290px;
      margin-left: -17px;
      transform-origin: top center;
      background:
        repeating-linear-gradient(45deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 4px),
        ${strapBg};
      border-left: 2px solid ${strapAccent};
      border-right: 2px solid ${strapAccent};
      box-shadow: 0 10px 24px rgba(0,0,0,0.22);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      will-change: transform, height;
    }
    .lanyard-strap-text {
      writing-mode: vertical-rl;
      transform: rotate(180deg);
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.16em;
      color: ${strapTextClr};
      white-space: nowrap;
      opacity: 0.92;
    }
    .lanyard-mover {
      position: absolute;
      top: 162px;
      left: 50%;
      width: 286px;
      margin-left: -143px;
      transform-origin: 50% 0px;
      pointer-events: auto;
      cursor: grab;
      will-change: transform;
      perspective: 1100px;
    }
    .lanyard-mover.dragging { cursor: grabbing; }
    .lanyard-hardware {
      display: flex;
      flex-direction: column;
      align-items: center;
      margin-bottom: -8px;
      position: relative;
      z-index: 5;
    }
    .lanyard-crimp {
      width: 40px;
      height: 18px;
      border-radius: 3px;
      background: linear-gradient(180deg, #27272a 0%, #111113 100%);
      border: 1px solid rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: space-around;
      padding: 0 6px;
      box-shadow: 0 3px 6px rgba(0,0,0,0.35);
    }
    .lanyard-rivet { width: 4px; height: 4px; border-radius: 999px; background: ${clipClr}; }
    .lanyard-ring {
      width: 20px;
      height: 20px;
      border-radius: 999px;
      border: 3.5px solid ${clipClr};
      margin-top: -3px;
      box-shadow: inset 0 1px 2px rgba(0,0,0,0.3), 0 2px 6px rgba(0,0,0,0.22);
    }
    .lanyard-clasp {
      width: 14px;
      height: 22px;
      border-radius: 5px;
      background: ${clipClr};
      margin-top: -5px;
      box-shadow: inset 2px 0 3px rgba(255,255,255,0.35), inset -2px 0 3px rgba(0,0,0,0.28), 0 3px 8px rgba(0,0,0,0.25);
    }
    .lanyard-card-flipper {
      position: relative;
      width: 286px;
      height: 416px;
      transform-style: preserve-3d;
      transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .lanyard-card-flipper.flipped { transform: rotateY(180deg); }
    .lanyard-face {
      position: absolute;
      inset: 0;
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
      border-radius: var(--radius);
      padding: 16px;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: 0 26px 56px rgba(0,0,0,0.18), 0 4px 14px rgba(0,0,0,0.08);
      border: 1px solid rgba(17,17,17,0.14);
    }
    .lanyard-card-bg {
      position: absolute;
      inset: -12px;
      background-size: cover;
      background-position: center;
      pointer-events: none;
      z-index: 0;
    }
    .lanyard-face > *:not(.lanyard-card-bg) { position: relative; z-index: 1; }
    .lanyard-front {
      background: ${ly.cardBg};
      color: ${ly.cardText};
    }
    .lanyard-front.tpl-swiss-bold { border: 3px solid ${ly.cardText}; border-radius: 2px; }
    .lanyard-front.tpl-backstage-vip { border-left: 16px solid ${strapAccent}; }
    .lanyard-front.tpl-transparent-acrylic { border: 2px solid rgba(255,255,255,0.75); box-shadow: inset 0 0 24px rgba(255,255,255,0.45), 0 26px 56px rgba(0,0,0,0.14); }
    .lanyard-front.tpl-minimal-polaroid { padding: 14px 14px 28px; text-align: center; }
    .lanyard-front.tpl-cyber-studio { border: 1.5px solid ${strapAccent}; background-image: linear-gradient(${hexToRgba(strapAccent, 0.08)} 1px, transparent 1px), linear-gradient(90deg, ${hexToRgba(strapAccent, 0.08)} 1px, transparent 1px); background-size: 20px 20px; }
    .lanyard-back {
      background: ${ly.backBg};
      color: ${backInk};
      transform: rotateY(180deg);
      justify-content: space-between;
    }
    .overlay-layer { position: absolute; pointer-events: none; overflow: hidden; }
    .overlay-layer img { display: block; width: 100%; height: auto; object-fit: cover; }
    .lanyard-slot {
      width: 44px;
      height: 8px;
      border-radius: 999px;
      background: rgba(0,0,0,0.16);
      margin: 0 auto 10px;
      box-shadow: inset 0 1px 2px rgba(0,0,0,0.3);
    }
    .lanyard-back .lanyard-slot { background: rgba(255,255,255,0.22); }
    .lanyard-head-meta {
      display: flex;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.1em;
      opacity: 0.72;
      margin-bottom: 10px;
    }
    .lanyard-photo-box {
      position: relative;
      width: 100%;
      flex: 1;
      min-height: 200px;
      border-radius: calc(var(--radius) * 0.65);
      overflow: hidden;
      background: rgba(128,128,128,0.14);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .lanyard-photo-box img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 22%;
      filter: var(--filter);
      pointer-events: none;
    }
    .lanyard-initials {
      position: absolute;
      font-family: ${theme.headingFont};
      font-size: 2.5rem;
      font-weight: 800;
      opacity: 0.45;
      display: none;
    }
    .lanyard-photo-box.no-img .lanyard-initials { display: block; }
    .pass-badge {
      margin-top: 10px;
      padding: 6px 8px;
      text-align: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      background: ${strapAccent};
      color: ${strapAccentInk};
      border-radius: 6px;
    }
    .lanyard-name-row {
      margin-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 8px;
    }
    .lanyard-name {
      font-family: ${theme.headingFont};
      font-size: 1.1rem;
      font-weight: 800;
      line-height: 1.05;
      text-transform: uppercase;
    }
    .lanyard-role {
      font-size: 10px;
      opacity: 0.7;
      margin-top: 2px;
    }
    .lanyard-barcode {
      margin-top: 8px;
      height: 18px;
      background: repeating-linear-gradient(90deg, currentColor 0 2px, transparent 2px 4px, currentColor 4px 5px, transparent 5px 8px, currentColor 8px 11px, transparent 11px 13px);
      opacity: 0.72;
      border-radius: 2px;
    }
    .lanyard-dock {
      position: relative;
      z-index: 10;
      margin-top: 14px;
      display: inline-flex;
      gap: 4px;
      padding: 5px;
      border-radius: 999px;
      background: rgba(255,255,255,0.92);
      border: 1px solid rgba(17,17,17,0.12);
      box-shadow: 0 8px 24px rgba(0,0,0,0.08);
    }
    .lanyard-dock button {
      border: 0;
      background: transparent;
      color: #111111;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11px;
      font-weight: 600;
      padding: 6px 12px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .lanyard-dock button:hover { background: rgba(17,17,17,0.08); }

    section { position: relative; padding: ${respDesktop.sectionPaddingY}px 0; border-top: 1px solid var(--border); background: ${baseSectionBg}; overflow: hidden; }
    section.alt { background: ${surfaceBg}; }
    section.dark { background: var(--dark); color: #F5F5F2; }
    section .meta { color: var(--sec-accent, var(--muted)); }
    .container { max-width: 1280px; margin: 0 auto; padding: 0 ${respDesktop.containerPaddingX}px; }
    .mg-scroll-bar { position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--accent); transform-origin: 0% 50%; transform: scaleX(var(--scroll-p, 0)); }
    /* Kinetic Motion Graphic Scroll-Reveal Animations */
    .fx-fade-up, .fx-blur-reveal, .fx-slide-left, .fx-scale-pop, .fx-kinetic-wipe, .fx-tilt-3d { transition: opacity 0.78s cubic-bezier(0.22,1,0.36,1), transform 0.78s cubic-bezier(0.22,1,0.36,1), filter 0.78s ease, clip-path 0.85s cubic-bezier(0.22,1,0.36,1); }
    .fx-fade-up { opacity: 0; transform: translate3d(0, 32px, 0); }
    .fx-blur-reveal { opacity: 0; filter: blur(10px); transform: scale(0.985); }
    .fx-slide-left { opacity: 0; transform: translate3d(-36px, 0, 0); }
    .fx-scale-pop { opacity: 0; transform: scale(0.92); }
    .fx-kinetic-wipe { opacity: 0.25; clip-path: inset(0 0 18% 0); transform: translate3d(0, 22px, 0); }
    .fx-tilt-3d { opacity: 0; transform: perspective(1000px) rotateX(12deg) translate3d(0, 30px, 0); transform-origin: center top; }
    .fx-in { opacity: 1 !important; transform: none !important; filter: none !important; clip-path: inset(0 0 0 0) !important; }
    .fx-futuristic-glow::after { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 2px; background: linear-gradient(90deg, transparent, var(--sec-accent, var(--accent)), transparent); animation: scanline 6.5s ease-in-out infinite; pointer-events: none; }
    @keyframes scanline { 0% { transform: translateY(-100%); opacity: 0; } 20%, 80% { opacity: 0.6; } 100% { transform: translateY(500px); opacity: 0; } }
    @keyframes ovfloat { 0%, 100% { transform: translate(-50%,-50%) rotate(var(--ov-rot, 0deg)) translateY(0); } 50% { transform: translate(-50%,-50%) rotate(var(--ov-rot, 0deg)) translateY(-8px); } }
    ${theme.futuristicMotion && !theme.reducedMotion ? '.overlay-layer { animation: ovfloat 5.5s ease-in-out infinite; }' : ''}
    ${secDesktopHideCss}
    h2 { font-family: ${theme.headingFont}; font-size: clamp(2rem, 4.4vw, 3.8rem); line-height: 1; letter-spacing: ${theme.headingTracking}em; margin-bottom: 24px; }
    h3 { font-family: ${theme.headingFont}; font-size: 1.4rem; margin: 6px 0; }
    .meta { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--muted); }
    .dark .meta { color: #A8A8A2; }
    .desc { color: var(--muted); font-size: 0.95rem; }
    .dark .desc { color: #B8B8B2; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 28px; margin-top: 28px; }
    .media-wrap { overflow: hidden; border-radius: var(--radius); background: var(--surface); aspect-ratio: 4/3; }
    .media { width: 100%; height: 100%; object-fit: cover; filter: var(--filter); }
    .service-row, .exp-row { padding: 24px 0; border-bottom: 1px solid var(--border); display: flex; gap: 24px; align-items: baseline; }
    .service-row .num { font-family: ${theme.headingFont}; font-size: 2rem; font-weight: 800; color: var(--muted); }
    .val-card { padding: 24px; border: 1px solid var(--border); border-radius: var(--radius); }
    footer { background: var(--dark); color: #A3A39D; padding: 28px 0; border-top: 1px solid rgba(255,255,255,0.12); font-size: 12px; }
    @media (max-width: 768px) {
      .container { padding: 0 ${respMobile.containerPaddingX}px; }
      section { padding: ${respMobile.sectionPaddingY}px 0; }
      .hero { grid-template-columns: 1fr; padding: 12px 0 36px; }
      .hero-copy { padding: 24px 0 8px; }
      .hero h1 { font-size: clamp(2.1rem, 9vw, 3.2rem); }
      .lanyard-stage { height: ${Math.max(320, respMobile.lanyardHeight)}px; }
      .grid { grid-template-columns: ${respMobile.gridCols === 1 ? '1fr' : respMobile.gridCols === 2 ? 'repeat(2,1fr)' : '1fr'}; }
      ${secMobileCss}
      ${overlayMobileCss}
    }
  </style>
</head>
<body>
  ${bgLayersHtml}
  <header>
    <div class="container nav">
      <a class="brand" href="#top">${escapeHtml(profile.brandWordmark)}</a>
      <a class="btn" href="#contact">Contact</a>
    </div>
    ${theme.futuristicMotion && !theme.reducedMotion ? '<div class="mg-scroll-bar" aria-hidden="true"></div>' : ''}
  </header>
  <main id="top">
    ${
      visibility.hero
        ? `<div class="hero-band sec-hero${secAnimClass('hero')}" style="${secInlineStyle('hero')}"${secDataAttrs('hero')}><div class="container hero">
      <div class="hero-copy">
        <p class="meta" style="margin-bottom:14px">${escapeHtml(hero.tagline)}</p>
        <h1 style="${secHeadingStyle('hero')}">${escapeHtml(hero.headlineLine1)}<br/>${escapeHtml(hero.headlineLine2)}</h1>
        <p class="desc" style="margin:20px 0 28px;max-width:460px">${escapeHtml(hero.subheadline)}</p>
        <a class="btn" href="#work">${escapeHtml(hero.primaryCta)}</a>
        <p class="meta" style="margin-top:20px;opacity:0.8">${escapeHtml(hero.hintText)}</p>
      </div>
      <div class="lanyard-stage" id="lanyardStage">
        <div class="lanyard-rig">
          <div class="lanyard-strap" id="lanyardStrap">
            <span class="lanyard-strap-text">${escapeHtml(strapRepeat)}</span>
          </div>
          <div class="lanyard-mover" id="lanyardMover" title="Seret untuk mengayunkan, klik dua kali untuk membalik">
            <div class="lanyard-hardware">
              <div class="lanyard-crimp"><span class="lanyard-rivet"></span><span class="lanyard-rivet"></span></div>
              <div class="lanyard-ring"></div>
              <div class="lanyard-clasp"></div>
            </div>
            <div class="lanyard-card-flipper" id="lanyardFlipper">
              <div class="lanyard-face lanyard-front tpl-${escapeHtml(templateId)}">
                ${cardBgHtml}
                <div class="lanyard-slot"></div>
                <div class="lanyard-head-meta">
                  <span>${escapeHtml(ly.badgeLabel)}</span>
                  <span>${escapeHtml(ly.badgeYear)}</span>
                </div>
                <div class="lanyard-photo-box" id="lanyardPhotoBox">
                  <img src="${escapeHtml(profile.portrait)}" alt="${escapeHtml(displayName)}" onerror="this.style.display='none';this.parentElement.classList.add('no-img');" />
                  <span class="lanyard-initials">${escapeHtml(initials)}</span>
                </div>
                <div class="pass-badge">${escapeHtml(displayTagline)}</div>
                <div class="lanyard-name-row">
                  <div>
                    <div class="lanyard-name">${escapeHtml(displayName)}</div>
                    <div class="lanyard-role">${escapeHtml(displayRole)}</div>
                    ${
                      ly.cardCustomLine1
                        ? `<div style="font-family:'JetBrains Mono',monospace;font-size:8px;font-weight:700;margin-top:3px;color:${strapAccent}">${escapeHtml(ly.cardCustomLine1)}</div>`
                        : ''
                    }
                  </div>
                  <span class="meta" style="font-size:8px">${escapeHtml(ly.cardCustomLine2 || profile.editionCode)}</span>
                </div>
                <div class="lanyard-barcode" aria-hidden="true"></div>
              </div>
              <div class="lanyard-face lanyard-back">
                ${cardBgHtml}
                <div>
                  <div class="lanyard-slot"></div>
                  <div class="lanyard-head-meta" style="color:${strapAccent}">
                    <span>${escapeHtml(ly.backTitle || 'ALL ACCESS CREATIVE')}</span>
                    <span>${escapeHtml(profile.editionCode)}</span>
                  </div>
                  <div style="margin-top:26px">
                    <div style="width:42px;height:4px;background:${strapAccent};margin-bottom:16px"></div>
                    <div class="lanyard-name" style="font-size:1.45rem">${escapeHtml(displayName)}</div>
                    <div class="lanyard-role" style="font-size:11px;margin-top:6px">${escapeHtml(displayRole)}</div>
                    <p style="font-size:11px;opacity:0.78;margin-top:16px;line-height:1.5">${escapeHtml(ly.backNote || hero.tagline)}</p>
                  </div>
                </div>
                <div style="border-top:1px solid rgba(255,255,255,0.16);padding-top:12px;font-family:'JetBrains Mono',monospace;font-size:9px;opacity:0.85;line-height:1.7">
                  <div>${escapeHtml(profile.email)}</div>
                  <div>${escapeHtml(profile.whatsapp)}</div>
                  <div style="color:${strapAccent}">${escapeHtml(profile.location)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="lanyard-dock">
          <button type="button" id="btnFlip">Flip Pass</button>
          <button type="button" id="btnSwing">Swing</button>
          <button type="button" id="btnReset">Reset</button>
        </div>
      </div>
    </div></div>`
        : ''
    }
    ${
      visibility.about
        ? `<section class="alt sec-about${secAnimClass('about')}" style="${secInlineStyle('about')}"${secDataAttrs('about')}><div class="container">
      <p class="meta">01. About</p>
      <h2 style="${secHeadingStyle('about')}">${escapeHtml(profile.aboutHeading)}</h2>
      ${profile.aboutParagraphs.map((p) => `<p class="desc" style="max-width:680px;margin-bottom:12px">${escapeHtml(p)}</p>`).join('')}
    </div></section>`
        : ''
    }
    ${
      visibility.work
        ? `<section id="work" class="sec-work ${secAnimClass('work').trim()}" style="${secInlineStyle('work')}"${secDataAttrs('work')}><div class="container">
      <p class="meta">02. Selected Works</p>
      <h2 style="${secHeadingStyle('work')}">Selected Works</h2>
      <div class="grid">${projectsHtml}</div>
    </div></section>`
        : ''
    }
    ${
      visibility.services
        ? `<section class="alt sec-services${secAnimClass('services')}" style="${secInlineStyle('services')}"${secDataAttrs('services')}><div class="container">
      <p class="meta">05. Services</p>
      <h2 style="${secHeadingStyle('services')}">Creative Services</h2>
      ${servicesHtml}
    </div></section>`
        : ''
    }
    ${
      visibility.experience
        ? `<section class="sec-experience ${secAnimClass('experience').trim()}" style="${secInlineStyle('experience')}"${secDataAttrs('experience')}><div class="container">
      <p class="meta">06. Experience</p>
      <h2 style="${secHeadingStyle('experience')}">Experience &amp; Contribution</h2>
      ${expHtml}
    </div></section>`
        : ''
    }
    ${
      visibility.values
        ? `<section class="alt sec-values${secAnimClass('values')}" style="${secInlineStyle('values')}"${secDataAttrs('values')}><div class="container">
      <p class="meta">08. Values</p>
      <h2 style="${secHeadingStyle('values')}">${escapeHtml(state.valuesHeading)}</h2>
      <div class="grid">${valuesHtml}</div>
    </div></section>`
        : ''
    }
    ${
      visibility.contact
        ? `<section id="contact" class="dark sec-contact${secAnimClass('contact')}" style="${secInlineStyle('contact', true)}"${secDataAttrs('contact')}><div class="container">
      <p class="meta" style="color:var(--sec-accent, var(--accent))">09. Contact</p>
      <h2 style="${secHeadingStyle('contact')}">${escapeHtml(contact.heading)}</h2>
      <p class="desc" style="max-width:520px;margin-bottom:24px">${escapeHtml(contact.description)}</p>
      <p style="font-size:1.4rem;font-weight:700;margin-bottom:6px">${escapeHtml(profile.email)}</p>
      <p class="meta">${escapeHtml(profile.whatsapp)} · ${escapeHtml(profile.location)}</p>
    </div></section>`
        : ''
    }
  </main>
  ${overlaysHtml}
  <footer>
    <div class="container">© ${new Date().getFullYear()} ${escapeHtml(profile.fullName)} — Exported via Folio Studio</div>
  </footer>
  <script>
    (function () {
      var mover = document.getElementById('lanyardMover');
      var strap = document.getElementById('lanyardStrap');
      var flipper = document.getElementById('lanyardFlipper');
      if (!mover || !strap || !flipper) return;

      var x = 0, y = 0, vx = 2.8, vy = 0, angle = 0;
      var dragging = false, startX = 0, startY = 0, baseX = 0, baseY = 0;
      var lastTime = performance.now();
      var damping = ${Number(state.lanyard.damping) || 0.965};
      var stiffness = ${(Number(state.lanyard.gravity) || 16.5) * 0.008};

      function step(now) {
        var dt = Math.min(2, (now - lastTime) / 16.67);
        lastTime = now;
        if (!dragging) {
          var idle = Math.sin(now * 0.0014) * 4;
          var ax = (-x + idle) * stiffness;
          var ay = (-y) * (stiffness * 1.4);
          vx = (vx + ax * dt) * Math.pow(damping, dt);
          vy = (vy + ay * dt) * Math.pow(damping, dt);
          x += vx * dt;
          y += vy * dt;
        }
        var targetAngle = Math.max(-28, Math.min(28, -x * 0.14 - vx * 0.7));
        angle += (targetAngle - angle) * 0.18;
        mover.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + angle.toFixed(2) + 'deg)';

        // Keep woven strap anchored from top edge down to clasp pivot
        var anchorY = -120;
        var targetX = x;
        var targetY = 170 + y;
        var dx = targetX;
        var dy = targetY - anchorY;
        var dist = Math.max(120, Math.hypot(dx, dy));
        var sAngle = -Math.atan2(dx, dy) * (180 / Math.PI);
        strap.style.height = dist.toFixed(1) + 'px';
        strap.style.transform = 'rotate(' + sAngle.toFixed(2) + 'deg)';

        requestAnimationFrame(step);
      }

      mover.addEventListener('pointerdown', function (e) {
        dragging = true;
        mover.classList.add('dragging');
        startX = e.clientX;
        startY = e.clientY;
        baseX = x;
        baseY = y;
        mover.setPointerCapture && mover.setPointerCapture(e.pointerId);
      });
      window.addEventListener('pointermove', function (e) {
        if (!dragging) return;
        var nx = Math.max(-180, Math.min(180, baseX + (e.clientX - startX)));
        var ny = Math.max(-45, Math.min(130, baseY + (e.clientY - startY)));
        vx = (nx - x) * 0.45;
        vy = (ny - y) * 0.45;
        x = nx;
        y = ny;
      });
      window.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        mover.classList.remove('dragging');
      });
      mover.addEventListener('dblclick', function () {
        flipper.classList.toggle('flipped');
      });
      var btnFlip = document.getElementById('btnFlip');
      var btnSwing = document.getElementById('btnSwing');
      var btnReset = document.getElementById('btnReset');
      if (btnFlip) btnFlip.addEventListener('click', function () { flipper.classList.toggle('flipped'); });
      if (btnSwing) btnSwing.addEventListener('click', function () { vx += (vx >= 0 ? 11 : -11); });
      if (btnReset) btnReset.addEventListener('click', function () { x = 0; y = 0; vx = 0; vy = 0; angle = 0; flipper.classList.remove('flipped'); });

      requestAnimationFrame(step);
    })();
    (function () {
      var nodes = document.querySelectorAll('.fx-fade-up, .fx-blur-reveal, .fx-slide-left, .fx-scale-pop, .fx-kinetic-wipe, .fx-tilt-3d');
      if (nodes.length) {
        if (!('IntersectionObserver' in window)) {
          nodes.forEach(function (n) { n.classList.add('fx-in'); });
        } else {
          var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                entry.target.classList.add('fx-in');
                io.unobserve(entry.target);
              }
            });
          }, { threshold: 0.1 });
          nodes.forEach(function (n) { io.observe(n); });
        }
      }
      // Auto-rotating gradient angles + scroll progress bar
      var globalGrad = document.getElementById('scrollGlobalGrad');
      var secGrads = document.querySelectorAll('[data-sg-start]');
      var gCfg = ${JSON.stringify({
        enabled: Boolean(theme.colorGradient.enabled && theme.colorGradient.scrollRotateEnabled),
        type: theme.colorGradient.type,
        start: theme.colorGradient.scrollAngleStart,
        end: theme.colorGradient.scrollAngleEnd,
        c1: hexToRgba(theme.colorGradient.colorStart, theme.colorGradient.opacity / 100),
        c2: theme.colorGradient.useMidColor
          ? hexToRgba(theme.colorGradient.colorMid, theme.colorGradient.opacity / 100)
          : '',
        c3: hexToRgba(theme.colorGradient.colorEnd, theme.colorGradient.opacity / 100),
      })};
      var ticking = false;
      function updateScrollFx() {
        ticking = false;
        var maxS = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var p = Math.max(0, Math.min(1, window.scrollY / maxS));
        document.documentElement.style.setProperty('--scroll-p', p.toFixed(4));
        if (globalGrad && gCfg.enabled) {
          var ga = gCfg.start + (gCfg.end - gCfg.start) * p;
          var gStops = gCfg.c2 ? gCfg.c1 + ', ' + gCfg.c2 + ', ' + gCfg.c3 : gCfg.c1 + ', ' + gCfg.c3;
          globalGrad.style.backgroundImage = gCfg.type === 'radial'
            ? 'radial-gradient(circle at ' + Math.round(25 + (ga % 90) * 0.55) + '% 35%, ' + gStops + ')'
            : 'linear-gradient(' + ga.toFixed(1) + 'deg, ' + gStops + ')';
        }
        secGrads.forEach(function (el) {
          var st = parseFloat(el.getAttribute('data-sg-start') || '2');
          var en = parseFloat(el.getAttribute('data-sg-end') || '90');
          var ang = st + (en - st) * p;
          var c1 = el.getAttribute('data-sg-c1') || '#000';
          var c2 = el.getAttribute('data-sg-c2') || '';
          var c3 = el.getAttribute('data-sg-c3') || '#000';
          var stops = c2 ? c1 + ', ' + c2 + ', ' + c3 : c1 + ', ' + c3;
          el.style.backgroundImage = el.getAttribute('data-sg-type') === 'radial'
            ? 'radial-gradient(circle at ' + Math.round(25 + (ang % 90) * 0.55) + '% 35%, ' + stops + ')'
            : 'linear-gradient(' + ang.toFixed(1) + 'deg, ' + stops + ')';
        });
      }
      window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(updateScrollFx); }
      }, { passive: true });
      updateScrollFx();
    })();
  </script>
</body>
</html>`;
}

async function urlToDataUrl(src: string): Promise<string> {
  if (!src || src.startsWith('data:') || /^https?:\/\//i.test(src)) return src;
  try {
    const res = await fetch(src);
    if (!res.ok) return src;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : src);
      reader.onerror = () => resolve(src);
      reader.readAsDataURL(blob);
    });
  } catch {
    return src;
  }
}

export async function inlineAssetsForHtmlExport(
  state: PortfolioEditorState
): Promise<PortfolioEditorState> {
  const [portrait, bgSrc, cardBgImage, projects, overlays] = await Promise.all([
    urlToDataUrl(state.profile.portrait),
    state.theme.backgroundImage.enabled
      ? urlToDataUrl(state.theme.backgroundImage.src)
      : Promise.resolve(state.theme.backgroundImage.src),
    state.lanyard.cardBgImage
      ? urlToDataUrl(state.lanyard.cardBgImage)
      : Promise.resolve(''),
    Promise.all(
      state.projects.map(async (p) => ({
        ...p,
        image: await urlToDataUrl(p.image),
      }))
    ),
    Promise.all(
      (state.overlays || []).map(async (ov) => ({
        ...ov,
        src: await urlToDataUrl(ov.src),
      }))
    ),
  ]);

  return {
    ...state,
    profile: { ...state.profile, portrait },
    lanyard: { ...state.lanyard, cardBgImage },
    theme: {
      ...state.theme,
      backgroundImage: {
        ...state.theme.backgroundImage,
        src: bgSrc,
      },
    },
    projects,
    overlays,
  };
}

export function triggerFileDownload(
  content: string | Blob,
  filename: string,
  mimeType: string
): void {
  const blob =
    content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
