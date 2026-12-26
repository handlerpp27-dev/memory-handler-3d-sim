import * as THREE from 'three';

/**
 * Builds the 4 Front Ambient Loading & Unloading Subsystems of SEMES STH-5800:
 *  1. `input-loader`    — 3-Bay Front Modular Vertical Elevator Stocker (`STK1`–`STK3`)
 *                         X: -1.68..-0.24, Y: 0.12..0.98, Z: +0.62..+0.94
 *  2. `input-picker`    — High-Speed Linear-Motor XY Input Pick & Place Gantry (Cyan Loading)
 *                         X: -1.66..-0.22, Y: 1.28..1.86, Z: +0.14..+0.84
 *  3. `output-picker`   — High-Speed Linear Sorting Picker Gantry (3BIN+ across STK4–STK7)
 *                         X: -0.14..+1.66, Y: 1.28..1.86, Z: +0.14..+0.84
 *  4. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`)
 *                         X: -0.24..+1.68, Y: 0.12..0.98, Z: +0.62..+0.94
 *
 * All 7 front bays (`STK1`–`STK7`) are identical modular SEMES belt-driven vertical elevator units
 * (`KR102568868B1` / `US20230010924A1`) whose role (`load` | `empty` | `pass` | `retest` | `fail`),
 * header plate, LED color, JEDEC rib tint, elevator direction (▲ rise-feed / ⇅ buffer / ▼ descend-stack),
 * and overhead picker targeting dynamically update in real time from `simState.stockerConfig.sth5800`.
 */

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

const DEFAULT_STH_ROLES = Object.freeze(['load', 'load', 'empty', 'pass', 'pass', 'retest', 'fail']);

const STH_BAY_X = Object.freeze([-1.44, -0.96, -0.48, 0.0, 0.48, 0.96, 1.44]);

const ROLE_META = Object.freeze({
  load:   { badge: '▲ LD',    hexStr: '#38BDF8', color: 0x38bdf8, ribHex: 0x38bdf8, trays: 23, baseY: 0.34 },
  empty:  { badge: '⇅ EMPTY', hexStr: '#E2E8F0', color: 0xe2e8f0, ribHex: 0x94a3b8, trays: 15, baseY: 0.46 },
  pass:   { badge: '▼ BIN1',  hexStr: '#22C55E', color: 0x22c55e, ribHex: 0x4ade80, trays: 22, baseY: 0.38 },
  retest: { badge: '▼ BIN2',  hexStr: '#F59E0B', color: 0xf59e0b, ribHex: 0xfbbf24, trays: 18, baseY: 0.44 },
  fail:   { badge: '▼ BIN3',  hexStr: '#EF4444', color: 0xef4444, ribHex: 0xf87171, trays: 14, baseY: 0.50 },
});

function normalizeRole(role) {
  return ROLE_META[role] ? role : 'empty';
}

function getSthStockerRoles(simState) {
  const cfg = simState?.stockerConfig?.sth5800;
  if (Array.isArray(cfg) && cfg.length >= 7) return cfg;
  return DEFAULT_STH_ROLES;
}

/**
 * Computes active right-side sorting targets (X >= -0.10 -> STK4..STK7) from current roles.
 * Shared by `output-picker` and `output-unloader` so picker drops & bay LED/elevator pulses stay locked in sync.
 */
function getOutputSortTargets(roles) {
  // Prefer prominent right-side sweep order: STK5 (idx 4), STK6 (idx 5), STK7 (idx 6), STK4 (idx 3)
  const rightOrder = [4, 5, 6, 3];
  const targets = [];
  for (const gIdx of rightOrder) {
    const role = normalizeRole(roles[gIdx]);
    if (role === 'pass' || role === 'retest' || role === 'fail') {
      targets.push({
        globalIdx: gIdx,
        localIdx: gIdx - 3, // 0..3 inside output-unloader
        x: STH_BAY_X[gIdx],
        role,
        color: ROLE_META[role].color,
      });
    }
  }
  return targets;
}

/**
 * Computes active left-side input load bays (X <= -0.30 -> STK1..STK3) from current roles.
 */
function getInputLoadTargets(roles) {
  const targets = [];
  for (let gIdx = 0; gIdx < 3; gIdx++) {
    if (normalizeRole(roles[gIdx]) === 'load') {
      targets.push({ globalIdx: gIdx, x: STH_BAY_X[gIdx] });
    }
  }
  return targets;
}

/**
 * Generates a crisp high-contrast CanvasTexture header plate for a STH-5800 Stocker Bay
 * showing STK index + direction glyph + role badge (e.g., "STK1  ▲ LD", "STK4  ▼ BIN1").
 */
function createStockerHeaderTexture(stkCode, roleKey) {
  const meta = ROLE_META[normalizeRole(roleKey)];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // SEMES dark slate header badge with left cobalt-blue bar & right role badge
  ctx.fillStyle = '#152030';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#0B4DA2';
  ctx.fillRect(0, 0, 12, 64);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 62);

  // STK index code
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(stkCode, 20, 34);

  // Colored role + elevator direction pill
  ctx.fillStyle = meta.hexStr;
  ctx.beginPath();
  ctx.roundRect(114, 12, 132, 40, 6);
  ctx.fill();

  ctx.fillStyle = '#06101c';
  ctx.font = '800 19px "Consolas", "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(meta.badge, 180, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Lazily caches and returns a role-specific header CanvasTexture for a bay,
 * registering every created texture in `disposables.textures` for clean `dispose()`.
 */
