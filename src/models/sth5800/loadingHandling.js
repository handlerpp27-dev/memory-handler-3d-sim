import * as THREE from 'three';
import {
  buildLinearMotorPortalBeams,
  buildArticulatedDragChain,
  buildMultiPicker32Head,
  buildEsdIonizerBar,
} from './robotComponents.js';

/**
 * Builds the 4 Front Ambient Loading & Unloading Subsystems of SEMES STH-5800:
 *  1. `input-loader`    — 3-Bay Front Modular Vertical Elevator Stocker (`STK1`–`STK3`)
 *                         X: -1.68..-0.24, Y: 0.12..0.98, Z: +0.62..+0.94
 *  2. `input-picker`    — Heavy Linear-Motor Portal + `4×8 = 32` Precision Z-Plunger Gang Head +
 *                         Twin 16-ch SMC Valve Banks + Head-Mounted Auto-Teach Vision + ESD Ionizer
 *                         X: -1.66..-0.20, Y: 1.18..1.88, Z: +0.16..+0.87
 *  3. `output-picker`   — Heavy Linear-Motor Portal + `4×8 = 32` Selective-Vacuum 3BIN+ Gang Sorting Head +
 *                         Twin 16-ch SMC Valve Banks + Head-Mounted Vision + ESD Ionizer
 *                         X: -0.12..+1.66, Y: 1.18..1.88, Z: +0.16..+0.87
 *  4. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`) +
 *                         Unloader Buffer Shuttle (`X=+0.22..+0.64`) + Empty C-Tray Transfer Arm (`KR101327454B1`)
 *
 * All 7 front bays (`STK1`–`STK7`) dynamically react in real time to `simState.stockerConfig.sth5800`.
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

function getOutputSortTargets(roles) {
  const rightOrder = [4, 5, 6, 3];
  const targets = [];
  for (const gIdx of rightOrder) {
    const role = normalizeRole(roles[gIdx]);
    if (role === 'pass' || role === 'retest' || role === 'fail') {
      targets.push({
        globalIdx: gIdx,
        localIdx: gIdx - 3,
        x: STH_BAY_X[gIdx],
        role,
        color: ROLE_META[role].color,
      });
    }
  }
  return targets;
}

function getInputLoadTargets(roles) {
  const targets = [];
  for (let gIdx = 0; gIdx < 3; gIdx++) {
    if (normalizeRole(roles[gIdx]) === 'load') {
      targets.push({ globalIdx: gIdx, x: STH_BAY_X[gIdx] });
    }
  }
  return targets;
}

function createStockerHeaderTexture(stkCode, roleKey) {
  const meta = ROLE_META[normalizeRole(roleKey)];
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#152030';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#0B4DA2';
  ctx.fillRect(0, 0, 12, 64);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 62);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 26px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(stkCode, 20, 34);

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

function computeElevatorMotion(roleKey, phase, bayPhaseOffset, dropPulse) {
  const meta = ROLE_META[roleKey] || ROLE_META.empty;
  if (roleKey === 'load') {
    const u = (phase + bayPhaseOffset) % 1.0;
    const ramp = u < 0.88 ? u / 0.88 : 1.0 - (u - 0.88) / 0.12;
    return {
      platY: meta.baseY + ramp * 0.085,
      visibleCount: Math.max(12, meta.trays - Math.round(ramp * 4)),
    };
  }
  if (roleKey === 'empty') {
    const osc = Math.sin((phase + bayPhaseOffset) * Math.PI * 2);
    return {
      platY: meta.baseY + osc * 0.036,
      visibleCount: meta.trays + Math.round(osc * 2),
    };
  }
  const u = (phase + bayPhaseOffset) % 1.0;
  const desc = u < 0.88 ? u / 0.88 : 1.0 - (u - 0.88) / 0.12;
  return {
    platY: meta.baseY + 0.045 - desc * 0.085 - dropPulse * 0.018,
    visibleCount: Math.min(25, meta.trays + Math.round(desc * 3)),
  };
}

function buildStockerBayFrame(code, x, initialRole, headerTexCache, sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const meta = ROLE_META[normalizeRole(initialRole)];
  const bay = new THREE.Group();
  bay.name = `stocker-bay-${code}`;
  const bx = x;
  const cz = 0.78;
  const bayW = 0.48;

  const backWall = helpers.makeBox(bayW - 0.01, 0.84, 0.016, sharedMaterials.darkMatte);
  backWall.position.set(bx, 0.54, 0.632);
  bay.add(backWall);

  const floorDeck = helpers.makeBox(bayW - 0.01, 0.022, 0.30, sharedMaterials.structuralCharcoal);
  floorDeck.position.set(bx, 0.135, cz);
  bay.add(floorDeck);

  for (const side of [-1, 1]) {
    const sx = bx + side * (bayW * 0.5 - 0.014);
    const divider = helpers.makeBox(0.026, 0.84, 0.30, sharedMaterials.semesSilver);
    divider.position.set(sx, 0.54, cz);
    bay.add(divider);

    const blueAccent = helpers.makeBox(0.012, 0.76, 0.016, sharedMaterials.semesBlue);
    blueAccent.position.set(sx, 0.52, 0.934);
    bay.add(blueAccent);
  }

  const topHeaderBack = helpers.makeBox(bayW - 0.01, 0.024, 0.12, sharedMaterials.semesWhite);
  topHeaderBack.position.set(bx, 0.96, 0.68);
  bay.add(topHeaderBack);

  const topHeaderFront = helpers.makeRoundedBox(bayW - 0.008, 0.115, 0.036, 0.006, 2, sharedMaterials.semesWhite);
  topHeaderFront.position.set(bx, 0.915, 0.922);
  bay.add(topHeaderFront);

  const hdrTex = getCachedHeaderTexture(headerTexCache, code, initialRole, disposables);
  const hdrMat = new THREE.MeshStandardMaterial({ map: hdrTex, roughness: 0.30, metalness: 0.14 });
  disposables.materials.push(hdrMat);
  const hdrPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.072), hdrMat);
  hdrPlate.name = `stocker-header-${code}`;
  hdrPlate.position.set(bx, 0.924, 0.942);
  bay.add(hdrPlate);

  const ledMat = helpers.createLedMaterial(meta.color, 1.15);
  disposables.materials.push(ledMat);
  const ledBar = helpers.makeBox(0.40, 0.016, 0.014, ledMat, `stocker-led-${code}`);
  ledBar.position.set(bx, 0.868, 0.940);
  bay.add(ledBar);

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

  const motor = helpers.makeCyl(0.026, 0.026, 0.08, 12, sharedMaterials.anodizedBlue);
  motor.rotation.z = Math.PI / 2;
  motor.position.set(bx, 0.17, 0.67);
  bay.add(motor);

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

function createTrayStackInstancedPool(totalSlots, disposables) {
  const bodyGeo = new THREE.BoxGeometry(0.332, 0.0105, 0.175);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b2029, metalness: 0.16, roughness: 0.52 });
  disposables.materials.push(bodyMat);
  const bodyInst = new THREE.InstancedMesh(bodyGeo, bodyMat, totalSlots);
  bodyInst.castShadow = false;
  bodyInst.receiveShadow = true;

  const ribGeo = new THREE.BoxGeometry(0.318, 0.0042, 0.010);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.28, roughness: 0.38 });
  disposables.materials.push(ribMat);
  const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, totalSlots);
  ribInst.castShadow = false;
  ribInst.receiveShadow = false;

  return { bodyInst, ribInst };
}

/**
 * 01. `input-loader` — 3-Bay Front Modular Vertical Elevator Stocker (`STK1`–`STK3`)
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
    const built = buildStockerBayFrame(code, STH_BAY_X[i], DEFAULT_STH_ROLES[i], headerTexCache, sharedMaterials, disposables);
    group.add(built.bay);
    bays.push({ ...built, globalIdx: i, phaseOffset: i * 0.28 });
  }

  const { bodyInst, ribInst } = createTrayStackInstancedPool(bays.length * MAX_TRAYS_PER_BAY, disposables);
  bodyInst.name = 'input-stocker-jedec-trays';
  ribInst.name = 'input-stocker-jedec-ribs';
  group.add(bodyInst, ribInst);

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

      _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), roleKey === 'load' || roleKey === 'empty' ? 0.55 : 0.42);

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
          const isLoadActive = (stage === 0 || stage === 1) && (bay.globalIdx === activeLoadGlobalIdx || roleKey === 'empty');
          const isBinActive = stage === 7 && (roleKey === 'pass' || roleKey === 'retest' || roleKey === 'fail');
          m.emissiveIntensity = isLoadActive || isBinActive ? 1.9 : 0.78;
        }
      }
    }

    bodyInst.instanceMatrix.needsUpdate = true;
    ribInst.instanceMatrix.needsUpdate = true;
    if (ribInst.instanceColor) ribInst.instanceColor.needsUpdate = true;

    const srcShuttleX = activeLoadGlobalIdx >= 0 ? STH_BAY_X[activeLoadGlobalIdx] : -1.44;
    const shuttleT = stage === 0 && srcShuttleX !== emptyTargetX ? Math.sin(((phase * 9) % 1) * Math.PI) : 0;
    shuttleTray.position.x = THREE.MathUtils.lerp(srcShuttleX, emptyTargetX, shuttleT);
    shuttleTray.visible = shuttleT > 0.08 && shuttleT < 0.94;
  }

  return { group, update };
}

/**
 * 02. `input-picker` — Heavy Linear-Motor Portal + `4×8 = 32` Precision Z-Plunger Gang Head
 * Bounds: X: -1.66..-0.20, Y: 1.18..1.88, Z: +0.16..+0.87
 */
