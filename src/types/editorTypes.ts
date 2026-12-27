import {
  CREATIVE_VALUES,
  CREATOR_PROFILE,
  EDITING_STAGES,
  EXPERIENCE_ITEMS,
  PHOTOGRAPHY_ITEMS,
  SELECTED_PROJECTS,
  SERVICES_LIST,
  VIDEO_ITEMS,
  type ExperienceItem,
  type PhotoItem,
  type ProjectItem,
  type ServiceItem,
  type VideoItem,
} from '../data/portfolioData';

export interface ImageEffects {
  brightness: number; // 50 - 150
  contrast: number; // 50 - 160
  saturate: number; // 0 - 200
  grayscale: number; // 0 - 100
  sepia: number; // 0 - 100
  hueRotate: number; // -180 - 180
  blur: number; // 0 - 8
}

export interface GradientBackgroundConfig {
  enabled: boolean;
  type: 'linear' | 'radial';
  angle: number; // 0 - 360
  scrollRotateEnabled: boolean;
  scrollAngleStart: number; // 0 - 360 (default 2)
  scrollAngleEnd: number; // 0 - 360 (default 90)
  colorStart: string;
  colorMid: string;
  useMidColor: boolean;
  colorEnd: string;
  opacity: number; // 0 - 100
}

export type DeviceKey = 'desktop' | 'mobile';

export interface ResponsiveLayoutConfig {
  headingScale: number; // 0.55 - 1.35
  bodyScale: number; // 0.75 - 1.25
  sectionPaddingY: number; // 24 - 140 px
  containerPaddingX: number; // 12 - 64 px
  lanyardHeight: number; // 260 - 760 px
  gridCols: 'auto' | 1 | 2 | 3;
}

export interface SectionDeviceOverride {
  hidden: boolean;
  paddingY: number | null; // null = inherit global responsive
  textAlign: 'inherit' | 'left' | 'center' | 'right';
  headingScale: number; // 0.6 - 1.4
}

export interface TransparentGradientConfig {
  enabled: boolean;
  type: 'linear' | 'radial';
  angle: number; // 0 - 360
  color: string;
  startOpacity: number; // 0 - 100
  endOpacity: number; // 0 - 100
  midStop: number; // 10 - 100
}

export interface BackgroundImageConfig {
  enabled: boolean;
  src: string;
  size: 'cover' | 'contain' | 'auto';
  position: 'center' | 'top' | 'bottom';
  repeat: 'no-repeat' | 'repeat';
  opacity: number; // 0 - 100
  blur: number; // 0 - 20 px
  blendMode: 'normal' | 'multiply' | 'screen' | 'overlay';
  sectionOpacity: number; // 0 - 100
}

export interface ThemeConfig {
  background: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  darkSection: string;
  border: string;
  headingFont: string;
  bodyFont: string;
  headingTracking: number; // em e.g. -0.04
  borderRadius: 'sharp' | 'editorial' | 'rounded';
  headlineEffect: 'none' | 'shadow' | 'outline' | 'uppercase';
  globalImageEffects: ImageEffects;
  reducedMotion: boolean;
  futuristicMotion: boolean;
  colorGradient: GradientBackgroundConfig;
  transparentGradient: TransparentGradientConfig;
  backgroundImage: BackgroundImageConfig;
  responsive: Record<DeviceKey, ResponsiveLayoutConfig>;
}

export type LanyardTemplateId =
  | 'editorial-pass'
  | 'transparent-acrylic'
  | 'swiss-bold'
  | 'backstage-vip'
  | 'minimal-polaroid'
  | 'cyber-studio';

