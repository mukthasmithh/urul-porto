import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SIM_CONFIG,
  applyCardImpulse,
  createLanyardSim,
  resetLanyardSim,
  stepLanyardSim,
  toggleCardFlip,
} from './lanyardPhysics';

test('createLanyardSim builds pinned anchor and vertical hanging nodes', () => {
  const sim = createLanyardSim(DEFAULT_SIM_CONFIG);
  assert.equal(sim.nodes.length, DEFAULT_SIM_CONFIG.nodeCount);
  assert.equal(sim.nodes[0].pinned, true);
  assert.equal(sim.nodes[0].pos.y, DEFAULT_SIM_CONFIG.anchor.y);
  const last = sim.nodes[sim.nodes.length - 1];
  assert.equal(last.pinned, false);
  const expectedY =
    DEFAULT_SIM_CONFIG.anchor.y -
    (DEFAULT_SIM_CONFIG.nodeCount - 1) * DEFAULT_SIM_CONFIG.segmentLength;
  assert.ok(Math.abs(last.pos.y - expectedY) < 1e-6);
});

test('stepLanyardSim keeps anchor pinned and preserves rope length constraints', () => {
  const sim = createLanyardSim(DEFAULT_SIM_CONFIG);
  applyCardImpulse(sim, 0.25, 0, 0.12, 1.5);

  for (let i = 0; i < 120; i++) {
    stepLanyardSim(sim, 1 / 60, DEFAULT_SIM_CONFIG, false, 0);
  }

  // Anchor never drifts
  assert.equal(sim.nodes[0].pos.x, DEFAULT_SIM_CONFIG.anchor.x);
  assert.equal(sim.nodes[0].pos.y, DEFAULT_SIM_CONFIG.anchor.y);
  assert.equal(sim.nodes[0].pos.z, DEFAULT_SIM_CONFIG.anchor.z);

  // Adjacent node distances stay tightly constrained
  for (let i = 0; i < sim.nodes.length - 1; i++) {
    const a = sim.nodes[i].pos;
    const b = sim.nodes[i + 1].pos;
    const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    assert.ok(
      Math.abs(dist - DEFAULT_SIM_CONFIG.segmentLength) < 0.08,
      `Segment ${i} stretched unexpectedly: ${dist}`
    );
  }
});

test('dragged card moves smoothly toward target and swings back on release', () => {
  const sim = createLanyardSim(DEFAULT_SIM_CONFIG);
  const last = sim.nodes[sim.nodes.length - 1];
  sim.dragging = true;
  sim.dragTarget = { x: 1.8, y: 1.4, z: 0.3 };

  for (let i = 0; i < 25; i++) {
    stepLanyardSim(sim, 1 / 60, DEFAULT_SIM_CONFIG, true, 0);
  }

  assert.ok(last.pos.x > 0.8, `Expected card to displace right while dragged, got ${last.pos.x}`);

  // Release and allow damping
  sim.dragging = false;
  for (let i = 0; i < 360; i++) {
    stepLanyardSim(sim, 1 / 60, DEFAULT_SIM_CONFIG, true, 0);
  }

  assert.ok(
    Math.abs(last.pos.x - DEFAULT_SIM_CONFIG.anchor.x) < 0.15,
    `Expected card to settle back toward center, got ${last.pos.x}`
  );
});

test('toggleCardFlip rotates targetYaw smoothly toward back face and back', () => {
  const sim = createLanyardSim(DEFAULT_SIM_CONFIG);
  assert.equal(sim.isFlipped, false);

  const flipped = toggleCardFlip(sim);
  assert.equal(flipped, true);
  for (let i = 0; i < 180; i++) {
    stepLanyardSim(sim, 1 / 60, DEFAULT_SIM_CONFIG, true, 0);
  }
  assert.ok(sim.cardYaw > 2.5, `Expected card to rotate to back face, got ${sim.cardYaw}`);

  const backToFront = toggleCardFlip(sim);
  assert.equal(backToFront, false);
  for (let i = 0; i < 180; i++) {
    stepLanyardSim(sim, 1 / 60, DEFAULT_SIM_CONFIG, true, 0);
  }
  assert.ok(Math.abs(sim.cardYaw - -0.18) < 0.15, `Expected card back near front, got ${sim.cardYaw}`);
});

test('resetLanyardSim restores initial rest state cleanly', () => {
  const sim = createLanyardSim(DEFAULT_SIM_CONFIG);
  applyCardImpulse(sim, 0.4, 0.1, -0.2, 3.0);
  toggleCardFlip(sim);
  stepLanyardSim(sim, 1 / 60);

  resetLanyardSim(sim, DEFAULT_SIM_CONFIG);
  assert.equal(sim.isFlipped, false);
  assert.equal(sim.dragging, false);
  assert.equal(sim.cardYawVel, 0);
  assert.equal(sim.nodes[sim.nodes.length - 1].pos.x, DEFAULT_SIM_CONFIG.anchor.x);
});