export function buildInputPickerModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-input-picker';

  // Heavy Box-Section Linear-Motor Portal Beams + Exposed Copper Magnet Stator Tracks
  group.add(
    buildLinearMotorPortalBeams({
      xMin: -1.66,
      xMax: -0.20,
      yBeam: 1.76,
      zFront: 0.78,
      zRear: 0.24,
      sharedMaterials,
      disposables,
      prefix: 'input',
    })
  );

  // Twin Wide Articulated Ribbed U-Loop Cable Drag-Chains (power + pneumatic)
  const dragChain = buildArticulatedDragChain({
    anchorX: -1.58,
    direction: 1,
    yBase: 1.828,
    zA: 0.182,
    zB: 0.242,
    troughMinX: -1.62,
    troughMaxX: -0.24,
    sharedMaterials,
    disposables,
    name: 'input-drag-chain',
  });
  group.add(dragChain.group);

  // Overhead ESD Ionizer Bar (left span inside front glass window)
  group.add(
    buildEsdIonizerBar({
      xMin: -1.62,
      xMax: -0.26,
      y: 1.66,
      z: 0.865,
      sharedMaterials,
      disposables,
      name: 'input-esd-ionizer',
    })
  );

  // Moving X-Axis Linear-Motor Cross-Bridge Carriage
  const xCarriage = new THREE.Group();
  xCarriage.name = 'input-picker-x-carriage';
  xCarriage.position.set(-1.44, 1.68, 0.51);

  const bridgeBar = helpers.makeRoundedBox(0.14, 0.068, 0.64, 0.010, 2, sharedMaterials.brushedAluminum);
  xCarriage.add(bridgeBar);

  const yLinearRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yLinearRail.position.set(0.072, -0.012, 0);
  xCarriage.add(yLinearRail);

  // Linear-motor forcer coils straddling the rear & front magnet tracks
  for (const fz of [-0.27, 0.27]) {
    const forcer = helpers.makeRoundedBox(0.18, 0.082, 0.088, 0.010, 2, sharedMaterials.semesBlue);
    forcer.position.set(0, 0.048, fz);
    xCarriage.add(forcer);
  }

  // Wide Flat `4×8 = 32` Precision Z-Plunger Gang Picker Head + SMC Valve Banks + Head-Mounted Vision
  const gangHead = buildMultiPicker32Head({
    isOutput: false,
    sharedMaterials,
    disposables,
    prefix: 'input-picker32',
  });
  gangHead.yzHead.position.set(0, -0.075, 0);
  xCarriage.add(gangHead.yzHead);
  group.add(xCarriage);

  const rowDropsZero = [0, 0, 0, 0];
  const rowHoldTrue = [true, true, true, true];
  const rowHoldFalse = [false, false, false, false];
  const rowColorsCyan = [0x00e5ff, 0x38bdf8, 0x38bdf8, 0x00e5ff];

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    if (emo || autoTeaching) {
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      gangHead.updateGang({
        pitchFactor: 0.5,
        rowDrops: rowDropsZero,
        rowHolding: rowHoldFalse,
        rowColors: rowColorsCyan,
        emo,
      });
      gangHead.visionPod.update(dt, {
        active: autoTeaching,
        autoTeaching,
        emo,
        worldHeadY: 1.605,
        targetDeckY: 1.155,
      });
      dragChain.update(xCarriage.position.x);
      return;
    }

    const loadTargets = getInputLoadTargets(roles);
    if (loadTargets.length === 0) {
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, -1.44, Math.min(1, dt * 6));
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      gangHead.updateGang({
        pitchFactor: 0,
        rowDrops: rowDropsZero,
        rowHolding: rowHoldFalse,
        rowColors: rowColorsCyan,
        emo: false,
      });
      gangHead.visionPod.update(dt, { active: false, autoTeaching: false, emo: false, worldHeadY: 1.605 });
      dragChain.update(xCarriage.position.x);
      return;
    }

    const tripFloat = (phase * 3.0) % loadTargets.length;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;

    const srcX = loadTargets[tripIdx % loadTargets.length].x;
    const srcZOff = 0.24;  // Z = +0.75 (front load stocker)
    const dstX = -0.52;
    const dstZOff = -0.09; // Z = +0.42 (elevated Loading Test Tray)

    let xPos = srcX;
    let zOff = srcZOff;
    let dropStroke = 0;
    let pitchFactor = 0; // 0 = tight JEDEC pitch, 1 = wide Test Tray pitch
    let carrying = false;

    if (sub < 0.22) {
      const u = sub / 0.22;
      dropStroke = Math.sin(u * Math.PI) * 0.44;
      pitchFactor = 0;
      carrying = u > 0.5;
    } else if (sub < 0.50) {
      const u = (sub - 0.22) / 0.28;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(srcX, dstX, smooth);
      zOff = THREE.MathUtils.lerp(srcZOff, dstZOff, smooth);
      pitchFactor = smooth; // Pneumatic pitch cylinder expands smoothly in flight!
      carrying = true;
    } else if (sub < 0.72) {
      const u = (sub - 0.50) / 0.22;
      xPos = dstX;
      zOff = dstZOff;
      dropStroke = Math.sin(u * Math.PI) * 0.23;
      pitchFactor = 1;
      carrying = u < 0.5;
    } else {
      const u = (sub - 0.72) / 0.28;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(dstX, srcX, smooth);
      zOff = THREE.MathUtils.lerp(dstZOff, srcZOff, smooth);
      pitchFactor = 1 - smooth;
      carrying = false;
    }

    xCarriage.position.x = xPos;
    gangHead.yzHead.position.z = zOff;
    gangHead.zPlunger.position.y = -0.065 - dropStroke;
    dragChain.update(xPos);

    gangHead.updateGang({
      pitchFactor,
      rowDrops: rowDropsZero,
      rowHolding: carrying ? rowHoldTrue : rowHoldFalse,
      rowColors: rowColorsCyan,
      emo: false,
    });

    // Head-mounted Auto-Teaching laser tracks tray fiducials during Test Tray placement
    gangHead.visionPod.update(dt, {
      active: sub >= 0.45 && sub <= 0.76,
      autoTeaching: false,
      emo: false,
      worldHeadY: 1.605,
      targetDeckY: zOff > 0.1 ? 0.90 : 1.155,
    });
  }

  return { group, update };
}