export interface LanyardConfig {
  template: LanyardTemplateId;
  badgeLabel: string;
  badgeYear: string;
  strapText: string;
  strapBgColor: string;
  strapTextColor: string;
  strapAccentColor: string;
  clipColor: string;
  cardBg: string;
  cardText: string;
  backBg: string;
  cardBgImage: string;
  cardBgOpacity: number; // 0 - 100
  cardBgBlur: number; // 0 - 16 px
  cardName: string; // optional override of profile.fullName
  cardRole: string; // optional override of profile.role
  cardTagline: string; // optional override of profile.disciplines
  cardCustomLine1: string; // extra front line
  cardCustomLine2: string; // extra front/footer badge line
  backTitle: string;
  backNote: string;
  gravity: number;
  damping: number;
  segmentLength: number;
}

export interface OverlayLayer {
  id: string;
  name: string;
  src: string;
  x: number; // 0 - 100 (% from left)
  y: number; // 0 - 100 (% from top)
  width: number; // px (40 - 700)
  rotation: number; // -180 - 180 deg
  opacity: number; // 0 - 100
  borderRadius: number; // 0 - 999 px
  blendMode: 'normal' | 'multiply' | 'screen' | 'overlay';
  shadow: boolean;
  filter: string;
  zIndex: number;
  visible: boolean;
  locked: boolean;
  mobile?: {
    x: number;
    y: number;
    width: number;
    rotation: number;
    visible: boolean;
  };
}

export interface SectionVisibility {
  hero: boolean;
  about: boolean;
  work: boolean;
  photography: boolean;
  videography: boolean;
  services: boolean;
  experience: boolean;
  process: boolean;
  values: boolean;
  contact: boolean;
}

export type SectionAnimationId =
  | 'none'
  | 'fade-up'
  | 'blur-reveal'
  | 'slide-left'
  | 'scale-pop'
  | 'futuristic-glow'
  | 'kinetic-wipe'
  | 'tilt-3d';

export interface SectionStyleConfig {
  bgColor: string; // empty string = inherit theme default (or transparent over custom backdrop)
  gradientEnabled: boolean;
  gradientType: 'linear' | 'radial';
  gradientAngle: number; // 0 - 360
  scrollRotateEnabled: boolean;
  scrollAngleStart: number; // 0 - 360 (default 2)
  scrollAngleEnd: number; // 0 - 360 (default 90)
  gradientStart: string;
  gradientMid: string;
  useMidColor: boolean;
  gradientEnd: string;
  textColor: string; // empty string = inherit theme ink
  accentColor: string; // empty string = inherit theme accent
  textBgEnabled: boolean;
  textBgColor: string;
  animation: SectionAnimationId;
  desktop: SectionDeviceOverride;
  mobile: SectionDeviceOverride;
}

export type SectionKey = keyof SectionVisibility;

export const SECTION_KEYS: SectionKey[] = [
  'hero',
  'about',
  'work',
  'photography',
  'videography',
  'services',
  'experience',
  'process',
  'values',
  'contact',
];

export interface HeroContent {
  tagline: string;
  headlineLine1: string;
  headlineLine2: string;
  subheadline: string;
  primaryCta: string;
  secondaryCta: string;
  hintText: string;
  scrollLabel: string;
}

export interface PortfolioEditorState {
  profile: {
    brandWordmark: string;
    fullName: string;
    role: string;
    tagline: string;
    location: string;
    availability: string;
    disciplines: string;
    startedYear: string;
    editionCode: string;
    portrait: string;
    email: string;
    whatsapp: string;
    instagram: string;
    behance: string;
    linkedin: string;
    aboutHeading: string;
    aboutParagraphs: string[];
  };
  hero: HeroContent;
  theme: ThemeConfig;
  lanyard: LanyardConfig;
  visibility: SectionVisibility;
  sectionStyles: Record<SectionKey, SectionStyleConfig>;
  projects: ProjectItem[];
  photos: PhotoItem[];
  videos: VideoItem[];
  services: ServiceItem[];
  experience: ExperienceItem[];
  processCompareImage: string;
  processHeading: string;
  processDescription: string;
  valuesHeading: string;
  values: { number: string; title: string; description: string }[];
  contact: {
    heading: string;
    description: string;
    ctaLabel: string;
    marqueeText: string;
  };
  overlays: OverlayLayer[];
}

