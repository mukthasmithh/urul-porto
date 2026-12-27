import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImageFilterCss,
  createHistory,
  generateCssTokens,
  generateStandaloneHtml,
  generateTsDataModule,
  getContrastInk,
  pushHistory,
  redoHistory,
  undoHistory,
  validateImportedState,
} from './editorHelpers';
import {
  DEFAULT_IMAGE_EFFECTS,
  createInitialEditorState,
} from '../types/editorTypes';

test('undo/redo history stack tracks state transitions cleanly', () => {
  let stack = createHistory('v0');
  stack = pushHistory(stack, 'v1');
  stack = pushHistory(stack, 'v2');
  assert.equal(stack.present, 'v2');

  stack = undoHistory(stack);
  assert.equal(stack.present, 'v1');
  assert.equal(stack.future.length, 1);

  stack = redoHistory(stack);
  assert.equal(stack.present, 'v2');
  assert.equal(stack.future.length, 0);
});

test('buildImageFilterCss returns none at defaults and builds filter string when adjusted', () => {
  assert.equal(buildImageFilterCss(DEFAULT_IMAGE_EFFECTS), 'none');
  const css = buildImageFilterCss({
    ...DEFAULT_IMAGE_EFFECTS,
    contrast: 120,
    grayscale: 100,
    hueRotate: -15,
  });
  assert.ok(css.includes('contrast(120%)'));
  assert.ok(css.includes('grayscale(100%)'));
  assert.ok(css.includes('hue-rotate(-15deg)'));
});

test('getContrastInk returns readable ink for light and dark accent backgrounds', () => {
  assert.equal(getContrastInk('#C7FF45'), '#111111');
  assert.equal(getContrastInk('#111111'), '#F5F5F2');
  assert.equal(getContrastInk('#2B5BFF'), '#F5F5F2');
});

test('validateImportedState accepts valid config and rejects invalid payloads', () => {
  const initial = createInitialEditorState();
  const bad = validateImportedState({ foo: 'bar' }, initial);
  assert.equal(bad.ok, false);

  const custom = createInitialEditorState();
  custom.profile.fullName = 'Bima Kusuma';
  const good = validateImportedState(custom, initial);
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.state.profile.fullName, 'Bima Kusuma');
  }
});

test('exporters produce valid HTML, CSS tokens, and TS module reflecting user edits', () => {
  const state = createInitialEditorState();
  state.profile.fullName = 'Arka <Studio>';
  state.theme.accent = '#FF4422';
  state.hero.headlineLine1 = 'Custom Creative';

  const html = generateStandaloneHtml(state);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('Arka &lt;Studio&gt;')); // XSS escaped
  assert.ok(html.includes('#FF4422'));
  assert.ok(html.includes('Custom Creative'));

  const css = generateCssTokens(state);
  assert.ok(css.includes('--accent: #FF4422;'));

  const ts = generateTsDataModule(state);
  assert.ok(ts.includes('EXPORTED_PORTFOLIO'));
  assert.ok(ts.includes('Custom Creative'));
});