/**
 * 10. `output-picker` — Heavy Linear-Motor Portal + `4×8 = 32` Selective-Vacuum 3BIN+ Gang Sorting Head
 * Bounds: X: -0.12..+1.66, Y: 1.18..1.88, Z: +0.16..+0.87
 */
export function buildOutputPickerModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-output-picker';

  // Heavy Box-Section Linear-Motor Portal Beams + Copper Magnet Stator Tracks
  group.add(
    buildLinearMotorPortalBeams({
      xMin: -0.12,
      xMax: 1.66,
      yBeam: 1.76,
      zFront: 0.78,
      zRear: 0.24,
      sharedMaterials,
      disposables,
      prefix: 'output',
    })
  );

  // Twin Wide Articulated Ribbed U-Loop Cable Drag-Chains
  const dragChain = buildArticulatedDragChain({
    anchorX: 1.58,
    direction: -1,
    yBase: 1.828,
    zA: 0.182,
    zB: 0.242,
    troughMinX: -0.08,
    troughMaxX: 1.62,
    sharedMaterials,
    disposables,
    name: 'output-drag-chain',
  });
  group.add(dragChain.group);

  // Overhead ESD Ionizer Bar (right span inside front glass window)
  group.add(
    buildEsdIonizerBar({
      xMin: -0.06,
      xMax: 1.62,
      y: 1.66,
      z: 0.865,
      sharedMaterials,
      disposables,
      name: 'output-esd-ionizer',
    })
  );

  // Moving X-Axis Linear-Motor Cross-Bridge Carriage (starts over right-side DESOAK Exit Unloading Station @ X = +0.86)
  const xCarriage = new THREE.Group();
  xCarriage.name = 'output-picker-x-carriage';
  xCarriage.position.set(0.86, 1.68, 0.51);

  const bridgeBar = helpers.makeRoundedBox(0.14, 0.068, 0.64, 0.010, 2, sharedMaterials.brushedAluminum);
  xCarriage.add(bridgeBar);

  const yRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yRail.position.set(-0.072, -0.012, 0);
  xCarriage.add(yRail);

  for (const fz of [-0.27, 0.27]) {
    const forcer = helpers.makeRoundedBox(0.18, 0.082, 0.088, 0.010, 2, sharedMaterials.semesBlue);
    forcer.position.set(0, 0.048, fz);
    xCarriage.add(forcer);
  }

  // Wide Flat `4×8 = 32` Selective-Vacuum 3BIN+ Gang Sorting Head + SMC Valve Banks + Head-Mounted Vision
  const gangHead = buildMultiPicker32Head({
    isOutput: true,
    sharedMaterials,
    disposables,
    prefix: 'output-picker32',
  });
  gangHead.yzHead.position.set(0, -0.075, 0);
  xCarriage.add(gangHead.yzHead);
  group.add(xCarriage);

  const rowDrops = [0, 0, 0, 0];
  const rowHolding = [false, false, false, false];
  const rowColors = [0x22c55e, 0x22c55e, 0xf59e0b, 0xef4444];

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    if (emo || autoTeaching) {
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      rowDrops.fill(0);
      rowHolding.fill(false);
      gangHead.updateGang({ pitchFactor: 0.5, rowDrops, rowHolding, rowColors, emo });
      gangHead.visionPod.update(dt, {
        active: autoTeaching,
        autoTeaching,
        emo,
        worldHeadY: 1.605,
        targetDeckY: 1.155,
      });
      dragChain.update(xCarriage.position.x);
      return;
    }

    const sortTargets = getOutputSortTargets(roles);
    if (sortTargets.length === 0) {
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, 0.86, Math.min(1, dt * 6));
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      rowDrops.fill(0);
      rowHolding.fill(false);
      gangHead.updateGang({ pitchFactor: 0.5, rowDrops, rowHolding, rowColors, emo: false });
      gangHead.visionPod.update(dt, { active: false, autoTeaching: false, emo: false, worldHeadY: 1.605 });
      dragChain.update(xCarriage.position.x);
      return;
    }

    const tripFloat = (phase * 4.0 + 0.35) % sortTargets.length;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;
    const target = sortTargets[tripIdx % sortTargets.length];

    const pickX = 0.86;
    const pickZOff = -0.09; // Z = +0.42 (Right-Side Desoak Exit Unloading Test Tray)
    const dropZOff = 0.24;  // Z = +0.75 (over STK4–STK7 front stockers)

    let xPos = pickX;
    let zOff = pickZOff;
    let dropStroke = 0;
    let pitchFactor = 1;
    let carrying = false;
    let selectivePulse = 0;

    if (sub < 0.22) {
      const u = sub / 0.22;
      dropStroke = Math.sin(u * Math.PI) * 0.23;
      pitchFactor = 1;
      carrying = u > 0.5;
    } else if (sub < 0.52) {
      const u = (sub - 0.22) / 0.30;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(pickX, target.x, smooth);
      zOff = THREE.MathUtils.lerp(pickZOff, dropZOff, smooth);
      pitchFactor = 1 - smooth; // Contracts from Test Tray pitch to Customer Tray pitch in flight!
      carrying = true;
    } else if (sub < 0.74) {
      const u = (sub - 0.52) / 0.22;
      xPos = target.x;
      zOff = dropZOff;
      selectivePulse = Math.sin(u * Math.PI);
      dropStroke = selectivePulse * 0.38;
      pitchFactor = 0;
      carrying = u < 0.55;
    } else {
      const u = (sub - 0.74) / 0.26;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(target.x, pickX, smooth);
      zOff = THREE.MathUtils.lerp(dropZOff, pickZOff, smooth);
      pitchFactor = smooth;
      carrying = false;
    }

    xCarriage.position.x = xPos;
    gangHead.yzHead.position.z = zOff;
    gangHead.zPlunger.position.y = -0.065 - dropStroke;
    dragChain.update(xPos);

    // Row-by-row Selective-Vacuum 3BIN+ Release:
    // Matching-BIN rows extend extra stroke & flash active BIN color while non-matching rows stay retracted!
    for (let r = 0; r < 4; r++) {
      const isMatchingRow =
        target.role === 'pass' ? r < 2 : target.role === 'retest' ? r === 2 : r === 3;
      rowColors[r] = isMatchingRow ? target.color : (r < 2 ? 0x22c55e : r === 2 ? 0xf59e0b : 0xef4444);
      rowDrops[r] = isMatchingRow ? selectivePulse * 0.048 : 0;
      rowHolding[r] = carrying ? true : (!isMatchingRow && sub >= 0.52 && sub < 0.74);
    }

    gangHead.updateGang({ pitchFactor, rowDrops, rowHolding, rowColors, emo: false });

    gangHead.visionPod.update(dt, {
      active: (sub >= 0.0 && sub <= 0.24) || (sub >= 0.50 && sub <= 0.76),
      autoTeaching: false,
      emo: false,
      worldHeadY: 1.605,
      targetDeckY: zOff > 0.1 ? 0.90 : 1.155,
    });
  }

  return { group, update };
}

