import {
  CREATIVE_VALUES,
  CREATOR_PROFILE,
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
import { createInitialEditorState, type LanyardConfig } from './editorTypes';

export interface SiteBackgroundConfig {
  enabled: boolean;
  imageSrc: string;
  size: 'cover' | 'contain';
  position: 'center' | 'top' | 'bottom';
  opacity: number; // 0 - 100
  blur: number; // 0 - 20 px
  overlayColor: string;
  overlayOpacity: number; // 0 - 95
  sectionTintOpacity: number; // 0 - 100 (0 = full transparent sections over bg photo)
  pageBgColor: string;
  pageInkColor: string;
}

export interface SiteValueItem {
  number: string;
  title: string;
  description: string;
}

export interface SiteNavLink {
  id: 'work' | 'about' | 'services' | 'process' | 'values';
  label: string;
}

export interface SiteContentState {
  accentId: string;
  accentColor: string;
  accentInk: string;
  background: SiteBackgroundConfig;
  brandWordmark: string;
  navLinks: SiteNavLink[];
  headerCta: string;
  hero: {
    kickerRole: string;
    kickerCity: string;
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    interactionHint: string;
    locationLabel: string;
    availabilityLabel: string;
    disciplinesLabel: string;
    scrollLabel: string;
  };
  work: {
    kicker: string;
    heading: string;
    tabProjects: string;
    tabPhoto: string;
    tabVideo: string;
  };
  clientsLabel: string;
  clients: string[];
  about: {
    kicker: string;
    heading: string;
    paragraphs: string[];
    startedLabel: string;
    startedValue: string;
    disciplinesLabel: string;
    disciplinesValue: string;
    locationLabel: string;
    locationValue: string;
    experienceKicker: string;
  };
  services: {
    kicker: string;
    heading: string;
    description: string;
  };
  process: {
    kicker: string;
    heading: string;
    description: string;
    compareImage: string;
  };
  values: {
    kicker: string;
    heading: string;
  };
  contact: {
    marqueeText: string;
    kicker: string;
    heading: string;
    description: string;
    email: string;
    whatsapp: string;
    instagram: string;
    behance: string;
    linkedin: string;
    formTitle: string;
    formSubtitle: string;
    formSubmitLabel: string;
    formSuccessMessage: string;
  };
  footer: {
    copyrightName: string;
    location: string;
    backToTopLabel: string;
  };
  profile: {
    fullName: string;
    role: string;
    portrait: string;
  };
  lanyard: LanyardConfig;
  projects: ProjectItem[];
  photos: PhotoItem[];
  videos: VideoItem[];
  servicesList: ServiceItem[];
  experienceList: ExperienceItem[];
  valuesList: SiteValueItem[];
}

export const SITE_CONTENT_STORAGE_KEY = 'lanyard_site_content_v2';

export function createDefaultSiteContent(): SiteContentState {
  const baseLanyard = createInitialEditorState().lanyard;
  return {
    accentId: 'signal-red',
    accentColor: '#FF2E1A',
    accentInk: '#FFFFFF',
    background: {
      enabled: false,
      imageSrc: '',
      size: 'cover',
      position: 'center',
      opacity: 100,
      blur: 0,
      overlayColor: '#F7F7F5',
      overlayOpacity: 55,
      sectionTintOpacity: 20,
      pageBgColor: '#F7F7F5',
      pageInkColor: '#0B0B0C',
    },
    brandWordmark: CREATOR_PROFILE.brandWordmark,
    navLinks: [
      { id: 'work', label: 'Work' },
      { id: 'about', label: 'About' },
      { id: 'services', label: 'Services' },
      { id: 'process', label: 'Process' },
      { id: 'values', label: 'Values' },
    ],
    headerCta: 'Let’s Talk',
    hero: {
      kickerRole: CREATOR_PROFILE.role,
      kickerCity: CREATOR_PROFILE.location.split(',')[0],
      headline: 'Design that swings with character',
      subheadline: `${CREATOR_PROFILE.shortBio} Grab the 3D pass beside you to test the weight, flip it around, or make it yours.`,
      primaryCta: 'View Selected Work',
      secondaryCta: 'Start a Project',
      interactionHint:
        'Drag the pass to swing it · Click or double-click to flip · Select Edit to customize everything',
      locationLabel: CREATOR_PROFILE.location,
      availabilityLabel: CREATOR_PROFILE.availability,
      disciplinesLabel: CREATOR_PROFILE.disciplines,
      scrollLabel: 'Scroll to explore',
    },
    work: {
      kicker: '01. Selected Works',
      heading: 'Projects & Visual Studies',
      tabProjects: 'Case Studies',
      tabPhoto: 'Photography',
      tabVideo: 'Motion & Film',
    },
    clientsLabel: 'Selected collaborators & studios',
    clients: [
      'Galerie Konkret',
      'Atelier Optics',
      'Ruang Bentuk',
      'Monolith Press',
      'Kala Studio',
      'Sora Collective',
    ],
    about: {
      kicker: '02. About & Background',
      heading: 'Behind every sharp visual is a deliberate point of view.',
      paragraphs: [...CREATOR_PROFILE.aboutParagraphs],
      startedLabel: 'Started',
      startedValue: CREATOR_PROFILE.startedYear,
      disciplinesLabel: 'Disciplines',
      disciplinesValue: 'Design, Photo & Film',
      locationLabel: 'Based in',
      locationValue: CREATOR_PROFILE.location,
      experienceKicker: 'Experience & Roles',
    },
    services: {
      kicker: '03. Services',
      heading: 'What I can craft for you',
      description:
        'Focused creative disciplines built for brands, products, and editorial releases.',
    },
    process: {
      kicker: '04. Editing Process',
      heading: 'From Raw to Final Grade',
      description:
        'Drag the divider across the frame to compare flat RAW capture with the selected grading stage.',
      compareImage: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    },
    values: {
      kicker: '05. Principles',
      heading: 'What drives every frame and layout.',
    },
    contact: {
      marqueeText:
        'Let’s create something memorable · Design. Capture. Tell Stories. · Available for selected projects · ',
      kicker: '06. Contact',
      heading: 'Let’s build something memorable.',
      description:
        'Have a brand, visual campaign, or creative story in mind? Send a short note and I’ll respond promptly.',
      email: CREATOR_PROFILE.email,
      whatsapp: CREATOR_PROFILE.whatsapp,
      instagram: CREATOR_PROFILE.instagram,
      behance: CREATOR_PROFILE.behance,
      linkedin: CREATOR_PROFILE.linkedin,
      formTitle: 'Start a Conversation',
      formSubtitle: 'Share project scope, timeline, or collaboration goals.',
      formSubmitLabel: 'Send Message',
      formSuccessMessage:
        'Thank you — your message has been noted. I will reply via email shortly.',
    },
    footer: {
      copyrightName: CREATOR_PROFILE.fullName,
      location: CREATOR_PROFILE.location,
      backToTopLabel: 'Back to top',
    },
    profile: {
      fullName: CREATOR_PROFILE.fullName,
      role: CREATOR_PROFILE.role,
      portrait: CREATOR_PROFILE.portrait,
    },
    lanyard: {
      ...baseLanyard,
      template: 'swiss-bold',
      badgeLabel: 'DESIGNER PASS',
      badgeYear: '2026 / ID',
      strapText: 'NARA PRADIPTA   ✦   VISUAL CREATIVE   ✦   2026',
      strapBgColor: '#FF2E1A',
      strapTextColor: '#FFFFFF',
      strapAccentColor: '#FF2E1A',
      clipColor: '#1F1F22',
      cardBg: '#FFFFFF',
      cardText: '#0B0B0C',
      backBg: '#0B0B0C',
      cardCustomLine2: 'BDG / IDN',
      backTitle: 'ALL ACCESS CREATIVE',
      backNote:
        'Graphic design, editorial photography, and cinematic motion craft built for bold brands.',
    },
    projects: SELECTED_PROJECTS.map((p) => ({
      ...p,
      deliverables: [...p.deliverables],
      gallery: p.gallery.map((g) => ({ ...g })),
    })),
    photos: PHOTOGRAPHY_ITEMS.map((p) => ({ ...p })),
    videos: VIDEO_ITEMS.map((v) => ({ ...v })),
    servicesList: SERVICES_LIST.map((s) => ({ ...s })),
    experienceList: EXPERIENCE_ITEMS.map((e) => ({ ...e })),
    valuesList: CREATIVE_VALUES.map((v) => ({ ...v })),
  };
}

function normalizeHeroHeadline(headline: string): string {
  const trimmed = headline.trim();
  if (!trimmed || /belajar\s*&\s*berkembang/i.test(trimmed)) return headline;
  if (/^berkembang\.?$/i.test(trimmed)) return 'Belajar & Berkembang';
  if (/\bberkembang\.?$/i.test(trimmed)) {
    return trimmed
      .replace(/\bberkembang\.?$/i, 'Belajar & Berkembang')
      .replace(/\s+/g, ' ');
  }
  return headline;
}

export function mergeSiteContent(
  raw: unknown,
  fallback: SiteContentState
): SiteContentState {
  if (!raw || typeof raw !== 'object') return fallback;
  const parsed = raw as Partial<SiteContentState>;
  const mergedHero = { ...fallback.hero, ...(parsed.hero || {}) };
  mergedHero.headline = normalizeHeroHeadline(mergedHero.headline);
  return {
    ...fallback,
    ...parsed,
    background: { ...fallback.background, ...(parsed.background || {}) },
    navLinks:
      Array.isArray(parsed.navLinks) && parsed.navLinks.length === fallback.navLinks.length
        ? parsed.navLinks
        : fallback.navLinks,
    hero: mergedHero,
    work: { ...fallback.work, ...(parsed.work || {}) },
    clients: Array.isArray(parsed.clients) ? parsed.clients : fallback.clients,
    about: {
      ...fallback.about,
      ...(parsed.about || {}),
      paragraphs: Array.isArray(parsed.about?.paragraphs)
        ? parsed.about.paragraphs
        : fallback.about.paragraphs,
    },
    services: { ...fallback.services, ...(parsed.services || {}) },
    process: { ...fallback.process, ...(parsed.process || {}) },
    values: { ...fallback.values, ...(parsed.values || {}) },
    contact: { ...fallback.contact, ...(parsed.contact || {}) },
    footer: { ...fallback.footer, ...(parsed.footer || {}) },
    profile: { ...fallback.profile, ...(parsed.profile || {}) },
    lanyard: { ...fallback.lanyard, ...(parsed.lanyard || {}) },
    projects: Array.isArray(parsed.projects) ? parsed.projects : fallback.projects,
    photos: Array.isArray(parsed.photos) ? parsed.photos : fallback.photos,
    videos: Array.isArray(parsed.videos) ? parsed.videos : fallback.videos,
    servicesList: Array.isArray(parsed.servicesList)
      ? parsed.servicesList
      : fallback.servicesList,
    experienceList: Array.isArray(parsed.experienceList)
      ? parsed.experienceList
      : fallback.experienceList,
    valuesList: Array.isArray(parsed.valuesList)
      ? parsed.valuesList
      : fallback.valuesList,
  };
}

export function loadSiteContent(): SiteContentState {
  const fallback = createDefaultSiteContent();
  try {
    const raw = localStorage.getItem(SITE_CONTENT_STORAGE_KEY);
    if (!raw) return fallback;
    return mergeSiteContent(JSON.parse(raw), fallback);
  } catch {
    return fallback;
  }
}

export function hexToRgbaSafe(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
  }
  return `rgba(247, 247, 245, ${safeAlpha})`;
}