function getCachedHeaderTexture(cache, stkCode, roleKey, disposables) {
  const key = `${stkCode}:${roleKey}`;
  let tex = cache.get(key);
  if (!tex) {
    tex = createStockerHeaderTexture(stkCode, roleKey);
    disposables.textures.push(tex);
    cache.set(key, tex);
  }
  return tex;
}

/**
 * Computes smooth role-dependent elevator offset and visible JEDEC tray stack count:
 *  - 'load':   ▲ rises upward to feed top JEDEC trays into the transfer slot
 *  - 'empty':  ⇅ gentle central buffer cycle
 *  - 'pass' / 'retest' / 'fail': ▼ descends downward while stacking unloaded trays
 */
function computeElevatorMotion(roleKey, phase, bayPhaseOffset, dropPulse) {
  const meta = ROLE_META[roleKey] || ROLE_META.empty;
  if (roleKey === 'load') {
    // Rising ramp (▲ upward feed) with smooth wrap return
    const u = (phase + bayPhaseOffset) % 1.0;
    const ramp = u < 0.88 ? u / 0.88 : 1.0 - (u - 0.88) / 0.12;
    return {
      platY: meta.baseY + ramp * 0.085,
      visibleCount: Math.max(12, meta.trays - Math.round(ramp * 4)),
    };
  }
  if (roleKey === 'empty') {
    // Gentle oscillating buffer (⇅)
    const osc = Math.sin((phase + bayPhaseOffset) * Math.PI * 2);
    return {
      platY: meta.baseY + osc * 0.036,
      visibleCount: meta.trays + Math.round(osc * 2),
    };
  }
  // Unload BIN ('pass' | 'retest' | 'fail'): descending ramp (▼ downward accumulation) + active drop micro-step
  const u = (phase + bayPhaseOffset) % 1.0;
  const desc = u < 0.88 ? u / 0.88 : 1.0 - (u - 0.88) / 0.12;
  return {
    platY: meta.baseY + 0.045 - desc * 0.085 - dropPulse * 0.018,
    visibleCount: Math.min(25, meta.trays + Math.round(desc * 3)),
  };
}

/**
 * Shared builder for a realistic modular SEMES STH-5800 Vertical Elevator Stocker Bay
 * (width 0.48m, height 0.86m, depth 0.31m at Z: +0.625..+0.935).
 */
