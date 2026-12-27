import * as THREE from 'three';
import { resolveUpgradeMaterials } from './upgradeKit.js';

/**
 * Canonical unified physical dimensions for Advantest M6242P 512P Carrier Test Trays
 * across EVERY zone (Load, Transfer, Soak, Test Site, Desoak, Unload, Empty Return)
 * — eliminates cross-zone size morphing.
 */
export const M6242P_TEST_TRAY_DIMS = Object.freeze({
  width: 0.50,
  depth: 0.32,
  height: 0.028,
});

/**
 * Reusable geometry builders, 512P InstancedMesh tray factories,
 * airflow particle systems, and kinematic easing helpers for Advantest M6242P.
 */

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

/**
 * Clamps x into [0, 1] and applies smooth Hermite interpolation.
 */
export function smoothstep(edge0, edge1, x) {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Maps a continuous cyclePhase (0..1) into normalized [0..1] progress within [start, end].
 */
export function stageProgress(phase, start, end) {
  if (end <= start) return 0;
  return THREE.MathUtils.clamp((phase - start) / (end - start), 0, 1);
}

/**
 * Symmetric 0 -> 1 -> 0 triangle/sine pulse over t in [0, 1].
 */
export function pingPongSmooth(t) {
  const c = THREE.MathUtils.clamp(t, 0, 1);
  return Math.sin(c * Math.PI);
}

/**
 * Builds a realistic JEDEC JEP95 Customer Tray (scaled to fit M6242P stackers)
 * with optional InstancedMesh DRAM FBGA/CSP IC packages seated in pockets.
 *
 * @param {object} sharedMaterials
 * @param {object} [opts]
 * @param {number} [opts.width=0.22]
 * @param {number} [opts.depth=0.14]
 * @param {number} [opts.height=0.011]
 * @param {number} [opts.cols=8]
 * @param {number} [opts.rows=4]
 * @param {boolean} [opts.populated=true]
 * @param {number|null} [opts.chipTint=null]
 */
export function buildJedecTray(sharedMaterials, opts = {}) {
  const { helpers } = sharedMaterials;
  const width = opts.width ?? 0.22;
  const depth = opts.depth ?? 0.14;
  const height = opts.height ?? 0.011;
  const cols = opts.cols ?? 8;
  const rows = opts.rows ?? 4;
  const populated = opts.populated ?? true;

  const group = new THREE.Group();
  group.name = opts.name || 'JEDEC_Tray';

  // Main ESD carbon-polymer tray frame
  const body = helpers.makeBox(width, height, depth, sharedMaterials.esdTray, 'jedec-body');
  group.add(body);

  // Subtle recessed inner floor & side stiffening lips
  const lipH = 0.003;
  const frontLip = helpers.makeBox(width, lipH, 0.008, sharedMaterials.carrierInsert);
  frontLip.position.set(0, height * 0.5 + lipH * 0.5, depth * 0.5 - 0.004);
  group.add(frontLip);

  const backLip = helpers.makeBox(width, lipH, 0.008, sharedMaterials.carrierInsert);
  backLip.position.set(0, height * 0.5 + lipH * 0.5, -depth * 0.5 + 0.004);
  group.add(backLip);

  // Pin-1 chamfer identification marker (gold/yellow corner dot)
  const pin1 = helpers.makeBox(0.012, 0.0025, 0.012, sharedMaterials.safetyYellow);
  pin1.position.set(-width * 0.5 + 0.011, height * 0.5 + 0.0016, depth * 0.5 - 0.011);
  group.add(pin1);

  let chipMesh = null;
  if (populated) {
    const count = cols * rows;
    const chipW = (width - 0.028) / cols * 0.74;
    const chipD = (depth - 0.024) / rows * 0.72;
    const chipH = 0.0042;
    const chipGeo = new THREE.BoxGeometry(chipW, chipH, chipD);
    chipMesh = new THREE.InstancedMesh(chipGeo, sharedMaterials.icPackage, count);
    chipMesh.castShadow = false;
    chipMesh.receiveShadow = true;

    const startX = -(width - 0.028) * 0.5 + ((width - 0.028) / cols) * 0.5;
    const startZ = -(depth - 0.024) * 0.5 + ((depth - 0.024) / rows) * 0.5;
    const stepX = (width - 0.028) / cols;
    const stepZ = (depth - 0.024) / rows;

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        _dummy.position.set(startX + c * stepX, height * 0.5 + chipH * 0.5, startZ + r * stepZ);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        chipMesh.setMatrixAt(idx, _dummy.matrix);
        if (opts.chipTint != null) {
          _tmpColor.setHex(opts.chipTint);
          chipMesh.setColorAt(idx, _tmpColor);
        }
        idx++;
      }
    }
    chipMesh.instanceMatrix.needsUpdate = true;
    if (chipMesh.instanceColor) chipMesh.instanceColor.needsUpdate = true;
    group.add(chipMesh);
  }

  return { group, chipMesh };
}

/**
 * Builds a high-contrast, machined metallic Advantest 512P Carrier Test Tray
 * (Bright Anodized Champagne-Silver Aluminum Frame + Gold Datum Bushings +
 * Crimson ID Badge + Dark PEEK Floating Insert Grid + Bright Silver Micro-Latch
 * Clips + State-Coded High-Contrast BGA Memory Devices via InstancedMesh).
 *
 * Visual States (`opts.mode`):
 *   - 'empty'   : No chips — exposes dark recessed PEEK pockets & bright silver latches
 *   - 'loading' : Untested dark BGA packages with crisp bright silver-cyan top laser mark
 *                 (supports progressive `setFillRatio(0..1)` column fill!)
 *   - 'thermal' : Loaded BGA packages with live temperature-reactive emissive tint
 *                 (supports `setThermalTint(color, intensity)`)
 *   - 'sorting' : Tested BGA packages color-coded by BIN result (Green Pass / Amber Retest / Red Fail)
 *                 (supports progressive `setFillRatio(0..1)` column unload!)
 *
 * @param {object} sharedMaterials
 * @param {object} [opts]
 */
