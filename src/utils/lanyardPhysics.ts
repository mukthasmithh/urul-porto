export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface RopeNode {
  pos: Vec3;
  prev: Vec3;
  pinned: boolean;
}

export interface LanyardSimConfig {
  nodeCount: number;
  segmentLength: number;
  gravity: number;
  damping: number;
  constraintIterations: number;
  anchor: Vec3;
  cardMassRatio: number;
  springBackStrength: number;
}

export interface LanyardSimState {
  nodes: RopeNode[];
  cardYaw: number;
  cardYawVel: number;
  targetYaw: number;
  cardPitch: number;
  cardRoll: number;
  dragging: boolean;
  dragTarget: Vec3;
  pointerForce: Vec3;
  time: number;
  isFlipped: boolean;
}

export const DEFAULT_SIM_CONFIG: LanyardSimConfig = {
  nodeCount: 9,
  segmentLength: 0.22,
  gravity: -16.5,
  damping: 0.965,
  constraintIterations: 10,
  anchor: { x: 0, y: 2.95, z: 0 },
  cardMassRatio: 2.2,
  springBackStrength: 4.5,
};

export function createLanyardSim(
  config: LanyardSimConfig = DEFAULT_SIM_CONFIG
): LanyardSimState {
  const nodes: RopeNode[] = [];
  for (let i = 0; i < config.nodeCount; i++) {
    const x = config.anchor.x;
    const y = config.anchor.y - i * config.segmentLength;
    const z = config.anchor.z;
    nodes.push({
      pos: { x, y, z },
      prev: { x, y, z },
      pinned: i === 0,
    });
  }

  return {
    nodes,
    cardYaw: -0.18,
    cardYawVel: 0,
    targetYaw: -0.18,
    cardPitch: 0,
    cardRoll: 0,
    dragging: false,
    dragTarget: { x: 0, y: 0, z: 0 },
    pointerForce: { x: 0, y: 0, z: 0 },
    time: 0,
    isFlipped: false,
  };
}

export function applyCardImpulse(
  state: LanyardSimState,
  impulseX: number,
  impulseY: number,
  impulseZ: number,
  yawImpulse = 0
): void {
  const tip = state.nodes[state.nodes.length - 1];
  if (!tip || tip.pinned) return;
  tip.prev.x -= impulseX;
  tip.prev.y -= impulseY;
  tip.prev.z -= impulseZ;
  state.cardYawVel += yawImpulse;
}

export function toggleCardFlip(state: LanyardSimState): boolean {
  state.isFlipped = !state.isFlipped;
  state.targetYaw = state.isFlipped ? Math.PI - 0.14 : -0.18;
  // Add crisp tactile twist impulse
  state.cardYawVel += state.isFlipped ? 2.8 : -2.8;
  applyCardImpulse(state, 0.015, 0, -0.012);
  return state.isFlipped;
}

export function resetLanyardSim(
  state: LanyardSimState,
  config: LanyardSimConfig = DEFAULT_SIM_CONFIG
): void {
  for (let i = 0; i < state.nodes.length; i++) {
    const x = config.anchor.x;
    const y = config.anchor.y - i * config.segmentLength;
    const z = config.anchor.z;
    state.nodes[i].pos.x = x;
    state.nodes[i].pos.y = y;
    state.nodes[i].pos.z = z;
    state.nodes[i].prev.x = x;
    state.nodes[i].prev.y = y;
    state.nodes[i].prev.z = z;
  }
  state.dragging = false;
  state.isFlipped = false;
  state.targetYaw = -0.18;
  state.cardYaw = -0.18;
  state.cardYawVel = 0;
  state.cardPitch = 0;
  state.cardRoll = 0;
  state.pointerForce.x = 0;
  state.pointerForce.y = 0;
  state.pointerForce.z = 0;
}