export type LayerId =
  | 'theme'
  | 'lanyard'
  | 'overlays'
  | 'hero'
  | 'about'
  | 'work'
  | 'photography'
  | 'videography'
  | 'services'
  | 'experience'
  | 'process'
  | 'values'
  | 'contact';

export const DEFAULT_IMAGE_EFFECTS: ImageEffects = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  grayscale: 0,
  sepia: 0,
  hueRotate: 0,
  blur: 0,
};

export const DEFAULT_COLOR_GRADIENT: GradientBackgroundConfig = {
  enabled: false,
  type: 'linear',
  angle: 2,
  scrollRotateEnabled: true,
  scrollAngleStart: 2,
  scrollAngleEnd: 90,
  colorStart: '#0B1020',
  colorMid: '#1D4ED8',
  useMidColor: true,
  colorEnd: '#C7FF45',
  opacity: 100,
};

export const DEFAULT_RESPONSIVE_LAYOUT: Record<DeviceKey, ResponsiveLayoutConfig> = {
  desktop: {
    headingScale: 1,
    bodyScale: 1,
    sectionPaddingY: 96,
    containerPaddingX: 40,
    lanyardHeight: 640,
    gridCols: 'auto',
  },
  mobile: {
    headingScale: 0.92,
    bodyScale: 0.95,
    sectionPaddingY: 48,
    containerPaddingX: 16,
    lanyardHeight: 380,
    gridCols: 1,
  },
};

export const DEFAULT_SECTION_DEVICE_OVERRIDE: SectionDeviceOverride = {
  hidden: false,
  paddingY: null,
  textAlign: 'inherit',
  headingScale: 1,
};

export const DEFAULT_TRANSPARENT_GRADIENT: TransparentGradientConfig = {
  enabled: false,
  type: 'linear',
  angle: 180,
  color: '#111111',
  startOpacity: 65,
  endOpacity: 0,
  midStop: 60,
};

export const DEFAULT_BACKGROUND_IMAGE: BackgroundImageConfig = {
  enabled: false,
  src: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
  size: 'cover',
  position: 'center',
  repeat: 'no-repeat',
  opacity: 100,
  blur: 0,
  blendMode: 'normal',
  sectionOpacity: 0,
};

export const DEFAULT_SECTION_STYLE: SectionStyleConfig = {
  bgColor: '',
  gradientEnabled: false,
  gradientType: 'linear',
  gradientAngle: 2,
  scrollRotateEnabled: true,
  scrollAngleStart: 2,
  scrollAngleEnd: 90,
  gradientStart: '#0B1020',
  gradientMid: '#1C2E4A',
  useMidColor: false,
  gradientEnd: '#090C14',
  textColor: '',
  accentColor: '',
  textBgEnabled: false,
  textBgColor: '#111111',
  animation: 'kinetic-wipe',
  desktop: { ...DEFAULT_SECTION_DEVICE_OVERRIDE },
  mobile: { ...DEFAULT_SECTION_DEVICE_OVERRIDE },
};

export function createDefaultSectionStyles(): Record<SectionKey, SectionStyleConfig> {
  return SECTION_KEYS.reduce(
    (acc, key) => {
      acc[key] = {
        ...DEFAULT_SECTION_STYLE,
        desktop: { ...DEFAULT_SECTION_DEVICE_OVERRIDE },
        mobile: { ...DEFAULT_SECTION_DEVICE_OVERRIDE },
      };
      return acc;
    },
    {} as Record<SectionKey, SectionStyleConfig>
  );
}