export function build512PTestTray(sharedMaterials, opts = {}) {
  const { helpers } = sharedMaterials;
  const width = opts.width ?? 0.56;
  const depth = opts.depth ?? 0.36;
  const height = opts.height ?? 0.030;
  // Authentic TFE 512P Memory Test Tray matrix: 32 cols × 16 rows = 512 pockets
  // organized as 4 × 2 = 8 modular Al bays × (8 × 8 = 64 pockets each)!
  const cols = opts.cols ?? 32;
  const rows = opts.rows ?? 16;
  const populated = opts.populated ?? true;
  const showLatches = opts.showLatches ?? true;
  const mode = opts.mode || (populated ? 'loading' : 'empty');

  const group = new THREE.Group();
  group.name = opts.name || 'TestTray_512P';

  const ownedMaterials = [];

  // Bright anodized champagne-silver machined carrier frame (pops cleanly against dark interior!)
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    emissive: new THREE.Color(0x1e293b),
    emissiveIntensity: 0.22,
    metalness: 0.58,
    roughness: 0.24,
  });
  ownedMaterials.push(frameMat);

  const railT = 0.028;
  const innerW = width - railT * 2;
  const innerD = depth - railT * 2;

  // Outer perimeter machined aluminum rails
  const frontRail = helpers.makeRoundedBox(width, height, railT, 0.004, 2, frameMat);
  frontRail.position.set(0, 0, depth * 0.5 - railT * 0.5);
  group.add(frontRail);

  const backRail = helpers.makeRoundedBox(width, height, railT, 0.004, 2, frameMat);
  backRail.position.set(0, 0, -depth * 0.5 + railT * 0.5);
  group.add(backRail);

  const leftRail = helpers.makeRoundedBox(railT, height, innerD, 0.004, 2, frameMat);
  leftRail.position.set(-width * 0.5 + railT * 0.5, 0, 0);
  group.add(leftRail);

  const rightRail = helpers.makeRoundedBox(railT, height, innerD, 0.004, 2, frameMat);
  rightRail.position.set(width * 0.5 - railT * 0.5, 0, 0);
  group.add(rightRail);

  // Raised polished-chrome side guide-rail runner flanges along front & rear edges
  for (const sz of [-1, 1]) {
    const guideLip = helpers.makeBox(width - 0.04, 0.007, 0.008, sharedMaterials.polishedChrome);
    guideLip.position.set(0, height * 0.5 + 0.002, sz * (depth * 0.5 - 0.008));
    group.add(guideLip);
  }

  // Structural aluminum cross-ribs dividing the 512P carrier into 2×4 floating insert blocks
  const centerSpine = helpers.makeBox(innerW, height * 0.78, 0.014, frameMat);
  group.add(centerSpine);

  for (const rx of [-innerW * 0.25, 0, innerW * 0.25]) {
    const crossRib = helpers.makeBox(0.012, height * 0.74, innerD, frameMat);
    crossRib.position.set(rx, 0, 0);
    group.add(crossRib);
  }

  // Dark PEEK recessed floating insert pocket backing deck
  const peekDeck = helpers.makeBox(innerW, 0.008, innerD, sharedMaterials.carrierInsert);
  peekDeck.position.y = -height * 0.24;
  group.add(peekDeck);

  // 4 Gold precision datum alignment bushings at corners + Pin-1 chamfer badge
  const bushGeo = new THREE.CylinderGeometry(0.009, 0.009, height + 0.006, 12);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bush = new THREE.Mesh(bushGeo, sharedMaterials.gold);
      bush.position.set(sx * (width * 0.5 - 0.014), 0, sz * (depth * 0.5 - 0.014));
      group.add(bush);
    }
  }

  // Signature Advantest Crimson ID stripe on front & side rails
  const idStripFront = helpers.makeBox(width * 0.34, height * 0.55, 0.005, sharedMaterials.advantestCrimson);
  idStripFront.position.set(-width * 0.20, 0, depth * 0.5 + 0.002);
  group.add(idStripFront);

  const pin1Corner = helpers.makeBox(0.022, 0.006, 0.022, sharedMaterials.safetyYellow);
  pin1Corner.position.set(-width * 0.5 + 0.015, height * 0.5 + 0.003, depth * 0.5 - 0.015);
  group.add(pin1Corner);

  const count = cols * rows;
  const blocksX = cols === 32 ? 4 : 1;
  const blocksZ = rows === 16 ? 2 : 1;
  const colsPerBlock = cols / blocksX;
  const rowsPerBlock = rows / blocksZ;
  const ribGapX = blocksX > 1 ? 0.015 : 0;
  const ribGapZ = blocksZ > 1 ? 0.016 : 0;
  const bayW = (innerW - 0.012 - ribGapX * (blocksX - 1)) / blocksX;
  const bayD = (innerD - 0.014 - ribGapZ * (blocksZ - 1)) / blocksZ;
  const stepX = bayW / colsPerBlock;
  const stepZ = bayD / rowsPerBlock;

  const pocketPos = (c, r) => {
    const bx = Math.floor(c / colsPerBlock);
    const bz = Math.floor(r / rowsPerBlock);
    const ic = c % colsPerBlock;
    const ir = r % rowsPerBlock;
    const bayStartX = -((blocksX * bayW + (blocksX - 1) * ribGapX) * 0.5) + bx * (bayW + ribGapX);
    const bayStartZ = -((blocksZ * bayD + (blocksZ - 1) * ribGapZ) * 0.5) + bz * (bayD + ribGapZ);
    return [bayStartX + (ic + 0.5) * stepX, bayStartZ + (ir + 0.5) * stepZ];
  };

  // Dark PEEK Pocket Walls + Bright Silver Micro-Latch Clips (InstancedMesh)
  let latchMesh = null;
  if (showLatches) {
    const latchGeo = new THREE.BoxGeometry(stepX * 0.72, 0.005, stepZ * 0.16);
    latchMesh = new THREE.InstancedMesh(latchGeo, sharedMaterials.polishedChrome, count);
    latchMesh.castShadow = false;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [px, pz] = pocketPos(c, r);
        _dummy.position.set(px, 0.005, pz + stepZ * 0.36);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        latchMesh.setMatrixAt(idx++, _dummy.matrix);
      }
    }
    latchMesh.instanceMatrix.needsUpdate = true;
    group.add(latchMesh);
  }

  // High-Contrast DRAM FBGA Memory Packages + Crisp Top-Cap Highlights (InstancedMesh)
  let chipMesh = null;
  let capMesh = null;
  const chipCoords = [];

  if (populated && mode !== 'empty') {
    const chipGeo = new THREE.BoxGeometry(stepX * 0.74, 0.007, stepZ * 0.68);
    chipMesh = new THREE.InstancedMesh(chipGeo, sharedMaterials.icPackage, count);
    chipMesh.castShadow = false;
    chipMesh.receiveShadow = true;

    const capGeo = new THREE.BoxGeometry(stepX * 0.54, 0.0028, stepZ * 0.46);
    const capMat = new THREE.MeshStandardMaterial({
      color: mode === 'sorting' ? 0xffffff : 0xcbd5e1,
      emissive: new THREE.Color(mode === 'sorting' ? 0x111827 : 0x38bdf8),
      emissiveIntensity: mode === 'sorting' ? 0.35 : 0.38,
      roughness: 0.25,
      metalness: 0.25,
    });
    ownedMaterials.push(capMat);

    capMesh = new THREE.InstancedMesh(capGeo, capMat, count);
    capMesh.castShadow = false;
    if (mode === 'sorting') {
      capMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    }

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const [px, pz] = pocketPos(c, r);
        chipCoords.push({ px, pz, col: c });

        _dummy.position.set(px, 0.006, pz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        chipMesh.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(px, 0.0108, pz);
        _dummy.updateMatrix();
        capMesh.setMatrixAt(idx, _dummy.matrix);

        if (mode === 'sorting') {
          // Authentic BIN map: ~86% Green Pass, ~8% Amber Retest, ~6% Red Fail
          const h = (idx * 37 + r * 11 + c * 5) % 100;
          if (h < 6) _tmpColor.setHex(0xef4444);
          else if (h < 14) _tmpColor.setHex(0xf59e0b);
          else _tmpColor.setHex(0x22c55e);
          capMesh.setColorAt(idx, _tmpColor);
        }
        idx++;
      }
    }
    chipMesh.instanceMatrix.needsUpdate = true;
    capMesh.instanceMatrix.needsUpdate = true;
    if (capMesh.instanceColor) capMesh.instanceColor.needsUpdate = true;
    group.add(chipMesh, capMesh);
  }

  let lastFilledCols = -1;

  /**
   * Progressively shows/hides chip columns (0..1) so Loading Trays visibly fill up
   * and Unloading Trays visibly empty out during pick-and-place cycles!
   */
  function setFillRatio(ratio, fromRight = false) {
    if (!chipMesh || !capMesh) return;
    const clamped = THREE.MathUtils.clamp(ratio, 0, 1);
    const activeCols = Math.round(clamped * cols);
    if (activeCols === lastFilledCols) return;
    lastFilledCols = activeCols;

    for (let i = 0; i < chipCoords.length; i++) {
      const item = chipCoords[i];
      const present = fromRight ? item.col >= cols - activeCols : item.col < activeCols;
      const sc = present ? 1 : 0.0001;

      _dummy.position.set(item.px, present ? 0.006 : -0.05, item.pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      chipMesh.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(item.px, present ? 0.0108 : -0.05, item.pz);
      _dummy.updateMatrix();
      capMesh.setMatrixAt(i, _dummy.matrix);
    }
    chipMesh.instanceMatrix.needsUpdate = true;
    capMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Tints loaded BGA chip tops to reflect thermal conditioning in Soak / Desoak chambers.
   */
  function setThermalTint(color, intensity) {
    if (!capMesh || !capMesh.material) return;
    capMesh.material.color.copy(color);
    capMesh.material.emissive.copy(color);
    capMesh.material.emissiveIntensity = 0.25 + intensity * 0.95;
  }

  return {
    group,
    chipMesh,
    capMesh,
    latchMesh,
    count,
    setFillRatio,
    setThermalTint,
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Creates a GPU-efficient InstancedMesh thermal airflow particle volume
 * that streams smoothly inside a chamber box and shifts color with temperature.
 *
 * @param {object} opts
 * @param {number} [opts.count=44]
 * @param {{ minX:number, maxX:number, minY:number, maxY:number, minZ:number, maxZ:number }} opts.bounds
 * @param {number} [opts.directionY=-1] -1 for downward convection, +1 for upward recovery
 * @param {number} [opts.initialHex=0xf59e0b]
 */
export function createAirflowStream({
  count = 44,
  bounds,
  axis = 'y',
  direction = null,
  directionY = -1,
  initialHex = 0xf59e0b,
  radius = 0.011,
  length = 0.055,
}) {
  const dir = direction !== null ? direction : directionY;
  const geo = new THREE.CapsuleGeometry(radius, length, 4, 6);
  const mat = new THREE.MeshStandardMaterial({
    color: initialHex,
    emissive: new THREE.Color(initialHex),
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'ThermalAirflowStream';

  // Deterministic pseudo-random particle layout
  const particles = [];
  for (let i = 0; i < count; i++) {
    const h1 = ((i * 73 + 19) % 97) / 97;
    const h2 = ((i * 41 + 7) % 89) / 89;
    const h3 = ((i * 59 + 31) % 83) / 83;
    particles.push({
      x: THREE.MathUtils.lerp(bounds.minX, bounds.maxX, h1),
      y: THREE.MathUtils.lerp(bounds.minY, bounds.maxY, h2),
      z: THREE.MathUtils.lerp(bounds.minZ, bounds.maxZ, h2),
      phase: h3,
      speed: 0.45 + ((i * 17) % 10) * 0.045,
      swirlPhase: i * 0.77,
    });
  }

  function update(dt, elapsed, color, intensity, active = true) {
    const curMat = mesh.material;
    if (curMat) {
      curMat.color.copy(color);
      curMat.emissive.copy(color);
      curMat.emissiveIntensity = 0.35 + intensity * 1.15;
      curMat.opacity = active ? 0.24 + intensity * 0.52 : 0.14;
    }

    const spanX = bounds.maxX - bounds.minX;
    const spanY = bounds.maxY - bounds.minY;
    const spanZ = bounds.maxZ - bounds.minZ;
    const speedScale = active ? 0.6 + intensity * 1.1 : 0.12;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.phase = (p.phase + dt * p.speed * speedScale) % 1;
      const frac = dir < 0 ? 1 - p.phase : p.phase;
      const swirlA = Math.sin(elapsed * 2.4 + p.swirlPhase) * 0.020;
      const swirlB = Math.cos(elapsed * 2.1 + p.swirlPhase) * 0.018;

      const edgeFade = Math.sin(p.phase * Math.PI);
      const sx = 0.65 + edgeFade * 0.45;
      const sy = 0.45 + edgeFade * 0.95;

      if (axis === 'z') {
        // Horizontal cross-flow from rear plenum baffle across stacked tray tiers (-Z -> +Z)
        const z = bounds.minZ + frac * spanZ;
        _dummy.position.set(p.x + swirlA, p.y + swirlB, z);
        _dummy.rotation.set(Math.PI / 2, 0, swirlA * 3.5);
        _dummy.scale.set(sx, sy, sx);
      } else if (axis === 'x') {
        // Horizontal cross-flow from side plenum across stacked tray tiers
        const x = bounds.minX + frac * spanX;
        _dummy.position.set(x, p.y + swirlB, p.z + swirlA);
        _dummy.rotation.set(0, 0, Math.PI / 2 + swirlB * 3.5);
        _dummy.scale.set(sx, sy, sx);
      } else {
        const y = bounds.minY + frac * spanY;
        _dummy.position.set(p.x + swirlA, y, p.z + swirlB);
        _dummy.rotation.set(0, 0, swirlA * 4.5);
        _dummy.scale.set(sx, sy, sx);
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, mat, update };
}

/**
 * Generates a crisp high-contrast industrial bay header plate CanvasTexture
 * for Advantest M6242P front tray stockers (ST1..ST8).
 *
 * @param {{ code: string, role: string, sublabel?: string, accentHex: string }} opts
 */
export function createStockerHeaderTexture({ code, role, sublabel = '', accentHex = '#38BDF8' }) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // Dark charcoal industrial bezel background
  ctx.fillStyle = '#1b222d';
  ctx.fillRect(0, 0, 256, 64);

  // Subtle top silver hairline & bottom accent bar
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 3);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 56, 256, 8);

  // Left code badge (ST1..ST8)
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(10, 10, 86, 38, 6);
  ctx.fill();

  ctx.fillStyle = '#09111f';
  ctx.font = '800 26px "Consolas", "Segoe UI", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(code, 53, 30);

  // Right role label (LD1, EMP, GD1, RT, NG)
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 24px "Segoe UI", "Consolas", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(role, 108, 25);

  if (sublabel) {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 12px "Consolas", monospace';
    ctx.fillText(sublabel, 108, 45);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Visual role metadata for Advantest M6242P modular front stocker bays (ST1..ST8).
 * Synced with `STOCKER_ROLES` in `src/data/handlerSpecs.js`.
 */
export const M6242P_STOCKER_ROLE_META = Object.freeze({
  load:   { id: 'load',   short: 'LD',  sublabel: 'LOAD SUPPLY',  accentHex: '#38BDF8', ledHex: 0x38bdf8 },
  empty:  { id: 'empty',  short: 'EMP', sublabel: 'EMPTY BUFFER', accentHex: '#E2E8F0', ledHex: 0xe2e8f0 },
  pass:   { id: 'pass',   short: 'GD',  sublabel: 'PASS GOOD',    accentHex: '#22C55E', ledHex: 0x22c55e },
  retest: { id: 'retest', short: 'RT',  sublabel: 'RETEST BIN',   accentHex: '#F59E0B', ledHex: 0xf59e0b },
  fail:   { id: 'fail',   short: 'NG',  sublabel: 'FAIL REJECT',  accentHex: '#EF4444', ledHex: 0xef4444 },
});

/**
 * Builds one complete Advantest M6242P Front Vertical Elevator Stocker Bay (ST1..ST9)
 * using verified Advantest patent & OEM hardware (`US7642795B2`, `US8056700B2`, `US6070731A`,
 * `SYSTA YBT-017507/08`, `DCB-ES16431X01`):
 * - Recessed tray support frame (`203`) with twin vertical LM guide rails + linear carriage blocks
 * - Twin vertical Timing Belts + Upper/Lower Toothed Pulleys + bottom drive shaft & motor (NO ball-screw!)
 * - Bottom lift plate (`204`) carrying 20–25 ribbed black ESD JEDEC trays (`InstancedMesh`)
 * - Animated 4-point side tray-retaining claws/pawls (`US6070731A`) isolating single customer trays
 * - Dual optical stack-height / tilt photo-micro sensors (`DCB-ES16431X01`)
 * - Front door with tall clear viewing slit, stainless handle, dynamic CanvasTexture header,
 *   horizontal status LED strip, and 4-tier `traceability_rfid_2d` gate hardware.
 *
 * Bay envelope: width `bayW` (default 0.372m for 9 bays ST1..ST9), Y: 0.14..1.03, Z: +0.64..+0.96.
 */
export function buildStockerBay(sharedMaterials, config) {
  const { helpers } = sharedMaterials;
  const {
    centerX,
    code,
    roleKey = 'load',
    role,
    sublabel = '',
    accentHex = '#38BDF8',
    ledHex = 0x38bdf8,
    trayCount = 24,
    baseElevY = 0.22,
    isEmpty = false,
    bayW = 0.372,
  } = config;

  const bayGroup = new THREE.Group();
  bayGroup.name = `StockerBay_${code}_${role}`;

  const ownedMaterials = [];
  const textureCache = new Map();

  const bayD = 0.32;
  const backZ = 0.64;
  const frontZ = backZ + bayD; // 0.96
  const midZ = (backZ + frontZ) * 0.5; // 0.80
  const halfInnerW = bayW * 0.5 - 0.016;

  // 1. Dark recessed Tray Support Frame (`203`) housing
  const floorPlate = helpers.makeBox(bayW, 0.026, bayD, sharedMaterials.structuralCharcoal);
  floorPlate.position.set(centerX, 0.153, midZ);
  bayGroup.add(floorPlate);

  const backWall = helpers.makeBox(bayW, 0.80, 0.020, sharedMaterials.darkMatte);
  backWall.position.set(centerX, 0.555, backZ + 0.010);
  bayGroup.add(backWall);

  for (const sx of [-1, 1]) {
    const sideWall = helpers.makeBox(0.014, 0.81, bayD - 0.016, sharedMaterials.structuralCharcoal);
    sideWall.position.set(centerX + sx * (bayW * 0.5 - 0.007), 0.56, midZ);
    bayGroup.add(sideWall);
  }

  // Top transfer slot collar (`C-Tray Adjust` upper guide rails at Y = 0.945)
  for (const sx of [-1, 1]) {
    const topGuide = helpers.makeBox(0.018, 0.022, bayD - 0.03, sharedMaterials.machinedStainless);
    topGuide.position.set(centerX + sx * (halfInnerW - 0.012), 0.945, midZ);
    bayGroup.add(topGuide);
  }

  // 2. OEM Timing Belt + Upper/Lower Toothed Pulleys + Twin Vertical LM Guide Rails (NO Ball-Screw!)
  const beltZ = backZ + 0.036;
  const railXOff = halfInnerW - 0.010;
  const beltXOff = halfInnerW - 0.024;

  for (const sx of [-1, 1]) {
    // Twin Vertical Chrome LM Guide Rails
    const lmRail = helpers.makeBox(0.012, 0.75, 0.018, sharedMaterials.polishedChrome);
    lmRail.position.set(centerX + sx * railXOff, 0.55, midZ + 0.025);
    bayGroup.add(lmRail);

    // Vertical Toothed Timing Belt (`YBT-017507/08` OEM belt loop)
    const beltFront = helpers.makeBox(0.008, 0.70, 0.014, sharedMaterials.cableBlack);
    beltFront.position.set(centerX + sx * beltXOff, 0.55, beltZ + 0.014);
    bayGroup.add(beltFront);

    const beltBack = helpers.makeBox(0.008, 0.70, 0.014, sharedMaterials.darkMatte);
    beltBack.position.set(centerX + sx * beltXOff, 0.55, beltZ - 0.010);
    bayGroup.add(beltBack);

    // Upper & Lower Toothed Timing Pulleys (at Y = 0.895 and Y = 0.205)
    for (const py of [0.205, 0.895]) {
      const pulley = helpers.makeCyl(0.018, 0.018, 0.018, 14, sharedMaterials.machinedStainless);
      pulley.rotation.z = Math.PI / 2;
      pulley.position.set(centerX + sx * beltXOff, py, beltZ + 0.002);
      bayGroup.add(pulley);

      const hub = helpers.makeCyl(0.009, 0.009, 0.022, 10, sharedMaterials.advantestTrimCharcoal);
      hub.rotation.z = Math.PI / 2;
      hub.position.set(centerX + sx * beltXOff, py, beltZ + 0.002);
      bayGroup.add(hub);
    }
  }

  // Bottom Timing-Belt Cross Drive Shaft + Servo/Stepper Drive Motor (`US8056700B2`)
  const crossShaft = helpers.makeCyl(0.007, 0.007, beltXOff * 2 + 0.03, 10, sharedMaterials.polishedChrome);
  crossShaft.rotation.z = Math.PI / 2;
  crossShaft.position.set(centerX, 0.205, beltZ + 0.002);
  bayGroup.add(crossShaft);

  const driveMotor = helpers.makeRoundedBox(0.068, 0.052, 0.056, 0.006, 2, sharedMaterials.darkMatte);
  driveMotor.position.set(centerX, 0.205, beltZ + 0.012);
  bayGroup.add(driveMotor);

  // 2B. 4-Point Side Tray-Retaining Claws / Pawls (`US6070731A`) + Optical Stack-Height/Tilt Sensors
  const claws = [];
  for (const sx of [-1, 1]) {
    for (const dz of [-0.075, 0.075]) {
      const clawPivot = new THREE.Group();
      clawPivot.position.set(centerX + sx * (halfInnerW - 0.008), 0.855, midZ + dz);

      const pawlArm = helpers.makeBox(0.028, 0.014, 0.018, sharedMaterials.brass);
      pawlArm.position.set(-sx * 0.014, 0, 0);
      clawPivot.add(pawlArm);

      const tipHook = helpers.makeBox(0.010, 0.020, 0.016, sharedMaterials.polishedChrome);
      tipHook.position.set(-sx * 0.024, -0.006, 0);
      clawPivot.add(tipHook);

      bayGroup.add(clawPivot);
      claws.push({ pivot: clawPivot, sx });
    }
  }

  // Dual Optical Stack-Height & Tilt Photo-Micro Sensors (`DCB-ES16431X01`)
  const optSensorLeds = [];
  for (const sx of [-1, 1]) {
    const sensBody = helpers.makeBox(0.016, 0.026, 0.022, sharedMaterials.darkMatte);
    sensBody.position.set(centerX + sx * (halfInnerW - 0.008), 0.895, midZ + 0.08);
    bayGroup.add(sensBody);

    const sLedMat = helpers.createLedMaterial(0x38bdf8, 1.4);
    ownedMaterials.push(sLedMat);
    const sLed = helpers.makeBox(0.008, 0.008, 0.008, sLedMat);
    sLed.position.set(centerX + sx * (halfInnerW - 0.016), 0.895, midZ + 0.08);
    bayGroup.add(sLed);
    optSensorLeds.push(sLed);
  }

  // 3. Moving Bottom Lift Plate (`204`) + 20..25 Ribbed Black ESD JEDEC Trays (`InstancedMesh`)
  const elevGroup = new THREE.Group();
  elevGroup.position.set(centerX, baseElevY, midZ + 0.010);
  bayGroup.add(elevGroup);

  const platW = bayW - 0.068;
  const platD = 0.215;
  const liftPlat = helpers.makeRoundedBox(platW, 0.018, platD, 0.004, 2, sharedMaterials.brushedAluminum);
  elevGroup.add(liftPlat);

  const frontLipAccent = helpers.makeBox(platW - 0.02, 0.012, 0.010, sharedMaterials.anodizedBlue);
  frontLipAccent.position.set(0, 0, platD * 0.5 + 0.002);
  elevGroup.add(frontLipAccent);

  for (const sx of [-1, 1]) {
    // Linear guide carriage blocks riding on the twin chrome LM rails
    const guideBlock = helpers.makeBox(0.020, 0.044, 0.040, sharedMaterials.advantestTrimCharcoal);
    guideBlock.position.set(sx * railXOff, 0.012, 0.015);
    elevGroup.add(guideBlock);

    // Belt clamp bracket locking bottom lift plate to timing belt
    const beltClamp = helpers.makeBox(0.018, 0.024, 0.024, sharedMaterials.brass);
    beltClamp.position.set(sx * beltXOff, 0.005, beltZ - (midZ + 0.010) + 0.014);
    elevGroup.add(beltClamp);
  }

  const trayW = bayW - 0.094;
  const trayD = 0.192;
  const trayH = 0.0115;
  const trayPitch = 0.0155;

  const bodyGeo = new THREE.BoxGeometry(trayW, trayH, trayD);
  const bodyInst = new THREE.InstancedMesh(bodyGeo, sharedMaterials.esdTray, trayCount);
  bodyInst.castShadow = false;
  bodyInst.receiveShadow = true;

  const ribGeo = new THREE.BoxGeometry(trayW - 0.014, 0.0042, 0.008);
  const ribInst = new THREE.InstancedMesh(ribGeo, sharedMaterials.carrierInsert, trayCount);

  const pinGeo = new THREE.BoxGeometry(0.014, 0.005, 0.009);
  const pinInst = new THREE.InstancedMesh(pinGeo, isEmpty ? sharedMaterials.brushedAluminum : sharedMaterials.safetyYellow, trayCount);

  for (let t = 0; t < trayCount; t++) {
    const ty = 0.016 + t * trayPitch;
    _dummy.position.set(0, ty, 0);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    bodyInst.setMatrixAt(t, _dummy.matrix);

    _dummy.position.set(0, ty + 0.0032, trayD * 0.5 + 0.002);
    _dummy.updateMatrix();
    ribInst.setMatrixAt(t, _dummy.matrix);

    _dummy.position.set(-trayW * 0.5 + 0.018, ty + 0.002, trayD * 0.5 + 0.003);
    _dummy.updateMatrix();
    pinInst.setMatrixAt(t, _dummy.matrix);
  }
  bodyInst.instanceMatrix.needsUpdate = true;
  ribInst.instanceMatrix.needsUpdate = true;
  pinInst.instanceMatrix.needsUpdate = true;
  elevGroup.add(bodyInst, ribInst, pinInst);

  // Populated DRAM IC chips visible on the very top tray of the stack (toggled dynamically if switched to 'empty')
  const topChips = buildJedecTray(sharedMaterials, {
    width: trayW,
    depth: trayD,
    height: trayH,
    cols: 8,
    rows: 4,
    populated: true,
  });
  topChips.group.position.set(0, 0.016 + trayCount * trayPitch, 0);
  topChips.group.visible = !isEmpty;
  elevGroup.add(topChips.group);

  // 4. Front Stocker Access Door with Tall Clear Vertical Viewing Slit + Vertical Stainless Handle
  const doorZ = frontZ + 0.004;
  const doorY = 0.545;
  const doorH = 0.74;
  const stileW = 0.044;

  // Left & Right slim silver-gray door stiles framing the tall vertical viewing slit
  for (const sx of [-1, 1]) {
    const stile = helpers.makeRoundedBox(stileW, doorH, 0.022, 0.004, 2, sharedMaterials.advantestPanelSilver);
    stile.position.set(centerX + sx * (bayW * 0.5 - stileW * 0.5), doorY, doorZ);
    bayGroup.add(stile);
  }
  // Bottom & Top door rails
  const botDoorRail = helpers.makeRoundedBox(bayW, 0.056, 0.022, 0.004, 2, sharedMaterials.advantestPanelSilver);
  botDoorRail.position.set(centerX, doorY - doorH * 0.5 + 0.028, doorZ);
  bayGroup.add(botDoorRail);

  const topDoorRail = helpers.makeRoundedBox(bayW, 0.036, 0.022, 0.004, 2, sharedMaterials.advantestTrimCharcoal);
  topDoorRail.position.set(centerX, doorY + doorH * 0.5 - 0.018, doorZ);
  bayGroup.add(topDoorRail);

  // Crystal-clear lightly-tinted polycarbonate vertical viewing window (shows stacked JEDEC trays in normal view!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    metalness: 0.04,
    roughness: 0.08,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    reflectivity: 0.65,
  });
  ownedMaterials.push(glassMat);
  const viewSlit = new THREE.Mesh(
    new THREE.BoxGeometry(bayW - stileW * 2, doorH - 0.092, 0.008),
    glassMat
  );
  viewSlit.position.set(centerX, doorY + 0.01, doorZ);
  bayGroup.add(viewSlit);

  // Vertical Brushed-Stainless Door Handle on right stile
  const handleX = centerX + bayW * 0.5 - 0.022;
  const handleBar = helpers.makeRoundedBox(0.014, 0.16, 0.018, 0.003, 2, sharedMaterials.machinedStainless);
  handleBar.position.set(handleX, 0.62, doorZ + 0.022);
  bayGroup.add(handleBar);

  for (const dy of [-0.064, 0.064]) {
    const post = helpers.makeBox(0.012, 0.012, 0.018, sharedMaterials.advantestTrimCharcoal);
    post.position.set(handleX, 0.62 + dy, doorZ + 0.012);
    bayGroup.add(post);
  }

  // 5. Crisp Top Bay Header Plate (CanvasTexture: ST1 LD1 .. ST8 NG) + Horizontal Color Status LED Strip
  const initMeta = M6242P_STOCKER_ROLE_META[roleKey] || M6242P_STOCKER_ROLE_META.load;
  const initLabel = role || initMeta.short;
  const initSublabel = sublabel || initMeta.sublabel;
  const initAccent = accentHex || initMeta.accentHex;
  const initLedHex = ledHex ?? initMeta.ledHex;

  function getCachedHeaderTexture(rKey, rLabel, rSublabel, rAccent) {
    const cacheKey = `${rKey}:${rLabel}`;
    let tex = textureCache.get(cacheKey);
    if (!tex) {
      tex = createStockerHeaderTexture({
        code,
        role: rLabel,
        sublabel: rSublabel,
        accentHex: rAccent,
      });
      textureCache.set(cacheKey, tex);
    }
    return tex;
  }

  const headerTex = getCachedHeaderTexture(roleKey, initLabel, initSublabel, initAccent);
  const headerMat = new THREE.MeshStandardMaterial({
    map: headerTex,
    roughness: 0.30,
    metalness: 0.14,
  });
  ownedMaterials.push(headerMat);

  const headerBacking = helpers.makeRoundedBox(bayW - 0.008, 0.088, 0.026, 0.004, 2, sharedMaterials.advantestTrimCharcoal);
  headerBacking.position.set(centerX, 0.992, doorZ + 0.002);
  bayGroup.add(headerBacking);

  const headerFace = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.024, 0.074), headerMat);
  headerFace.position.set(centerX, 0.994, doorZ + 0.016);
  bayGroup.add(headerFace);

  // Horizontal Color-Coded Status LED Strip directly under header plate
  const ledMat = helpers.createLedMaterial(initLedHex, 1.35);
  ownedMaterials.push(ledMat);
  const ledStrip = helpers.makeBox(bayW - 0.044, 0.018, 0.014, ledMat);
  ledStrip.position.set(centerX, 0.935, doorZ + 0.012);
  bayGroup.add(ledStrip);

  // 6. Traceability RFID / Barcode Gate Hardware (`traceability_rfid_2d` 4-tier support)
  const up = resolveUpgradeMaterials(sharedMaterials);

  // Baseline compact barcode/RFID reader pod at stocker upper gate
  const rfidBasePod = helpers.makeRoundedBox(0.056, 0.024, 0.022, 0.004, 2, sharedMaterials.structuralCharcoal);
  rfidBasePod.position.set(centerX - 0.14, 0.935, doorZ + 0.014);
  bayGroup.add(rfidBasePod);

  // Available (TRL 9): Glowing Emerald FRAM RFID Wave Arch
  const rfidAvailableArch = new THREE.Group();
  rfidAvailableArch.visible = false;
  const availArchBar = helpers.makeRoundedBox(bayW - 0.05, 0.014, 0.018, 0.004, 2, up.availableEmerald);
  availArchBar.position.set(centerX, 0.916, doorZ + 0.018);
  rfidAvailableArch.add(availArchBar);
  const availWaveMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(availWaveMat);
  const availWave = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.08, 0.065), availWaveMat);
  availWave.position.set(centerX, 0.885, doorZ + 0.016);
  rfidAvailableArch.add(availWave);
  bayGroup.add(rfidAvailableArch);

  // Future (TRL 5-7): Glowing Violet-Cyan Traceability Wave Arch
  const rfidFutureArch = new THREE.Group();
  rfidFutureArch.visible = false;
  const futArchBar = helpers.makeRoundedBox(bayW - 0.05, 0.014, 0.018, 0.004, 2, up.piezoViolet);
  futArchBar.position.set(centerX, 0.916, doorZ + 0.018);
  rfidFutureArch.add(futArchBar);
  const futWaveMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.40,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(futWaveMat);
  const futWave = new THREE.Mesh(new THREE.PlaneGeometry(bayW - 0.08, 0.075), futWaveMat);
  futWave.position.set(centerX, 0.880, doorZ + 0.016);
  rfidFutureArch.add(futWave);
  bayGroup.add(rfidFutureArch);

  const bayApi = {
    group: bayGroup,
    elevGroup,
    ledStrip,
    headerFace,
    centerX,
    code,
    baseElevY,
    ledHex: initLedHex,
    currentRole: roleKey,
    currentRoleLabel: initLabel,

    applyTraceabilityTier(traceTier, elapsed) {
      rfidBasePod.visible = traceTier === 'baseline';
      rfidAvailableArch.visible = traceTier === 'available';
      rfidFutureArch.visible = traceTier === 'future';
      if (traceTier === 'available' && availWave.material) {
        availWave.material.opacity = 0.22 + 0.22 * Math.abs(Math.sin(elapsed * 4.5 + centerX));
      } else if (traceTier === 'future' && futWave.material) {
        futWave.material.opacity = 0.26 + 0.24 * Math.abs(Math.sin(elapsed * 6.0 + centerX));
      }
    },

    /**
     * Animates the 4-point side tray-retaining claws/pawls (`engaged`: 0 = open/retracted, 1 = clamped)
     * and optical stack-height sensor LEDs (`DCB-ES16431X01`).
     */
    setClawEngage(engaged, elapsed = 0) {
      const c = THREE.MathUtils.clamp(engaged, 0, 1);
      for (const item of claws) {
        item.pivot.rotation.z = item.sx * (1 - c) * 0.42;
      }
      for (const sl of optSensorLeds) {
        if (sl.material) {
          sl.material.emissive.setHex(c > 0.5 ? 0x22c55e : 0x38bdf8);
          sl.material.emissiveIntensity = 0.9 + 0.5 * Math.sin(elapsed * 6 + centerX);
        }
      }
    },

    /**
     * Dynamically updates bay header plate texture, status LED color, and empty/populated
     * visual state when `simState.stockerConfig.m6242p` changes. Dirty-checked so steady
     * frames perform zero texture/material work!
     */
    applyRole(nextRoleKey, nextRoleLabel) {
      const meta = M6242P_STOCKER_ROLE_META[nextRoleKey] || M6242P_STOCKER_ROLE_META.pass;
      const resolvedLabel = nextRoleLabel || meta.short;
      if (this.currentRole === meta.id && this.currentRoleLabel === resolvedLabel) {
        return;
      }
      this.currentRole = meta.id;
      this.currentRoleLabel = resolvedLabel;
      this.ledHex = meta.ledHex;

      const nextTex = getCachedHeaderTexture(meta.id, resolvedLabel, meta.sublabel, meta.accentHex);
      if (headerFace.material) {
        headerFace.material.map = nextTex;
        headerFace.material.needsUpdate = true;
      }
      if (ledStrip.material) {
        ledStrip.material.color.setHex(meta.ledHex);
        ledStrip.material.emissive.setHex(meta.ledHex);
      }
      topChips.group.visible = meta.id !== 'empty';
    },

    dispose() {
      up.dispose();
      for (const tex of textureCache.values()) tex.dispose();
      textureCache.clear();
      for (const m of ownedMaterials) m.dispose();
    },
  };

  return bayApi;
}

