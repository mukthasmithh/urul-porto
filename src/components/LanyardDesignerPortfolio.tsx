import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudUpload,
  Copy,
  Menu,
  Minus,
  MoveHorizontal,
  Pause,
  PenLine,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  CREATOR_PROFILE,
  EDITING_STAGES,
  PROJECT_CATEGORIES,
  type PhotoItem,
  type ProjectItem,
  type VideoItem,
} from '../data/portfolioData';
import {
  createDefaultSiteContent,
  hexToRgbaSafe,
  loadSiteContent,
  type SiteContentState,
} from '../types/siteContentTypes';
import {
  clearPersistedSiteContent,
  loadPersistedSiteContent,
  savePersistedSiteContent,
} from '../utils/siteStorage';
import {
  clampSlider,
  filterByCategory,
  validateContactForm,
  wrapIndex,
} from '../utils/portfolioHelpers';
import { Lanyard3D } from './Lanyard3D';
import { SafeImage } from './SafeImage';
import { ScrollZoomBackground } from './ScrollZoomBackground';
import {
  auth,
  signInWithGoogle,
  signOutAccount,
} from '../lib/firebase';
import {
  loadCloudPortfolio,
  loadPublicPortfolio,
  publishPublicPortfolio,
  saveCloudPortfolio,
  subscribeCloudPortfolio,
  subscribePublicPortfolio,
} from '../utils/cloudSync';
import {
  SiteEditorFormDrawer,
  type CloudSyncStatus,
  type EditorDrawerTab,
  type EditorSaveStatus,
} from './editor/SiteEditorFormDrawer';

const OWNER_ADMIN_EMAIL = 'gamingkaizoo@gmail.com';

interface LanyardDesignerPortfolioProps {
  isAdminMode?: boolean;
  onOpenStudioEditor?: () => void;
}