export const SECTION_ANIMATION_OPTIONS: {
  id: SectionAnimationId;
  label: string;
  hint: string;
}[] = [
  { id: 'none', label: 'Off', hint: 'Statis tanpa animasi' },
  { id: 'kinetic-wipe', label: 'Clip Wipe', hint: 'Motion graphic mask reveal' },
  { id: 'tilt-3d', label: '3D Tilt', hint: 'Perspektif 3D saat scroll' },
  { id: 'fade-up', label: 'Fade Up', hint: 'Muncul halus ke atas' },
  { id: 'blur-reveal', label: 'Blur Focus', hint: 'Fokus tajam dari blur' },
  { id: 'slide-left', label: 'Slide X', hint: 'Masuk kinetik samping' },
  { id: 'scale-pop', label: 'Scale Pop', hint: 'Skala depth spring' },
  { id: 'futuristic-glow', label: 'Cyber Glow', hint: 'Scanline & bingkai cahaya' },
];

export const SECTION_GRADIENT_PRESETS: {
  name: string;
  config: Partial<SectionStyleConfig>;
}[] = [
  {
    name: 'Obsidian Electric',
    config: {
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 135,
      gradientStart: '#070B14',
      gradientMid: '#10213D',
      useMidColor: true,
      gradientEnd: '#0B0F1A',
      textColor: '#F5F7FA',
      accentColor: '#38BDF8',
    },
  },
  {
    name: 'Acid Dark',
    config: {
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 145,
      gradientStart: '#0B0D09',
      gradientMid: '#1D2910',
      useMidColor: true,
      gradientEnd: '#111410',
      textColor: '#F5F5F2',
      accentColor: '#C7FF45',
    },
  },
  {
    name: 'Solar Coral',
    config: {
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 125,
      gradientStart: '#FF4E2A',
      gradientMid: '#D92662',
      useMidColor: true,
      gradientEnd: '#2B0D26',
      textColor: '#FFFFFF',
      accentColor: '#FFE156',
    },
  },
  {
    name: 'Deep Cobalt',
    config: {
      gradientEnabled: true,
      gradientType: 'radial',
      gradientAngle: 180,
      gradientStart: '#1D4ED8',
      gradientMid: '#172554',
      useMidColor: true,
      gradientEnd: '#090D1F',
      textColor: '#FFFFFF',
      accentColor: '#C7FF45',
    },
  },
  {
    name: 'Emerald Noir',
    config: {
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 150,
      gradientStart: '#062C22',
      gradientMid: '#0A3B2E',
      useMidColor: false,
      gradientEnd: '#070D0B',
      textColor: '#F2FBF7',
      accentColor: '#34D399',
    },
  },
  {
    name: 'Editorial Ivory',
    config: {
      gradientEnabled: true,
      gradientType: 'linear',
      gradientAngle: 160,
      gradientStart: '#F7F3EA',
      gradientMid: '#EAE0CE',
      useMidColor: false,
      gradientEnd: '#DFD4BF',
      textColor: '#141311',
      accentColor: '#D97706',
    },
  },
];

export const COLLAB_COLOR_PALETTES: {
  name: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  textBgColor: string;
}[] = [
  {
    name: 'Lime / Noir',
    bgColor: '#0E0F0D',
    textColor: '#F5F5F2',
    accentColor: '#C7FF45',
    textBgColor: '#C7FF45',
  },
  {
    name: 'Cobalt / Cream',
    bgColor: '#10236E',
    textColor: '#F6F3EC',
    accentColor: '#FFDF4D',
    textBgColor: '#0B1747',
  },
  {
    name: 'Swiss Red',
    bgColor: '#E12D1D',
    textColor: '#FFFFFF',
    accentColor: '#111111',
    textBgColor: '#111111',
  },
  {
    name: 'Forest / Gold',
    bgColor: '#0E2920',
    textColor: '#F4F1E8',
    accentColor: '#E5B85B',
    textBgColor: '#183D30',
  },
  {
    name: 'Warm Slate',
    bgColor: '#1E242E',
    textColor: '#F8FAFC',
    accentColor: '#38BDF8',
    textBgColor: '#0F172A',
  },
  {
    name: 'Clear Paper',
    bgColor: '#F5F5F2',
    textColor: '#111111',
    accentColor: '#2B5BFF',
    textBgColor: '#C7FF45',
  },
];

