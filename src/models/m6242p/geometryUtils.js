import * as THREE from 'three';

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
  const cols = opts.cols ?? 16;
  const rows = opts.rows ?? 8;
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
  const usableW = innerW - 0.020;
  const usableD = innerD - 0.024;
  const stepX = usableW / cols;
  const stepZ = usableD / rows;
  const startX = -usableW * 0.5 + stepX * 0.5;
  const startZ = -usableD * 0.5 + stepZ * 0.5;

  // Dark PEEK Pocket Walls + Bright Silver Micro-Latch Clips (InstancedMesh)
  let latchMesh = null;
  if (showLatches) {
    const latchGeo = new THREE.BoxGeometry(stepX * 0.76, 0.006, stepZ * 0.18);
    latchMesh = new THREE.InstancedMesh(latchGeo, sharedMaterials.polishedChrome, count);
    latchMesh.castShadow = false;
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        _dummy.position.set(startX + c * stepX, 0.005, startZ + r * stepZ + stepZ * 0.36);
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
    const chipGeo = new THREE.BoxGeometry(stepX * 0.72, 0.007, stepZ * 0.66);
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
        const px = startX + c * stepX;
        const pz = startZ + r * stepZ;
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
  directionY = -1,
  initialHex = 0xf59e0b,
  radius = 0.011,
  length = 0.055,
}) {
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

    const spanY = bounds.maxY - bounds.minY;
    const speedScale = active ? 0.6 + intensity * 1.1 : 0.12;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      p.phase = (p.phase + dt * p.speed * speedScale) % 1;
      const frac = directionY < 0 ? 1 - p.phase : p.phase;
      const y = bounds.minY + frac * spanY;
      const swirlX = Math.sin(elapsed * 2.4 + p.swirlPhase) * 0.025;
      const swirlZ = Math.cos(elapsed * 2.1 + p.swirlPhase) * 0.025;

      // Fade scale smoothly at top & bottom boundaries
      const edgeFade = Math.sin(p.phase * Math.PI);
      const sx = 0.65 + edgeFade * 0.45;
      const sy = 0.45 + edgeFade * 0.95;

      _dummy.position.set(p.x + swirlX, y, p.z + swirlZ);
      _dummy.rotation.set(0, 0, swirlX * 4.5);
      _dummy.scale.set(sx, sy, sx);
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
 * Builds one complete Advantest M6242P Front Vertical Elevator Stocker Bay (ST1..ST8)
 * with recessed housing, twin chrome guide rails, ball-screw elevator, 20-26 ribbed
 * black ESD JEDEC trays (InstancedMesh), front door with clear vertical viewing slit,
 * brushed stainless handle, dynamic CanvasTexture header plate (`applyRole`), and
 * horizontal status LED strip.
 *
 * Bay envelope: width 0.42m, Y: 0.14..1.03, Z: +0.57..+0.975 (front face at Z = +0.965).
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
  } = config;

  const bayGroup = new THREE.Group();
  bayGroup.name = `StockerBay_${code}_${role}`;

  const ownedMaterials = [];
  const textureCache = new Map();

  const bayW = 0.415;
  const bayD = 0.39;
  const backZ = 0.57;
  const frontZ = backZ + bayD; // 0.96
  const midZ = (backZ + frontZ) * 0.5; // 0.765

  // 1. Dark recessed bay housing (back, floor, left/right side partitions, upper shelf)
  const floorPlate = helpers.makeBox(bayW, 0.026, bayD, sharedMaterials.structuralCharcoal);
  floorPlate.position.set(centerX, 0.153, midZ);
  bayGroup.add(floorPlate);

  const backWall = helpers.makeBox(bayW, 0.80, 0.024, sharedMaterials.darkMatte);
  backWall.position.set(centerX, 0.555, backZ + 0.012);
  bayGroup.add(backWall);

  for (const sx of [-1, 1]) {
    const sideWall = helpers.makeBox(0.018, 0.81, bayD - 0.02, sharedMaterials.structuralCharcoal);
    sideWall.position.set(centerX + sx * (bayW * 0.5 - 0.009), 0.56, midZ);
    bayGroup.add(sideWall);
  }

  // Top transfer slot collar (`C-Tray Adjust` upper guide rails at Y = 0.945)
  for (const sx of [-1, 1]) {
    const topGuide = helpers.makeBox(0.022, 0.024, bayD - 0.04, sharedMaterials.machinedStainless);
    topGuide.position.set(centerX + sx * 0.165, 0.945, midZ);
    bayGroup.add(topGuide);
  }

  // 2. Twin Vertical Polished Chrome Guide Rails + Rear Ball-Screw + Bottom Servo Motor
  for (const sx of [-1, 1]) {
    const guideRod = helpers.makeCyl(0.0085, 0.0085, 0.76, 10, sharedMaterials.polishedChrome);
    guideRod.position.set(centerX + sx * 0.172, 0.55, midZ + 0.03);
    bayGroup.add(guideRod);

    const railChannel = helpers.makeBox(0.014, 0.75, 0.026, sharedMaterials.brushedAluminum);
    railChannel.position.set(centerX + sx * 0.184, 0.55, midZ - 0.04);
    bayGroup.add(railChannel);
  }
  const ballScrew = helpers.makeCyl(0.010, 0.010, 0.75, 10, sharedMaterials.machinedStainless);
  ballScrew.position.set(centerX, 0.55, backZ + 0.045);
  bayGroup.add(ballScrew);

  const driveMotor = helpers.makeCyl(0.024, 0.024, 0.06, 12, sharedMaterials.darkMatte);
  driveMotor.position.set(centerX, 0.19, backZ + 0.045);
  bayGroup.add(driveMotor);

  // 3. Moving Elevator Carriage + 20..26 Ribbed Black ESD JEDEC Trays (InstancedMesh!)
  const elevGroup = new THREE.Group();
  elevGroup.position.set(centerX, baseElevY, midZ + 0.015);
  bayGroup.add(elevGroup);

  // Machined aluminum lift platform + side guide blocks
  const liftPlat = helpers.makeRoundedBox(0.34, 0.018, 0.27, 0.004, 2, sharedMaterials.brushedAluminum);
  elevGroup.add(liftPlat);

  const frontLipAccent = helpers.makeBox(0.32, 0.012, 0.010, sharedMaterials.anodizedBlue);
  frontLipAccent.position.set(0, 0, 0.138);
  elevGroup.add(frontLipAccent);

  for (const sx of [-1, 1]) {
    const guideBlock = helpers.makeBox(0.022, 0.042, 0.045, sharedMaterials.advantestTrimCharcoal);
    guideBlock.position.set(sx * 0.172, 0.012, 0.015);
    elevGroup.add(guideBlock);
  }

  // Stacked JEDEC trays: 1 InstancedMesh for main black ESD bodies + 1 for silver/slate front ribs
  // + 1 for Pin-1 yellow corner markers so every single tray layer reads sharply from afar!
  const trayW = 0.312;
  const trayD = 0.235;
  const trayH = 0.0115;
  const trayPitch = 0.0155; // ~15.5mm visual pitch -> 24 trays = ~0.37m tall crisp ribbed stack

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
      for (const tex of textureCache.values()) tex.dispose();
      textureCache.clear();
      for (const m of ownedMaterials) m.dispose();
    },
  };

  return bayApi;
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