function buildStockerBayFrame(code, x, initialRole, headerTexCache, sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const meta = ROLE_META[normalizeRole(initialRole)];
  const bay = new THREE.Group();
  bay.name = `stocker-bay-${code}`;
  const bx = x;
  const cz = 0.78;
  const bayW = 0.48;

  // Dark recessed bay housing (back wall, bottom deck, side dividers with SEMES cleanroom white + cobalt-blue accent)
  const backWall = helpers.makeBox(bayW - 0.01, 0.84, 0.016, sharedMaterials.darkMatte);
  backWall.position.set(bx, 0.54, 0.632);
  bay.add(backWall);

  const floorDeck = helpers.makeBox(bayW - 0.01, 0.022, 0.30, sharedMaterials.structuralCharcoal);
  floorDeck.position.set(bx, 0.135, cz);
  bay.add(floorDeck);

  // Left & Right Cleanroom White bay divider walls + SEMES Cobalt Blue front vertical accent strips
  for (const side of [-1, 1]) {
    const sx = bx + side * (bayW * 0.5 - 0.014);
    const divider = helpers.makeBox(0.026, 0.84, 0.30, sharedMaterials.semesSilver);
    divider.position.set(sx, 0.54, cz);
    bay.add(divider);

    const blueAccent = helpers.makeBox(0.012, 0.76, 0.016, sharedMaterials.semesBlue);
    blueAccent.position.set(sx, 0.52, 0.934);
    bay.add(blueAccent);
  }

  // Top auto-shuttle transfer slot bezel
  const topHeaderBack = helpers.makeBox(bayW - 0.01, 0.024, 0.12, sharedMaterials.semesWhite);
  topHeaderBack.position.set(bx, 0.96, 0.68);
  bay.add(topHeaderBack);

  const topHeaderFront = helpers.makeRoundedBox(bayW - 0.008, 0.115, 0.036, 0.006, 2, sharedMaterials.semesWhite);
  topHeaderFront.position.set(bx, 0.915, 0.922);
  bay.add(topHeaderFront);

  // Dynamic CanvasTexture Bay Header Plate ("STK1 ▲ LD" .. "STK7 ▼ BIN3")
  const hdrTex = getCachedHeaderTexture(headerTexCache, code, initialRole, disposables);
  const hdrMat = new THREE.MeshStandardMaterial({ map: hdrTex, roughness: 0.30, metalness: 0.14 });
  disposables.materials.push(hdrMat);
  const hdrPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.072), hdrMat);
  hdrPlate.name = `stocker-header-${code}`;
  hdrPlate.position.set(bx, 0.924, 0.942);
  bay.add(hdrPlate);

  // Horizontal Color-Coded Bay Status LED Strip right beneath header
  const ledMat = helpers.createLedMaterial(meta.color, 1.15);
  disposables.materials.push(ledMat);
  const ledBar = helpers.makeBox(0.40, 0.016, 0.014, ledMat, `stocker-led-${code}`);
  ledBar.position.set(bx, 0.868, 0.940);
  bay.add(ledBar);

  // --- Internal SEMES Belt-Driven Vertical Elevator Rails & Guide Blocks (US20230010924A1) ---
  for (const side of [-1, 1]) {
    const rx = bx + side * 0.19;
    const rail = helpers.makeBox(0.014, 0.72, 0.018, sharedMaterials.polishedChrome);
    rail.position.set(rx, 0.51, 0.72);
    bay.add(rail);

    const belt = helpers.makeBox(0.010, 0.70, 0.022, sharedMaterials.cableBlack);
    belt.position.set(rx, 0.51, 0.68);
    bay.add(belt);

    for (const py of [0.18, 0.83]) {
      const pulley = helpers.makeCyl(0.016, 0.016, 0.024, 12, sharedMaterials.anodizedBlue);
      pulley.rotation.z = Math.PI / 2;
      pulley.position.set(rx, py, 0.68);
      bay.add(pulley);
    }
  }

  // Bottom belt drive servo motor
  const motor = helpers.makeCyl(0.026, 0.026, 0.08, 12, sharedMaterials.anodizedBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(bx, 0.17, 0.67);
  bay.add(motor);

  // Moving Vertical Elevator Carriage + Anodized-Blue Tray Guide Blocks
  const elevGroup = new THREE.Group();
  elevGroup.name = `stocker-elevator-${code}`;
  elevGroup.position.set(bx, meta.baseY, 0.78);

  const platform = helpers.makeBox(0.37, 0.018, 0.21, sharedMaterials.machinedStainless);
  elevGroup.add(platform);

  for (const side of [-1, 1]) {
    const guideBlock = helpers.makeRoundedBox(0.026, 0.065, 0.055, 0.005, 2, sharedMaterials.anodizedBlue);
    guideBlock.position.set(side * 0.185, 0.02, -0.055);
    elevGroup.add(guideBlock);
  }
  bay.add(elevGroup);

  // --- Front Vertical Access Door with Wide Transparent Viewing Window & Recessed Handle ---
  const doorFrameColor = sharedMaterials.semesWhite;
  const winW = 0.34;
  const winH = 0.64;
  const doorY = 0.49;
  const doorZ = 0.930;

  const dTop = helpers.makeBox(0.42, 0.026, 0.018, doorFrameColor);
  dTop.position.set(bx, doorY + winH * 0.5 + 0.013, doorZ);
  bay.add(dTop);

  const dBot = helpers.makeBox(0.42, 0.036, 0.018, doorFrameColor);
  dBot.position.set(bx, doorY - winH * 0.5 - 0.018, doorZ);
  bay.add(dBot);

  for (const side of [-1, 1]) {
    const stile = helpers.makeBox(0.036, winH, 0.018, doorFrameColor);
    stile.position.set(bx + side * (winW * 0.5 + 0.018), doorY, doorZ);
    bay.add(stile);
  }

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    metalness: 0.04,
    roughness: 0.06,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    reflectivity: 0.65,
  });
  disposables.materials.push(glassMat);
  const windowPane = new THREE.Mesh(new THREE.BoxGeometry(winW, winH, 0.008), glassMat);
  windowPane.position.set(bx, doorY, doorZ);
  bay.add(windowPane);

  const handle = helpers.makeRoundedBox(0.014, 0.13, 0.018, 0.004, 2, sharedMaterials.brushedAluminum);
  handle.position.set(bx + winW * 0.5 + 0.018, doorY + 0.02, doorZ + 0.014);
  bay.add(handle);

  return {
    code,
    x,
    bay,
    elevGroup,
    hdrPlate,
    ledBar,
    currentRole: initialRole,
    color: meta.color,
    ribHex: meta.ribHex,
  };
}

/**
 * Syncs a bay's header texture, LED color, and JEDEC rib color when its role changes (dirty-checked).
 */
function syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables) {
  if (bay.currentRole === roleKey) return;
  bay.currentRole = roleKey;
  const meta = ROLE_META[roleKey] || ROLE_META.empty;
  bay.color = meta.color;
  bay.ribHex = meta.ribHex;

  const tex = getCachedHeaderTexture(headerTexCache, bay.code, roleKey, disposables);
  if (bay.hdrPlate.material) {
    bay.hdrPlate.material.map = tex;
    bay.hdrPlate.material.needsUpdate = true;
  }
  if (bay.ledBar.material) {
    bay.ledBar.material.color.setHex(meta.color);
    if (bay.ledBar.material.emissive) {
      bay.ledBar.material.emissive.setHex(meta.color);
    }
  }
}

/**
 * Builds an InstancedMesh pool of ribbed black ESD JEDEC Customer Trays + front rib accents.
 */
function createTrayStackInstancedPool(totalSlots, disposables) {
  const bodyGeo = new THREE.BoxGeometry(0.332, 0.0105, 0.175);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1b2029,
    metalness: 0.16,
    roughness: 0.52,
  });
  disposables.materials.push(bodyMat);
  const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, totalSlots);
  bodyInst.castShadow = false;
  bodyInst.receiveShadow = true;

  const ribGeo = new THREE.BoxGeometry(0.318, 0.0042, 0.010);
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.28,
    roughness: 0.38,
  });
  disposables.materials.push(ribMat);
  const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, totalSlots);
  ribInst.castShadow = false;
  ribInst.receiveShadow = false;

  return { bodyInst, ribInst };
}

/**
 * 01. `input-loader` — 3-Bay Front Modular Vertical Elevator Stocker (`STK1`–`STK3`)
 * Bounds: X: -1.68..-0.24, Y: 0.12..0.98, Z: +0.62..+0.94
 */