export const GRADIENT_PRESETS: {
  name: string;
  config: Partial<GradientBackgroundConfig>;
}[] = [
  {
    name: 'Acid Mist',
    config: { type: 'linear', angle: 135, colorStart: '#F5F5F2', colorMid: '#DFFF82', useMidColor: true, colorEnd: '#D8F0E8', opacity: 100 },
  },
  {
    name: 'Soft Sunset',
    config: { type: 'linear', angle: 120, colorStart: '#FFE4D6', colorMid: '#F9C5D1', useMidColor: true, colorEnd: '#DCE8FF', opacity: 100 },
  },
  {
    name: 'Cobalt Glow',
    config: { type: 'radial', angle: 180, colorStart: '#2B5BFF', colorMid: '#6E8CFF', useMidColor: false, colorEnd: '#0E1320', opacity: 90 },
  },
  {
    name: 'Warm Linen',
    config: { type: 'linear', angle: 160, colorStart: '#F8F2E7', colorMid: '#EADBC5', useMidColor: false, colorEnd: '#D7C4AE', opacity: 100 },
  },
  {
    name: 'Midnight Lime',
    config: { type: 'linear', angle: 145, colorStart: '#0D0E10', colorMid: '#1C2612', useMidColor: true, colorEnd: '#101418', opacity: 100 },
  },
];

export const TRANSPARENT_GRADIENT_PRESETS: {
  name: string;
  config: Partial<TransparentGradientConfig>;
}[] = [
  {
    name: 'Top Fade',
    config: { type: 'linear', angle: 180, color: '#111111', startOpacity: 60, endOpacity: 0, midStop: 65 },
  },
  {
    name: 'Bottom Veil',
    config: { type: 'linear', angle: 0, color: '#111111', startOpacity: 70, endOpacity: 0, midStop: 70 },
  },
  {
    name: 'Soft Glass',
    config: { type: 'linear', angle: 135, color: '#FFFFFF', startOpacity: 75, endOpacity: 10, midStop: 80 },
  },
  {
    name: 'Vignette',
    config: { type: 'radial', angle: 180, color: '#000000', startOpacity: 0, endOpacity: 70, midStop: 100 },
  },
];

export const IMAGE_FILTER_PRESETS: { name: string; effects: ImageEffects }[] = [
  { name: 'Original', effects: { ...DEFAULT_IMAGE_EFFECTS } },
  {
    name: 'Noir B&W',
    effects: { brightness: 102, contrast: 122, saturate: 0, grayscale: 100, sepia: 0, hueRotate: 0, blur: 0 },
  },
  {
    name: 'Kodak Warm',
    effects: { brightness: 104, contrast: 106, saturate: 118, grayscale: 0, sepia: 18, hueRotate: -6, blur: 0 },
  },
  {
    name: 'Cool Fade',
    effects: { brightness: 105, contrast: 90, saturate: 78, grayscale: 0, sepia: 0, hueRotate: 14, blur: 0 },
  },
  {
    name: 'Acid Pop',
    effects: { brightness: 102, contrast: 120, saturate: 155, grayscale: 0, sepia: 0, hueRotate: -12, blur: 0 },
  },
  {
    name: 'Matte Film',
    effects: { brightness: 98, contrast: 88, saturate: 84, grayscale: 12, sepia: 8, hueRotate: 0, blur: 0 },
  },
];