test('color gradient, transparent gradient, and background image helpers build valid CSS and export cleanly', async () => {
  const {
    buildColorGradientCss,
    buildTransparentGradientCss,
    hasCustomBackdrop,
    hexToRgba,
  } = await import('./editorHelpers');

  assert.equal(hexToRgba('#111111', 0.5), 'rgba(17, 17, 17, 0.5)');
  const state = createInitialEditorState();
  assert.equal(buildColorGradientCss(state.theme), 'none');
  assert.equal(buildTransparentGradientCss(state.theme), 'none');
  assert.equal(hasCustomBackdrop(state.theme), false);

  state.theme.colorGradient = {
    enabled: true,
    type: 'linear',
    angle: 120,
    scrollRotateEnabled: false,
    scrollAngleStart: 2,
    scrollAngleEnd: 90,
    colorStart: '#FF4422',
    colorMid: '#FFD700',
    useMidColor: true,
    colorEnd: '#2B5BFF',
    opacity: 80,
  };
  state.theme.transparentGradient = {
    enabled: true,
    type: 'linear',
    angle: 180,
    color: '#000000',
    startOpacity: 60,
    endOpacity: 0,
    midStop: 70,
  };
  state.theme.backgroundImage = {
    enabled: true,
    src: '/src/assets/images/project_cinema_frame_1798338945014.jpg',
    size: 'cover',
    position: 'center',
    repeat: 'no-repeat',
    opacity: 40,
    blur: 4,
    blendMode: 'normal',
    sectionOpacity: 75,
  };

  const grad = buildColorGradientCss(state.theme);
  assert.ok(grad.startsWith('linear-gradient(120deg,'));
  assert.ok(grad.includes('rgba(255, 68, 34, 0.8)'));

  const trans = buildTransparentGradientCss(state.theme);
  assert.ok(trans.includes('rgba(0, 0, 0, 0.6) 0%'));
  assert.ok(trans.includes('rgba(0, 0, 0, 0) 70%'));
  assert.equal(hasCustomBackdrop(state.theme), true);

  const css = generateCssTokens(state);
  assert.ok(css.includes('--bg-color-gradient: linear-gradient(120deg,'));
  assert.ok(css.includes('--bg-transparent-gradient: linear-gradient(180deg,'));
  assert.ok(css.includes('--bg-image-blur: 4px;'));

  const html = generateStandaloneHtml(state);
  assert.ok(html.includes('backdrop-color-grad'));
  assert.ok(html.includes('backdrop-img'));
  assert.ok(html.includes('backdrop-trans-grad'));
  assert.ok(html.includes('lanyard-strap'));
  assert.ok(html.includes('lanyard-clasp'));
  assert.ok(html.includes('lanyard-back'));
  assert.ok(html.includes('btnFlip'));
  assert.ok(html.includes('btnSwing'));
  assert.ok(html.includes('requestAnimationFrame(step)'));
});

test('lanyard templates, custom bg photo, extra texts, and overlay layers export and migrate cleanly', () => {
  const initial = createInitialEditorState();
  // Simulate legacy saved state missing overlays & new lanyard fields
  const legacy = JSON.parse(JSON.stringify(initial)) as Record<string, unknown>;
  delete legacy.overlays;
  const legacyLanyard = legacy.lanyard as Record<string, unknown>;
  delete legacyLanyard.template;
  delete legacyLanyard.cardBgImage;
  delete legacyLanyard.strapBgColor;

  const migrated = validateImportedState(legacy, initial);
  assert.equal(migrated.ok, true);
  if (migrated.ok) {
    assert.deepEqual(migrated.state.overlays, []);
    assert.equal(migrated.state.lanyard.template, 'editorial-pass');
    assert.equal(migrated.state.lanyard.strapBgColor, '#151515');
  }

  const state = createInitialEditorState();
  state.lanyard.template = 'backstage-vip';
  state.lanyard.strapBgColor = '#220033';
  state.lanyard.strapTextColor = '#FFEE00';
  state.lanyard.strapAccentColor = '#FF0066';
  state.lanyard.clipColor = '#D4AF37';
  state.lanyard.cardBgImage = '/src/assets/images/project_cinema_frame_1798338945014.jpg';
  state.lanyard.cardName = 'Raka Wijaya';
  state.lanyard.cardCustomLine1 = 'HEAD OF DESIGN';
  state.lanyard.backTitle = 'VIP ACCESS 2026';
  state.overlays = [
    {
      id: 'ov-1',
      name: 'Poster Sticker',
      src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
      x: 42,
      y: 18,
      width: 240,
      rotation: -5,
      opacity: 92,
      borderRadius: 12,
      blendMode: 'normal',
      shadow: true,
      filter: '',
      zIndex: 12,
      visible: true,
      locked: false,
    },
  ];

  const html = generateStandaloneHtml(state);
  assert.ok(html.includes('tpl-backstage-vip'));
  assert.ok(html.includes('#220033'));
  assert.ok(html.includes('#FF0066'));
  assert.ok(html.includes('#D4AF37'));
  assert.ok(html.includes('lanyard-card-bg'));
  assert.ok(html.includes('Raka Wijaya'));
  assert.ok(html.includes('HEAD OF DESIGN'));
  assert.ok(html.includes('VIP ACCESS 2026'));
  assert.ok(html.includes('class="overlay-layer ov-ov-1"'));
  assert.ok(html.includes('Poster Sticker'));
});