export function buildInputLoaderModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-input-loader';

  const MAX_TRAYS_PER_BAY = 25;
  const headerTexCache = new Map();
  const bays = [];

  for (let i = 0; i < 3; i++) {
    const code = `STK${i + 1}`;
    const initialRole = DEFAULT_STH_ROLES[i];
    const built = buildStockerBayFrame(code, STH_BAY_X[i], initialRole, headerTexCache, sharedMaterials, disposables);
    group.add(built.bay);
    bays.push({ ...built, globalIdx: i, phaseOffset: i * 0.28 });
  }

  // InstancedMesh pool for up to 75 JEDEC trays across STK1–STK3 (2 draw calls total!)
  const { bodyInst, ribInst } = createTrayStackInstancedPool(bays.length * MAX_TRAYS_PER_BAY, disposables);
  bodyInst.name = 'input-stocker-jedec-trays';
  ribInst.name = 'input-stocker-jedec-ribs';
  group.add(bodyInst, ribInst);

  // Horizontal auto-shuttle empty-tray transfer bar bridging STK1..STK3 at top slot (Y = 0.88)
  const shuttleBar = helpers.makeBox(1.36, 0.016, 0.024, sharedMaterials.machinedStainless);
  shuttleBar.position.set(-0.96, 0.875, 0.65);
  group.add(shuttleBar);

  const shuttleTray = helpers.makeBox(0.32, 0.012, 0.16, sharedMaterials.esdTray, 'loader-empty-shuttle-tray');
  shuttleTray.position.set(-0.96, 0.86, 0.78);
  group.add(shuttleTray);

  const TRAY_PITCH = 0.0175;
  const _ribColor = new THREE.Color();

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const roles = getSthStockerRoles(simState);

    const loadTargets = getInputLoadTargets(roles);
    const activeLoadGlobalIdx =
      loadTargets.length > 0
        ? loadTargets[Math.floor((phase * loadTargets.length) % loadTargets.length)].globalIdx
        : -1;

    // Find an empty bay within STK1–STK3 for empty-tray transfer shuttle visualization
    let emptyTargetX = -0.48;
    for (let i = 0; i < 3; i++) {
      if (normalizeRole(roles[i]) === 'empty') {
        emptyTargetX = STH_BAY_X[i];
        break;
      }
    }

    let instIdx = 0;

    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      const roleKey = normalizeRole(roles[bay.globalIdx]);
      syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables);

      const { platY, visibleCount } = computeElevatorMotion(roleKey, phase, bay.phaseOffset, 0);
      bay.elevGroup.position.y = platY;

      // Subtle slate blend for load/empty vs brighter BIN-tinted rib highlight
      if (roleKey === 'load' || roleKey === 'empty') {
        _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), 0.55);
      } else {
        _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), 0.42);
      }

      for (let t = 0; t < MAX_TRAYS_PER_BAY; t++) {
        if (t < visibleCount) {
          const ty = platY + 0.016 + t * TRAY_PITCH;
          if (ty < 0.845) {
            _dummy.position.set(bay.x, ty, 0.78);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            bodyInst.setMatrixAt(instIdx, _dummy.matrix);

            _dummy.position.set(bay.x, ty, 0.869);
            _dummy.updateMatrix();
            ribInst.setMatrixAt(instIdx, _dummy.matrix);
            ribInst.setColorAt(instIdx, _ribColor);
          } else {
            _dummy.position.set(0, -10, 0);
            _dummy.scale.set(0.0001, 0.0001, 0.0001);
            _dummy.updateMatrix();
            bodyInst.setMatrixAt(instIdx, _dummy.matrix);
            ribInst.setMatrixAt(instIdx, _dummy.matrix);
          }
        } else {
          _dummy.position.set(0, -10, 0);
          _dummy.scale.set(0.0001, 0.0001, 0.0001);
          _dummy.updateMatrix();
          bodyInst.setMatrixAt(instIdx, _dummy.matrix);
          ribInst.setMatrixAt(instIdx, _dummy.matrix);
        }
        instIdx++;
      }

      // Pulse status LED bar dynamically based on current role & activity
      const m = bay.ledBar.material;
      if (m && m.emissive) {
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 1.45;
        } else {
          m.emissive.setHex(bay.color);
          const isLoadActive = (stage === 0 || stage === 1) && (bay.globalIdx === activeLoadGlobalIdx || roleKey === 'empty');
          const isBinActive = stage === 7 && (roleKey === 'pass' || roleKey === 'retest' || roleKey === 'fail');
          m.emissiveIntensity = isLoadActive || isBinActive ? 1.9 : 0.78;
        }
      }
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    ribInst.instanceMatrix.needsUpdate = true;
    if (ribInst.instanceColor) ribInst.instanceColor.needsUpdate = true;

    // Empty tray transfer shuttle sweeps from active Load bay to Empty bay during Stage 0
    const srcShuttleX = activeLoadGlobalIdx >= 0 ? STH_BAY_X[activeLoadGlobalIdx] : -1.44;
    const shuttleT = stage === 0 && srcShuttleX !== emptyTargetX ? Math.sin(((phase * 9) % 1) * Math.PI) : 0;
    shuttleTray.position.x = THREE.MathUtils.lerp(srcShuttleX, emptyTargetX, shuttleT);
    shuttleTray.visible = shuttleT > 0.08 && shuttleT < 0.94;
  }

  return { group, update };
}

/**
 * 02. `input-picker` — High-Speed Linear-Motor XY Input Pick & Place Gantry (Cyan Loading Side)
 * Bounds: X: -1.66..-0.22, Y: 1.28..1.86, Z: +0.14..+0.84
 */