/**
 * Builds an authentic Advantest M6242 Heavy Overhead Portal X-Y Gantry Beam with:
 * - Twin box-section aluminum beams + dark T-slot channels
 * - Parallel chrome THK/NSK LM guide rails + Gold optical linear scale tape
 * - Exposed rear precision ball-screw shaft + stainless bearing pillow blocks
 * - Industrial AC servo motor + cylindrical brake housing + circular encoder plugs
 * - Articulated ribbed U-loop cable drag-chain (`InstancedMesh`) dynamically flexing with carriage travel!
 */
export function buildPortalGantryBeam(sharedMaterials, opts) {
  const { helpers } = sharedMaterials;
  const {
    spanW,
    centerX,
    railY = 1.81,
    beamMat = sharedMaterials.brushedAluminum,
    trimMat = sharedMaterials.advantestCrimson,
    endBlockMat = sharedMaterials.advantestTrimCharcoal,
    servoSide = 'left',
    servoCapMat = sharedMaterials.advantestCrimson,
    dragLinkCount = 20,
  } = opts;

  const gantryGroup = new THREE.Group();
  const up = resolveUpgradeMaterials(sharedMaterials);
  const ownedMaterials = [];
  const minX = centerX - spanW * 0.5;
  const maxX = centerX + spanW * 0.5;

  // OEM Baseline/Available structural beam & servo hardware group (hidden on 'future' MagLev!)
  const oemBeamGroup = new THREE.Group();
  gantryGroup.add(oemBeamGroup);

  // Twin box-section X-beams (rear Z=0.18, front Z=0.80) + dual chrome LM rails + gold linear scale strip
  const precisionHardwareGroup = new THREE.Group();
  oemBeamGroup.add(precisionHardwareGroup);

  for (const bz of [0.18, 0.80]) {
    const beam = helpers.makeRoundedBox(spanW, 0.074, 0.064, 0.007, 2, beamMat);
    beam.position.set(centerX, railY, bz);
    oemBeamGroup.add(beam);

    // Dark recessed T-slot channel along front face
    const tSlot = helpers.makeBox(spanW - 0.04, 0.018, 0.006, sharedMaterials.structuralCharcoal);
    tSlot.position.set(centerX, railY, bz + 0.032);
    precisionHardwareGroup.add(tSlot);

    // Top & bottom THK/NSK chrome LM guide rails
    const topRail = helpers.makeBox(spanW - 0.05, 0.012, 0.018, sharedMaterials.polishedChrome);
    topRail.position.set(centerX, railY + 0.041, bz);
    precisionHardwareGroup.add(topRail);

    const botRail = helpers.makeBox(spanW - 0.05, 0.014, 0.020, sharedMaterials.polishedChrome);
    botRail.position.set(centerX, railY - 0.042, bz);
    precisionHardwareGroup.add(botRail);

    // Gold optical linear scale tape along front face of beam
    const linScale = helpers.makeBox(spanW - 0.06, 0.008, 0.004, sharedMaterials.gold);
    linScale.position.set(centerX, railY - 0.020, bz + 0.033);
    precisionHardwareGroup.add(linScale);
  }

  // Front accent trim stripe
  const frontTrim = helpers.makeBox(spanW - 0.04, 0.014, 0.008, trimMat);
  frontTrim.position.set(centerX, railY + 0.024, 0.834);
  precisionHardwareGroup.add(frontTrim);

  // Exposed rear precision ball-screw shaft + stainless pillow bearing blocks
  const screwShaft = helpers.makeCyl(0.008, 0.008, spanW - 0.06, 12, sharedMaterials.polishedChrome);
  screwShaft.rotation.z = Math.PI / 2;
  screwShaft.position.set(centerX, railY - 0.004, 0.132);
  precisionHardwareGroup.add(screwShaft);

  for (const sx of [minX + 0.025, maxX - 0.025]) {
    const pillow = helpers.makeRoundedBox(0.032, 0.044, 0.044, 0.005, 2, sharedMaterials.machinedStainless);
    pillow.position.set(sx, railY - 0.004, 0.132);
    precisionHardwareGroup.add(pillow);

    const endBlock = helpers.makeRoundedBox(0.046, 0.094, 0.72, 0.008, 2, endBlockMat);
    endBlock.position.set(sx, railY - 0.008, 0.49);
    oemBeamGroup.add(endBlock);
  }

  // Industrial AC Servo Motor + Cylindrical Brake Housing + Circular Encoder Connectors
  const isLeft = servoSide === 'left';
  const servoDir = isLeft ? -1 : 1;
  const servoAnchorX = isLeft ? minX + 0.06 : maxX - 0.06;

  const stator = helpers.makeRoundedBox(0.11, 0.082, 0.082, 0.009, 2, sharedMaterials.darkMatte);
  stator.position.set(servoAnchorX, railY + 0.008, 0.132);
  precisionHardwareGroup.add(stator);

  const brakeCyl = helpers.makeCyl(0.035, 0.035, 0.036, 16, sharedMaterials.structuralCharcoal);
  brakeCyl.rotation.z = Math.PI / 2;
  brakeCyl.position.set(servoAnchorX + servoDir * 0.068, railY + 0.008, 0.132);
  precisionHardwareGroup.add(brakeCyl);

  const endCap = helpers.makeBox(0.018, 0.072, 0.072, servoCapMat);
  endCap.position.set(servoAnchorX + servoDir * 0.092, railY + 0.008, 0.132);
  precisionHardwareGroup.add(endCap);

  for (const dz of [-0.016, 0.016]) {
    const plug = helpers.makeCyl(0.008, 0.008, 0.024, 10, sharedMaterials.machinedStainless);
    plug.position.set(servoAnchorX, railY + 0.056, 0.132 + dz);
    precisionHardwareGroup.add(plug);
  }

  // Anodized Cable Trough + Articulated Ribbed U-Loop Drag-Chain (`InstancedMesh`)
  const trough = helpers.makeBox(spanW - 0.08, 0.012, 0.044, sharedMaterials.machinedStainless);
  trough.position.set(centerX, railY + 0.048, 0.18);
  precisionHardwareGroup.add(trough);

  const linkGeo = new THREE.BoxGeometry(0.022, 0.018, 0.034);
  const chainInst = new THREE.InstancedMesh(linkGeo, sharedMaterials.cableBlack, dragLinkCount);
  chainInst.castShadow = false;
  precisionHardwareGroup.add(chainInst);

  const innerTube = helpers.makeBox(spanW * 0.65, 0.007, 0.010, sharedMaterials.pneumaticBlue);
  innerTube.position.set(centerX, railY + 0.062, 0.18);
  precisionHardwareGroup.add(innerTube);

  // ---------------------------------------------------------------------------
  // TIER SUB-GROUP A: `gantry_drive === 'removed'` (Belt-Stepper + Amber Warning Beacon)
  // ---------------------------------------------------------------------------
  const removedBeltGroup = new THREE.Group();
  removedBeltGroup.visible = false;
  const stepperBox = helpers.makeBox(0.11, 0.09, 0.09, up.removedSteel);
  stepperBox.position.set(servoAnchorX, railY + 0.005, 0.14);
  removedBeltGroup.add(stepperBox);
  const beltStrip = helpers.makeBox(spanW - 0.08, 0.022, 0.012, sharedMaterials.darkMatte);
  beltStrip.position.set(centerX, railY, 0.834);
  removedBeltGroup.add(beltStrip);
  const warnBeaconMat = helpers.createLedMaterial(0xf59e0b, 1.5);
  ownedMaterials.push(warnBeaconMat);
  const warnBeacon = helpers.makeCyl(0.022, 0.024, 0.042, 12, warnBeaconMat);
  warnBeacon.position.set(centerX, railY + 0.060, 0.80);
  removedBeltGroup.add(warnBeacon);
  gantryGroup.add(removedBeltGroup);

  // ---------------------------------------------------------------------------
  // TIER SUB-GROUP B: `gantry_drive === 'available'` (Coreless Linear Motor Stator + 0.1µm Scale)
  // ---------------------------------------------------------------------------
  const availableLinearGroup = new THREE.Group();
  availableLinearGroup.visible = false;
  const poleCount = Math.max(8, Math.round(spanW * 12));
  const poleGeo = new THREE.BoxGeometry(0.042, 0.024, 0.014);
  const poleInst = new THREE.InstancedMesh(poleGeo, up.availableEmerald, poleCount * 2);
  let pIdx = 0;
  for (const bz of [0.18, 0.80]) {
    for (let i = 0; i < poleCount; i++) {
      const px = minX + 0.07 + (i / Math.max(1, poleCount - 1)) * (spanW - 0.14);
      _dummy.position.set(px, railY, bz + (bz > 0.5 ? 0.036 : -0.036));
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleInst.setMatrixAt(pIdx++, _dummy.matrix);
    }
  }
  poleInst.instanceMatrix.needsUpdate = true;
  availableLinearGroup.add(poleInst);

  // Highlighted 0.1µm gold optical scale + bright emerald drive status LED strip
  const availScale = helpers.makeBox(spanW - 0.05, 0.014, 0.008, sharedMaterials.gold);
  availScale.position.set(centerX, railY - 0.022, 0.836);
  availableLinearGroup.add(availScale);

  const availLedMat = helpers.createLedMaterial(0x10b981, 1.8);
  ownedMaterials.push(availLedMat);
  const availDriveLed = helpers.makeBox(spanW - 0.08, 0.014, 0.010, availLedMat);
  availDriveLed.position.set(centerX, railY + 0.028, 0.838);
  availableLinearGroup.add(availDriveLed);
  gantryGroup.add(availableLinearGroup);

  // ---------------------------------------------------------------------------
  // TIER SUB-GROUP C: `gantry_drive === 'future'` (6-DOF MagLev Planar Electromagnetic Stator Deck!)
  // ---------------------------------------------------------------------------
  const futureMaglevGroup = new THREE.Group();
  futureMaglevGroup.visible = false;

  // Sleek dark-violet suspended MagLev ceiling stator plate spanning working zone
  const deckSlab = helpers.makeRoundedBox(spanW + 0.02, 0.036, 0.66, 0.008, 2, up.maglevDeck);
  deckSlab.position.set(centerX, railY + 0.015, 0.49);
  futureMaglevGroup.add(deckSlab);

  // Illuminated copper-violet planar electromagnetic coil tile matrix (`InstancedMesh`)
  const tileCols = Math.max(6, Math.round(spanW * 6));
  const tileRows = 3;
  const tileGeo = new THREE.BoxGeometry((spanW - 0.08) / tileCols * 0.84, 0.012, 0.175);
  const tileInst = new THREE.InstancedMesh(tileGeo, up.maglevCoil, tileCols * tileRows);
  let tIdx = 0;
  for (let r = 0; r < tileRows; r++) {
    for (let c = 0; c < tileCols; c++) {
      const tx = minX + 0.04 + ((c + 0.5) / tileCols) * (spanW - 0.08);
      const tz = 0.27 + r * 0.22;
      _dummy.position.set(tx, railY - 0.007, tz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      tileInst.setMatrixAt(tIdx++, _dummy.matrix);
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  futureMaglevGroup.add(tileInst);

  // Glowing cyan perimeter coil border & downward plasma field sheet
  const magBorderMat = helpers.createLedMaterial(0x22d3ee, 1.7);
  ownedMaterials.push(magBorderMat);
  const magFrontBar = helpers.makeBox(spanW + 0.02, 0.014, 0.012, magBorderMat);
  magFrontBar.position.set(centerX, railY + 0.015, 0.826);
  futureMaglevGroup.add(magFrontBar);

  const magFieldMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(magFieldMat);
  const magFieldSheet = new THREE.Mesh(new THREE.PlaneGeometry(spanW, 0.62), magFieldMat);
  magFieldSheet.rotation.x = Math.PI / 2;
  magFieldSheet.position.set(centerX, railY - 0.016, 0.49);
  futureMaglevGroup.add(magFieldSheet);

  gantryGroup.add(futureMaglevGroup);

  const anchorX = isLeft ? minX + 0.08 : maxX - 0.08;
  const baseY = railY + 0.062;
  const bendR = 0.020;

  function updateDragChain(carriageX) {
    if (!precisionHardwareGroup.visible) return;
    const clampedX = THREE.MathUtils.clamp(carriageX, minX + 0.10, maxX - 0.10);
    const foldX = (anchorX + clampedX) * 0.5 + (isLeft ? 0.08 : -0.08);
    const clampedFold = THREE.MathUtils.clamp(foldX, minX + 0.09, maxX - 0.09);

    const lowerCount = Math.floor(dragLinkCount * 0.42);
    const bendCount = 4;
    const upperCount = dragLinkCount - lowerCount - bendCount;

    let idx = 0;
    for (let i = 0; i < lowerCount; i++) {
      const f = i / Math.max(1, lowerCount - 1);
      const lx = THREE.MathUtils.lerp(anchorX, clampedFold, f);
      _dummy.position.set(lx, baseY, 0.18);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      chainInst.setMatrixAt(idx++, _dummy.matrix);
    }
    const bendSign = clampedFold >= anchorX ? 1 : -1;
    for (let i = 0; i < bendCount; i++) {
      const a = ((i + 0.5) / bendCount) * Math.PI - Math.PI * 0.5;
      const lx = clampedFold + Math.cos(a) * bendR * bendSign;
      const ly = baseY + bendR + Math.sin(a) * bendR;
      _dummy.position.set(lx, ly, 0.18);
      _dummy.rotation.set(0, 0, bendSign * (a + Math.PI * 0.5));
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      chainInst.setMatrixAt(idx++, _dummy.matrix);
    }
    for (let i = 0; i < upperCount; i++) {
      const f = i / Math.max(1, upperCount - 1);
      const lx = THREE.MathUtils.lerp(clampedFold, clampedX, f);
      _dummy.position.set(lx, baseY + bendR * 2, 0.18);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      chainInst.setMatrixAt(idx++, _dummy.matrix);
    }
    chainInst.instanceMatrix.needsUpdate = true;
  }

  function applyTier(gantryTier, elapsed) {
    const isRemoved = gantryTier === 'removed';
    const isAvailable = gantryTier === 'available';
    const isFuture = gantryTier === 'future';

    oemBeamGroup.visible = !isFuture;
    precisionHardwareGroup.visible = !isRemoved && !isFuture;
    removedBeltGroup.visible = isRemoved;
    availableLinearGroup.visible = isAvailable;
    futureMaglevGroup.visible = isFuture;

    if (isRemoved && warnBeacon.material) {
      warnBeacon.material.emissiveIntensity = 0.8 + 0.9 * Math.abs(Math.sin(elapsed * 6));
    } else if (isAvailable && availDriveLed.material) {
      availDriveLed.material.emissiveIntensity = 1.3 + 0.5 * Math.sin(elapsed * 5);
    } else if (isFuture && magFieldSheet.material) {
      magFieldSheet.material.opacity = 0.14 + 0.10 * Math.sin(elapsed * 4.2);
      if (magFrontBar.material) {
        magFrontBar.material.emissiveIntensity = 1.35 + 0.55 * Math.sin(elapsed * 4.5);
      }
    }
  }

  updateDragChain(centerX);

  return {
    group: gantryGroup,
    updateDragChain,
    applyTier,
    dispose() {
      up.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Builds an authentic Advantest M6242 **16-Spindle (`2×8`) Multi-Head Gang Picker**
 * featuring:
 * - Rigid machined Z-carriage + twin vertical chrome guide shafts + Z-servo motor
 * - Live-expanding **`Replace Unit (N Pitch) SH4-913993`** chrome cross-rails & brass scissor linkage
 * - **`2×8 = 16` spring-compliance stainless Z-plungers** with brass guide bushings (`InstancedMesh`)
 * - **Top-mounted 8-channel SMC/CKD Solenoid Valve & Vacuum Manifold Bank** (`InstancedMesh` coils + orange override tabs + glowing vacuum/BIN LED strip)
 * - **Fanned Ø4 mm blue/black pneumatic tubing bundle** (`makePipe`)
 */
export function buildAdvantestGangPickerHead(sharedMaterials, opts = {}) {
  const { helpers } = sharedMaterials;
  const {
    label = 'GangPicker_16',
    bridgeMat = sharedMaterials.advantestPanelSilver,
    accentMat = sharedMaterials.advantestCrimson,
    headTrimMat = sharedMaterials.advantestCrimson,
    bridgeY = 1.72,
    initialLedHex = 0x38bdf8,
    chipMode = 'load', // 'load' | 'bin'
  } = opts;

  const ownedMaterials = [];
  const up = resolveUpgradeMaterials(sharedMaterials);
  const carriage = new THREE.Group();
  carriage.name = label;

  // Mechanical Y-bridge group (hidden when `gantry_drive === 'future'` contactless MagLev!)
  const mechBridgeGroup = new THREE.Group();
  carriage.add(mechBridgeGroup);

  const yBridge = helpers.makeRoundedBox(0.15, 0.060, 0.68, 0.008, 2, bridgeMat);
  yBridge.position.set(0, bridgeY, 0.49);
  mechBridgeGroup.add(yBridge);

  const stripe = helpers.makeBox(0.154, 0.016, 0.62, accentMat);
  stripe.position.set(0, bridgeY + 0.032, 0.49);
  mechBridgeGroup.add(stripe);

  const yRail = helpers.makeBox(0.026, 0.014, 0.60, sharedMaterials.polishedChrome);
  yRail.position.set(0, bridgeY - 0.036, 0.49);
  mechBridgeGroup.add(yRail);

  const scaleReader = helpers.makeBox(0.036, 0.022, 0.020, sharedMaterials.darkMatte);
  scaleReader.position.set(0, bridgeY + 0.048, 0.825);
  mechBridgeGroup.add(scaleReader);

  // Moving Z-axis Gang Picker Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.54, 0.50);
  carriage.add(headPivot);

  // Contactless MagLev Hover Thruster Pads + Plasma Underglow (`gantry_drive === 'future'`)
  const maglevThrusterGroup = new THREE.Group();
  maglevThrusterGroup.visible = false;
  const hoverPlate = helpers.makeRoundedBox(0.26, 0.026, 0.28, 0.008, 2, up.piezoViolet);
  hoverPlate.position.set(0, 0.145, 0);
  maglevThrusterGroup.add(hoverPlate);
  const plasmaGlowMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.60,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(plasmaGlowMat);
  const plasmaRing = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.145, 24), plasmaGlowMat);
  plasmaRing.rotation.x = -Math.PI / 2;
  plasmaRing.position.set(0, 0.165, 0);
  maglevThrusterGroup.add(plasmaRing);
  for (const dx of [-0.10, 0.10]) {
    for (const dz of [-0.10, 0.10]) {
      const pod = helpers.makeCyl(0.024, 0.028, 0.022, 12, up.maglevCoil);
      pod.position.set(dx, 0.165, dz);
      maglevThrusterGroup.add(pod);
    }
  }
  headPivot.add(maglevThrusterGroup);

  // Machined aluminum Z-frame + dark structural cover + twin vertical chrome Z-guide shafts
  const headHousing = helpers.makeRoundedBox(0.21, 0.115, 0.24, 0.010, 2, sharedMaterials.structuralCharcoal);
  headPivot.add(headHousing);

  const headBackplate = helpers.makeRoundedBox(0.22, 0.125, 0.028, 0.006, 2, sharedMaterials.brushedAluminum);
  headBackplate.position.set(0, 0.005, -0.118);
  headPivot.add(headBackplate);

  const headCap = helpers.makeBox(0.214, 0.018, 0.244, headTrimMat);
  headCap.position.y = 0.056;
  headPivot.add(headCap);

  for (const dx of [-0.088, 0.088]) {
    const zShaft = helpers.makeCyl(0.007, 0.007, 0.16, 10, sharedMaterials.polishedChrome);
    zShaft.position.set(dx, 0.045, -0.10);
    headPivot.add(zShaft);
  }

  // Compact Z-axis servo motor perched at rear top shoulder
  const zServo = helpers.makeRoundedBox(0.054, 0.068, 0.054, 0.006, 2, sharedMaterials.darkMatte);
  zServo.position.set(0, 0.095, -0.095);
  headPivot.add(zServo);

  const zServoCap = helpers.makeBox(0.056, 0.016, 0.056, headTrimMat);
  zServoCap.position.set(0, 0.132, -0.095);
  headPivot.add(zServoCap);

  // Top-Mounted 8-Channel SMC/CKD Solenoid Valve & Vacuum Manifold Bank (`vacuum_valve_sensor`: baseline/available)
  const smcValveGroup = new THREE.Group();
  headPivot.add(smcValveGroup);

  const manifoldBlock = helpers.makeRoundedBox(0.195, 0.030, 0.072, 0.004, 2, sharedMaterials.machinedStainless);
  manifoldBlock.position.set(0, 0.078, 0.025);
  smcValveGroup.add(manifoldBlock);

  const valveCount = 8;
  const coilGeo = new THREE.BoxGeometry(0.016, 0.028, 0.044);
  const coilInst = new THREE.InstancedMesh(coilGeo, sharedMaterials.darkMatte, valveCount);
  const overrideGeo = new THREE.BoxGeometry(0.007, 0.009, 0.009);
  const overrideInst = new THREE.InstancedMesh(overrideGeo, sharedMaterials.emoRed, valveCount);
  const fittingGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.014, 8);
  const fittingInst = new THREE.InstancedMesh(fittingGeo, sharedMaterials.brass, valveCount);

  for (let i = 0; i < valveCount; i++) {
    const vx = -0.077 + i * 0.022;
    _dummy.position.set(vx, 0.106, 0.025);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    coilInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(vx, 0.108, 0.050);
    _dummy.updateMatrix();
    overrideInst.setMatrixAt(i, _dummy.matrix);

    _dummy.position.set(vx, 0.123, 0.014);
    _dummy.updateMatrix();
    fittingInst.setMatrixAt(i, _dummy.matrix);
  }
  coilInst.instanceMatrix.needsUpdate = true;
  overrideInst.instanceMatrix.needsUpdate = true;
  fittingInst.instanceMatrix.needsUpdate = true;
  smcValveGroup.add(coilInst, overrideInst, fittingInst);

  // `vacuum_valve_sensor === 'available'`: Glowing Emerald MEMS Pressure/Flow Bar-LEDs along SMC bank
  const availableMemsGroup = new THREE.Group();
  availableMemsGroup.visible = false;
  const memsBarMat = helpers.createLedMaterial(0x10b981, 1.7);
  ownedMaterials.push(memsBarMat);
  const memsBar = helpers.makeBox(0.185, 0.012, 0.012, memsBarMat);
  memsBar.position.set(0, 0.118, 0.056);
  availableMemsGroup.add(memsBar);
  headPivot.add(availableMemsGroup);

  // `vacuum_valve_sensor === 'removed'`: Single Bulky Grey Shared Pressure Switch + Red Warning LED
  const removedVacGroup = new THREE.Group();
  removedVacGroup.visible = false;
  const sharedSwitch = helpers.makeBox(0.11, 0.058, 0.085, up.removedSteel);
  sharedSwitch.position.set(0, 0.095, 0.02);
  removedVacGroup.add(sharedSwitch);
  const vacWarnMat = helpers.createLedMaterial(0xef4444, 1.6);
  ownedMaterials.push(vacWarnMat);
  const vacWarnLed = helpers.makeBox(0.036, 0.016, 0.012, vacWarnMat);
  vacWarnLed.position.set(0, 0.108, 0.068);
  removedVacGroup.add(vacWarnLed);
  headPivot.add(removedVacGroup);

  // Glowing Per-Channel Vacuum / BIN Status LED Bar on front of head
  const statusLedMat = helpers.createLedMaterial(initialLedHex, 1.45);
  ownedMaterials.push(statusLedMat);
  const statusLed = helpers.makeBox(0.165, 0.018, 0.014, statusLedMat);
  statusLed.position.set(0, 0.022, 0.124);
  headPivot.add(statusLed);

  // Fanned Ø4mm Blue/Black Pneumatic Tubing Bundle (hidden on `vacuum_valve_sensor === 'future'`)
  const pneumaticHosesGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const tx = -0.068 + i * 0.027;
    const isBlue = i % 2 === 0;
    const tube = helpers.makePipe(
      [
        [tx, 0.124, 0.014],
        [tx * 1.15, 0.172 + (i % 3) * 0.010, -0.045],
        [tx * 0.65, 0.165, -0.105],
      ],
      0.0040,
      isBlue ? sharedMaterials.pneumaticBlue : sharedMaterials.cableBlack,
      10
    );
    pneumaticHosesGroup.add(tube);
  }
  headPivot.add(pneumaticHosesGroup);

  // `nozzle_z_pitch === 'removed'`: Chunky Matte-Grey Pneumatic Z Cylinders
  const removedZGroup = new THREE.Group();
  removedZGroup.visible = false;
  for (const dx of [-0.055, 0.055]) {
    const pCyl = helpers.makeCyl(0.026, 0.026, 0.095, 12, up.removedSteel);
    pCyl.position.set(dx, -0.095, 0);
    removedZGroup.add(pCyl);
  }
  headPivot.add(removedZGroup);

  // `Replace Unit (N Pitch) SH4-913993` — Underslung Chrome Pitch-Conversion Rails & Brass Scissor Linkage
  const replaceUnit = new THREE.Group();
  replaceUnit.position.y = -0.066;
  headPivot.add(replaceUnit);

  const replaceFrame = helpers.makeBox(0.20, 0.012, 0.23, sharedMaterials.brushedAluminum);
  replaceUnit.add(replaceFrame);

  for (const dx of [-0.082, 0.082]) {
    const pitchRail = helpers.makeCyl(0.0045, 0.0045, 0.22, 8, sharedMaterials.polishedChrome);
    pitchRail.rotation.x = Math.PI / 2;
    pitchRail.position.set(dx, -0.008, 0);
    replaceUnit.add(pitchRail);
  }

  const pitchStepper = helpers.makeBox(0.028, 0.028, 0.036, sharedMaterials.darkMatte);
  pitchStepper.position.set(-0.114, -0.006, 0);
  replaceUnit.add(pitchStepper);

  const scissorGroup = new THREE.Group();
  const scissorBars = [];
  for (let i = 0; i < 4; i++) {
    const bar = helpers.makeBox(0.008, 0.005, 0.062, sharedMaterials.brass);
    bar.position.set(0.095, -0.010, -0.06 + i * 0.04);
    scissorGroup.add(bar);
    scissorBars.push(bar);
  }
  replaceUnit.add(scissorGroup);

  // 2×8 = 16 Individual Spring-Compliant Z-Plungers + Tier Overlays (`InstancedMesh`)
  const rows = 2;
  const cols = 8;
  const totalPlungers = rows * cols;

  const bushingGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 0.016, 8);
  const bushingInst = new THREE.InstancedMesh(bushingGeo, sharedMaterials.brass, totalPlungers);

  const shaftGeo = new THREE.CylinderGeometry(0.0032, 0.0026, 0.092, 8);
  const shaftInst = new THREE.InstancedMesh(shaftGeo, sharedMaterials.polishedChrome, totalPlungers);

  const springGeo = new THREE.CylinderGeometry(0.0050, 0.0050, 0.028, 8);
  const springInst = new THREE.InstancedMesh(springGeo, sharedMaterials.machinedStainless, totalPlungers);

  const tipGeo = new THREE.CylinderGeometry(0.0024, 0.0038, 0.014, 8);
  const tipInst = new THREE.InstancedMesh(tipGeo, sharedMaterials.darkMatte, totalPlungers);

  // `nozzle_z_pitch === 'available'`: 16 Anodized Emerald VCM Soft-Landing Coils
  const vcmGeo = new THREE.CylinderGeometry(0.0072, 0.0072, 0.046, 10);
  const vcmCoilInst = new THREE.InstancedMesh(vcmGeo, up.availableEmerald, totalPlungers);
  vcmCoilInst.visible = false;

  // `nozzle_z_pitch === 'future'`: 16 Violet-Titanium Smart Piezo Nozzle Stacks + Glowing Contact Rings
  const piezoStackGeo = new THREE.CylinderGeometry(0.0068, 0.0054, 0.054, 10);
  const piezoStackInst = new THREE.InstancedMesh(piezoStackGeo, up.piezoViolet, totalPlungers);
  piezoStackInst.visible = false;

  const tipRingGeo = new THREE.TorusGeometry(0.0055, 0.0018, 6, 12);
  tipRingGeo.rotateX(Math.PI / 2);
  const tipRingMat = helpers.createLedMaterial(0x22d3ee, 1.8);
  ownedMaterials.push(tipRingMat);
  const tipRingInst = new THREE.InstancedMesh(tipRingGeo, tipRingMat, totalPlungers);
  tipRingInst.visible = false;

  // `vacuum_valve_sensor === 'future'`: 16 Glowing Violet-Cyan 0.4ms Nozzle-Tip Piezo Micro-Valve Collars
  const microValveGeo = new THREE.CylinderGeometry(0.0065, 0.0065, 0.018, 10);
  const microValveMat = helpers.createLedMaterial(0xa855f7, 1.7);
  ownedMaterials.push(microValveMat);
  const microValveInst = new THREE.InstancedMesh(microValveGeo, microValveMat, totalPlungers);
  microValveInst.visible = false;

  const chipGeo = new THREE.BoxGeometry(0.014, 0.0052, 0.012);
  const chipMat =
    chipMode === 'bin'
      ? new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: new THREE.Color(0x22c55e),
          emissiveIntensity: 0.78,
          roughness: 0.28,
          metalness: 0.18,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: 0.28,
          roughness: 0.32,
          metalness: 0.25,
        });
  ownedMaterials.push(chipMat);
  const chipInst = new THREE.InstancedMesh(chipGeo, chipMat, totalPlungers);

  replaceUnit.add(
    bushingInst,
    shaftInst,
    springInst,
    tipInst,
    vcmCoilInst,
    piezoStackInst,
    tipRingInst,
    microValveInst,
    chipInst
  );

  let lastPitch = -1;
  let lastCarrying = null;

  function updatePlungers(pitchFactor, carrying, activeColorHex, emo, tierOpts = {}) {
    const gantryTier = tierOpts.gantryTier || 'baseline';
    const nozzleTier = tierOpts.nozzleTier || 'baseline';
    const vacTier = tierOpts.vacTier || 'baseline';
    const elapsed = tierOpts.elapsed || 0;

    // 1. Gantry Drive Tier: MagLev contactless thruster pads + hide mechanical Y-bridge on 'future'
    const isMaglev = gantryTier === 'future';
    mechBridgeGroup.visible = !isMaglev;
    maglevThrusterGroup.visible = isMaglev;
    if (isMaglev && plasmaRing.material) {
      plasmaRing.material.opacity = 0.42 + 0.28 * Math.sin(elapsed * 8.0);
    }

    // 2. Nozzle Z-Pitch Tier: removed (locked pitch + chunky cylinders) / available (emerald VCM) / future (violet piezo + tip rings)
    const isNozzleRemoved = nozzleTier === 'removed';
    removedZGroup.visible = isNozzleRemoved;
    scissorGroup.visible = !isNozzleRemoved;
    vcmCoilInst.visible = nozzleTier === 'available';
    piezoStackInst.visible = nozzleTier === 'future';
    tipRingInst.visible = nozzleTier === 'future';

    // 3. Vacuum Valve Sensor Tier: removed (shared switch) / available (emerald MEMS bar) / future (nozzle-tip micro-valves, no hoses!)
    smcValveGroup.visible = vacTier === 'baseline' || vacTier === 'available';
    pneumaticHosesGroup.visible = vacTier !== 'future';
    removedVacGroup.visible = vacTier === 'removed';
    availableMemsGroup.visible = vacTier === 'available';
    microValveInst.visible = vacTier === 'future';

    if (vacTier === 'removed' && vacWarnLed.material) {
      vacWarnLed.material.emissiveIntensity = 0.7 + 0.9 * Math.abs(Math.sin(elapsed * 7));
    } else if (vacTier === 'available' && memsBar.material) {
      memsBar.material.emissiveIntensity = carrying ? 2.1 : 1.0;
    } else if (vacTier === 'future' && microValveInst.material) {
      microValveInst.material.emissive.setHex(carrying ? 0x22d3ee : 0xa855f7);
      microValveInst.material.emissiveIntensity = carrying ? 2.2 : 0.85;
    }

    // Lock pitch expansion when nozzle_z_pitch === 'removed'
    const pClamped = isNozzleRemoved ? 0.22 : THREE.MathUtils.clamp(pitchFactor, 0, 1);

    const scissorAngle = THREE.MathUtils.lerp(0.28, 0.76, pClamped);
    for (let i = 0; i < scissorBars.length; i++) {
      scissorBars[i].rotation.x = i % 2 === 0 ? scissorAngle : -scissorAngle;
    }

    if (Math.abs(pClamped - lastPitch) > 0.003 || carrying !== lastCarrying) {
      lastPitch = pClamped;
      lastCarrying = carrying;

      const pitchX = THREE.MathUtils.lerp(0.028, 0.044, pClamped);
      const pitchZ = THREE.MathUtils.lerp(0.022, 0.030, pClamped);

      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = (r - 0.5) * pitchX;
          const pz = (c - 3.5) * pitchZ;

          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);

          _dummy.position.set(px, -0.014, pz);
          _dummy.updateMatrix();
          bushingInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.062, pz);
          _dummy.updateMatrix();
          shaftInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.042, pz);
          _dummy.updateMatrix();
          springInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.044, pz);
          _dummy.updateMatrix();
          vcmCoilInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.050, pz);
          _dummy.updateMatrix();
          piezoStackInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.095, pz);
          _dummy.updateMatrix();
          microValveInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.114, pz);
          _dummy.updateMatrix();
          tipInst.setMatrixAt(idx, _dummy.matrix);

          _dummy.position.set(px, -0.118, pz);
          _dummy.updateMatrix();
          tipRingInst.setMatrixAt(idx, _dummy.matrix);

          if (carrying) {
            _dummy.position.set(px, -0.125, pz);
            _dummy.scale.set(1, 1, 1);
          } else {
            _dummy.position.set(px, -0.08, pz);
            _dummy.scale.set(0.0001, 0.0001, 0.0001);
          }
          _dummy.updateMatrix();
          chipInst.setMatrixAt(idx, _dummy.matrix);
          idx++;
        }
      }
      bushingInst.instanceMatrix.needsUpdate = true;
      shaftInst.instanceMatrix.needsUpdate = true;
      springInst.instanceMatrix.needsUpdate = true;
      vcmCoilInst.instanceMatrix.needsUpdate = true;
      piezoStackInst.instanceMatrix.needsUpdate = true;
      microValveInst.instanceMatrix.needsUpdate = true;
      tipInst.instanceMatrix.needsUpdate = true;
      tipRingInst.instanceMatrix.needsUpdate = true;
      chipInst.instanceMatrix.needsUpdate = true;
    }

    chipInst.visible = carrying;
    const cMat = chipInst.material;
    if (carrying && cMat && chipMode === 'bin') {
      cMat.color.setHex(activeColorHex);
      cMat.emissive.setHex(activeColorHex);
      cMat.emissiveIntensity = emo ? 0.25 : 0.82;
    }
  }

  updatePlungers(0, false, initialLedHex, false);

  return {
    carriage,
    headPivot,
    statusLed,
    updatePlungers,
    dispose() {
      up.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Builds an Advantest `Buffer Unit` Pre-Staging Shuttle Table (`GATT10006` verified!)
 * seated cleanly between Front Stockers (`Z = 0.74`) and 512P Test Trays (`Z = 0.34`).
 */
export function buildBufferShuttleTable(sharedMaterials, opts) {
  const { helpers } = sharedMaterials;
  const {
    centerX,
    y = 1.015,
    z = 0.555,
    width = 0.38,
    accentMat = sharedMaterials.advantestCrimson,
    ledHex = 0x38bdf8,
  } = opts;

  const ownedMaterials = [];
  const group = new THREE.Group();
  group.name = `BufferShuttle_${centerX.toFixed(2)}`;

  // Precision base bed + twin miniature chrome X-guide rails
  const baseBed = helpers.makeRoundedBox(width, 0.018, 0.115, 0.004, 2, sharedMaterials.structuralCharcoal);
  baseBed.position.set(centerX, y, z);
  group.add(baseBed);

  for (const dz of [-0.044, 0.044]) {
    const rail = helpers.makeCyl(0.0045, 0.0045, width - 0.03, 8, sharedMaterials.polishedChrome);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(centerX, y + 0.013, z + dz);
    group.add(rail);
  }
  for (const sx of [-1, 1]) {
    const stop = helpers.makeBox(0.014, 0.024, 0.11, accentMat);
    stop.position.set(centerX + sx * (width * 0.5 - 0.007), y + 0.012, z);
    group.add(stop);
  }

  // Sliding ESD Carrier Shuttle Nest with gold alignment pins & 2×8 staged BGA buffer chips
  const shuttle = new THREE.Group();
  shuttle.position.set(centerX, y + 0.020, z);
  group.add(shuttle);

  const plate = helpers.makeRoundedBox(width * 0.58, 0.012, 0.092, 0.003, 2, sharedMaterials.machinedStainless);
  shuttle.add(plate);

  for (const dx of [-width * 0.25, width * 0.25]) {
    const pin = helpers.makeCyl(0.004, 0.004, 0.016, 8, sharedMaterials.gold);
    pin.position.set(dx, 0.008, 0);
    shuttle.add(pin);
  }

  const chipGeo = new THREE.BoxGeometry(0.014, 0.005, 0.012);
  const chipInst = new THREE.InstancedMesh(chipGeo, sharedMaterials.icPackage, 16);
  let idx = 0;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 8; c++) {
      _dummy.position.set(-0.077 + c * 0.022, 0.009, (r - 0.5) * 0.026);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      chipInst.setMatrixAt(idx++, _dummy.matrix);
    }
  }
  chipInst.instanceMatrix.needsUpdate = true;
  shuttle.add(chipInst);

  // Subtle optical device-presence LED on front lip of Buffer Unit
  const ledMat = helpers.createLedMaterial(ledHex, 1.15);
  ownedMaterials.push(ledMat);
  const presLed = helpers.makeBox(0.085, 0.008, 0.008, ledMat);
  presLed.position.set(centerX, y + 0.002, z + 0.060);
  group.add(presLed);

  return {
    group,
    shuttle,
    presLed,
    baseX: centerX,
    ledHex,
    update(phase, elapsed, emo) {
      shuttle.position.x = centerX + Math.sin(phase * Math.PI * 4) * (width * 0.14);
      const m = presLed.material;
      if (m) {
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 0.4 + 0.5 * Math.sin(elapsed * 9);
        } else {
          m.emissive.setHex(ledHex);
          m.emissiveIntensity = 0.85 + 0.45 * Math.sin(elapsed * 5);
        }
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Builds an Advantest Overhead ESD `Ionizer Kit (SH4-913885)` Bar (`GATT10006` verified!)
 * mounted inside the upper front glass window (`Y = 1.66, Z = +0.865`), clear of all carriages.
 */
export function buildIonizerBar(sharedMaterials, opts) {
  const { helpers } = sharedMaterials;
  const { spanW, centerX, y = 1.66, z = 0.865, pinCount = 10 } = opts;

  const ownedMaterials = [];
  const group = new THREE.Group();
  group.name = 'Advantest_Ionizer_SH4_913885';

  const body = helpers.makeRoundedBox(spanW, 0.026, 0.026, 0.005, 2, sharedMaterials.advantestChassisGray);
  body.position.set(centerX, y, z);
  group.add(body);

  for (const sx of [-1, 1]) {
    const cap = helpers.makeBox(0.022, 0.028, 0.028, sharedMaterials.advantestCrimson);
    cap.position.set(centerX + sx * (spanW * 0.5 - 0.011), y, z);
    group.add(cap);
  }

  // Stainless emitter needles pointing downward (`InstancedMesh`)
  const pinGeo = new THREE.ConeGeometry(0.003, 0.014, 6);
  pinGeo.rotateX(Math.PI);
  const pinInst = new THREE.InstancedMesh(pinGeo, sharedMaterials.polishedChrome, pinCount);
  for (let i = 0; i < pinCount; i++) {
    const px = centerX - (spanW - 0.14) * 0.5 + (i / Math.max(1, pinCount - 1)) * (spanW - 0.14);
    _dummy.position.set(px, y - 0.018, z);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    pinInst.setMatrixAt(i, _dummy.matrix);
  }
  pinInst.instanceMatrix.needsUpdate = true;
  group.add(pinInst);

  // Glowing cyan/green HV Ion Balance indicator LED + Upgrade Ionized Discharge Aura (`preciser_align === 'available'`)
  const ledMat = helpers.createLedMaterial(0x22d3ee, 1.3);
  ownedMaterials.push(ledMat);
  const hvLed = helpers.makeBox(0.055, 0.008, 0.006, ledMat);
  hvLed.position.set(centerX, y, z + 0.015);
  group.add(hvLed);

  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.20,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(auraMat);
  const auraCurtain = new THREE.Mesh(new THREE.PlaneGeometry(spanW - 0.10, 0.26), auraMat);
  auraCurtain.position.set(centerX, y - 0.14, z);
  auraCurtain.visible = false;
  group.add(auraCurtain);

  return {
    group,
    update(elapsed, emo, preciserTier = 'baseline') {
      const m = hvLed.material;
      if (m) {
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 0.35;
        } else {
          m.emissive.setHex(preciserTier === 'available' ? 0x10b981 : preciserTier === 'future' ? 0xa855f7 : 0x22d3ee);
          m.emissiveIntensity = 1.0 + 0.45 * Math.sin(elapsed * 4.2);
        }
      }
      const showAura = !emo && (preciserTier === 'available' || preciserTier === 'future');
      auraCurtain.visible = showAura;
      if (showAura && auraCurtain.material) {
        auraCurtain.material.color.setHex(preciserTier === 'future' ? 0x22d3ee : 0x10b981);
        auraCurtain.material.opacity = 0.12 + 0.10 * Math.abs(Math.sin(elapsed * 3.8));
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Builds a dedicated Advantest M6242 **Window Set Stage (`306` Loader / `406` Unloader)**
 * (`US7642795B2`) flush with the working deck (`Z = +0.55, Y = 1.00`) featuring:
 * - Machined aluminum window aperture bezel & local short-stroke setting lift frame
 * - Official Advantest Crimson **`C-Tray Adjust`** side clamping rails & 4 gold datum pins
 * - Seated JEDEC Customer Tray (`P&P` picks/places ONLY here, never directly inside front stockers!)
 * - Live role-colored optical presence LED strip
 */
export function buildWindowSetStage(sharedMaterials, opts) {
  const { helpers } = sharedMaterials;
  const {
    centerX,
    y = 0.995,
    z = 0.55,
    ledHex = 0x38bdf8,
    label = 'WindowStage_306',
  } = opts;

  const ownedMaterials = [];
  const group = new THREE.Group();
  group.name = label;

  // Machined window frame surround flush with working deck
  const framePlate = helpers.makeRoundedBox(0.32, 0.020, 0.195, 0.004, 2, sharedMaterials.brushedAluminum);
  framePlate.position.set(centerX, y - 0.010, z);
  group.add(framePlate);

  // Recessed dark window aperture well
  const well = helpers.makeBox(0.26, 0.012, 0.145, sharedMaterials.darkMatte);
  well.position.set(centerX, y - 0.002, z);
  group.add(well);

  // Official Advantest Crimson `C-Tray Adjust` clamping rails on front & rear edges
  for (const dz of [-0.088, 0.088]) {
    const clampBar = helpers.makeRoundedBox(0.29, 0.018, 0.016, 0.003, 2, sharedMaterials.advantestCrimson);
    clampBar.position.set(centerX, y + 0.008, z + dz);
    group.add(clampBar);
  }
  for (const dx of [-0.135, 0.135]) {
    for (const dz of [-0.072, 0.072]) {
      const pin = helpers.makeCyl(0.0045, 0.0045, 0.022, 8, sharedMaterials.gold);
      pin.position.set(centerX + dx, y + 0.012, z + dz);
      group.add(pin);
    }
  }

  // Local short-stroke tray-setting lift platform holding the active JEDEC Customer Tray
  const liftHolder = new THREE.Group();
  liftHolder.position.set(centerX, y + 0.008, z);
  group.add(liftHolder);

  const seatedTray = buildJedecTray(sharedMaterials, {
    width: 0.255,
    depth: 0.140,
    height: 0.011,
    cols: 8,
    rows: 4,
    populated: true,
    name: `${label}_Seated_CTray`,
  });
  liftHolder.add(seatedTray.group);

  // Status LED strip on front edge of Window Stage
  const ledMat = helpers.createLedMaterial(ledHex, 1.35);
  ownedMaterials.push(ledMat);
  const statusLed = helpers.makeBox(0.14, 0.009, 0.010, ledMat);
  statusLed.position.set(centerX, y + 0.006, z + 0.098);
  group.add(statusLed);

  return {
    group,
    liftHolder,
    seatedTray,
    statusLed,
    baseY: y + 0.008,
    setState({ liftOffset = 0, trayVisible = true, colorHex = ledHex, intensity = 1.2 }) {
      liftHolder.position.y = this.baseY + liftOffset;
      seatedTray.group.visible = trayVisible;
      const m = statusLed.material;
      if (m) {
        m.color.setHex(colorHex);
        m.emissive.setHex(colorHex);
        m.emissiveIntensity = intensity;
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

/**
 * Builds Advantest's patented **Under-Deck Tray Transfer Arm (`205`)** (`US6522125B1`)
 * with horizontal X-Z rail, bottom support fork, side gripping claws, and **Overhead
 * Anti-Jump Cover Plate** that shuttles single JEDEC C-Trays strictly along:
 *   `Stocker (ST1..ST9) ↔ Dedicated Window Set Stage (306/406) ↔ Empty/BIN Stocker`
 */
export function buildUnderDeckTransferArm(sharedMaterials, opts) {
  const { helpers } = sharedMaterials;
  const {
    minX,
    maxX,
    y = 0.905,
    accentMat = sharedMaterials.advantestCrimson,
    label = 'UnderDeckTransferArm_205',
  } = opts;

  const group = new THREE.Group();
  group.name = label;

  const spanW = maxX - minX;
  const centerX = (minX + maxX) * 0.5;

  // Under-deck horizontal chrome linear X-guide rail (`Y = 0.895, Z = 0.62`)
  const xRail = helpers.makeBox(spanW, 0.016, 0.022, sharedMaterials.polishedChrome);
  xRail.position.set(centerX, y - 0.016, 0.62);
  group.add(xRail);

  // Moving Tray Transfer Fork Carriage (`205`)
  const armCarriage = new THREE.Group();
  armCarriage.position.set(centerX, y, 0.64);
  group.add(armCarriage);

  // Bottom machined support fork plate + side gripping claws
  const forkPlate = helpers.makeRoundedBox(0.28, 0.012, 0.16, 0.003, 2, sharedMaterials.machinedStainless);
  armCarriage.add(forkPlate);

  for (const sx of [-0.145, 0.145]) {
    const gripClaw = helpers.makeBox(0.012, 0.028, 0.12, sharedMaterials.brass);
    gripClaw.position.set(sx, 0.014, 0);
    armCarriage.add(gripClaw);
  }

  // Carried single JEDEC C-Tray on the transfer fork
  const carriedTray = buildJedecTray(sharedMaterials, {
    width: 0.255,
    depth: 0.140,
    height: 0.010,
    cols: 8,
    rows: 4,
    populated: true,
  });
  carriedTray.group.position.y = 0.012;
  armCarriage.add(carriedTray.group);

  // Patented `US6522125B1` Overhead Anti-Jump Cover Plate (prevents ICs jumping out during transit!)
  const coverFrame = helpers.makeRoundedBox(0.275, 0.008, 0.155, 0.003, 2, sharedMaterials.brushedAluminum);
  coverFrame.position.y = 0.032;
  armCarriage.add(coverFrame);

  const coverStripe = helpers.makeBox(0.24, 0.009, 0.020, accentMat);
  coverStripe.position.set(0, 0.033, 0.068);
  armCarriage.add(coverStripe);

  return {
    group,
    armCarriage,
    carriedTray,
    setPose(x, yPos, z, hasTray = true) {
      armCarriage.position.set(x, yPos, z);
      carriedTray.group.visible = hasTray;
    },
  };
}

/**
 * Helper to create an industrial axial/centrifugal fan impeller with hub and curved blades.
 */
export function buildBlowerImpeller(sharedMaterials, radius = 0.12, bladeCount = 7) {
  const group = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.036, 16),
    sharedMaterials.structuralCharcoal
  );
  group.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.72, 0.026, 0.008);
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, sharedMaterials.machinedStainless);
    const r = radius * 0.56;
    blade.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
    blade.rotation.y = -angle;
    blade.rotation.x = 0.42;
    group.add(blade);
  }
  return group;
}