test('per-section gradients, text background, zero white haze, and futuristic animations migrate and export cleanly', async () => {
  const { buildSectionBackgroundCss, hasSectionCustomBg } = await import('./editorHelpers');
  const initial = createInitialEditorState();

  assert.equal(initial.theme.backgroundImage.opacity, 100);
  assert.equal(initial.theme.backgroundImage.sectionOpacity, 0);
  assert.equal(initial.theme.futuristicMotion, true);
  assert.equal(buildSectionBackgroundCss(initial.sectionStyles.hero), 'none');
  assert.equal(hasSectionCustomBg(initial.sectionStyles.hero), false);

  // Legacy migration without sectionStyles or futuristicMotion
  const legacy = JSON.parse(JSON.stringify(initial)) as Record<string, unknown>;
  delete legacy.sectionStyles;
  delete (legacy.theme as Record<string, unknown>).futuristicMotion;
  const migrated = validateImportedState(legacy, initial);
  assert.equal(migrated.ok, true);
  if (migrated.ok) {
    assert.equal(migrated.state.theme.futuristicMotion, true);
    assert.equal(migrated.state.sectionStyles.about.animation, 'kinetic-wipe');
    assert.equal(migrated.state.sectionStyles.work.gradientEnabled, false);
  }

  // Vivid backdrop with sectionOpacity=0 must export transparent sections (zero white veil)
  const vivid = createInitialEditorState();
  vivid.theme.colorGradient.enabled = true;
  vivid.theme.backgroundImage.sectionOpacity = 0;
  vivid.sectionStyles.about = {
    ...vivid.sectionStyles.about,
    gradientEnabled: true,
    gradientType: 'linear',
    gradientAngle: 140,
    scrollRotateEnabled: false,
    gradientStart: '#070B14',
    gradientMid: '#10213D',
    useMidColor: true,
    gradientEnd: '#0B0F1A',
    textColor: '#F5F7FA',
    accentColor: '#38BDF8',
    textBgEnabled: true,
    textBgColor: '#C7FF45',
    animation: 'futuristic-glow',
  };

  assert.ok(
    buildSectionBackgroundCss(vivid.sectionStyles.about).includes(
      'linear-gradient(140deg, #070B14, #10213D, #0B0F1A)'
    )
  );
  assert.equal(hasSectionCustomBg(vivid.sectionStyles.about), true);

  const html = generateStandaloneHtml(vivid);
  assert.ok(html.includes('background: transparent;'));
  assert.ok(html.includes('--surface: transparent;'));
  assert.ok(html.includes('background-image:linear-gradient(140deg, #070B14, #10213D, #0B0F1A)'));
  assert.ok(html.includes('background:#C7FF45;color:#111111;'));
  assert.ok(html.includes('fx-futuristic-glow'));
  assert.ok(html.includes('IntersectionObserver'));
});