export const THEME_PRESETS: {
  id: string;
  name: string;
  colors: Pick<ThemeConfig, 'background' | 'surface' | 'ink' | 'muted' | 'accent' | 'darkSection' | 'border'>;
  cardBg: string;
  backBg: string;
}[] = [
  {
    id: 'lanyard-lime',
    name: 'Lanyard Lime',
    colors: {
      background: '#F5F5F2',
      surface: '#EAEAE6',
      ink: '#111111',
      muted: '#5F5F5B',
      accent: '#C7FF45',
      darkSection: '#111111',
      border: '#D8D8D3',
    },
    cardBg: '#EFEFE9',
    backBg: '#121212',
  },
  {
    id: 'swiss-signal',
    name: 'Swiss Signal',
    colors: {
      background: '#FFFFFF',
      surface: '#F1F1F1',
      ink: '#0F0F0F',
      muted: '#595959',
      accent: '#FF4422',
      darkSection: '#0F0F0F',
      border: '#DCDCDC',
    },
    cardBg: '#F4F4F2',
    backBg: '#141414',
  },
  {
    id: 'cobalt-studio',
    name: 'Cobalt Studio',
    colors: {
      background: '#F4F6FA',
      surface: '#E6EAF2',
      ink: '#0E1320',
      muted: '#545E73',
      accent: '#2B5BFF',
      darkSection: '#0E1320',
      border: '#CFD6E4',
    },
    cardBg: '#F0F3F9',
    backBg: '#0E1320',
  },
  {
    id: 'midnight-mono',
    name: 'Midnight Dark',
    colors: {
      background: '#111112',
      surface: '#1A1A1D',
      ink: '#F5F5F2',
      muted: '#9A9A94',
      accent: '#C7FF45',
      darkSection: '#080809',
      border: '#2C2C30',
    },
    cardBg: '#EFEFE9',
    backBg: '#080809',
  },
  {
    id: 'warm-editorial',
    name: 'Warm Paper',
    colors: {
      background: '#F6F1E8',
      surface: '#EBE3D5',
      ink: '#1F1B16',
      muted: '#6E6356',
      accent: '#D97706',
      darkSection: '#1C1814',
      border: '#D8CEBE',
    },
    cardBg: '#F3ECE0',
    backBg: '#1C1814',
  },
];

export const LANYARD_TEMPLATES: {
  id: LanyardTemplateId;
  name: string;
  description: string;
  defaults: Partial<LanyardConfig>;
}[] = [
  {
    id: 'editorial-pass',
    name: 'Editorial Classic',
    description: 'Clean studio card, accent bar & barcode',
    defaults: {
      cardBg: '#EFEFE9',
      cardText: '#111111',
      backBg: '#121212',
      strapBgColor: '#151515',
      strapTextColor: '#F5F5F2',
      strapAccentColor: '#C7FF45',
      clipColor: '#D0D4D8',
      badgeLabel: 'STUDIO PASS',
    },
  },
  {
    id: 'transparent-acrylic',
    name: 'Frosted Acrylic',
    description: 'Translucent matte glass & soft rim frame',
    defaults: {
      cardBg: '#F4F7FB',
      cardText: '#0F172A',
      backBg: '#1E293B',
      strapBgColor: '#E2E8F0',
      strapTextColor: '#0F172A',
      strapAccentColor: '#38BDF8',
      clipColor: '#CBD5E1',
      badgeLabel: 'CLEAR PASS',
    },
  },
  {
    id: 'swiss-bold',
    name: 'Swiss Brutal',
    description: 'Bold poster grid & oversized typography',
    defaults: {
      cardBg: '#FFFFFF',
      cardText: '#0F0F0F',
      backBg: '#FF4422',
      strapBgColor: '#FF4422',
      strapTextColor: '#FFFFFF',
      strapAccentColor: '#0F0F0F',
      clipColor: '#1F1F22',
      badgeLabel: 'ISSUE 01',
    },
  },
  {
    id: 'backstage-vip',
    name: 'VIP Backstage',
    description: 'Dark festival pass with vertical bar & QR',
    defaults: {
      cardBg: '#111114',
      cardText: '#F5F5F2',
      backBg: '#09090B',
      strapBgColor: '#0E0E10',
      strapTextColor: '#C7FF45',
      strapAccentColor: '#C7FF45',
      clipColor: '#D4AF37',
      badgeLabel: 'ALL ACCESS VIP',
    },
  },
  {
    id: 'minimal-polaroid',
    name: 'Polaroid Minimal',
    description: 'Soft border, wide caption & gallery feel',
    defaults: {
      cardBg: '#FAF8F5',
      cardText: '#1F1B16',
      backBg: '#27231E',
      strapBgColor: '#2B2620',
      strapTextColor: '#F5EFE6',
      strapAccentColor: '#D97706',
      clipColor: '#D4B483',
      badgeLabel: 'EDITION NO. 04',
    },
  },
  {
    id: 'cyber-studio',
    name: 'Studio Tech',
    description: 'Technical grid, corner ticks & chip block',
    defaults: {
      cardBg: '#0C1118',
      cardText: '#E2F1FF',
      backBg: '#060A10',
      strapBgColor: '#0C1118',
      strapTextColor: '#38F9D7',
      strapAccentColor: '#38F9D7',
      clipColor: '#94A3B8',
      badgeLabel: 'DEV // ACCESS',
    },
  },
];