export function LanyardDesignerPortfolio({
  isAdminMode = false,
  onOpenStudioEditor,
}: LanyardDesignerPortfolioProps) {
  const [content, setContent] = useState<SiteContentState>(loadSiteContent);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorDrawerTab>('background');
  const [editorPhotoSubTab, setEditorPhotoSubTab] = useState<
    'projects' | 'gallery' | 'videos'
  >('projects');
  const [focusProjectId, setFocusProjectId] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>('idle');
  const [isHydrated, setIsHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('signed_out');
  const [cloudReady, setCloudReady] = useState(false);

  const isDevPreviewHost =
    typeof window !== 'undefined' &&
    window.location.hostname.startsWith('ais-dev-');

  const contentRef = useRef<SiteContentState>(content);
  const userEditedRef = useRef(false);
  const applyingRemoteRef = useRef(false);
  const lastRemoteSerializedRef = useRef('');
  const saveTimerRef = useRef<number | null>(null);
  const cloudSaveTimerRef = useRef<number | null>(null);
  const defaultSerializedRef = useRef<string | null>(null);
  const publishingRef = useRef(false);
  contentRef.current = content;

  const [publicNeedsPublish, setPublicNeedsPublish] = useState(false);
  const [publishingPublic, setPublishingPublic] = useState(false);
  const [publishToast, setPublishToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [initialContentReady, setInitialContentReady] = useState<boolean>(
    isAdminMode
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('home');
  const [reducedMotion, setReducedMotion] = useState(false);

  const [workTab, setWorkTab] = useState<'projects' | 'photo' | 'video'>('projects');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [galleryIdx, setGalleryIdx] = useState(0);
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
  const [formSubmitted, setFormSubmitted] = useState(false);

  const persistNow = useCallback(async (snapshot: SiteContentState) => {
    setSaveStatus('saving');
    const result = await savePersistedSiteContent(snapshot);
    if (result.ok) {
      setStorageWarning((prev) =>
        prev && prev.includes('Penyimpanan browser') ? null : prev
      );
      setSaveStatus('saved');
    } else {
      setStorageWarning(result.error);
      setSaveStatus('error');
    }
  }, []);

  const isVerifiedAdminUser = Boolean(
    isAdminMode &&
      firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL
  );

  const pushToCloud = useCallback(
    async (snapshot: SiteContentState, user: User) => {
      setCloudStatus('syncing');
      try {
        await saveCloudPortfolio(user.uid, snapshot, user.displayName);
        if (
          user.emailVerified &&
          user.email?.toLowerCase() === OWNER_ADMIN_EMAIL
        ) {
          await publishPublicPortfolio(snapshot);
        }
        lastRemoteSerializedRef.current = JSON.stringify(snapshot);
        setCloudStatus('synced');
        setStorageWarning(null);
      } catch (err) {
        console.error('Cloud sync failed:', err);
        const detail =
          err instanceof Error ? err.message.slice(0, 140) : 'kesalahan tidak diketahui';
        setCloudStatus('error');
        setStorageWarning(
          `Gagal mempublikasikan ke cloud (${detail}). Perubahan tetap tersimpan di perangkat ini.`
        );
      }
    },
    []
  );

  const handleContentChange = useCallback(
    (updater: (prev: SiteContentState) => SiteContentState) => {
      userEditedRef.current = true;
      applyingRemoteRef.current = false;
      setContent(updater);
    },
    []
  );

  // Track Firebase Auth readiness
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setCloudReady(false);
        setCloudStatus('signed_out');
      }
    });
    return unsub;
  }, []);

  // Hydrate full content (including large uploaded photos) from IndexedDB on mount
  useEffect(() => {
    let cancelled = false;
    if (defaultSerializedRef.current === null) {
      defaultSerializedRef.current = JSON.stringify(createDefaultSiteContent());
    }
    loadPersistedSiteContent()
      .then((persisted) => {
        if (cancelled) return;
        const persistedIsCustom =
          JSON.stringify(persisted) !== defaultSerializedRef.current;
        if (!userEditedRef.current && !applyingRemoteRef.current) {
          setContent(persisted);
          contentRef.current = persisted;
        }
        if (persistedIsCustom || isAdminMode) {
          setInitialContentReady(true);
        }
        setSaveStatus('saved');
        setIsHydrated(true);
      })
      .catch(() => {
        if (!cancelled) {
          if (isAdminMode) setInitialContentReady(true);
          setIsHydrated(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAdminMode]);

  // Public read-only live loading for ALL visitors (no login required)
  useEffect(() => {
    if (isAdminMode) return;
    if (isDevPreviewHost && !isHydrated) return;
    let cancelled = false;
    let unsubPublic: (() => void) | null = null;

    if (defaultSerializedRef.current === null) {
      defaultSerializedRef.current = JSON.stringify(createDefaultSiteContent());
    }

    // Safety cap so an offline visitor never stays stuck on the loading curtain
    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) {
        setInitialContentReady(true);
      }
    }, 6000);

    void loadPublicPortfolio()
      .then(async (remote) => {
        if (cancelled) return;
        const localSerialized = JSON.stringify(contentRef.current);
        const localIsCustom = localSerialized !== defaultSerializedRef.current;

        if (remote) {
          const remoteSerialized = JSON.stringify(remote);
          lastRemoteSerializedRef.current = remoteSerialized;

          if (isDevPreviewHost && localIsCustom && localSerialized !== remoteSerialized) {
            // Keep newer local edits in AI Studio preview and offer 1-click Publish to Live
            setPublicNeedsPublish(true);
          } else {
            applyingRemoteRef.current = true;
            setContent(remote);
            contentRef.current = remote;
            setPublicNeedsPublish(false);
            void savePersistedSiteContent(remote);
          }
        } else if (isDevPreviewHost && localIsCustom) {
          setPublicNeedsPublish(true);
        }

        window.clearTimeout(fallbackTimer);
        setInitialContentReady(true);

        unsubPublic = subscribePublicPortfolio(
          (remoteContent) => {
            if (cancelled) return;
            const serialized = JSON.stringify(remoteContent);
            if (serialized === lastRemoteSerializedRef.current) return;
            if (isDevPreviewHost && localIsCustom && serialized !== JSON.stringify(contentRef.current)) {
              setPublicNeedsPublish(true);
              return;
            }
            lastRemoteSerializedRef.current = serialized;
            applyingRemoteRef.current = true;
            setContent(remoteContent);
            contentRef.current = remoteContent;
            setPublicNeedsPublish(false);
            void savePersistedSiteContent(remoteContent);
          },
          () => {
            // Keep displaying cached/local state silently on public view
          }
        );
      })
      .catch(() => {
        window.clearTimeout(fallbackTimer);
        if (!cancelled) {
          setInitialContentReady(true);
          if (isDevPreviewHost) {
            setPublicNeedsPublish(true);
          }
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      if (unsubPublic) unsubPublic();
    };
  }, [isAdminMode, isDevPreviewHost, isHydrated]);

  // Initial cloud load, auto-publish & live cross-device sync in owner admin mode
  useEffect(() => {
    if (!isAdminMode || !authReady || !isHydrated || !firebaseUser) return;
    let cancelled = false;
    let unsubscribeRemote: (() => void) | null = null;
    const uid = firebaseUser.uid;
    const displayName = firebaseUser.displayName;
    const isOwnerAdmin =
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === OWNER_ADMIN_EMAIL;

    if (!isOwnerAdmin) {
      setStorageWarning(
        'Akun ini bukan pemilik website. Hanya pemilik yang dapat mengedit dan mempublikasikan.'
      );
      setCloudStatus('error');
      setCloudReady(false);
      return;
    }

    setCloudStatus('loading');
    setCloudReady(false);

    void Promise.all([loadCloudPortfolio(uid), loadPublicPortfolio()])
      .then(async ([privateRemote, publicRemote]) => {
        if (cancelled) return;
        const chosen = privateRemote || publicRemote || null;
        if (chosen) {
          const serialized = JSON.stringify(chosen);
          lastRemoteSerializedRef.current = serialized;
          applyingRemoteRef.current = true;
          setContent(chosen);
          contentRef.current = chosen;
          await savePersistedSiteContent(chosen);
          if (!privateRemote) {
            await saveCloudPortfolio(uid, chosen, displayName);
          }
          // Ensure latest saved portfolio & photos are always published publicly
          await publishPublicPortfolio(chosen);
          setSaveStatus('saved');
          setCloudStatus('synced');
        } else {
          // First time syncing on this account: never publish blank default template automatically
          const defaultSerialized = JSON.stringify(createDefaultSiteContent());
          const localSerialized = JSON.stringify(contentRef.current);
          if (localSerialized !== defaultSerialized) {
            await saveCloudPortfolio(uid, contentRef.current, displayName);
            await publishPublicPortfolio(contentRef.current);
            lastRemoteSerializedRef.current = localSerialized;
            setCloudStatus('synced');
            setStorageWarning(null);
          } else {
            setCloudStatus('error');
            setStorageWarning(
              'Belum ada data portofolio yang dipublikasikan di cloud. Buka /?admin=1 di browser/HP tempat Anda terakhir mengedit, atau klik Import untuk memuat backup.'
            );
          }
        }
        if (cancelled) return;
        setCloudReady(true);

        unsubscribeRemote = subscribeCloudPortfolio(
          uid,
          (remoteContent) => {
            if (cancelled) return;
            const serialized = JSON.stringify(remoteContent);
            if (serialized === lastRemoteSerializedRef.current) return;
            if (cloudSaveTimerRef.current !== null) return;
            lastRemoteSerializedRef.current = serialized;
            applyingRemoteRef.current = true;
            setContent(remoteContent);
            contentRef.current = remoteContent;
            void savePersistedSiteContent(remoteContent);
            setCloudStatus('synced');
          },
          () => {
            if (!cancelled) {
              setCloudStatus('error');
            }
          }
        );
      })
      .catch((err) => {
        console.error('Initial cloud sync/publish failed:', err);
        if (!cancelled) {
          setCloudStatus('error');
          setStorageWarning(
            'Gagal memuat atau mempublikasikan data ke cloud. Silakan tekan tombol Sync di Edit Website.'
          );
          setCloudReady(true);
        }
      });

    return () => {
      cancelled = true;
      if (unsubscribeRemote) unsubscribeRemote();
    };
  }, [isAdminMode, authReady, isHydrated, firebaseUser]);

  // Auto-save edits and uploaded photos to IndexedDB (fast) and Cloud (debounced >= 1s)
  useEffect(() => {
    if (!isHydrated || !userEditedRef.current) return;
    if (applyingRemoteRef.current) {
      applyingRemoteRef.current = false;
      return;
    }

    setSaveStatus('saving');
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void persistNow(content);
    }, 80);

    if (isAdminMode && isVerifiedAdminUser && firebaseUser && cloudReady) {
      setCloudStatus('syncing');
      if (cloudSaveTimerRef.current !== null) {
        window.clearTimeout(cloudSaveTimerRef.current);
      }
      const snapshot = content;
      const user = firebaseUser;
      cloudSaveTimerRef.current = window.setTimeout(() => {
        cloudSaveTimerRef.current = null;
        void pushToCloud(snapshot, user);
      }, 1100);
    }
  }, [
    content,
    isHydrated,
    isAdminMode,
    isVerifiedAdminUser,
    firebaseUser,
    cloudReady,
    persistNow,
    pushToCloud,
  ]);

  // Flush any pending save if user reloads, closes the tab, or switches modes immediately after editing
  useEffect(() => {
    const flushPending = () => {
      if (saveTimerRef.current !== null && userEditedRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
        void savePersistedSiteContent(contentRef.current);
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushPending();
    };
    window.addEventListener('beforeunload', flushPending);
    window.addEventListener('pagehide', flushPending);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flushPending);
      window.removeEventListener('pagehide', flushPending);
      document.removeEventListener('visibilitychange', onVisibility);
      flushPending();
    };
  }, []);

  const handleSaveNow = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    userEditedRef.current = true;
    void persistNow(contentRef.current);
    if (firebaseUser) {
      if (cloudSaveTimerRef.current !== null) {
        window.clearTimeout(cloudSaveTimerRef.current);
        cloudSaveTimerRef.current = null;
      }
      void pushToCloud(contentRef.current, firebaseUser);
    }
  }, [persistNow, pushToCloud, firebaseUser]);

  const handleSignInGoogle = useCallback(async () => {
    setStorageWarning(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') return;
      if (code === 'auth/popup-blocked') {
        setStorageWarning(
          'Pop-up login diblokir oleh browser. Izinkan pop-up lalu tekan Masuk Google lagi.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setStorageWarning(
          `Domain ${window.location.hostname} belum diizinkan di Firebase Authentication (Authorized domains). Login dulu melalui link AI Studio /?admin=1 atau tambahkan domain ini di Firebase Console.`
        );
      } else {
        setStorageWarning('Gagal masuk dengan Google. Silakan coba lagi.');
      }
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    try {
      await signOutAccount();
    } catch {
      // ignore sign-out error
    }
  }, []);

  const handleSyncNow = useCallback(() => {
    if (!firebaseUser) return;
    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }
    void pushToCloud(contentRef.current, firebaseUser);
  }, [firebaseUser, pushToCloud]);

  const handlePublishLocalToLive = useCallback(async () => {
    if (publishingRef.current) return;
    publishingRef.current = true;
    setPublishingPublic(true);
    setPublishToast(null);

    // Snapshot exact currently visible local edits BEFORE Google sign-in
    const snapshot = contentRef.current;

    try {
      let user = firebaseUser;
      if (!user) {
        user = await signInWithGoogle();
      }
      if (!user.emailVerified || user.email?.toLowerCase() !== OWNER_ADMIN_EMAIL) {
        throw new Error(
          `Silakan masuk dengan akun pemilik (${OWNER_ADMIN_EMAIL}), bukan ${user.email || 'akun lain'}.`
        );
      }
      await saveCloudPortfolio(user.uid, snapshot, user.displayName);
      await publishPublicPortfolio(snapshot);
      lastRemoteSerializedRef.current = JSON.stringify(snapshot);
      setPublicNeedsPublish(false);
      setCloudStatus('synced');
      setPublishToast({
        type: 'success',
        text: 'Berhasil! Semua foto & teks terbaru sudah tayang di link publik & Cloudflare. Silakan refresh.',
      });
      window.setTimeout(() => setPublishToast(null), 8000);
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user') {
        const msg =
          code === 'auth/popup-blocked'
            ? 'Pop-up login diblokir browser. Izinkan pop-up lalu klik lagi.'
            : code === 'auth/unauthorized-domain'
              ? `Domain ${window.location.hostname} belum diizinkan di Firebase Authorized domains.`
              : err instanceof Error
                ? err.message.slice(0, 160)
                : 'Gagal mempublikasikan ke cloud.';
        setPublishToast({ type: 'error', text: msg });
      }
    } finally {
      publishingRef.current = false;
      setPublishingPublic(false);
    }
  }, [firebaseUser]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Track scroll for navbar border & active section indicator
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const ids = ['home', 'work', 'about', 'services', 'process', 'values', 'contact'];
      const probe = window.scrollY + 180;
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i]);
        if (el && el.offsetTop <= probe) {
          setActiveSection(ids[i]);
          break;
        }
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Keyboard shortcuts for modals & drawers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editorOpen) {
          setEditorOpen(false);
        } else {
          setMobileMenuOpen(false);
          setSelectedProjectId(null);
          setLightboxIdx(null);
          setActiveVideo(null);
        }
      } else if (lightboxIdx !== null && content.photos.length > 0) {
        if (e.key === 'ArrowRight') {
          setLightboxIdx((i) =>
            i === null ? null : wrapIndex(i + 1, content.photos.length)
          );
        } else if (e.key === 'ArrowLeft') {
          setLightboxIdx((i) =>
            i === null ? null : wrapIndex(i - 1, content.photos.length)
          );
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editorOpen, lightboxIdx, content.photos.length]);

  // Video preview progress loop
  useEffect(() => {
    if (!activeVideo || !videoPlaying) return;
    const id = window.setInterval(() => {
      setVideoPct((p) => (p >= 100 ? 0 : p + 0.85));
    }, 120);
    return () => window.clearInterval(id);
  }, [activeVideo, videoPlaying]);

  const scrollTo = useCallback((id: string) => {
    setMobileMenuOpen(false);
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const openEditor = useCallback(
    (
      nextTab: EditorDrawerTab,
      opts?: { photoSubTab?: 'projects' | 'gallery' | 'videos'; projectId?: string | null }
    ) => {
      setEditorTab(nextTab);
      if (opts?.photoSubTab) {
        setEditorPhotoSubTab(opts.photoSubTab);
      }
      setFocusProjectId(opts?.projectId ?? null);
      setEditorOpen(true);
    },
    []
  );

  const handleResetAll = () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (cloudSaveTimerRef.current !== null) {
      window.clearTimeout(cloudSaveTimerRef.current);
      cloudSaveTimerRef.current = null;
    }
    userEditedRef.current = false;
    const fresh = createDefaultSiteContent();
    setContent(fresh);
    contentRef.current = fresh;
    setStorageWarning(null);
    setSaveStatus('saved');
    void clearPersistedSiteContent();
    if (firebaseUser) {
      void pushToCloud(fresh, firebaseUser);
    }
  };

  const hasBgPhoto = Boolean(content.background.enabled && content.background.imageSrc);
  const sectionTintAlpha = content.background.sectionTintOpacity / 100;
  const surfaceBg = hasBgPhoto
    ? hexToRgbaSafe(content.background.pageBgColor, sectionTintAlpha)
    : content.background.pageBgColor;
  const altSurfaceBg = hasBgPhoto
    ? hexToRgbaSafe('#FFFFFF', Math.min(0.95, sectionTintAlpha + 0.08))
    : '#FFFFFF';
  const navBg = scrolled
    ? hexToRgbaSafe(content.background.pageBgColor, 0.94)
    : 'transparent';

  const lanyardTexConfig = useMemo(
    () => ({
      template: content.lanyard.template,
      fullName: content.lanyard.cardName?.trim() || content.profile.fullName,
      role: content.lanyard.cardRole?.trim() || content.profile.role,
      tagline: CREATOR_PROFILE.tagline,
      badgeLabel: content.lanyard.badgeLabel,
      badgeYear: content.lanyard.badgeYear,
      strapText: content.lanyard.strapText,
      strapBgColor: content.lanyard.strapBgColor,
      strapTextColor: content.lanyard.strapTextColor,
      strapAccentColor: content.lanyard.strapAccentColor || content.accentColor,
      clipColor: content.lanyard.clipColor,
      accentColor: content.accentColor,
      cardBg: content.lanyard.cardBg,
      cardText: content.lanyard.cardText,
      backBg: content.lanyard.backBg,
      cardBgOpacity: content.lanyard.cardBgOpacity ?? 45,
      cardBgBlur: content.lanyard.cardBgBlur ?? 0,
      cardCustomLine1: content.lanyard.cardCustomLine1 || '',
      cardCustomLine2: content.lanyard.cardCustomLine2 || '',
      backTitle: content.lanyard.backTitle || 'ALL ACCESS CREATIVE',
      backNote: content.lanyard.backNote || '',
      email: content.contact.email,
      whatsapp: content.contact.whatsapp,
      location: content.hero.locationLabel,
      editionCode: CREATOR_PROFILE.editionCode,
      disciplines: content.lanyard.cardTagline?.trim() || content.hero.disciplinesLabel,
    }),
    [content]
  );

  const visibleProjects = filterByCategory(content.projects, activeCategory);
  const selectedProjIdx = content.projects.findIndex((p) => p.id === selectedProjectId);
  const selectedProject: ProjectItem | null =
    selectedProjIdx >= 0 ? content.projects[selectedProjIdx] : null;
  const activePhoto: PhotoItem | null =
    lightboxIdx !== null ? content.photos[lightboxIdx] || null : null;
  const activeStage = EDITING_STAGES[activeStageIdx];

  const handleOpenProject = (project: ProjectItem) => {
    setSelectedProjectId(project.id);
    setGalleryIdx(0);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(content.contact.email);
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
      setFormSubmitted(false);
      return;
    }
    setFormErrors({});
    setFormSubmitted(true);
    setFormState({ name: '', email: '', message: '' });
  };

  const marqueeText = content.contact.marqueeText || 'Let’s create something memorable · ';

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip"
      style={
        {
          backgroundColor: content.background.pageBgColor,
          color: content.background.pageInkColor,
          '--brand-accent': content.accentColor,
          '--brand-accent-ink': content.accentInk,
        } as React.CSSProperties
      }
    >
      {/* Prevent flash of old default content while real portfolio & photos hydrate from cloud */}
      <AnimatePresence>
        {!initialContentReady && (
          <motion.div
            key="portfolio-loading-curtain"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#00000a] text-white"
            aria-label="Memuat portofolio"
          >
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* GLOBAL PHOTO BACKGROUND LAYER (smooth scroll zoom toward focused eye) */}
      {hasBgPhoto && (
        <ScrollZoomBackground
          background={content.background}
          reducedMotion={reducedMotion}
        />
      )}

      <div className="relative z-10">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header
          style={{ backgroundColor: navBg }}
          className={`fixed top-0 right-0 left-0 z-40 transition-colors duration-200 ${
            scrolled ? 'border-b border-black/10' : 'border-b border-transparent'
          }`}
        >
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-6 md:h-[72px] md:px-10 lg:px-12">
            {/* Zone 1: Single-line brand wordmark */}
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('home');
              }}
              style={{ color: content.background.pageInkColor }}
              className="whitespace-nowrap shrink-0 font-display text-xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
            >
              {content.brandWordmark}
            </a>

            {/* Zone 2: 5 concise single-line text links */}
            <nav
              aria-label="Navigasi utama"
              className="hidden items-center gap-7 text-sm font-medium opacity-80 md:flex"
            >
              {content.navLinks.map((item) => {
                const active = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollTo(item.id);
                    }}
                    className={`group relative whitespace-nowrap shrink-0 py-1 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-current ${
                      active ? 'font-semibold opacity-100' : ''
                    }`}
                  >
                    {item.label}
                    <span
                      style={{ backgroundColor: content.background.pageInkColor }}
                      className={`absolute bottom-0 left-0 h-[1.5px] w-full origin-left transition-transform duration-200 ${
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: 1 primary action */}
            <div className="flex shrink-0 items-center gap-3">
              <a
                href="#contact"
                onClick={(e) => {
                  e.preventDefault();
                  scrollTo('contact');
                }}
                style={{
                  backgroundColor: content.background.pageInkColor,
                  color: content.background.pageBgColor,
                }}
                className="hidden items-center gap-1.5 whitespace-nowrap shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-85 md:inline-flex"
              >
                {content.headerCta}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu navigasi"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/15 bg-white/90 text-[#0B0B0C] md:hidden"
              >
                <Menu className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Menu Overlay */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              key="mobile-nav"
              role="dialog"
              aria-modal="true"
              aria-label="Menu navigasi mobile"
              initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
              animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
              exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-0 z-[70] flex flex-col justify-between bg-[#0B0B0C] px-6 py-5 text-[#FAFAFA]"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-xl font-extrabold tracking-tight">
                  {content.brandWordmark}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex flex-col gap-2" aria-label="Menu mobile">
                {[...content.navLinks, { id: 'contact', label: 'Contact' }].map(
                  (item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollTo(item.id)}
                      className="flex items-baseline gap-4 border-b border-white/10 py-3.5 text-left"
                    >
                      <span className="font-mono text-xs tabular-nums text-white/45">
                        0{idx + 1}
                      </span>
                      <span className="font-display text-4xl font-extrabold tracking-tight">
                        {item.label}
                      </span>
                    </button>
                  )
                )}
              </nav>
              <div className="text-xs text-white/60">
                <p>{content.hero.locationLabel}</p>
                <p className="mt-1 font-medium text-white">{content.contact.email}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <main>
          {/* HERO SECTION */}
          <section id="home" className="relative w-full" style={{ backgroundColor: surfaceBg }}>
            <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-stretch px-6 md:px-10 lg:min-h-[calc(100svh-52px)] lg:grid-cols-12 lg:gap-6 lg:px-12">
              {/* Left Editorial Headline Column */}
              <div className="order-2 flex flex-col justify-center pb-14 pt-2 lg:order-1 lg:col-span-6 lg:py-28 lg:pr-6">
                <p className="mb-5 text-sm font-medium opacity-75">
                  {content.hero.kickerRole}
                  {content.hero.kickerCity && (
                    <>
                      <span className="mx-2 opacity-40" aria-hidden="true">·</span>
                      {content.hero.kickerCity}
                    </>
                  )}
                </p>

                <motion.h1
                  initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                  className="max-w-xl font-display text-[clamp(2.9rem,5.9vw,5.4rem)] font-extrabold leading-[0.94] tracking-[-0.045em]"
                >
                  {content.hero.headline}
                  {!/belajar\s*&\s*berkembang\.?$/i.test(content.hero.headline.trim()) &&
                    !/[.!?]$/.test(content.hero.headline.trim()) && (
                      <span style={{ color: content.accentColor }}>.</span>
                    )}
                </motion.h1>

                <motion.p
                  initial={reducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-6 max-w-md text-base leading-relaxed opacity-80 md:text-[17px]"
                >
                  {content.hero.subheadline}
                </motion.p>

                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-9 flex flex-wrap items-center gap-5"
                >
                  <button
                    type="button"
                    onClick={() => scrollTo('work')}
                    style={{
                      backgroundColor: content.accentColor,
                      color: content.accentInk,
                    }}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                  >
                    {content.hero.primaryCta}
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollTo('contact')}
                    style={{ borderColor: content.background.pageInkColor }}
                    className="whitespace-nowrap border-b pb-0.5 text-sm font-semibold transition-opacity hover:opacity-65"
                  >
                    {content.hero.secondaryCta}
                  </button>
                </motion.div>

                <p className="mt-10 text-xs opacity-65">
                  {content.hero.interactionHint}
                </p>
              </div>

              {/* Right Full-Height Hanging 3D Lanyard Column */}
              <div className="relative order-1 h-[470px] w-full sm:h-[540px] lg:order-2 lg:col-span-6 lg:h-auto lg:min-h-[680px]">
                <Lanyard3D
                  reducedMotion={reducedMotion}
                  showControls={isAdminMode}
                  onOpenCustomize={isAdminMode ? () => openEditor('lanyard') : undefined}
                  textureConfig={lanyardTexConfig}
                  portraitSrc={content.profile.portrait}
                  cardBgSrc={content.lanyard.cardBgImage}
                  imageFilter="none"
                  physicsConfig={{
                    gravity: content.lanyard.gravity,
                    damping: content.lanyard.damping,
                    segmentLength: content.lanyard.segmentLength,
                  }}
                />
              </div>
            </div>

            {/* Full-width Hero Baseline Bar */}
            <div className="border-t border-black/10">
              <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs opacity-80 md:px-10 lg:px-12">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold">{content.hero.locationLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{content.hero.availabilityLabel}</span>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline">{content.hero.disciplinesLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => scrollTo('work')}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium transition-opacity hover:opacity-65"
                >
                  {content.hero.scrollLabel}
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>

          {/* WORK / SELECTED PROJECTS & MEDIA SHOWCASE */}
          <section
            id="work"
            style={{ backgroundColor: altSurfaceBg }}
            className="border-t border-black/10 py-20 md:py-28 lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <div className="flex flex-col justify-between gap-6 border-b border-black/10 pb-8 md:flex-row md:items-end">
                <div>
                  <p className="mb-3 font-mono text-xs tabular-nums opacity-65">
                    {content.work.kicker}
                  </p>
                  <h2 className="font-display text-[clamp(2.2rem,4.6vw,4.2rem)] font-extrabold leading-[0.96] tracking-[-0.04em]">
                    {content.work.heading}
                  </h2>
                </div>

                {/* Primary Media Switcher */}
                <div
                  role="tablist"
                  aria-label="Media showcase tabs"
                  className="inline-flex w-fit items-center gap-1 rounded-lg bg-black/5 p-1"
                >
                  {(
                    [
                      { id: 'projects', label: content.work.tabProjects },
                      { id: 'photo', label: content.work.tabPhoto },
                      { id: 'video', label: content.work.tabVideo },
                    ] as const
                  ).map((tab) => {
                    const active = workTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => setWorkTab(tab.id)}
                        className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0B0B0C] text-white'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {workTab === 'projects' && (
                <>
                  <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2">
                    {PROJECT_CATEGORIES.map((cat) => {
                      const active = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setActiveCategory(cat.id)}
                          className={`whitespace-nowrap shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? ''
                              : 'bg-black/5 opacity-75 hover:bg-black/10 hover:opacity-100'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: content.accentColor,
                                  color: content.accentInk,
                                }
                              : undefined
                          }
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-12">
                    {visibleProjects.map((project, idx) => {
                      const span =
                        activeCategory !== 'ALL'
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
                          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.1 }}
                          transition={{
                            duration: 0.5,
                            delay: Math.min(0.2, idx * 0.05),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`${span} group flex flex-col`}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenProject(project)}
                            className="block w-full overflow-hidden rounded-2xl bg-[#EFEFEB] text-left"
                          >
                            <div className={`w-full overflow-hidden ${ratio}`}>
                              <SafeImage
                                src={project.image}
                                alt={project.title}
                                style={{ filter: project.imageFilter }}
                                className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                              />
                            </div>
                          </button>

                          <div className="mt-4 flex items-baseline justify-between gap-4">
                            <div className="min-w-0">
                              <p className="text-xs opacity-65">
                                <span className="font-mono tabular-nums">{project.number}</span>
                                <span className="mx-2" aria-hidden="true">·</span>
                                <span className="capitalize">
                                  {project.category.toLowerCase()}
                                </span>
                                <span className="mx-2" aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{project.year}</span>
                              </p>
                              <h3 className="mt-1.5 font-display text-xl font-bold tracking-tight md:text-2xl">
                                <button
                                  type="button"
                                  onClick={() => handleOpenProject(project)}
                                  className="text-left transition-opacity hover:opacity-70"
                                >
                                  {project.title}
                                </button>
                              </h3>
                              <p className="mt-1 max-w-xl text-sm leading-relaxed opacity-75">
                                {project.shortDescription}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenProject(project)}
                              aria-label={`Buka studi kasus ${project.title}`}
                              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/15 transition-colors group-hover:border-[#0B0B0C] group-hover:bg-[#0B0B0C] group-hover:text-white"
                            >
                              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                </>
              )}

              {workTab === 'photo' && (
                <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                  {content.photos.map((photo, idx) => (
                    <article key={photo.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => setLightboxIdx(idx)}
                        className="overflow-hidden rounded-2xl bg-[#EFEFEB] text-left"
                      >
                        <div className={`w-full overflow-hidden ${photo.aspectClass}`}>
                          <SafeImage
                            src={photo.src}
                            alt={photo.title}
                            style={{ filter: photo.filter }}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                      </button>
                      <p className="mt-3 text-xs opacity-65">
                        <span className="capitalize">{photo.genre.toLowerCase()}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{photo.year}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{photo.settings}</span>
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold">
                        {photo.title}
                      </h3>
                    </article>
                  ))}
                </div>
              )}

              {workTab === 'video' && (
                <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                  {content.videos.map((video) => (
                    <article key={video.id} className="group flex flex-col">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVideo(video);
                          setVideoPlaying(true);
                          setVideoPct(0);
                        }}
                        className="relative overflow-hidden rounded-2xl bg-[#111113] text-left"
                      >
                        <div className="aspect-[16/10] w-full overflow-hidden">
                          <SafeImage
                            src={video.thumbnail}
                            alt={video.title}
                            style={{ filter: video.filter }}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors group-hover:bg-black/35">
                          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0B0B0C] shadow-lg">
                            <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
                          </span>
                        </div>
                      </button>
                      <p className="mt-3 text-xs opacity-65">
                        <span className="font-mono tabular-nums">{video.duration}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span>{video.year}</span>
                        <span className="mx-2" aria-hidden="true">·</span>
                        <span>{video.aspect}</span>
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold">
                        {video.title}
                      </h3>
                      <p className="mt-1 text-sm opacity-75">{video.description}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* CLIENTS & COLLABORATION STRIP */}
          <section
            style={{ backgroundColor: surfaceBg }}
            className="border-y border-black/10 py-10"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <p className="shrink-0 text-xs font-medium opacity-65">
                  {content.clientsLabel}
                </p>
                <div className="flex flex-wrap items-center gap-x-8 gap-y-3 md:justify-end">
                  {content.clients.map((name, i) => (
                    <span
                      key={`${name}-${i}`}
                      className="font-display text-base font-bold tracking-tight"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ABOUT & EXPERIENCE */}
          <section
            id="about"
            style={{ backgroundColor: surfaceBg }}
            className="py-20 md:py-28 lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-16">
                <div className="lg:col-span-5">
                  <div className="h-full overflow-hidden rounded-2xl bg-[#E4E4DE]">
                    <SafeImage
                      src={content.profile.portrait}
                      alt={`Foto profil ${content.profile.fullName}`}
                      className="aspect-[3/4] h-full w-full object-cover object-top lg:aspect-auto"
                    />
                  </div>
                </div>

                <div className="flex flex-col justify-between lg:col-span-7">
                  <div>
                    <p className="mb-3 font-mono text-xs tabular-nums opacity-65">
                      {content.about.kicker}
                    </p>
                    <h2 className="font-display text-[clamp(2rem,4.2vw,3.7rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
                      {content.about.heading}
                    </h2>
                    <div className="mt-6 max-w-xl space-y-4 text-base leading-relaxed opacity-80">
                      {content.about.paragraphs.map((para, idx) => (
                        <p key={idx}>{para}</p>
                      ))}
                    </div>
                  </div>

                  <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-black/10 pt-7 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs opacity-65">{content.about.startedLabel}</dt>
                      <dd className="mt-1 font-display text-2xl font-bold tabular-nums">
                        {content.about.startedValue}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs opacity-65">
                        {content.about.disciplinesLabel}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold">
                        {content.about.disciplinesValue}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs opacity-65">{content.about.locationLabel}</dt>
                      <dd className="mt-1 text-sm font-semibold">
                        {content.about.locationValue}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Experience Timeline Rows */}
              <div className="mt-20 border-t border-black/10 pt-12">
                <p className="mb-8 font-mono text-xs tabular-nums opacity-65">
                  {content.about.experienceKicker}
                </p>
                <div className="divide-y divide-black/10 border-y border-black/10">
                  {content.experienceList.map((exp) => (
                    <div
                      key={exp.id}
                      className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-baseline md:gap-6"
                    >
                      <p className="font-mono text-xs tabular-nums opacity-65 md:col-span-3">
                        {exp.period}
                      </p>
                      <div className="md:col-span-4">
                        <h3 className="font-display text-lg font-bold">{exp.role}</h3>
                        <p className="mt-0.5 text-sm opacity-75">{exp.organization}</p>
                      </div>
                      <p className="text-sm leading-relaxed opacity-80 md:col-span-5">
                        {exp.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* SERVICES ACCORDION */}
          <section
            id="services"
            style={{ backgroundColor: altSurfaceBg }}
            className="border-t border-black/10 py-20 md:py-28 lg:py-32"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <p className="mb-3 font-mono text-xs tabular-nums opacity-65">
                    {content.services.kicker}
                  </p>
                  <h2 className="font-display text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-[1.0] tracking-[-0.035em]">
                    {content.services.heading}
                  </h2>
                  <p className="mt-4 max-w-xs text-sm leading-relaxed opacity-75">
                    {content.services.description}
                  </p>
                </div>

                <div className="border-t border-black/10 lg:col-span-8">
                  {content.servicesList.map((service, idx) => {
                    const isOpen = openServiceIdx === idx;
                    return (
                      <div key={`${service.number}-${idx}`} className="border-b border-black/10">
                        <button
                          type="button"
                          onClick={() => setOpenServiceIdx(isOpen ? -1 : idx)}
                          aria-expanded={isOpen}
                          className="flex w-full items-center justify-between gap-4 py-6 text-left transition-opacity hover:opacity-75"
                        >
                          <div className="flex items-baseline gap-4 md:gap-6">
                            <span
                              className="font-mono text-xs font-semibold tabular-nums"
                              style={{ color: isOpen ? content.accentColor : undefined }}
                            >
                              {service.number}.
                            </span>
                            <span className="font-display text-2xl font-bold tracking-tight md:text-3xl">
                              {service.title
                                .toLowerCase()
                                .replace(/\b\w/g, (c) => c.toUpperCase())}
                            </span>
                          </div>
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/15">
                            {isOpen ? (
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        </button>

                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                              className="overflow-hidden"
                            >
                              <div className="pb-7 pl-9 md:pl-12">
                                <p className="max-w-xl text-sm leading-relaxed opacity-80 md:text-base">
                                  {service.description}
                                </p>
                                <p className="mt-3 text-xs opacity-65">
                                  {service.deliverables}
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* EDITING PROCESS */}
          <section
            id="process"
            style={{ backgroundColor: surfaceBg }}
            className="border-t border-black/10 py-20 md:py-28"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <div className="flex flex-col justify-between gap-4 pb-8 md:flex-row md:items-end">
                <div>
                  <p className="mb-3 font-mono text-xs tabular-nums opacity-65">
                    {content.process.kicker}
                  </p>
                  <h2 className="font-display text-[clamp(2rem,4vw,3.5rem)] font-extrabold leading-[1.0] tracking-[-0.035em]">
                    {content.process.heading}
                  </h2>
                </div>
                <p className="max-w-sm text-sm opacity-75">
                  {content.process.description}
                </p>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-[#111113]">
                <div className="relative aspect-[16/9] w-full max-h-[540px] overflow-hidden">
                  <SafeImage
                    src={content.process.compareImage}
                    alt="Final graded frame"
                    style={{ filter: activeStage.filterCss }}
                    className="h-full w-full object-cover"
                  />

                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
                  >
                    <SafeImage
                      src={content.process.compareImage}
                      alt="Raw flat frame"
                      style={{
                        filter: 'grayscale(0.55) contrast(0.74) brightness(1.06) saturate(0.35)',
                      }}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div
                    className="pointer-events-none absolute inset-y-0 z-10 w-[2px] bg-white"
                    style={{ left: `${sliderPct}%` }}
                  >
                    <div className="absolute top-1/2 left-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[#0B0B0C] shadow-lg">
                      <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>

                  <span className="pointer-events-none absolute top-4 left-4 rounded bg-black/65 px-2.5 py-1 font-mono text-[11px] font-medium text-white">
                    Raw Flat
                  </span>
                  <span className="pointer-events-none absolute top-4 right-4 rounded bg-black/65 px-2.5 py-1 font-mono text-[11px] font-medium text-white">
                    {activeStage.number}. {activeStage.badgeText}
                  </span>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={sliderPct}
                    aria-label="Compare raw and graded frame"
                    onChange={(e) => setSliderPct(clampSlider(Number(e.target.value)))}
                    className="compare-slider absolute inset-0 z-20 h-full w-full opacity-0"
                  />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                {EDITING_STAGES.map((stage, idx) => {
                  const active = activeStageIdx === idx;
                  return (
                    <button
                      key={stage.number}
                      type="button"
                      onClick={() => setActiveStageIdx(idx)}
                      className={`rounded-xl border px-3.5 py-3 text-left transition-colors ${
                        active
                          ? 'border-[#0B0B0C] bg-[#0B0B0C] text-white'
                          : 'border-black/10 bg-white/85 text-[#0B0B0C] hover:border-black/30'
                      }`}
                    >
                      <span
                        className="block font-mono text-[11px] tabular-nums"
                        style={{ color: active ? content.accentColor : '#6B6B65' }}
                      >
                        {stage.number}
                      </span>
                      <span className="mt-1 block text-xs font-semibold leading-snug">
                        {stage.title
                          .toLowerCase()
                          .replace(/\b\w/g, (c) => c.toUpperCase())}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* PERSONAL VALUES */}
          <section
            id="values"
            style={{ backgroundColor: altSurfaceBg }}
            className="border-t border-black/10 py-20 md:py-28"
          >
            <div className="mx-auto max-w-[1440px] px-6 md:px-10 lg:px-12">
              <p className="mb-3 font-mono text-xs tabular-nums opacity-65">
                {content.values.kicker}
              </p>
              <h2 className="max-w-2xl font-display text-[clamp(2rem,4.2vw,3.8rem)] font-extrabold leading-[1.0] tracking-[-0.035em]">
                {content.values.heading}
              </h2>

              <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-10 border-t border-black/10 pt-10 md:grid-cols-2">
                {content.valuesList.map((val, idx) => (
                  <div key={`${val.number}-${idx}`} className="border-b border-black/10 pb-8">
                    <span
                      className="font-mono text-sm font-semibold tabular-nums"
                      style={{ color: content.accentColor }}
                    >
                      {val.number}
                    </span>
                    <h3 className="mt-2 font-display text-2xl font-bold tracking-tight">
                      {val.title
                        .toLowerCase()
                        .replace(/\b\w/g, (c) => c.toUpperCase())}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed opacity-80 md:text-base">
                      {val.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* CONTACT SECTION */}
          <section id="contact" className="overflow-hidden bg-[#0B0B0C] pt-10 text-[#FAFAFA]">
            <div className="border-y border-white/15 py-4" aria-hidden="true">
              <div className="animate-marquee flex w-max whitespace-nowrap">
                <span
                  className="font-display text-2xl font-extrabold tracking-tight md:text-4xl"
                  style={{ color: content.accentColor }}
                >
                  {marqueeText.repeat(3)}
                </span>
                <span
                  className="font-display text-2xl font-extrabold tracking-tight md:text-4xl"
                  style={{ color: content.accentColor }}
                >
                  {marqueeText.repeat(3)}
                </span>
              </div>
            </div>

            <div className="mx-auto max-w-[1440px] px-6 py-20 md:px-10 md:py-28 lg:px-12">
              <div className="grid grid-cols-1 gap-14 lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <p
                    className="mb-4 font-mono text-xs tabular-nums"
                    style={{ color: content.accentColor }}
                  >
                    {content.contact.kicker}
                  </p>
                  <h2 className="font-display text-[clamp(2.4rem,5.2vw,4.6rem)] font-extrabold leading-[0.95] tracking-[-0.04em]">
                    {content.contact.heading}
                  </h2>
                  <p className="mt-6 max-w-md text-base leading-relaxed text-white/70">
                    {content.contact.description}
                  </p>

                  <div className="mt-10 space-y-5 border-t border-white/15 pt-8">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="block text-xs text-white/50">Email</span>
                        <a
                          href={`mailto:${content.contact.email}`}
                          className="font-display text-xl font-bold text-white transition-opacity hover:opacity-75 md:text-2xl"
                        >
                          {content.contact.email}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyEmail}
                        aria-label="Salin alamat email"
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white hover:text-[#0B0B0C]"
                      >
                        {copiedEmail ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>

                    <div>
                      <span className="block text-xs text-white/50">WhatsApp</span>
                      <p className="font-display text-xl font-bold tabular-nums text-white md:text-2xl">
                        {content.contact.whatsapp}
                      </p>
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-6 text-xs text-white/75">
                    {[
                      { label: 'Instagram', href: content.contact.instagram },
                      { label: 'Behance', href: content.contact.behance },
                      { label: 'LinkedIn', href: content.contact.linkedin },
                    ].map((s) => (
                      <a
                        key={s.label}
                        href={s.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white"
                      >
                        {s.label}
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-6 lg:pl-8">
                  <form
                    onSubmit={handleFormSubmit}
                    noValidate
                    className="rounded-2xl border border-white/15 bg-[#141416] p-6 md:p-8"
                  >
                    <h3 className="font-display text-2xl font-bold text-white">
                      {content.contact.formTitle}
                    </h3>
                    <p className="mt-1 text-sm text-white/60">
                      {content.contact.formSubtitle}
                    </p>

                    <div className="mt-6 space-y-5">
                      <div>
                        <label htmlFor="ld-name" className="mb-1.5 block text-xs text-white/75">
                          Name
                        </label>
                        <input
                          id="ld-name"
                          type="text"
                          value={formState.name}
                          onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                          placeholder="Your full name"
                          className="w-full rounded-xl border border-white/15 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                        />
                        {formErrors.name && (
                          <p className="mt-1.5 text-xs text-[#FF8A80]" role="alert">
                            {formErrors.name}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="ld-email" className="mb-1.5 block text-xs text-white/75">
                          Email
                        </label>
                        <input
                          id="ld-email"
                          type="email"
                          value={formState.email}
                          onChange={(e) => setFormState((s) => ({ ...s, email: e.target.value }))}
                          placeholder="name@company.com"
                          className="w-full rounded-xl border border-white/15 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                        />
                        {formErrors.email && (
                          <p className="mt-1.5 text-xs text-[#FF8A80]" role="alert">
                            {formErrors.email}
                          </p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="ld-message" className="mb-1.5 block text-xs text-white/75">
                          Project Details
                        </label>
                        <textarea
                          id="ld-message"
                          rows={4}
                          value={formState.message}
                          onChange={(e) =>
                            setFormState((s) => ({ ...s, message: e.target.value }))
                          }
                          placeholder="Tell me about the deliverables, goals, and target launch..."
                          className="w-full resize-none rounded-xl border border-white/15 bg-[#0B0B0C] px-4 py-3 text-sm text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                        />
                        {formErrors.message && (
                          <p className="mt-1.5 text-xs text-[#FF8A80]" role="alert">
                            {formErrors.message}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="submit"
                      style={{
                        backgroundColor: content.accentColor,
                        color: content.accentInk,
                      }}
                      className="mt-6 inline-flex items-center gap-2 whitespace-nowrap rounded-full px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90"
                    >
                      {content.contact.formSubmitLabel}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {formSubmitted && (
                      <p
                        role="status"
                        className="mt-5 rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-sm text-white"
                      >
                        {content.contact.formSuccessMessage}
                      </p>
                    )}
                  </form>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Clean Single-Row Footer */}
        <footer className="border-t border-white/15 bg-[#0B0B0C] py-7 text-white/60">
          <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-6 sm:flex-row sm:items-center md:px-10 lg:px-12">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold text-white">
                © {new Date().getFullYear()} {content.footer.copyrightName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{content.footer.location}</span>
            </div>

            <div className="flex items-center gap-5 text-xs">
              {isAdminMode && (
                <button
                  type="button"
                  onClick={() => openEditor('text')}
                  className="whitespace-nowrap text-white/65 transition-colors hover:text-white"
                >
                  Edit Website
                </button>
              )}
              {isAdminMode && onOpenStudioEditor && (
                <button
                  type="button"
                  onClick={onOpenStudioEditor}
                  className="whitespace-nowrap text-white/65 transition-colors hover:text-white"
                >
                  Open Studio Editor
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollTo('home')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-white transition-opacity hover:opacity-75"
              >
                {content.footer.backToTopLabel}
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Persistent Compact Floating Edit Trigger (Owner Mode only) */}
      {isAdminMode && !editorOpen && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEditor('background')}
            aria-label="Buka formulir edit website"
            className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/20 bg-[#0B0B0C] px-4 py-2.5 text-xs font-semibold text-white shadow-xl transition-transform hover:-translate-y-0.5"
          >
            {firebaseUser ? (
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Edit Website
          </button>
        </div>
      )}

      {/* Case Study Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="case-study-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selectedProject.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProjectId(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 md:p-8"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-[#FAFAFA] text-[#0B0B0C] shadow-2xl"
            >
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E5E5DF] bg-[#FAFAFA] px-6 py-4">
                <p className="text-xs text-[#6B6B65]">
                  <span className="font-mono tabular-nums">{selectedProject.number}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="capitalize">{selectedProject.category.toLowerCase()}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{selectedProject.year}</span>
                </p>
                <div className="flex items-center gap-2">
                  {isAdminMode && (
                    <button
                      type="button"
                      onClick={() =>
                        openEditor('photos', {
                          photoSubTab: 'projects',
                          projectId: selectedProject.id,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D8D2] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#0B0B0C] hover:text-white"
                    >
                      <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit Teks
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSelectedProjectId(null)}
                    aria-label="Tutup studi kasus"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8D8D2] text-[#0B0B0C] hover:bg-[#0B0B0C] hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="p-6 md:p-8">
                <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
                  {selectedProject.title}
                </h2>
                <p className="mt-1 text-sm text-[#595954]">{selectedProject.client}</p>

                <div className="mt-6 overflow-hidden rounded-xl bg-[#EAEAE4]">
                  <SafeImage
                    src={selectedProject.gallery[galleryIdx]?.src || selectedProject.image}
                    alt={selectedProject.gallery[galleryIdx]?.caption || selectedProject.title}
                    style={{
                      filter:
                        selectedProject.gallery[galleryIdx]?.filter ||
                        selectedProject.imageFilter,
                    }}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
                {selectedProject.gallery.length > 1 && (
                  <div className="mt-3 flex items-center justify-between gap-4">
                    <p className="text-xs text-[#595954]">
                      {selectedProject.gallery[galleryIdx]?.caption}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryIdx((i) =>
                            wrapIndex(i - 1, selectedProject.gallery.length)
                          )
                        }
                        aria-label="Gambar sebelumnya"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D8D2] hover:bg-[#0B0B0C] hover:text-white"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setGalleryIdx((i) =>
                            wrapIndex(i + 1, selectedProject.gallery.length)
                          )
                        }
                        aria-label="Gambar berikutnya"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#D8D8D2] hover:bg-[#0B0B0C] hover:text-white"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E5E5DF] pt-6 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#6B6B65]">Overview</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#3F3F3B]">
                      {selectedProject.overview}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#6B6B65]">Concept</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#3F3F3B]">
                      {selectedProject.concept}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#6B6B65]">Process</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#3F3F3B]">
                      {selectedProject.editingProcess}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#6B6B65]">Deliverables</h3>
                    <p className="mt-2 text-sm text-[#3F3F3B]">
                      {selectedProject.deliverables.join(' · ')}
                    </p>
                  </div>
                </div>

                {content.projects.length > 1 && (
                  <div className="mt-8 flex items-center justify-between border-t border-[#E5E5DF] pt-5">
                    <button
                      type="button"
                      onClick={() => {
                        const prev =
                          content.projects[
                            wrapIndex(selectedProjIdx - 1, content.projects.length)
                          ];
                        handleOpenProject(prev);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-65"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Previous Project
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          content.projects[
                            wrapIndex(selectedProjIdx + 1, content.projects.length)
                          ];
                        handleOpenProject(next);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-65"
                    >
                      Next Project
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photography Lightbox */}
      <AnimatePresence>
        {activePhoto && lightboxIdx !== null && (
          <motion.div
            key="photo-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={activePhoto.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/92 p-4 text-white"
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Tutup lightbox"
              className="absolute top-5 right-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 hover:bg-white hover:text-[#0B0B0C]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[82vh] max-w-4xl flex-col items-center"
            >
              <SafeImage
                src={activePhoto.src}
                alt={activePhoto.title}
                style={{ filter: activePhoto.filter }}
                className="max-h-[72vh] w-auto rounded-lg object-contain"
              />
              <div className="mt-4 flex w-full items-center justify-between gap-6">
                <div>
                  <h3 className="font-display text-lg font-bold">{activePhoto.title}</h3>
                  <p className="font-mono text-xs text-white/65">
                    {activePhoto.camera} · {activePhoto.settings}
                  </p>
                </div>
                {content.photos.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIdx((i) =>
                          i === null ? null : wrapIndex(i - 1, content.photos.length)
                        )
                      }
                      aria-label="Foto sebelumnya"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 hover:bg-white hover:text-[#0B0B0C]"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIdx((i) =>
                          i === null ? null : wrapIndex(i + 1, content.photos.length)
                        )
                      }
                      aria-label="Foto berikutnya"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 hover:bg-white hover:text-[#0B0B0C]"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Reel Preview Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            key="video-modal"
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveVideo(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/88 p-4 text-white"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl overflow-hidden rounded-2xl border border-white/15 bg-[#111113]"
            >
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                <SafeImage
                  src={activeVideo.thumbnail}
                  alt={activeVideo.title}
                  className={`h-full w-full object-cover animate-ken-burns ${
                    videoPlaying ? '' : 'animate-ken-burns-paused'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Tutup pemutar video"
                  className="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-white hover:text-[#0B0B0C]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <h3 className="truncate font-display text-lg font-bold">
                    {activeVideo.title}
                  </h3>
                  <p className="text-xs text-white/60">
                    {activeVideo.role} · {activeVideo.duration}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVideoPlaying((p) => !p)}
                  aria-label={videoPlaying ? 'Jeda pratinjau' : 'Putar pratinjau'}
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#0B0B0C]"
                >
                  {videoPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              <div className="h-1 w-full bg-white/10">
                <div
                  className="h-full transition-[width] duration-100"
                  style={{
                    width: `${videoPct}%`,
                    backgroundColor: content.accentColor,
                  }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Website Form Editor Drawer (Owner Mode only) */}
      {isAdminMode && (
        <SiteEditorFormDrawer
          open={editorOpen}
          initialTab={editorTab}
          initialPhotoSubTab={editorPhotoSubTab}
          focusProjectId={focusProjectId}
          onClose={() => setEditorOpen(false)}
          content={content}
          onChange={handleContentChange}
          onResetAll={handleResetAll}
          onOpenStudioEditor={onOpenStudioEditor}
          storageWarning={storageWarning}
          saveStatus={saveStatus}
          onSaveNow={handleSaveNow}
          cloudUser={
            firebaseUser
              ? {
                  uid: firebaseUser.uid,
                  displayName: firebaseUser.displayName,
                  email: firebaseUser.email,
                }
              : null
          }
          cloudStatus={cloudStatus}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onSyncNow={handleSyncNow}
        />
      )}
      {/* Owner-only 1-click Publish bar shown ONLY in private AI Studio preview when local edits aren't live yet */}
      {!isAdminMode &&
        isDevPreviewHost &&
        (publicNeedsPublish || publishingPublic || publishToast) && (
          <div className="fixed right-4 bottom-4 z-[70] flex max-w-sm flex-col items-end gap-2">
            {publishToast && (
              <div
                role="status"
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium shadow-lg ${
                  publishToast.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-red-200 bg-red-50 text-red-900'
                }`}
              >
                {publishToast.text}
              </div>
            )}
            {(publicNeedsPublish || publishingPublic) && (
              <button
                type="button"
                onClick={() => void handlePublishLocalToLive()}
                disabled={publishingPublic}
                className="inline-flex items-center gap-2 rounded-full bg-[#FF2E1A] px-4 py-2.5 text-xs font-semibold text-white shadow-xl transition-opacity hover:opacity-90 disabled:opacity-65"
              >
                <CloudUpload className="h-4 w-4" aria-hidden="true" />
                {publishingPublic
                  ? 'Mengunggah ke Website Live...'
                  : 'Publish Versi Baru ke Live'}
              </button>
            )}
          </div>
        )}
    </div>
  );
}