export function stepLanyardSim(
  state: LanyardSimState,
  dt: number,
  config: LanyardSimConfig = DEFAULT_SIM_CONFIG,
  reducedMotion = false,
  scrollTilt = 0
): void {
  const safeDt = Math.min(Math.max(dt, 0), 0.033);
  if (safeDt === 0) return;

  state.time += safeDt;
  const lastIdx = state.nodes.length - 1;
  const dtSq = safeDt * safeDt;
  const damping = Math.pow(config.damping, safeDt * 60);

  // Subtle idle breeze (suppressed when reducedMotion is active)
  const breezeX = reducedMotion
    ? 0
    : Math.sin(state.time * 1.15) * 0.45 + Math.sin(state.time * 2.3) * 0.14;
  const breezeZ = reducedMotion ? 0 : Math.cos(state.time * 0.85) * 0.25;

  // Verlet integration
  for (let i = 0; i < state.nodes.length; i++) {
    const node = state.nodes[i];
    if (node.pinned) {
      node.pos.x = config.anchor.x;
      node.pos.y = config.anchor.y;
      node.pos.z = config.anchor.z;
      continue;
    }

    if (state.dragging && i === lastIdx) {
      // Smoothly pull grabbed card node toward drag target while recording velocity for fling
      const nextX = node.pos.x + (state.dragTarget.x - node.pos.x) * 0.42;
      const nextY = node.pos.y + (state.dragTarget.y - node.pos.y) * 0.42;
      const nextZ = node.pos.z + (state.dragTarget.z - node.pos.z) * 0.42;
      node.prev.x = node.pos.x;
      node.prev.y = node.pos.y;
      node.prev.z = node.pos.z;
      node.pos.x = nextX;
      node.pos.y = nextY;
      node.pos.z = nextZ;
      continue;
    }

    const vx = (node.pos.x - node.prev.x) * damping;
    const vy = (node.pos.y - node.prev.y) * damping;
    const vz = (node.pos.z - node.prev.z) * damping;

    node.prev.x = node.pos.x;
    node.prev.y = node.pos.y;
    node.prev.z = node.pos.z;

    // Weight distribution: bottom card node carries heavier inertia
    const isTip = i === lastIdx;
    const weightFactor = isTip ? config.cardMassRatio : 1;
    const ax =
      (breezeX + state.pointerForce.x * (isTip ? 2.4 : 0.65)) / weightFactor;
    const ay = config.gravity;
    const az =
      (breezeZ + state.pointerForce.z * (isTip ? 1.8 : 0.45)) / weightFactor;

    node.pos.x += vx + ax * dtSq;
    node.pos.y += vy + ay * dtSq;
    node.pos.z += vz + az * dtSq;

    // Gentle centering spring on lateral displacement so strap settles naturally
    if (!state.dragging) {
      node.pos.x += (config.anchor.x - node.pos.x) * config.springBackStrength * dtSq * 0.18;
      node.pos.z += (config.anchor.z - node.pos.z) * config.springBackStrength * dtSq * 0.25;
    }
  }

  // Distance constraint solver
  for (let iter = 0; iter < config.constraintIterations; iter++) {
    state.nodes[0].pos.x = config.anchor.x;
    state.nodes[0].pos.y = config.anchor.y;
    state.nodes[0].pos.z = config.anchor.z;

    for (let i = 0; i < lastIdx; i++) {
      const a = state.nodes[i];
      const b = state.nodes[i + 1];
      const dx = b.pos.x - a.pos.x;
      const dy = b.pos.y - a.pos.y;
      const dz = b.pos.z - a.pos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 0.0001;
      const diff = (dist - config.segmentLength) / dist;

      // Slight stretch allowance when actively dragged for elastic tactile feel
      const stiffness = state.dragging ? 0.88 : 1.0;

      if (a.pinned) {
        b.pos.x -= dx * diff * stiffness;
        b.pos.y -= dy * diff * stiffness;
        b.pos.z -= dz * diff * stiffness;
      } else if (state.dragging && i + 1 === lastIdx) {
        a.pos.x += dx * diff * stiffness;
        a.pos.y += dy * diff * stiffness;
        a.pos.z += dz * diff * stiffness;
      } else {
        const half = diff * 0.5 * stiffness;
        a.pos.x += dx * half;
        a.pos.y += dy * half;
        a.pos.z += dz * half;
        b.pos.x -= dx * half;
        b.pos.y -= dy * half;
        b.pos.z -= dz * half;
      }
    }
  }

  // Derive card angular orientation from final rope tangent + spring yaw
  const prevTip = state.nodes[lastIdx - 1];
  const tip = state.nodes[lastIdx];
  const tx = tip.pos.x - prevTip.pos.x;
  const ty = tip.pos.y - prevTip.pos.y;
  const tz = tip.pos.z - prevTip.pos.z;

  const targetRoll = Math.atan2(tx, -ty) * 0.92;
  const targetPitch = Math.atan2(tz, -ty) * 0.72 + scrollTilt * 0.35;

  const rotLerp = 1 - Math.exp(-11 * safeDt);
  state.cardRoll += (targetRoll - state.cardRoll) * rotLerp;
  state.cardPitch += (targetPitch - state.cardPitch) * rotLerp;

  // Second-order spring on card yaw (for interactive flick / flip / pointer parallax)
  const tipVelX = (tip.pos.x - tip.prev.x) / safeDt;
  const desiredYaw =
    state.targetYaw +
    state.pointerForce.x * 0.08 +
    scrollTilt * 0.48 +
    (state.dragging ? tipVelX * 0.08 : 0);

  const springK = 22.0;
  const springC = 5.4;
  const yawAcc = (desiredYaw - state.cardYaw) * springK - state.cardYawVel * springC;
  state.cardYawVel += yawAcc * safeDt;
  state.cardYaw += state.cardYawVel * safeDt;
}