export const CLIP_COLOR_SWATCHES = [
  { label: 'Silver', hex: '#D0D4D8' },
  { label: 'Gold', hex: '#D4AF37' },
  { label: 'Obsidian', hex: '#232327' },
  { label: 'Rose', hex: '#E0AFA0' },
  { label: 'Lime', hex: '#C7FF45' },
];

export const BUILTIN_IMAGES = [
  { label: 'Portrait Studio', src: '/src/assets/images/portrait_creator_1798338941770.jpg' },
  { label: 'Modern Brut Poster', src: '/src/assets/images/project_editorial_poster_1798338943680.jpg' },
  { label: 'Urban Twilight', src: '/src/assets/images/project_street_photo_1798338944680.jpg' },
  { label: 'Volcanic Caldera', src: '/src/assets/images/project_cinema_frame_1798338945014.jpg' },
  { label: 'Brutalist Atrium', src: '/src/assets/images/project_architecture_photo_1798338944876.jpg' },
  { label: 'Rangefinder Optics', src: '/src/assets/images/project_product_still_1798338945259.jpg' },
];

export const HEADING_FONTS = [
  { label: 'Bricolage Grotesque', value: '"Bricolage Grotesque", system-ui, sans-serif' },
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif' },
  { label: 'Space Mono', value: '"JetBrains Mono", monospace' },
];