/**
 * 11. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`) +
 *                         SEMES Unloader Buffer Shuttle (`X=+0.22..+0.64`) +
 *                         Top Empty C-Tray Transfer Shuttle Arm (`제1/제2 언로딩암`, `KR101327454B1`)
 */
export function buildOutputUnloaderModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-output-unloader';

  const MAX_TRAYS_PER_BAY = 25;
  const headerTexCache = new Map();
  const bays = [];

  for (let i = 0; i < 4; i++) {
    const gIdx = i + 3;
    const code = `STK${gIdx + 1}`;
    const built = buildStockerBayFrame(code, STH_BAY_X[gIdx], DEFAULT_STH_ROLES[gIdx], headerTexCache, sharedMaterials, disposables);
    group.add(built.bay);
    bays.push({ ...built, globalIdx: gIdx, localIdx: i, phaseOffset: i * 0.22 });
  }

  const { bodyInst, ribInst } = createTrayStackInstancedPool(bays.length * MAX_TRAYS_PER_BAY, disposables);
  bodyInst.name = 'output-stocker-jedec-trays';
  ribInst.name = 'output-stocker-jedec-ribs';
  group.add(bodyInst, ribInst);

  // --- A. SEMES Unloader Buffer Shuttle Table (`X = +0.22..+0.64, Y = 1.02..1.08, Z = +0.58..+0.70`) ---
  const bufBase = helpers.makeRoundedBox(0.44, 0.024, 0.13, 0.005, 2, sharedMaterials.structuralCharcoal, 'unloader-buffer-base');
  bufBase.position.set(0.43, 1.02, 0.64);
  group.add(bufBase);

  for (const bz of [0.595, 0.685]) {
    const bRail = helpers.makeBox(0.42, 0.010, 0.010, sharedMaterials.polishedChrome);
    bRail.position.set(0.43, 1.036, bz);
    group.add(bRail);
  }
  const bufServo = helpers.makeRoundedBox(0.052, 0.042, 0.068, 0.006, 2, sharedMaterials.anodizedBlue);
  bufServo.position.set(0.22, 1.042, 0.64);
  group.add(bufServo);

  const bufferShuttle = new THREE.Group();
  bufferShuttle.name = 'unloader-buffer-shuttle';
  bufferShuttle.position.set(0.43, 1.050, 0.64);

  const shuttlePlate = helpers.makeRoundedBox(0.24, 0.014, 0.115, 0.004, 2, sharedMaterials.machinedStainless);
  bufferShuttle.add(shuttlePlate);

  // Dual BIN-staging buffer nests with color-coded staged BGA chips
  const nestSpecs = [
    { nx: -0.055, color: 0x22c55e },
    { nx: 0.055, color: 0xf59e0b },
  ];
  for (const ns of nestSpecs) {
    const nest = helpers.makeBox(0.095, 0.008, 0.092, sharedMaterials.esdTray);
    nest.position.set(ns.nx, 0.010, 0);
    bufferShuttle.add(nest);

    const cMat = new THREE.MeshStandardMaterial({
      color: ns.color,
      emissive: new THREE.Color(ns.color),
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.2,
    });
    disposables.materials.push(cMat);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const chip = helpers.makeBox(0.018, 0.006, 0.022, cMat);
        chip.position.set(ns.nx + (c - 1) * 0.026, 0.017, (r - 0.5) * 0.034);
        bufferShuttle.add(chip);
      }
    }
  }
  group.add(bufferShuttle);

  // --- B. Top Empty C-Tray Transfer Shuttle Arm (`제1/제2 언로딩암` across STK4–STK7, `KR101327454B1`) ---
  const unloadShuttleRail = helpers.makeBox(1.88, 0.016, 0.024, sharedMaterials.machinedStainless);
  unloadShuttleRail.position.set(0.72, 0.875, 0.65);
  group.add(unloadShuttleRail);

  const unloadArmGroup = new THREE.Group();
  unloadArmGroup.name = 'unloader-ctray-transfer-arm';
  unloadArmGroup.position.set(0.48, 0.868, 0.72);

  const armCarriage = helpers.makeRoundedBox(0.16, 0.024, 0.044, 0.005, 2, sharedMaterials.anodizedBlue);
  armCarriage.position.set(0, 0.008, -0.06);
  unloadArmGroup.add(armCarriage);

  for (const fx of [-0.14, 0.14]) {
    const fork = helpers.makeBox(0.014, 0.010, 0.17, sharedMaterials.brushedAluminum);
    fork.position.set(fx, 0, 0.02);
    unloadArmGroup.add(fork);
  }
  const transferCTray = helpers.makeBox(0.31, 0.011, 0.155, sharedMaterials.esdTray);
  transferCTray.position.set(0, -0.004, 0.04);
  unloadArmGroup.add(transferCTray);
  group.add(unloadArmGroup);

  const TRAY_PITCH = 0.0175;
  const _ribColor = new THREE.Color();

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const roles = getSthStockerRoles(simState);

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

    // Oscillate Unloader Buffer Shuttle cleanly between staging positions
    bufferShuttle.position.x = 0.43 + Math.sin(phase * Math.PI * 4) * 0.075;

    // Sweep top Empty C-Tray Transfer Arm (`제1/제2 언로딩암`) to feed active BIN bay
    const armTargetX = activeLocalIdx >= 0 ? STH_BAY_X[activeLocalIdx + 3] : 0.48;
    const armSweep = stage === 7 || stage === 8 ? Math.sin(((phase * 9) % 1) * Math.PI) : 0;
    unloadArmGroup.position.x = THREE.MathUtils.lerp(0.00, armTargetX, armSweep);
    transferCTray.visible = armSweep > 0.10 && armSweep < 0.92;

    let instIdx = 0;

    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      const roleKey = normalizeRole(roles[bay.globalIdx]);
      syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables);

      const activeDrop = b === activeLocalIdx ? dropPulse : 0;
      const { platY, visibleCount } = computeElevatorMotion(roleKey, phase, bay.phaseOffset, activeDrop);
      bay.elevGroup.position.y = platY;

      _ribColor.setHex(bay.ribHex).lerp(_tmpColor.setHex(0x64748b), roleKey === 'load' || roleKey === 'empty' ? 0.55 : 0.42);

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