test('scroll-rotating gradient (2°–90°), kinetic motion UI, and independent Desktop/Mobile layout overrides work and export cleanly', async () => {
  const {
    buildColorGradientCssAtAngle,
    buildSectionBackgroundCssAtAngle,
    getActiveDevice,
    interpolateScrollAngle,
    resolveOverlayForDevice,
  } = await import('./editorHelpers');

  assert.equal(interpolateScrollAngle(2, 90, 0), 2);
  assert.equal(interpolateScrollAngle(2, 90, 0.5), 46);
  assert.equal(interpolateScrollAngle(2, 90, 1), 90);
  assert.equal(interpolateScrollAngle(2, 90, 2), 90);

  assert.equal(getActiveDevice('desktop'), 'desktop');
  assert.equal(getActiveDevice('tablet'), 'desktop');
  assert.equal(getActiveDevice('mobile'), 'mobile');

  const state = createInitialEditorState();
  state.theme.colorGradient.enabled = true;
  state.theme.colorGradient.scrollRotateEnabled = true;
  state.theme.colorGradient.scrollAngleStart = 2;
  state.theme.colorGradient.scrollAngleEnd = 90;

  assert.ok(buildColorGradientCssAtAngle(state.theme, 2).startsWith('linear-gradient(2deg,'));
  assert.ok(buildColorGradientCssAtAngle(state.theme, 90).startsWith('linear-gradient(90deg,'));

  state.sectionStyles.work.gradientEnabled = true;
  state.sectionStyles.work.scrollRotateEnabled = true;
  state.sectionStyles.work.scrollAngleStart = 2;
  state.sectionStyles.work.scrollAngleEnd = 90;
  assert.ok(
    buildSectionBackgroundCssAtAngle(state.sectionStyles.work, 46).startsWith(
      'linear-gradient(46deg,'
    )
  );

  // Separate Desktop vs Mobile overlay overrides
  state.overlays = [
    {
      id: 'ov-resp',
      name: 'Sticker',
      src: '/src/assets/images/project_editorial_poster_1798338943680.jpg',
      x: 70,
      y: 12,
      width: 260,
      rotation: 6,
      opacity: 95,
      borderRadius: 12,
      blendMode: 'normal',
      shadow: true,
      filter: '',
      zIndex: 12,
      visible: true,
      locked: false,
      mobile: { x: 50, y: 20, width: 120, rotation: -3, visible: true },
    },
  ];
  assert.equal(resolveOverlayForDevice(state.overlays[0], 'desktop').x, 70);
  assert.equal(resolveOverlayForDevice(state.overlays[0], 'desktop').width, 260);
  assert.equal(resolveOverlayForDevice(state.overlays[0], 'mobile').x, 50);
  assert.equal(resolveOverlayForDevice(state.overlays[0], 'mobile').width, 120);

  // Mobile-specific section hide + padding
  state.sectionStyles.values.mobile.hidden = true;
  state.sectionStyles.about.mobile.paddingY = 36;
  state.theme.responsive.mobile.lanyardHeight = 360;
  state.theme.responsive.mobile.gridCols = 2;

  // Legacy migration fills responsive + desktop/mobile section overrides
  const legacy = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
  delete (legacy.theme as Record<string, unknown>).responsive;
  const migrated = validateImportedState(legacy, createInitialEditorState());
  assert.equal(migrated.ok, true);
  if (migrated.ok) {
    assert.equal(migrated.state.theme.responsive.desktop.lanyardHeight, 640);
    assert.equal(migrated.state.theme.responsive.mobile.lanyardHeight, 380);
    assert.equal(migrated.state.sectionStyles.hero.mobile.hidden, false);
  }

  const html = generateStandaloneHtml(state);
  assert.ok(html.includes('scrollGlobalGrad'));
  assert.ok(html.includes('data-sg-start="2"'));
  assert.ok(html.includes('data-sg-end="90"'));
  assert.ok(html.includes('mg-scroll-bar'));
  assert.ok(html.includes('@media (max-width: 768px)'));
  assert.ok(html.includes('.sec-values{display:none!important;}'));
  assert.ok(html.includes('padding-top:36px!important;'));
  assert.ok(html.includes('.ov-ov-resp'));
  assert.ok(html.includes('width:120px!important;'));
});