export const BODY_FONTS = [
  { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
  { label: 'Bricolage Grotesque', value: '"Bricolage Grotesque", system-ui, sans-serif' },
  { label: 'Georgia Serif', value: 'Georgia, "Times New Roman", serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
];

export const STORAGE_KEY = 'folio_studio_editor_state_v1';

export function createInitialEditorState(): PortfolioEditorState {
  return {
    profile: {
      brandWordmark: CREATOR_PROFILE.brandWordmark,
      fullName: CREATOR_PROFILE.fullName,
      role: CREATOR_PROFILE.role,
      tagline: CREATOR_PROFILE.tagline,
      location: CREATOR_PROFILE.location,
      availability: CREATOR_PROFILE.availability,
      disciplines: CREATOR_PROFILE.disciplines,
      startedYear: CREATOR_PROFILE.startedYear,
      editionCode: CREATOR_PROFILE.editionCode,
      portrait: CREATOR_PROFILE.portrait,
      email: CREATOR_PROFILE.email,
      whatsapp: CREATOR_PROFILE.whatsapp,
      instagram: CREATOR_PROFILE.instagram,
      behance: CREATOR_PROFILE.behance,
      linkedin: CREATOR_PROFILE.linkedin,
      aboutHeading: 'Di balik setiap karya, ada sebuah cerita.',
      aboutParagraphs: [...CREATOR_PROFILE.aboutParagraphs],
    },
    hero: {
      tagline: CREATOR_PROFILE.tagline,
      headlineLine1: 'Visual Creative',
      headlineLine2: '& Digital Artist',
      subheadline: CREATOR_PROFILE.shortBio,
      primaryCta: 'Lihat Karya Pilihan',
      secondaryCta: 'Diskusi Proyek',
      hintText: 'Tip — tarik kartu 3D di samping untuk mengayunkan, atau klik dua kali untuk membalik.',
      scrollLabel: 'Scroll to explore',
    },
    theme: {
      background: '#F5F5F2',
      surface: '#EAEAE6',
      ink: '#111111',
      muted: '#5F5F5B',
      accent: '#C7FF45',
      darkSection: '#111111',
      border: '#D8D8D3',
      headingFont: '"Bricolage Grotesque", system-ui, sans-serif',
      bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
      headingTracking: -0.04,
      borderRadius: 'editorial',
      headlineEffect: 'none',
      globalImageEffects: { ...DEFAULT_IMAGE_EFFECTS },
      reducedMotion: false,
      futuristicMotion: true,
      colorGradient: { ...DEFAULT_COLOR_GRADIENT },
      transparentGradient: { ...DEFAULT_TRANSPARENT_GRADIENT },
      backgroundImage: { ...DEFAULT_BACKGROUND_IMAGE },
      responsive: {
        desktop: { ...DEFAULT_RESPONSIVE_LAYOUT.desktop },
        mobile: { ...DEFAULT_RESPONSIVE_LAYOUT.mobile },
      },
    },
    lanyard: {
      template: 'editorial-pass',
      badgeLabel: 'STUDIO PASS',
      badgeYear: '2026 / ID',
      strapText: 'NARA PRADIPTA   ✦   VISUAL CREATIVE   ✦   2026',
      strapBgColor: '#151515',
      strapTextColor: '#F5F5F2',
      strapAccentColor: '#C7FF45',
      clipColor: '#D0D4D8',
      cardBg: '#EFEFE9',
      cardText: '#111111',
      backBg: '#121212',
      cardBgImage: '',
      cardBgOpacity: 45,
      cardBgBlur: 0,
      cardName: '',
      cardRole: '',
      cardTagline: '',
      cardCustomLine1: '',
      cardCustomLine2: '',
      backTitle: 'ALL ACCESS CREATIVE',
      backNote: 'Ruang eksplorasi desain grafis, fotografi editorial, dan sinematografi.',
      gravity: 16.5,
      damping: 0.965,
      segmentLength: 0.22,
    },
    visibility: {
      hero: true,
      about: true,
      work: true,
      photography: true,
      videography: true,
      services: true,
      experience: true,
      process: true,
      values: true,
      contact: true,
    },
    sectionStyles: createDefaultSectionStyles(),
    projects: SELECTED_PROJECTS.map((p) => ({
      ...p,
      deliverables: [...p.deliverables],
      gallery: p.gallery.map((g) => ({ ...g })),
    })),
    photos: PHOTOGRAPHY_ITEMS.map((p) => ({ ...p })),
    videos: VIDEO_ITEMS.map((v) => ({ ...v })),
    services: SERVICES_LIST.map((s) => ({ ...s })),
    experience: EXPERIENCE_ITEMS.map((e) => ({ ...e })),
    processCompareImage: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    processHeading: 'From Raw to Final.',
    processDescription:
      'Geser slider untuk membandingkan tangkapan RAW mentah dengan tahapan color grading pilihan Anda.',
    valuesHeading: 'What Drives My Creativity.',
    values: CREATIVE_VALUES.map((v) => ({ ...v })),
    contact: {
      heading: 'Let’s Create Something Meaningful.',
      description:
        'Setiap ide memiliki potensi untuk menjadi sebuah karya. Mari berkolaborasi, bertukar gagasan, dan menciptakan sesuatu yang berkesan.',
      ctaLabel: 'Let’s Work Together',
      marqueeText:
        'LET’S CREATE SOMETHING MEANINGFUL · DESAIN. ABADIKAN. CERITAKAN. · AVAILABLE FOR COLLABORATION · ',
    },
    overlays: [],
  };
}

export { EDITING_STAGES };