export function buildInputPickerModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-input-picker';

  // End mounting stanchions (X = -1.64 and X = -0.22; clears output-picker left stanchion at X = -0.14)
  for (const sx of [-1.64, -0.22]) {
    for (const sz of [0.22, 0.80]) {
      const bracket = helpers.makeRoundedBox(0.04, 0.22, 0.05, 0.008, 2, sharedMaterials.structuralCharcoal);
      bracket.position.set(sx, 1.73, sz);
      group.add(bracket);
    }
  }

  // Dual X-Axis Linear-Motor Beams (SEMES Anodized Blue + Chrome Precision Guide Rails)
  for (const bz of [0.24, 0.78]) {
    const beam = helpers.makeRoundedBox(1.44, 0.075, 0.055, 0.01, 2, sharedMaterials.anodizedBlue, `input-gantry-beam-${bz}`);
    beam.position.set(-0.93, 1.76, bz);
    group.add(beam);

    const rail = helpers.makeBox(1.40, 0.018, 0.018, sharedMaterials.polishedChrome);
    rail.position.set(-0.93, 1.715, bz);
    group.add(rail);
  }

  // Upper cable drag-chain tray along rear beam
  const dragTray = helpers.makeBox(1.38, 0.024, 0.04, sharedMaterials.darkMatte);
  dragTray.position.set(-0.93, 1.825, 0.20);
  group.add(dragTray);

  const dragChain = helpers.makeBox(0.65, 0.028, 0.032, sharedMaterials.cableBlack, 'input-drag-chain');
  dragChain.position.set(-1.20, 1.842, 0.20);
  group.add(dragChain);

  // Moving X-Axis Cross-Bridge Carriage
  const xCarriage = new THREE.Group();
  xCarriage.name = 'input-picker-x-carriage';
  xCarriage.position.set(-1.44, 1.68, 0.51);

  const bridgeBar = helpers.makeRoundedBox(0.11, 0.065, 0.62, 0.01, 2, sharedMaterials.brushedAluminum);
  xCarriage.add(bridgeBar);

  const yLinearRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yLinearRail.position.set(0.055, -0.01, 0);
  xCarriage.add(yLinearRail);

  const xServo = helpers.makeRoundedBox(0.085, 0.085, 0.11, 0.012, 2, sharedMaterials.semesBlue);
  xServo.position.set(0, 0.06, -0.27);
  xCarriage.add(xServo);

  // Moving Y-Carriage & Z-Axis Multi-Nozzle Vacuum Picker Head
  const yzHead = new THREE.Group();
  yzHead.name = 'input-picker-yz-head';
  yzHead.position.set(0, -0.06, 0);

  const zBody = helpers.makeRoundedBox(0.15, 0.16, 0.18, 0.012, 2, sharedMaterials.structuralCharcoal);
  yzHead.add(zBody);

  const zServo = helpers.makeCyl(0.026, 0.026, 0.09, 14, sharedMaterials.anodizedBlue);
  zServo.position.set(0, 0.11, 0);
  yzHead.add(zServo);

  const vacLedMat = helpers.createLedMaterial(0x38bdf8, 1.1);
  disposables.materials.push(vacLedMat);
  const vacLed = helpers.makeBox(0.09, 0.014, 0.012, vacLedMat, 'input-picker-vac-led');
  vacLed.position.set(0, 0.02, 0.092);
  yzHead.add(vacLed);

  // Z-Plunger + 8-Nozzle Variable-Pitch Vacuum Manifold
  const zPlunger = new THREE.Group();
  zPlunger.name = 'input-picker-z-plunger';
  zPlunger.position.set(0, -0.08, 0);

  for (const gx of [-0.045, 0.045]) {
    const rod = helpers.makeCyl(0.008, 0.008, 0.40, 10, sharedMaterials.polishedChrome);
    rod.position.set(gx, 0.15, 0);
    zPlunger.add(rod);
  }

  const manifold = helpers.makeRoundedBox(0.16, 0.036, 0.16, 0.006, 2, sharedMaterials.pneumaticBlue);
  manifold.position.set(0, -0.05, 0);
  zPlunger.add(manifold);

  const heldChipsGroup = new THREE.Group();
  heldChipsGroup.name = 'input-picker-held-chips';
  const chipMat = new THREE.MeshStandardMaterial({
    color: 0x2a394c,
    emissive: new THREE.Color(0x00e5ff),
    emissiveIntensity: 0.28,
    roughness: 0.34,
    metalness: 0.25,
  });
  disposables.materials.push(chipMat);

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const nx = (c - 1.5) * 0.042;
      const nz = (r - 0.5) * 0.052;
      const nozzle = helpers.makeCyl(0.0045, 0.003, 0.062, 10, sharedMaterials.machinedStainless);
      nozzle.position.set(nx, -0.095, nz);
      zPlunger.add(nozzle);

      const suctionCup = helpers.makeCyl(0.0055, 0.007, 0.008, 10, sharedMaterials.darkMatte);
      suctionCup.position.set(nx, -0.126, nz);
      zPlunger.add(suctionCup);

      const chip = helpers.makeBox(0.022, 0.006, 0.026, chipMat);
      chip.position.set(nx, -0.133, nz);
      heldChipsGroup.add(chip);
    }
  }
  zPlunger.add(heldChipsGroup);
  yzHead.add(zPlunger);
  xCarriage.add(yzHead);
  group.add(xCarriage);

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    if (emo || autoTeaching) {
      zPlunger.position.y = THREE.MathUtils.lerp(zPlunger.position.y, -0.08, Math.min(1, dt * 8));
      heldChipsGroup.visible = false;
      if (vacLed.material?.emissive) {
        vacLed.material.emissive.setHex(emo ? 0xef4444 : 0xf59e0b);
        vacLed.material.emissiveIntensity = emo ? 1.5 : 0.7;
      }
      return;
    }

    // Dynamically pick from whichever STK1..STK3 bays (X <= -0.30) are assigned 'load'
    const loadTargets = getInputLoadTargets(roles);
    if (loadTargets.length === 0) {
      // Graceful standby over STK1 if user assigned zero load bays on left side
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, -1.44, Math.min(1, dt * 6));
      zPlunger.position.y = THREE.MathUtils.lerp(zPlunger.position.y, -0.08, Math.min(1, dt * 8));
      heldChipsGroup.visible = false;
      if (vacLed.material?.emissive) {
        vacLed.material.color.setHex(0x38bdf8);
        vacLed.material.emissive.setHex(0x38bdf8);
        vacLed.material.emissiveIntensity = 0.45;
      }
      return;
    }

    const tripFloat = (phase * 3.0) % loadTargets.length;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;

    const srcX = loadTargets[tripIdx % loadTargets.length].x;
    const srcZOff = 0.24;  // Z = 0.51 + 0.24 = +0.75 (over front load stocker slot, Y≈0.86)
    const dstX = -0.52;
    const dstZOff = -0.09; // Z = 0.51 - 0.09 = +0.42 (over elevated Loading Test Tray, Y≈1.16)

    let xPos = srcX;
    let zOff = srcZOff;
    let dropStroke = 0;
    let carrying = false;

    if (sub < 0.22) {
      const u = sub / 0.22;
      dropStroke = Math.sin(u * Math.PI) * 0.44;
      carrying = u > 0.5;
    } else if (sub < 0.50) {
      const u = (sub - 0.22) / 0.28;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(srcX, dstX, smooth);
      zOff = THREE.MathUtils.lerp(srcZOff, dstZOff, smooth);
      carrying = true;
    } else if (sub < 0.72) {
      const u = (sub - 0.50) / 0.22;
      xPos = dstX;
      zOff = dstZOff;
      dropStroke = Math.sin(u * Math.PI) * 0.24;
      carrying = u < 0.5;
    } else {
      const u = (sub - 0.72) / 0.28;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(dstX, srcX, smooth);
      zOff = THREE.MathUtils.lerp(dstZOff, srcZOff, smooth);
      carrying = false;
    }

    xCarriage.position.x = xPos;
    yzHead.position.z = zOff;
    zPlunger.position.y = -0.08 - dropStroke;
    heldChipsGroup.visible = carrying;

    const span = Math.max(0.18, xPos + 1.62);
    dragChain.scale.x = span / 0.65;
    dragChain.position.x = -1.62 + span * 0.5;

    if (vacLed.material?.emissive) {
      vacLed.material.color.setHex(carrying ? 0x00e5ff : 0x38bdf8);
      vacLed.material.emissive.setHex(carrying ? 0x00e5ff : 0x38bdf8);
      vacLed.material.emissiveIntensity = carrying ? 1.7 : 0.85;
    }
  }

  return { group, update };
}

