import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RotateCw, RefreshCw, SlidersHorizontal, Wind } from 'lucide-react';
import {
  DEFAULT_SIM_CONFIG,
  applyCardImpulse,
  createLanyardSim,
  resetLanyardSim,
  stepLanyardSim,
  toggleCardFlip,
  type LanyardSimConfig,
} from '../utils/lanyardPhysics';
import {
  createBrushedMetalBump,
  createSoftShadowTexture,
  createStrapTextures,
  drawIdCardBack,
  drawIdCardFront,
  drawStrapCanvas,
  type LanyardTextureConfig,
} from '../utils/lanyardTextures';

// Pre-allocated scratch math helpers — zero GC inside render loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _side = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _hitPoint = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedCardShape(
  width: number,
  height: number,
  radius: number,
  withSlot: boolean
): THREE.Shape {
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

  if (withSlot) {
    const slotW = 0.28;
    const slotH = 0.048;
    const slotY = hh - 0.145;
    const hole = new THREE.Path();
    hole.moveTo(-slotW / 2, slotY - slotH);
    hole.lineTo(slotW / 2, slotY - slotH);
    hole.absarc(slotW / 2, slotY, slotH, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(-slotW / 2, slotY + slotH);
    hole.absarc(-slotW / 2, slotY, slotH, Math.PI / 2, (Math.PI * 3) / 2, false);
    shape.holes.push(hole);
  }

  return shape;
}

function createStrapRibbonGeometry(segments: number): THREE.BufferGeometry {
  const vertCount = (segments + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const v = i / segments;
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v;
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export interface Lanyard3DProps {
  reducedMotion: boolean;
  onCursorStateChange?: (label: string | null) => void;
  onOpenCustomize?: () => void;
  showControls?: boolean;
  textureConfig: LanyardTextureConfig;
  portraitSrc: string;
  cardBgSrc?: string;
  imageFilter: string;
  physicsConfig: {
    gravity: number;
    damping: number;
    segmentLength: number;
  };
}

interface TextureUpdater {
  update: (
    cfg: LanyardTextureConfig,
    portraitSrc: string,
    cardBgSrc: string,
    imageFilter: string
  ) => void;
}

export function Lanyard3D({
  reducedMotion,
  onCursorStateChange,
  onOpenCustomize,
  showControls = false,
  textureConfig,
  portraitSrc,
  cardBgSrc = '',
  imageFilter,
  physicsConfig,
}: Lanyard3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const simConfigRef = useRef<LanyardSimConfig>({
    ...DEFAULT_SIM_CONFIG,
    gravity: -Math.abs(physicsConfig.gravity),
    damping: physicsConfig.damping,
    segmentLength: physicsConfig.segmentLength,
  });
  const simRef = useRef(createLanyardSim(simConfigRef.current));
  const reducedMotionRef = useRef(reducedMotion);
  const cursorCbRef = useRef(onCursorStateChange);
  const texUpdaterRef = useRef<TextureUpdater | null>(null);
  const initTexRef = useRef({ textureConfig, portraitSrc, cardBgSrc, imageFilter });

  const [webglFailed, setWebglFailed] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [draggingState, setDraggingState] = useState(false);
  const [fallbackTilt, setFallbackTilt] = useState({ rx: 0, ry: -8 });

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    cursorCbRef.current = onCursorStateChange;
  }, [onCursorStateChange]);

  // Live physics updates without WebGL teardown
  useEffect(() => {
    simConfigRef.current = {
      ...DEFAULT_SIM_CONFIG,
      gravity: -Math.abs(physicsConfig.gravity),
      damping: physicsConfig.damping,
      segmentLength: physicsConfig.segmentLength,
    };
  }, [physicsConfig.gravity, physicsConfig.damping, physicsConfig.segmentLength]);

  // Live canvas texture redraws whenever user edits text, color, image, or filter
  useEffect(() => {
    texUpdaterRef.current?.update(textureConfig, portraitSrc, cardBgSrc, imageFilter);
  }, [textureConfig, portraitSrc, cardBgSrc, imageFilter]);

  const handleFlip = () => {
    const next = toggleCardFlip(simRef.current);
    setIsFlipped(next);
  };

  const handleSwing = () => {
    applyCardImpulse(simRef.current, 0.19, 0.03, 0.06, 2.2);
  };

  const handleReset = () => {
    resetLanyardSim(simRef.current, simConfigRef.current);
    setIsFlipped(false);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.9;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 720;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.setAttribute('data-testid', 'lanyard-canvas');
    renderer.domElement.setAttribute(
      'aria-label',
      'Interaktif 3D Lanyard ID Card — seret untuk mengayunkan atau klik dua kali untuk membalik'
    );
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.3, 6.75);
    camera.lookAt(0, -0.02, 0);

    // Balanced studio lighting rig — deep contrast, crisp rim highlights, zero white blowout
    const hemiLight = new THREE.HemisphereLight(0xdbe8f5, 0x202026, 0.36);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e4, 1.32);
    keyLight.position.set(3.8, 4.6, 4.4);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.normalBias = 0.018;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8bd8ff, 1.25);
    rimLight.position.set(-4.6, 2.8, -2.2);
    scene.add(rimLight);

    const kickerLight = new THREE.DirectionalLight(0xffddb0, 0.52);
    kickerLight.position.set(2.4, -2.2, -3.4);
    scene.add(kickerLight);

    // Subtle angled specular light tracking card tilt for realistic bevel & clasp glint
    const specLight = new THREE.PointLight(0xffffff, 0.95, 8, 2);
    specLight.position.set(1.8, 1.5, 2.8);
    scene.add(specLight);

    // --- PROCEDURAL TEXTURES (Live-updatable!) ---
    const {
      textureConfig: initialCfg,
      portraitSrc: initialPortrait,
      cardBgSrc: initialCardBg,
      imageFilter: initialFilter,
    } = initTexRef.current;

    const strapTex = createStrapTextures(maxAnisotropy, initialCfg);
    const brushedBump = createBrushedMetalBump();
    const shadowTex = createSoftShadowTexture();

    const frontCanvas = document.createElement('canvas');
    frontCanvas.width = 768;
    frontCanvas.height = 1152;
    drawIdCardFront(frontCanvas, null, initialCfg, initialFilter, null);
    const frontTex = new THREE.CanvasTexture(frontCanvas);
    frontTex.colorSpace = THREE.SRGBColorSpace;
    frontTex.anisotropy = maxAnisotropy;

    const backCanvas = document.createElement('canvas');
    backCanvas.width = 768;
    backCanvas.height = 1152;
    drawIdCardBack(backCanvas, initialCfg, null);
    const backTex = new THREE.CanvasTexture(backCanvas);
    backTex.colorSpace = THREE.SRGBColorSpace;
    backTex.anisotropy = maxAnisotropy;

    let currentPortraitSrc = initialPortrait;
    let currentCardBgSrc = initialCardBg;
    let currentCfg = initialCfg;
    let currentFilter = initialFilter;
    const portraitImg = new Image();
    const cardBgImg = new Image();
    let disposed = false;

    const getLoadedBg = () =>
      currentCardBgSrc && cardBgImg.complete && cardBgImg.naturalWidth > 0 ? cardBgImg : null;

    const redrawAll = () => {
      if (disposed) return;
      drawStrapCanvas(
        strapTex.canvas,
        currentCfg.strapText,
        currentCfg.strapAccentColor || currentCfg.accentColor,
        currentCfg.strapBgColor || '#151515',
        currentCfg.strapTextColor || '#F5F5F2'
      );
      strapTex.map.needsUpdate = true;

      const loadedPortrait = portraitImg.complete && portraitImg.naturalWidth > 0 ? portraitImg : null;
      const loadedBg = getLoadedBg();
      drawIdCardFront(frontCanvas, loadedPortrait, currentCfg, currentFilter, loadedBg);
      frontTex.needsUpdate = true;

      drawIdCardBack(backCanvas, currentCfg, loadedBg);
      backTex.needsUpdate = true;

      limeTrimMaterial.color.set(currentCfg.strapAccentColor || currentCfg.accentColor);
      metalMaterial.color.set(currentCfg.clipColor || '#D0D4D8');
      sleeveFrameMaterial.transparent = currentCfg.template === 'transparent-acrylic';
      sleeveFrameMaterial.opacity = currentCfg.template === 'transparent-acrylic' ? 0.78 : 1;
      sleeveFrameMaterial.color.set(
        currentCfg.template === 'backstage-vip' ||
          currentCfg.template === 'cyber-studio' ||
          currentCfg.template === 'swiss-bold'
          ? '#18181b'
          : '#c8c8c0'
      );
      sleeveFrameMaterial.needsUpdate = true;
    };

    const drawPortraitIfReady = () => {
      if (disposed) return;
      if (portraitImg.complete && portraitImg.naturalWidth > 0) {
        drawIdCardFront(frontCanvas, portraitImg, currentCfg, currentFilter, getLoadedBg());
        frontTex.needsUpdate = true;
      }
    };

    const drawCardBgIfReady = () => {
      if (disposed) return;
      if (currentCardBgSrc && cardBgImg.complete && cardBgImg.naturalWidth > 0) {
        const loadedPortrait = portraitImg.complete && portraitImg.naturalWidth > 0 ? portraitImg : null;
        drawIdCardFront(frontCanvas, loadedPortrait, currentCfg, currentFilter, cardBgImg);
        frontTex.needsUpdate = true;
        drawIdCardBack(backCanvas, currentCfg, cardBgImg);
        backTex.needsUpdate = true;
      }
    };

    portraitImg.onload = drawPortraitIfReady;
    portraitImg.src = initialPortrait;
    drawPortraitIfReady();
    if (typeof portraitImg.decode === 'function') {
      portraitImg.decode().then(drawPortraitIfReady).catch(() => {});
    }

    cardBgImg.onload = drawCardBgIfReady;
    if (initialCardBg) {
      cardBgImg.src = initialCardBg;
      drawCardBgIfReady();
      if (typeof cardBgImg.decode === 'function') {
        cardBgImg.decode().then(drawCardBgIfReady).catch(() => {});
      }
    }

    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (!disposed) redrawAll();
      });
    }

    // --- SHARED MATERIALS ---
    const metalMaterial = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialCfg.clipColor || '#D0D4D8'),
      metalness: 0.96,
      roughness: 0.16,
      bumpMap: brushedBump,
      bumpScale: 0.005,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.45,
    });

    const darkMetalMaterial = new THREE.MeshStandardMaterial({
      color: 0x161618,
      metalness: 0.78,
      roughness: 0.3,
      envMapIntensity: 1.2,
    });

    const strapMaterial = new THREE.MeshStandardMaterial({
      map: strapTex.map,
      bumpMap: strapTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: strapTex.roughnessMap,
      roughness: 0.88,
      metalness: 0.06,
      side: THREE.DoubleSide,
      color: 0xffffff,
      envMapIntensity: 0.9,
    });

    const sleeveFrameMaterial = new THREE.MeshPhysicalMaterial({
      color:
        initialCfg.template === 'backstage-vip' ||
        initialCfg.template === 'cyber-studio' ||
        initialCfg.template === 'swiss-bold'
          ? 0x18181b
          : 0xc8c8c0,
      roughness: 0.28,
      metalness: 0.14,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.82,
    });

    const frontFaceMaterial = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      reflectivity: 0.4,
      envMapIntensity: 0.24,
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const backFaceMaterial = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.62,
      metalness: 0.04,
      clearcoat: 0.16,
      clearcoatRoughness: 0.34,
      reflectivity: 0.4,
      envMapIntensity: 0.26,
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    const limeTrimMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialCfg.strapAccentColor || initialCfg.accentColor),
      roughness: 0.34,
      metalness: 0.12,
    });

    // Subtle diagonal laminate sheen sweep (whisper-thin so card artwork stays crisp)
    const sheenCanvas = document.createElement('canvas');
    sheenCanvas.width = 256;
    sheenCanvas.height = 512;
    const sCtx = sheenCanvas.getContext('2d')!;
    const sGrad = sCtx.createLinearGradient(0, 0, 256, 512);
    sGrad.addColorStop(0.0, 'rgba(255,255,255,0)');
    sGrad.addColorStop(0.41, 'rgba(255,255,255,0)');
    sGrad.addColorStop(0.48, 'rgba(210,238,255,0.18)');
    sGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    sGrad.addColorStop(0.52, 'rgba(255,244,225,0.12)');
    sGrad.addColorStop(0.59, 'rgba(255,255,255,0)');
    sGrad.addColorStop(1.0, 'rgba(255,255,255,0)');
    sCtx.fillStyle = sGrad;
    sCtx.fillRect(0, 0, 256, 512);
    const sheenTex = new THREE.CanvasTexture(sheenCanvas);
    sheenTex.wrapS = THREE.ClampToEdgeWrapping;
    sheenTex.wrapT = THREE.ClampToEdgeWrapping;
    const sheenMaterial = new THREE.MeshBasicMaterial({
      map: sheenTex,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Apply initial material template colors
    sleeveFrameMaterial.transparent = initialCfg.template === 'transparent-acrylic';
    sleeveFrameMaterial.opacity = initialCfg.template === 'transparent-acrylic' ? 0.78 : 1;

    // Wire live texture updater handle
    texUpdaterRef.current = {
      update: (nextCfg, nextPortrait, nextCardBg, nextFilter) => {
        currentCfg = nextCfg;
        currentFilter = nextFilter;
        if (nextPortrait !== currentPortraitSrc) {
          currentPortraitSrc = nextPortrait;
          portraitImg.src = nextPortrait;
        }
        if (nextCardBg !== currentCardBgSrc) {
          currentCardBgSrc = nextCardBg;
          if (nextCardBg) {
            cardBgImg.src = nextCardBg;
            if (typeof cardBgImg.decode === 'function') {
              cardBgImg.decode().then(drawCardBgIfReady).catch(() => {});
            }
          }
        }
        redrawAll();
      },
    };

    // --- PART 1: TOP ANCHOR BRACKET ---
    const anchorGroup = new THREE.Group();
    const mountPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.12, 24),
      darkMetalMaterial
    );
    const mountCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.18, 0.16, 20),
      metalMaterial
    );
    mountCollar.position.y = -0.1;
    anchorGroup.add(mountPlate, mountCollar);
    anchorGroup.position.set(
      DEFAULT_SIM_CONFIG.anchor.x,
      DEFAULT_SIM_CONFIG.anchor.y + 0.05,
      DEFAULT_SIM_CONFIG.anchor.z
    );
    scene.add(anchorGroup);

    // --- PART 2: DYNAMIC WOVEN LANYARD STRAP ---
    const STRAP_SEGMENTS = 28;
    const strapGeo = createStrapRibbonGeometry(STRAP_SEGMENTS);
    const strapMesh = new THREE.Mesh(strapGeo, strapMaterial);
    strapMesh.castShadow = !isSoftwareGl;
    strapMesh.receiveShadow = !isSoftwareGl;
    strapMesh.frustumCulled = false;
    scene.add(strapMesh);

    // --- PART 3: COMPOSITE CARD & CLASP ASSEMBLY ---
    const cardAssembly = new THREE.Group();
    scene.add(cardAssembly);

    const hardwareGroup = new THREE.Group();
    cardAssembly.add(hardwareGroup);

    const crimpGeo = new THREE.BoxGeometry(0.28, 0.19, 0.09);
    const crimpMesh = new THREE.Mesh(crimpGeo, darkMetalMaterial);
    crimpMesh.position.y = -0.02;
    crimpMesh.castShadow = !isSoftwareGl;
    hardwareGroup.add(crimpMesh);

    const rivetGeo = new THREE.CylinderGeometry(0.026, 0.026, 0.11, 14);
    rivetGeo.rotateX(Math.PI / 2);
    const rivetL = new THREE.Mesh(rivetGeo, metalMaterial);
    rivetL.position.set(-0.075, -0.02, 0);
    const rivetR = new THREE.Mesh(rivetGeo, metalMaterial);
    rivetR.position.set(0.075, -0.02, 0);
    hardwareGroup.add(rivetL, rivetR);

    const ringGeo = new THREE.TorusGeometry(0.115, 0.022, 12, 24);
    const jumpRing = new THREE.Mesh(ringGeo, metalMaterial);
    jumpRing.position.set(0, -0.2, 0);
    hardwareGroup.add(jumpRing);

    const swivelCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.052, 0.14, 18),
      metalMaterial
    );
    swivelCollar.position.set(0, -0.32, 0);
    hardwareGroup.add(swivelCollar);

    const claspHookGeo = new THREE.TorusGeometry(0.11, 0.024, 12, 24, Math.PI * 1.48);
    const claspHook = new THREE.Mesh(claspHookGeo, metalMaterial);
    claspHook.rotation.z = Math.PI * 0.65;
    claspHook.position.set(0, -0.49, 0);
    hardwareGroup.add(claspHook);

    const leverGeo = new THREE.BoxGeometry(0.028, 0.12, 0.04);
    const lever = new THREE.Mesh(leverGeo, limeTrimMaterial);
    lever.position.set(-0.095, -0.43, 0.015);
    lever.rotation.z = 0.25;
    hardwareGroup.add(lever);

    const cardW = 1.56;
    const cardH = 2.34;
    const cardDepth = 0.055;
    const cardCenterY = -1.52;

    const cardShape = createRoundedCardShape(cardW, cardH, 0.1, true);
    const cardExtrudeGeo = new THREE.ExtrudeGeometry(cardShape, {
      depth: cardDepth,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 16,
    });
    cardExtrudeGeo.translate(0, 0, -cardDepth / 2);

    const cardBody = new THREE.Mesh(cardExtrudeGeo, sleeveFrameMaterial);
    cardBody.position.y = cardCenterY;
    cardBody.castShadow = !isSoftwareGl;
    cardBody.receiveShadow = !isSoftwareGl;
    cardAssembly.add(cardBody);

    const sideAccentGeo = new THREE.BoxGeometry(0.032, 0.56, cardDepth + 0.035);
    const sideAccent = new THREE.Mesh(sideAccentGeo, limeTrimMaterial);
    sideAccent.position.set(cardW / 2 + 0.01, cardCenterY - 0.1, 0);
    cardAssembly.add(sideAccent);

    const faceW = 1.44;
    const faceH = 2.16;
    const faceGeo = new THREE.PlaneGeometry(faceW, faceH);

    const frontMesh = new THREE.Mesh(faceGeo, frontFaceMaterial);
    frontMesh.position.set(0, cardCenterY - 0.02, cardDepth / 2 + 0.025);
    cardAssembly.add(frontMesh);

    const frontSheenMesh = new THREE.Mesh(faceGeo, sheenMaterial);
    frontSheenMesh.position.set(0, cardCenterY - 0.02, cardDepth / 2 + 0.028);
    cardAssembly.add(frontSheenMesh);

    const backMesh = new THREE.Mesh(faceGeo, backFaceMaterial);
    backMesh.rotation.y = Math.PI;
    backMesh.position.set(0, cardCenterY - 0.02, -(cardDepth / 2 + 0.025));
    cardAssembly.add(backMesh);

    const backSheenMesh = new THREE.Mesh(faceGeo, sheenMaterial);
    backSheenMesh.rotation.y = Math.PI;
    backSheenMesh.position.set(0, cardCenterY - 0.02, -(cardDepth / 2 + 0.028));
    cardAssembly.add(backSheenMesh);

    const hitProxyGeo = new THREE.BoxGeometry(cardW + 0.28, cardH + 0.45, 0.36);
    const hitProxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const hitProxy = new THREE.Mesh(hitProxyGeo, hitProxyMat);
    hitProxy.position.set(0, cardCenterY + 0.14, 0);
    cardAssembly.add(hitProxy);

    const shadowPlaneGeo = new THREE.PlaneGeometry(3.4, 4.4);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.set(0.35, -0.45, -1.25);
    scene.add(shadowPlane);

    const curvePoints = Array.from(
      { length: DEFAULT_SIM_CONFIG.nodeCount },
      () => new THREE.Vector3()
    );
    const curve = new THREE.CatmullRomCurve3(curvePoints);

    function updateStrapMesh(): void {
      const sim = simRef.current;
      for (let i = 0; i < sim.nodes.length; i++) {
        curvePoints[i].set(sim.nodes[i].pos.x, sim.nodes[i].pos.y, sim.nodes[i].pos.z);
      }
      const posAttr = strapGeo.attributes.position as THREE.BufferAttribute;
      const halfWidth = 0.145;

      for (let i = 0; i <= STRAP_SEGMENTS; i++) {
        const t = i / STRAP_SEGMENTS;
        curve.getPoint(t, _vecA);
        curve.getTangent(t, _tangent).normalize();

        const twistAngle = sim.cardYaw * Math.pow(t, 1.35) * 0.52;
        _forward.set(Math.sin(twistAngle), 0, Math.cos(twistAngle));
        _side.crossVectors(_tangent, _forward);
        if (_side.lengthSq() < 0.0001) _side.set(1, 0, 0);
        else _side.normalize();

        const idx = i * 2;
        _vecB.copy(_vecA).addScaledVector(_side, -halfWidth);
        posAttr.setXYZ(idx, _vecB.x, _vecB.y, _vecB.z);
        _vecB.copy(_vecA).addScaledVector(_side, halfWidth);
        posAttr.setXYZ(idx + 1, _vecB.x, _vecB.y, _vecB.z);
      }
      posAttr.needsUpdate = true;
      strapGeo.computeVertexNormals();
    }

    // ResizeObserver handles both window resizes AND editor breakpoint switches (Desktop/Tablet/Mobile)!
    let resizeRafId = 0;
    let lastObservedW = width;
    let lastObservedH = height;
    const handleContainerResize = () => {
      if (resizeRafId) cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed) return;
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        if (w === lastObservedW && h === lastObservedH) return;
        lastObservedW = w;
        lastObservedH = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      });
    };
    const resizeObserver = new ResizeObserver(handleContainerResize);
    resizeObserver.observe(container);

    let hovered = false;
    let pointerDownAt = 0;
    let downX = 0;
    let downY = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      updateNdc(e.clientX, e.clientY);

      if (sim.dragging) {
        _raycaster.setFromCamera(_pointerNdc, camera);
        if (_raycaster.ray.intersectPlane(_dragPlane, _hitPoint)) {
          sim.dragTarget.x = THREE.MathUtils.clamp(_hitPoint.x, -2.5, 2.5);
          sim.dragTarget.y = THREE.MathUtils.clamp(_hitPoint.y + 1.15, -0.3, 2.5);
          sim.dragTarget.z = THREE.MathUtils.clamp(_hitPoint.z, -0.8, 0.9);
        }
        return;
      }

      sim.pointerForce.x = _pointerNdc.x * 1.45;
      sim.pointerForce.z = _pointerNdc.y * 0.45;

      _raycaster.setFromCamera(_pointerNdc, camera);
      const nowHover = _raycaster.intersectObject(hitProxy, false).length > 0;
      if (nowHover !== hovered) {
        hovered = nowHover;
        renderer.domElement.style.cursor = hovered ? 'grab' : 'default';
        cursorCbRef.current?.(hovered ? 'DRAG PASS' : null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      updateNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      if (_raycaster.intersectObject(hitProxy, false).length > 0) {
        const sim = simRef.current;
        sim.dragging = true;
        pointerDownAt = performance.now();
        downX = e.clientX;
        downY = e.clientY;
        const tip = sim.nodes[sim.nodes.length - 1];
        sim.dragTarget.x = tip.pos.x;
        sim.dragTarget.y = tip.pos.y;
        sim.dragTarget.z = tip.pos.z;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture?.(e.pointerId);
        setDraggingState(true);
        cursorCbRef.current?.('RELEASE');
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const sim = simRef.current;
      if (!sim.dragging) return;
      sim.dragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
      renderer.domElement.style.cursor = hovered ? 'grab' : 'default';
      setDraggingState(false);
      cursorCbRef.current?.(hovered ? 'DRAG PASS' : null);

      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist < 6 && performance.now() - pointerDownAt < 260) {
        const next = toggleCardFlip(sim);
        setIsFlipped(next);
      }
    };

    const onPointerLeave = () => {
      simRef.current.pointerForce.x = 0;
      simRef.current.pointerForce.z = 0;
      if (hovered && !simRef.current.dragging) {
        hovered = false;
        cursorCbRef.current?.(null);
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      updateNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      if (_raycaster.intersectObject(hitProxy, false).length > 0) {
        const next = toggleCardFlip(simRef.current);
        setIsFlipped(next);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('dblclick', onDoubleClick);

    if (!isSoftwareGl) renderer.compile(scene, camera);
    applyCardImpulse(simRef.current, 0.08, 0, -0.02, -0.7);

    let frameId = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.033);
      lastTime = now;

      const sim = simRef.current;
      stepLanyardSim(sim, dt, simConfigRef.current, reducedMotionRef.current, 0);

      const tip = sim.nodes[sim.nodes.length - 1];
      cardAssembly.position.set(tip.pos.x, tip.pos.y, tip.pos.z);
      cardAssembly.rotation.set(sim.cardPitch, sim.cardYaw, sim.cardRoll);

      shadowPlane.position.x = tip.pos.x * 0.72 + 0.36;
      shadowPlane.position.y = tip.pos.y - 1.52;
      shadowPlane.rotation.z = sim.cardRoll * 0.4;
      shadowPlaneMat.opacity = Math.max(0.45, 0.88 - Math.abs(tip.pos.z) * 0.18);

      // Glide specular point light & laminate sheen across card face as it tilts/swings
      const px = sim.pointerForce.x * 0.85;
      const pz = sim.pointerForce.z * 0.8;
      specLight.position.x = THREE.MathUtils.lerp(specLight.position.x, px + Math.sin(sim.cardYaw) * 1.9, 0.1);
      specLight.position.y = THREE.MathUtils.lerp(specLight.position.y, 1.0 + pz + sim.cardPitch * 1.5, 0.1);
      sheenTex.offset.x = THREE.MathUtils.clamp((Math.sin(sim.cardYaw) * 0.32 + sim.pointerForce.x * 0.12), -0.38, 0.38);
      sheenTex.offset.y = THREE.MathUtils.clamp((sim.cardPitch * 0.25 + sim.pointerForce.z * 0.1), -0.25, 0.25);
      sheenMaterial.opacity = 0.08 + Math.min(0.14, Math.abs(Math.sin(sim.cardYaw)) * 0.24 + Math.abs(sim.cardPitch) * 0.15);

      updateStrapMesh();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      texUpdaterRef.current = null;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRafId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('dblclick', onDoubleClick);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      strapGeo.dispose();
      crimpGeo.dispose();
      rivetGeo.dispose();
      ringGeo.dispose();
      claspHookGeo.dispose();
      leverGeo.dispose();
      cardExtrudeGeo.dispose();
      sideAccentGeo.dispose();
      faceGeo.dispose();
      hitProxyGeo.dispose();
      shadowPlaneGeo.dispose();

      metalMaterial.dispose();
      darkMetalMaterial.dispose();
      strapMaterial.dispose();
      sleeveFrameMaterial.dispose();
      frontFaceMaterial.dispose();
      backFaceMaterial.dispose();
      limeTrimMaterial.dispose();
      sheenMaterial.dispose();
      hitProxyMat.dispose();
      shadowPlaneMat.dispose();

      strapTex.map.dispose();
      strapTex.bumpMap.dispose();
      strapTex.roughnessMap.dispose();
      brushedBump.dispose();
      frontTex.dispose();
      backTex.dispose();
      sheenTex.dispose();
      shadowTex.dispose();
      envRT.dispose();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        className="relative flex h-full w-full flex-col items-center justify-center p-6"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -14;
          setFallbackTilt({ rx: ny, ry: nx });
        }}
        onPointerLeave={() => setFallbackTilt({ rx: 0, ry: -8 })}
      >
        <div
          className="h-24 w-6 shadow-sm"
          style={{ backgroundColor: textureConfig.strapBgColor || '#111111' }}
        />
        <div
          className="relative w-72 overflow-hidden rounded-2xl border border-[#D8D8D3] p-4 shadow-2xl transition-transform duration-200"
          style={{
            backgroundColor: textureConfig.cardBg,
            color: textureConfig.cardText,
            transform: `perspective(900px) rotateX(${fallbackTilt.rx}deg) rotateY(${fallbackTilt.ry}deg)`,
          }}
        >
          {cardBgSrc && (
            <img
              src={cardBgSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              style={{
                opacity: textureConfig.cardBgOpacity / 100,
                filter:
                  textureConfig.cardBgBlur > 0 ? `blur(${textureConfig.cardBgBlur}px)` : undefined,
              }}
            />
          )}
          <div className="relative z-10">
            <div className="mx-auto mb-3 h-2 w-12 rounded-full bg-current opacity-30" />
            <div className="overflow-hidden rounded-xl bg-[#EAEAE6]">
              <img
                src={portraitSrc}
                alt={textureConfig.fullName}
                referrerPolicy="no-referrer"
                style={{ filter: imageFilter !== 'none' ? imageFilter : undefined }}
                className="aspect-[3/4] w-full object-cover object-top"
              />
            </div>
            <div
              className="mt-3 rounded px-2 py-1 text-center font-mono text-[10px] font-bold tracking-wider text-[#111111]"
              style={{ backgroundColor: textureConfig.strapAccentColor || textureConfig.accentColor }}
            >
              {textureConfig.badgeLabel}
            </div>
            <p className="mt-3 font-display text-xl font-extrabold tracking-tight">
              {textureConfig.fullName}
            </p>
            <p className="text-xs opacity-70">{textureConfig.role}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full select-none"
      data-lanyard-state={draggingState ? 'dragging' : isFlipped ? 'flipped' : 'idle'}
    >
      <div ref={mountRef} className="h-full w-full" />

      {showControls && (
        <div className="pointer-events-auto absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full border border-[#D4D4CE] bg-[#FFFFFF]/95 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.06)]">
          <button
            type="button"
            onClick={handleFlip}
            aria-label={isFlipped ? 'Lihat sisi depan kartu' : 'Balik kartu ID'}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-mono text-[11px] font-medium text-[#111111] transition-colors hover:bg-[#F0F0EC]"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            {isFlipped ? 'Front' : 'Flip'}
          </button>
          <span className="h-3.5 w-px bg-[#E2E2DC]" aria-hidden="true" />
          <button
            type="button"
            onClick={handleSwing}
            aria-label="Ayunkan lanyard"
            className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-mono text-[11px] font-medium text-[#111111] transition-colors hover:bg-[#F0F0EC]"
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            Swing
          </button>
          <span className="h-3.5 w-px bg-[#E2E2DC]" aria-hidden="true" />
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset posisi lanyard"
            className="flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#555550] transition-colors hover:bg-[#F0F0EC] hover:text-[#111111]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
          {onOpenCustomize && (
            <>
              <span className="h-3.5 w-px bg-[#E2E2DC]" aria-hidden="true" />
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="Kustomisasi desain lanyard"
                className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0B0B0C] px-3 py-1.5 font-mono text-[11px] font-medium text-[#FAFAFA] transition-colors hover:opacity-85"
              >
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Customize
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