/**
 * 10. `output-picker` — High-Speed Linear Sorting Picker Gantry (3BIN+ dynamically targeting STK4–STK7)
 * Bounds: X: -0.14..+1.66, Y: 1.28..1.86, Z: +0.14..+0.84
 */
export function buildOutputPickerModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-output-picker';

  // End stanchions (X = -0.14 and X = +1.66; clears input-picker at -0.22 and centers cleanly over all STK4–STK7!)
  for (const sx of [-0.14, 1.66]) {
    for (const sz of [0.22, 0.80]) {
      const bracket = helpers.makeRoundedBox(0.04, 0.22, 0.05, 0.008, 2, sharedMaterials.structuralCharcoal);
      bracket.position.set(sx, 1.73, sz);
      group.add(bracket);
    }
  }

  // Dual X-Axis Linear-Motor Beams (SEMES Anodized Blue + Chrome Rails, span 1.80m centered at +0.76)
  for (const bz of [0.24, 0.78]) {
    const beam = helpers.makeRoundedBox(1.80, 0.075, 0.055, 0.01, 2, sharedMaterials.anodizedBlue);
    beam.position.set(0.76, 1.76, bz);
    group.add(beam);

    const rail = helpers.makeBox(1.76, 0.018, 0.018, sharedMaterials.polishedChrome);
    rail.position.set(0.76, 1.715, bz);
    group.add(rail);
  }

  // Cable drag chain
  const dragTray = helpers.makeBox(1.74, 0.024, 0.04, sharedMaterials.darkMatte);
  dragTray.position.set(0.76, 1.825, 0.20);
  group.add(dragTray);

  const dragChain = helpers.makeBox(0.65, 0.028, 0.032, sharedMaterials.cableBlack, 'output-drag-chain');
  dragChain.position.set(1.20, 1.842, 0.20);
  group.add(dragChain);

  // Moving X-Bridge Carriage (starts over right-side Unloading Station at X = +0.86)
  const xCarriage = new THREE.Group();
  xCarriage.name = 'output-picker-x-carriage';
  xCarriage.position.set(0.86, 1.68, 0.51);

  const bridgeBar = helpers.makeRoundedBox(0.11, 0.065, 0.62, 0.01, 2, sharedMaterials.brushedAluminum);
  xCarriage.add(bridgeBar);

  const yRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yRail.position.set(-0.055, -0.01, 0);
  xCarriage.add(yRail);

  const xServo = helpers.makeRoundedBox(0.085, 0.085, 0.11, 0.012, 2, sharedMaterials.semesBlue);
  xServo.position.set(0, 0.06, -0.27);
  xCarriage.add(xServo);

  // Y/Z Sorting Head with prominent BIN RGB LED indicator bar
  const yzHead = new THREE.Group();
  yzHead.name = 'output-picker-yz-head';
  yzHead.position.set(0, -0.06, 0);

  const zBody = helpers.makeRoundedBox(0.15, 0.16, 0.18, 0.012, 2, sharedMaterials.structuralCharcoal);
  yzHead.add(zBody);

  const zServo = helpers.makeCyl(0.026, 0.026, 0.09, 14, sharedMaterials.anodizedBlue);
  zServo.position.set(0, 0.11, 0);
  yzHead.add(zServo);

  const binLedMat = helpers.createLedMaterial(0x22c55e, 1.5);
  disposables.materials.push(binLedMat);
  const binLed = helpers.makeBox(0.135, 0.026, 0.018, binLedMat, 'output-picker-bin-led');
  binLed.position.set(0, 0.02, 0.094);
  yzHead.add(binLed);

  // Z-Plunger & 8-Nozzle Sorting Manifold
  const zPlunger = new THREE.Group();
  zPlunger.name = 'output-picker-z-plunger';
  zPlunger.position.set(0, -0.08, 0);

  for (const gx of [-0.045, 0.045]) {
    const rod = helpers.makeCyl(0.008, 0.008, 0.40, 10, sharedMaterials.polishedChrome);
    rod.position.set(gx, 0.15, 0);
    zPlunger.add(rod);
  }

  const manifold = helpers.makeRoundedBox(0.16, 0.036, 0.16, 0.006, 2, sharedMaterials.anodizedBlue);
  manifold.position.set(0, -0.05, 0);
  zPlunger.add(manifold);

  const heldChipsGroup = new THREE.Group();
  const heldChipMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: new THREE.Color(0x22c55e),
    emissiveIntensity: 0.65,
    roughness: 0.30,
    metalness: 0.22,
  });
  disposables.materials.push(heldChipMat);

  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const nx = (c - 1.5) * 0.042;
      const nz = (r - 0.5) * 0.052;
      const nozzle = helpers.makeCyl(0.0045, 0.003, 0.062, 10, sharedMaterials.machinedStainless);
      nozzle.position.set(nx, -0.095, nz);
      zPlunger.add(nozzle);

      const chip = helpers.makeBox(0.024, 0.008, 0.028, heldChipMat);
      chip.position.set(nx, -0.132, nz);
      heldChipsGroup.add(chip);
    }
  }
  zPlunger.add(heldChipsGroup);
  yzHead.add(zPlunger);
  xCarriage.add(yzHead);
  group.add(xCarriage);

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    if (emo || autoTeaching) {
      zPlunger.position.y = THREE.MathUtils.lerp(zPlunger.position.y, -0.08, Math.min(1, dt * 8));
      heldChipsGroup.visible = false;
      if (binLed.material?.emissive) {
        binLed.material.emissive.setHex(emo ? 0xef4444 : 0xf59e0b);
        binLed.material.emissiveIntensity = 1.3;
      }
      return;
    }

    // Dynamically target all STK4..STK7 bays assigned 'pass' | 'retest' | 'fail'
    const sortTargets = getOutputSortTargets(roles);
    if (sortTargets.length === 0) {
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, 0.86, Math.min(1, dt * 6));
      zPlunger.position.y = THREE.MathUtils.lerp(zPlunger.position.y, -0.08, Math.min(1, dt * 8));
      heldChipsGroup.visible = false;
      if (binLed.material?.emissive) {
        binLed.material.color.setHex(0xe2e8f0);
        binLed.material.emissive.setHex(0xe2e8f0);
        binLed.material.emissiveIntensity = 0.45;
      }
      return;
    }

    const tripFloat = (phase * 4.0 + 0.35) % sortTargets.length;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;
    const target = sortTargets[tripIdx % sortTargets.length];

    const pickX = 0.86;
    const pickZOff = -0.09; // Z = +0.42 (Right-Side Unloading Test Tray in front of DESOAK exit, Y≈1.16)
    const dropZOff = 0.24;  // Z = +0.75 (over STK4–STK7 front stockers, Y≈0.86)

    let xPos = pickX;
    let zOff = pickZOff;
    let dropStroke = 0;
    let carrying = false;

    if (sub < 0.22) {
      const u = sub / 0.22;
      dropStroke = Math.sin(u * Math.PI) * 0.24;
      carrying = u > 0.5;
    } else if (sub < 0.52) {
      const u = (sub - 0.22) / 0.30;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(pickX, target.x, smooth);
      zOff = THREE.MathUtils.lerp(pickZOff, dropZOff, smooth);
      carrying = true;
    } else if (sub < 0.74) {
      const u = (sub - 0.52) / 0.22;
      xPos = target.x;
      zOff = dropZOff;
      dropStroke = Math.sin(u * Math.PI) * 0.44;
      carrying = u < 0.5;
    } else {
      const u = (sub - 0.74) / 0.26;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(target.x, pickX, smooth);
      zOff = THREE.MathUtils.lerp(dropZOff, pickZOff, smooth);
      carrying = false;
    }

    xCarriage.position.x = xPos;
    yzHead.position.z = zOff;
    zPlunger.position.y = -0.08 - dropStroke;
    heldChipsGroup.visible = carrying;

    const span = Math.max(0.18, 1.64 - xPos);
    dragChain.scale.x = span / 0.65;
    dragChain.position.x = 1.64 - span * 0.5;

    if (binLed.material?.emissive) {
      binLed.material.color.setHex(target.color);
      binLed.material.emissive.setHex(target.color);
      binLed.material.emissiveIntensity = carrying ? 2.0 : 0.9;
    }
    heldChipsGroup.children.forEach((chip) => {
      if (chip.material?.emissive) {
        chip.material.color.setHex(target.color).lerp(_tmpColor.setHex(0x1e293b), 0.45);
        chip.material.emissive.setHex(target.color);
        chip.material.emissiveIntensity = 0.68;
      }
    });
  }

  return { group, update };
}

/**
 * 11. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`)
 * Bounds: X: -0.24..+1.68, Y: 0.12..0.98, Z: +0.62..+0.94
 * Dynamically updates bay headers, LEDs, tray rib tints, and elevator direction (▲/⇅/▼)
 * from `simState.stockerConfig.sth5800[3..6]`.
 */
export function buildOutputUnloaderModule(sharedMaterials, disposables) {
  const group = new THREE.Group();
  group.name = 'sth5800-output-unloader';

  const MAX_TRAYS_PER_BAY = 25;
  const headerTexCache = new Map();
  const bays = [];

  for (let i = 0; i < 4; i++) {
    const gIdx = i + 3;
    const code = `STK${gIdx + 1}`;
    const initialRole = DEFAULT_STH_ROLES[gIdx];
    const built = buildStockerBayFrame(code, STH_BAY_X[gIdx], initialRole, headerTexCache, sharedMaterials, disposables);
    group.add(built.bay);
    bays.push({ ...built, globalIdx: gIdx, localIdx: i, phaseOffset: i * 0.22 });
  }

  // InstancedMesh pool for up to 100 JEDEC trays across STK4–STK7 (2 draw calls total!)
  const { bodyInst, ribInst } = createTrayStackInstancedPool(bays.length * MAX_TRAYS_PER_BAY, disposables);
  bodyInst.name = 'output-stocker-jedec-trays';
  ribInst.name = 'output-stocker-jedec-ribs';
  group.add(bodyInst, ribInst);

  const TRAY_PITCH = 0.0175;
  const _ribColor = new THREE.Color();

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const roles = getSthStockerRoles(simState);

    // Synchronize active drop bay & step pulse directly with `output-picker`'s dynamic sort targets
    const sortTargets = getOutputSortTargets(roles);
    let activeLocalIdx = -1;
    let isDropping = false;
    let dropPulse = 0;

    if (sortTargets.length > 0) {
      const tripFloat = (phase * 4.0 + 0.35) % sortTargets.length;
      const tripIdx = Math.floor(tripFloat);
      const sub = tripFloat - tripIdx;
      activeLocalIdx = sortTargets[tripIdx % sortTargets.length].localIdx;
      isDropping = sub >= 0.46 && sub <= 0.78;
      dropPulse = isDropping ? Math.sin(((sub - 0.46) / 0.32) * Math.PI) : 0;
    }

    let instIdx = 0;

    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      const roleKey = normalizeRole(roles[bay.globalIdx]);
      syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables);

      const activeDrop = b === activeLocalIdx ? dropPulse : 0;
      const { platY, visibleCount } = computeElevatorMotion(roleKey, phase, bay.phaseOffset, activeDrop);
      bay.elevGroup.position.y = platY;

      if (roleKey === 'load' || roleKey === 'empty') {
        _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), 0.55);
      } else {
        _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), 0.42);
      }

      for (let t = 0; t < MAX_TRAYS_PER_BAY; t++) {
        if (t < visibleCount) {
          const ty = platY + 0.016 + t * TRAY_PITCH;
          if (ty < 0.845) {
            _dummy.position.set(bay.x, ty, 0.78);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(1, 1, 1);
            _dummy.updateMatrix();
            bodyInst.setMatrixAt(instIdx, _dummy.matrix);

            _dummy.position.set(bay.x, ty, 0.869);
            _dummy.updateMatrix();
            ribInst.setMatrixAt(instIdx, _dummy.matrix);
            ribInst.setColorAt(instIdx, _ribColor);
          } else {
            _dummy.position.set(0, -10, 0);
            _dummy.scale.set(0.0001, 0.0001, 0.0001);
            _dummy.updateMatrix();
            bodyInst.setMatrixAt(instIdx, _dummy.matrix);
            ribInst.setMatrixAt(instIdx, _dummy.matrix);
          }
        } else {
          _dummy.position.set(0, -10, 0);
          _dummy.scale.set(0.0001, 0.0001, 0.0001);
          _dummy.updateMatrix();
          bodyInst.setMatrixAt(instIdx, _dummy.matrix);
          ribInst.setMatrixAt(instIdx, _dummy.matrix);
        }
        instIdx++;
      }

      const m = bay.ledBar.material;
      if (m && m.emissive) {
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 1.45;
        } else {
          m.emissive.setHex(bay.color);
          const isActiveTarget = b === activeLocalIdx;
          if (isActiveTarget && (isDropping || stage === 7)) {
            m.emissiveIntensity = stage === 7 ? 2.35 : 1.95;
          } else if (roleKey === 'load' && (stage === 0 || stage === 1)) {
            m.emissiveIntensity = 1.65;
          } else {
            m.emissiveIntensity = 0.80;
          }
        }
      }
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    ribInst.instanceMatrix.needsUpdate = true;
    if (ribInst.instanceColor) ribInst.instanceColor.needsUpdate = true;
  }

  return { group, update };
}
