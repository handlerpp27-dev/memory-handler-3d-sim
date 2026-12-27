import * as THREE from 'three';
import {
  buildLinearMotorPortalBeams,
  buildArticulatedDragChain,
  buildMultiPicker32Head,
  buildEsdIonizerBar,
} from './robotComponents.js';
import { getTier, resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Builds the 4 Front Ambient Loading & Unloading Subsystems of SEMES STH-5800:
 *  1. `input-loader`    — 3-Bay Front Modular Vertical Elevator Stocker (`STK1`–`STK3`) with
 *                         Timing Belts + Twin LM Guides + 4-Point Side Tray-Retaining Pawls +
 *                         Optical Stack-Height Sensors + Dedicated `Load Plate (70)` Working Stage
 *                         with C-Tray Adjust Clamps + `KR101452095B1` 1st & 2nd Overhead Transfers (`110`/`120`)
 *                         X: -1.68..-0.24, Y: 0.12..1.08, Z: +0.62..+0.94
 *  2. `input-picker`    — Heavy Linear-Motor Portal + `4×8 = 32` Precision Z-Plunger Gang Head +
 *                         Twin 16-ch SMC Valve Banks + Head-Mounted Auto-Teach Vision + ESD Ionizer
 *                         picking cleanly from `Load Plate (70)` (`Z = +0.76`) to Test Tray (`Z = +0.42`)
 *                         X: -1.66..-0.20, Y: 1.18..1.88, Z: +0.16..+0.87
 *  3. `output-picker`   — Heavy Linear-Motor Portal + `4×8 = 32` Selective-Vacuum 3BIN+ Gang Sorting Head +
 *                         Twin 16-ch SMC Valve Banks + Head-Mounted Vision + ESD Ionizer
 *                         sorting cleanly from Test Tray (`Z = +0.42`) onto `Unload Plate (80)` (`Z = +0.76`)
 *                         X: -0.12..+1.66, Y: 1.18..1.88, Z: +0.16..+0.87
 *  4. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`) with
 *                         4-Point Side Tray-Retaining Pawls + Optical Stack-Height Sensors +
 *                         Dedicated `Unload Plate (80)` Working Stage with C-Tray Adjust Clamps +
 *                         `KR101452095B1` 3rd Overhead Transfer (`130`) + Non-Overlapping Unloader Buffer Shuttle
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

  // 4-Point Side Tray-Retaining Claws / Pawls (2 left + 2 right for single C-Tray stack isolation)
  const pawls = [];
  for (const side of [-1, 1]) {
    for (const pz of [0.715, 0.845]) {
      const mountX = bx + side * 0.214;
      const bracket = helpers.makeBox(0.016, 0.032, 0.026, sharedMaterials.machinedStainless);
      bracket.position.set(mountX, 0.818, pz);
      bay.add(bracket);

      const pawlPivot = new THREE.Group();
      pawlPivot.position.set(bx + side * 0.206, 0.816, pz);
      const pawlFinger = helpers.makeBox(0.026, 0.008, 0.014, sharedMaterials.brass);
      pawlFinger.position.set(-side * 0.013, -0.004, 0);
      pawlPivot.add(pawlFinger);
      const pawlTip = helpers.makeBox(0.007, 0.012, 0.014, sharedMaterials.anodizedBlue);
      pawlTip.position.set(-side * 0.025, 0.001, 0);
      pawlPivot.add(pawlTip);
      bay.add(pawlPivot);
      pawls.push({ pivot: pawlPivot, side });
    }
  }

  // Optical Stack-Height Sensor Pair (left emitter + right receiver + sensing beam across bay top)
  for (const side of [-1, 1]) {
    const sensorPod = helpers.makeBox(0.016, 0.022, 0.024, sharedMaterials.structuralCharcoal);
    sensorPod.position.set(bx + side * 0.214, 0.844, 0.78);
    bay.add(sensorPod);
    const sensorLens = helpers.makeBox(0.004, 0.008, 0.008, sharedMaterials.ledBlue);
    sensorLens.position.set(bx + side * 0.205, 0.844, 0.78);
    bay.add(sensorLens);
  }
  const heightBeamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(heightBeamMat);
  const heightSensorBeam = new THREE.Mesh(new THREE.BoxGeometry(0.402, 0.0024, 0.0024), heightBeamMat);
  heightSensorBeam.name = `stocker-height-beam-${code}`;
  heightSensorBeam.position.set(bx, 0.844, 0.78);
  bay.add(heightSensorBeam);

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

  // --- Tier Upgrade Hardware on Stocker Bay Gate (`traceability_rfid_2d` & `tray_optical_laser`) ---
  const up = resolveUpgradeMaterials(sharedMaterials, disposables);

  const rfidBasePod = helpers.makeBox(0.042, 0.026, 0.024, sharedMaterials.structuralCharcoal);
  rfidBasePod.position.set(bx - 0.19, 0.85, 0.938);
  bay.add(rfidBasePod);

  const rfidArchGroup = new THREE.Group();
  rfidArchGroup.visible = false;
  const rfidArchMat = helpers.createLedMaterial(0x10b981, 1.55);
  disposables.materials.push(rfidArchMat);
  const rfidArchTop = helpers.makeBox(0.42, 0.012, 0.014, rfidArchMat, `rfid-arch-top-${code}`);
  rfidArchTop.position.set(bx, 0.972, 0.946);
  rfidArchGroup.add(rfidArchTop);
  for (const side of [-1, 1]) {
    const rfidPost = helpers.makeBox(0.010, 0.14, 0.012, rfidArchMat);
    rfidPost.position.set(bx + side * 0.21, 0.905, 0.946);
    rfidArchGroup.add(rfidPost);
  }
  bay.add(rfidArchGroup);

  const limitSwitchGroup = new THREE.Group();
  limitSwitchGroup.visible = false;
  const swBlock = helpers.makeBox(0.044, 0.032, 0.032, up.removedSteel);
  swBlock.position.set(bx + 0.18, 0.85, 0.935);
  limitSwitchGroup.add(swBlock);
  const jamDot = helpers.makeBox(0.016, 0.016, 0.014, up.removedWarning);
  jamDot.position.set(bx + 0.18, 0.85, 0.954);
  limitSwitchGroup.add(jamDot);
  bay.add(limitSwitchGroup);

  return {
    code,
    x,
    bay,
    elevGroup,
    hdrPlate,
    ledBar,
    pawls,
    heightSensorBeam,
    rfidBasePod,
    rfidArchGroup,
    rfidArchTop,
    limitSwitchGroup,
    currentRole: initialRole,
    color: meta.color,
    ribHex: meta.ribHex,
  };
}

/**
 * Helper: Builds a dedicated working stage (`Load Plate (70)` or `Unload Plate (80)`)
 * sitting cleanly above the front stockers (`Y = 1.035, Z = +0.76`) with 4 corner
 * pneumatic C-Tray Adjust Clamps and a clamped JEDEC Customer Tray.
 */
function buildWorkingStagePlate({ name, x, y, z, accentColor, isUnload, sharedMaterials, disposables }) {
  const { helpers } = sharedMaterials;
  const stageGroup = new THREE.Group();
  stageGroup.name = name;
  stageGroup.position.set(x, y, z);

  // Twin riser pedestals anchoring cleanly to stocker top frame (Y = 0.96..1.035)
  for (const sx of [-0.15, 0.15]) {
    const leg = helpers.makeBox(0.026, 0.072, 0.16, sharedMaterials.structuralCharcoal);
    leg.position.set(sx, -0.044, -0.01);
    stageGroup.add(leg);
  }

  // Machined stainless precision working plate
  const plate = helpers.makeRoundedBox(0.39, 0.016, 0.215, 0.004, 2, sharedMaterials.machinedStainless, `${name}-plate`);
  stageGroup.add(plate);

  // Status accent rim (SEMES Blue / Cyan for Load Plate 70; dynamic BIN color for Unload Plate 80)
  const rimMat = helpers.createLedMaterial(accentColor, 1.15);
  disposables.materials.push(rimMat);
  const statusRim = helpers.makeBox(0.386, 0.006, 0.010, rimMat, `${name}-status-rim`);
  statusRim.position.set(0, 0.005, 0.106);
  stageGroup.add(statusRim);

  // 4 Corner Pneumatic C-Tray Adjust Clamps (animated inward/outward)
  const clamps = [];
  for (const cx of [-1, 1]) {
    for (const cz of [-1, 1]) {
      const clampGroup = new THREE.Group();
      const baseX = cx * 0.176;
      const baseZ = cz * 0.094;
      clampGroup.position.set(baseX, 0.016, baseZ);

      const clampBody = helpers.makeRoundedBox(0.024, 0.020, 0.022, 0.003, 2, sharedMaterials.anodizedBlue);
      clampGroup.add(clampBody);
      const clampJaw = helpers.makeBox(0.016, 0.008, 0.016, sharedMaterials.polishedChrome);
      clampJaw.position.set(-cx * 0.012, 0.006, -cz * 0.006);
      clampGroup.add(clampJaw);

      stageGroup.add(clampGroup);
      clamps.push({ group: clampGroup, baseX, baseZ, cx, cz });
    }
  }

  // Clamped JEDEC C-Tray on the working stage (with visible 4×4 BGA IC die indicators)
  const activeTray = new THREE.Group();
  activeTray.name = `${name}-active-ctray`;
  activeTray.position.set(0, 0.015, 0);

  const trayBody = helpers.makeBox(0.332, 0.011, 0.175, sharedMaterials.esdTray);
  activeTray.add(trayBody);

  const chipMat = new THREE.MeshStandardMaterial({
    color: isUnload ? accentColor : 0x1e293b,
    emissive: new THREE.Color(isUnload ? accentColor : 0x0ea5e9),
    emissiveIntensity: isUnload ? 0.35 : 0.18,
    roughness: 0.34,
    metalness: 0.42,
  });
  disposables.materials.push(chipMat);
  const chipGeo = new THREE.BoxGeometry(0.026, 0.004, 0.026);
  const chipInst = new THREE.InstancedMesh(chipGeo, chipMat, 32);
  let idx = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      _dummy.position.set(-0.126 + c * 0.036, 0.0075, -0.054 + r * 0.036);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      chipInst.setMatrixAt(idx++, _dummy.matrix);
    }
  }
  chipInst.instanceMatrix.needsUpdate = true;
  activeTray.add(chipInst);
  stageGroup.add(activeTray);

  return { group: stageGroup, statusRim, clamps, activeTray, chipInst };
}

/**
 * Helper: Builds a `KR101452095B1` overhead single-C-Tray linear transfer gripper
 * riding cleanly above all stocker dividers (`Y = 0.995..1.055`, zero wall clipping).
 */
function buildOverheadTransferGripper({ name, accentMat, sharedMaterials }) {
  const { helpers } = sharedMaterials;
  const gripper = new THREE.Group();
  gripper.name = name;

  // Rear rail carriage riding on overhead rail at Z = +0.640
  const carriage = helpers.makeRoundedBox(0.15, 0.028, 0.040, 0.005, 2, accentMat);
  carriage.position.set(0, 0.016, -0.118);
  gripper.add(carriage);

  // Reach arm extending forward over Z = +0.76 working corridor
  const bridge = helpers.makeBox(0.35, 0.012, 0.024, sharedMaterials.machinedStainless);
  bridge.position.set(0, 0.024, -0.088);
  gripper.add(bridge);

  for (const fx of [-0.168, 0.168]) {
    const forkArm = helpers.makeBox(0.014, 0.012, 0.18, sharedMaterials.brushedAluminum);
    forkArm.position.set(fx, 0.016, -0.004);
    gripper.add(forkArm);
    const gripFinger = helpers.makeBox(0.016, 0.014, 0.032, sharedMaterials.anodizedBlue);
    gripFinger.position.set(fx, 0.004, 0.01);
    gripper.add(gripFinger);
  }

  // Carried single JEDEC C-Tray
  const carriedTray = helpers.makeBox(0.326, 0.0105, 0.168, sharedMaterials.esdTray, `${name}-tray`);
  carriedTray.position.set(0, 0.003, 0);
  gripper.add(carriedTray);

  return { group: gripper, carriedTray };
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

  // --- Dedicated `Load Plate (70)` Working Stage with C-Tray Adjust Clamps (`X = -1.16, Y = 1.035, Z = +0.76`) ---
  const loadPlateStage = buildWorkingStagePlate({
    name: 'sth5800-load-plate-70',
    x: -1.16,
    y: 1.035,
    z: 0.76,
    accentColor: 0x38bdf8,
    isUnload: false,
    sharedMaterials,
    disposables,
  });
  group.add(loadPlateStage.group);

  // --- `KR101452095B1` Continuous Overhead 3-Transfer Linear Rail (Left Half, `Y = 0.995, Z = +0.640` — clears all dividers!) ---
  const transferRailLeft = helpers.makeBox(1.40, 0.020, 0.026, sharedMaterials.machinedStainless, 'kr-transfer-rail-left');
  transferRailLeft.position.set(-0.94, 0.995, 0.640);
  group.add(transferRailLeft);

  const transferRailGuideL = helpers.makeBox(1.38, 0.008, 0.010, sharedMaterials.polishedChrome);
  transferRailGuideL.position.set(-0.94, 1.008, 0.648);
  group.add(transferRailGuideL);

  // 1st Transfer (`110`): Load Stocker (`STK1/2`) -> `Load Plate (70)` (`X = -1.16`)
  const transfer1 = buildOverheadTransferGripper({
    name: 'kr-1st-transfer-110',
    accentMat: sharedMaterials.semesBlue,
    sharedMaterials,
  });
  transfer1.group.position.set(-1.44, 1.055, 0.76);
  group.add(transfer1.group);

  // 2nd Transfer (`120`): Empty C-Tray from `Load Plate (70)` (`X = -1.16`) -> `Unload Plate (80)` (`X = +0.88`)
  // Parks at rest inside `STK3` empty-buffer footprint (`X = -0.48`)
  const transfer2 = buildOverheadTransferGripper({
    name: 'kr-2nd-transfer-120',
    accentMat: sharedMaterials.anodizedBlue,
    sharedMaterials,
  });
  transfer2.group.position.set(-0.48, 1.068, 0.76);
  group.add(transfer2.group);

  const TRAY_PITCH = 0.0175;
  const _ribColor = new THREE.Color();

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const roles = getSthStockerRoles(simState);
    const rfidTier = getTier(simState, 'traceability_rfid_2d');
    const traySensorTier = getTier(simState, 'tray_optical_laser');

    const loadTargets = getInputLoadTargets(roles);
    const activeLoadGlobalIdx =
      loadTargets.length > 0
        ? loadTargets[Math.floor((phase * loadTargets.length) % loadTargets.length)].globalIdx
        : -1;

    let instIdx = 0;

    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      const roleKey = normalizeRole(roles[bay.globalIdx]);
      syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables);

      bay.rfidBasePod.visible = rfidTier === 'baseline';
      bay.rfidArchGroup.visible = rfidTier === 'available' || rfidTier === 'future';
      if (bay.rfidArchGroup.visible && bay.rfidArchTop.material?.emissive) {
        const rHex = rfidTier === 'future' ? 0xa855f7 : 0x10b981;
        bay.rfidArchTop.material.color.setHex(rHex);
        bay.rfidArchTop.material.emissive.setHex(rHex);
      }
      bay.limitSwitchGroup.visible = traySensorTier === 'removed';
      bay.heightSensorBeam.visible = traySensorTier !== 'removed';

      const { platY, visibleCount } = computeElevatorMotion(roleKey, phase, bay.phaseOffset, 0);
      bay.elevGroup.position.y = platY;

      // Subtly actuate 4-point side tray-retaining pawls during single-tray stack isolation
      const isIsolating = bay.globalIdx === activeLoadGlobalIdx && (stage === 0 || stage === 1);
      const pawlSwing = isIsolating ? Math.max(0, Math.sin(phase * Math.PI * 18)) * 0.24 : 0;
      for (let p = 0; p < bay.pawls.length; p++) {
        bay.pawls[p].pivot.rotation.z = bay.pawls[p].side * pawlSwing;
      }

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

    // --- Animate `KR101452095B1` 1st Transfer (`110`): Active Load Stocker -> `Load Plate (70)` (`X = -1.16`) ---
    const loadPlateX = -1.16;
    const srcStockerX = activeLoadGlobalIdx >= 0 ? STH_BAY_X[activeLoadGlobalIdx] : -1.44;
    const t1Cycle = (phase * 3.0) % 1.0;
    if (!emo && loadTargets.length > 0 && t1Cycle < 0.42) {
      const u = t1Cycle / 0.42;
      const smooth = u * u * (3 - 2 * u);
      transfer1.group.position.x = THREE.MathUtils.lerp(srcStockerX, loadPlateX, smooth);
      transfer1.group.position.y = 1.045 + Math.sin(u * Math.PI) * 0.028;
      transfer1.carriedTray.visible = u > 0.06 && u < 0.94;
    } else {
      const retU = Math.min(1, Math.max(0, (t1Cycle - 0.42) / 0.58));
      transfer1.group.position.x = THREE.MathUtils.lerp(loadPlateX, srcStockerX, retU);
      transfer1.group.position.y = 1.055;
      transfer1.carriedTray.visible = false;
    }

    // --- Animate `KR101452095B1` 2nd Transfer (`120`): Empty C-Tray `Load Plate (70)` -> `Unload Plate (80)` (`X = +0.88`) ---
    const t2Cycle = (phase * 1.5 + 0.5) % 1.0;
    if (!emo && t2Cycle < 0.48) {
      const u = t2Cycle / 0.48;
      const smooth = u * u * (3 - 2 * u);
      transfer2.group.position.x = THREE.MathUtils.lerp(loadPlateX, 0.88, smooth);
      transfer2.group.position.y = 1.068 + Math.sin(u * Math.PI) * 0.018;
      transfer2.carriedTray.visible = u > 0.05 && u < 0.95;
    } else {
      const retU = Math.min(1, Math.max(0, (t2Cycle - 0.48) / 0.52));
      const smooth = retU * retU * (3 - 2 * retU);
      transfer2.group.position.x = THREE.MathUtils.lerp(0.88, -0.48, smooth);
      transfer2.group.position.y = 1.072;
      transfer2.carriedTray.visible = false;
    }

    // Animate 4-Corner C-Tray Adjust Clamps on `Load Plate (70)` (unlock briefly when 1st/2nd transfer swaps tray)
    const lpUnlock = (!emo && (t1Cycle > 0.34 && t1Cycle < 0.44)) || (!emo && t2Cycle < 0.08) ? 0.012 : 0;
    for (let c = 0; c < loadPlateStage.clamps.length; c++) {
      const cl = loadPlateStage.clamps[c];
      cl.group.position.x = cl.baseX + cl.cx * lpUnlock;
      cl.group.position.z = cl.baseZ + cl.cz * lpUnlock;
    }
    if (loadPlateStage.statusRim.material?.emissive) {
      loadPlateStage.statusRim.material.emissive.setHex(emo ? 0xef4444 : 0x38bdf8);
      loadPlateStage.statusRim.material.emissiveIntensity = stage === 0 || stage === 1 ? 1.85 : 0.95;
    }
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

  // Heavy Box-Section Linear-Motor Portal Beams + 4-Tier Drive Hardware (including Future MagLev Deck!)
  const portal = buildLinearMotorPortalBeams({
    xMin: -1.66,
    xMax: -0.20,
    yBeam: 1.76,
    zFront: 0.78,
    zRear: 0.24,
    sharedMaterials,
    disposables,
    prefix: 'input',
  });
  group.add(portal.group);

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

  const ionizer = buildEsdIonizerBar({
    xMin: -1.62,
    xMax: -0.26,
    y: 1.66,
    z: 0.865,
    sharedMaterials,
    disposables,
    name: 'input-esd-ionizer',
  });
  group.add(ionizer.group);

  const xCarriage = new THREE.Group();
  xCarriage.name = 'input-picker-x-carriage';
  xCarriage.position.set(-1.44, 1.68, 0.51);

  const mechBridgeGroup = new THREE.Group();
  const bridgeBar = helpers.makeRoundedBox(0.14, 0.068, 0.64, 0.010, 2, sharedMaterials.brushedAluminum);
  mechBridgeGroup.add(bridgeBar);

  const yLinearRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yLinearRail.position.set(0.072, -0.012, 0);
  mechBridgeGroup.add(yLinearRail);

  const forcerGroup = new THREE.Group();
  for (const fz of [-0.27, 0.27]) {
    const forcer = helpers.makeRoundedBox(0.18, 0.082, 0.088, 0.010, 2, sharedMaterials.semesBlue);
    forcer.position.set(0, 0.048, fz);
    forcerGroup.add(forcer);
  }
  mechBridgeGroup.add(forcerGroup);
  xCarriage.add(mechBridgeGroup);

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
  let animTime = 0;

  function update(dt, simState) {
    animTime += dt;
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    const driveTier = getTier(simState, 'gantry_drive');
    const nozzleTier = getTier(simState, 'nozzle_z_pitch');
    const valveTier = getTier(simState, 'vacuum_valve_sensor');
    const visionTier = getTier(simState, 'vision_autoteach');
    const preciserTier = getTier(simState, 'preciser_align');

    const isMaglev = driveTier === 'future';
    portal.setDriveTier(driveTier, animTime);
    dragChain.group.visible = !isMaglev;
    mechBridgeGroup.visible = !isMaglev;
    forcerGroup.visible = driveTier !== 'removed';
    ionizer.setAuraVisible(preciserTier === 'available');

    xCarriage.position.y = isMaglev ? 1.66 + Math.sin(animTime * 4.5) * 0.018 : 1.68;

    if (emo || autoTeaching) {
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying: false, time: animTime });
      gangHead.updateGang({
        pitchFactor: 0.5,
        rowDrops: rowDropsZero,
        rowHolding: rowHoldFalse,
        rowColors: rowColorsCyan,
        emo,
        lockPitch: nozzleTier === 'removed',
      });
      gangHead.visionPod.update(dt, {
        active: autoTeaching,
        autoTeaching,
        emo,
        worldHeadY: xCarriage.position.y - 0.075,
        targetDeckY: 1.155,
        visionTier,
      });
      if (!isMaglev) dragChain.update(xCarriage.position.x);
      return;
    }

    const loadTargets = getInputLoadTargets(roles);
    if (loadTargets.length === 0) {
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, -1.16, Math.min(1, dt * 6));
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying: false, time: animTime });
      gangHead.updateGang({
        pitchFactor: 0,
        rowDrops: rowDropsZero,
        rowHolding: rowHoldFalse,
        rowColors: rowColorsCyan,
        emo: false,
        lockPitch: nozzleTier === 'removed',
      });
      gangHead.visionPod.update(dt, { active: false, autoTeaching: false, emo: false, worldHeadY: 1.605, visionTier });
      if (!isMaglev) dragChain.update(xCarriage.position.x);
      return;
    }

    const driveRate = driveTier === 'removed' ? 1.8 : driveTier === 'future' ? 4.2 : 3.0;
    const tripFloat = (phase * driveRate) % 2.0;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;

    // Pick cleanly from dedicated `Load Plate (70)` working stage (`X = -1.16 ± 0.04, Y = 1.06, Z = +0.76`)
    // instead of plunging 0.44m deep into the front elevator stocker cabinets!
    const srcX = -1.16 + (tripIdx === 0 ? -0.045 : 0.045);
    const srcZOff = 0.25;
    const dstX = -0.52;
    const dstZOff = -0.09;

    let xPos = srcX;
    let zOff = srcZOff;
    let dropStroke = 0;
    let pitchFactor = 0;
    let carrying = false;

    if (sub < 0.22) {
      const u = sub / 0.22;
      dropStroke = Math.sin(u * Math.PI) * 0.30;
      pitchFactor = 0;
      carrying = u > 0.5;
    } else if (sub < 0.50) {
      const u = (sub - 0.22) / 0.28;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(srcX, dstX, smooth);
      zOff = THREE.MathUtils.lerp(srcZOff, dstZOff, smooth);
      pitchFactor = smooth;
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
    if (!isMaglev) dragChain.update(xPos);

    gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying, time: animTime });
    gangHead.updateGang({
      pitchFactor,
      rowDrops: rowDropsZero,
      rowHolding: carrying ? rowHoldTrue : rowHoldFalse,
      rowColors: rowColorsCyan,
      emo: false,
      lockPitch: nozzleTier === 'removed',
    });

    gangHead.visionPod.update(dt, {
      active: sub >= 0.45 && sub <= 0.76,
      autoTeaching: false,
      emo: false,
      worldHeadY: xCarriage.position.y - 0.075,
      targetDeckY: zOff > 0.1 ? 1.06 : 1.155,
      visionTier,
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

  // Heavy Box-Section Linear-Motor Portal Beams + 4-Tier Drive Hardware (including Future MagLev Deck!)
  const portal = buildLinearMotorPortalBeams({
    xMin: -0.12,
    xMax: 1.66,
    yBeam: 1.76,
    zFront: 0.78,
    zRear: 0.24,
    sharedMaterials,
    disposables,
    prefix: 'output',
  });
  group.add(portal.group);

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

  const ionizer = buildEsdIonizerBar({
    xMin: -0.06,
    xMax: 1.62,
    y: 1.66,
    z: 0.865,
    sharedMaterials,
    disposables,
    name: 'output-esd-ionizer',
  });
  group.add(ionizer.group);

  const xCarriage = new THREE.Group();
  xCarriage.name = 'output-picker-x-carriage';
  xCarriage.position.set(0.86, 1.68, 0.51);

  const mechBridgeGroup = new THREE.Group();
  const bridgeBar = helpers.makeRoundedBox(0.14, 0.068, 0.64, 0.010, 2, sharedMaterials.brushedAluminum);
  mechBridgeGroup.add(bridgeBar);

  const yRail = helpers.makeBox(0.022, 0.018, 0.58, sharedMaterials.polishedChrome);
  yRail.position.set(-0.072, -0.012, 0);
  mechBridgeGroup.add(yRail);

  const forcerGroup = new THREE.Group();
  for (const fz of [-0.27, 0.27]) {
    const forcer = helpers.makeRoundedBox(0.18, 0.082, 0.088, 0.010, 2, sharedMaterials.semesBlue);
    forcer.position.set(0, 0.048, fz);
    forcerGroup.add(forcer);
  }
  mechBridgeGroup.add(forcerGroup);
  xCarriage.add(mechBridgeGroup);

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
  let animTime = 0;

  function update(dt, simState) {
    animTime += dt;
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const autoTeaching = Boolean(simState?.autoTeaching);
    const roles = getSthStockerRoles(simState);

    const driveTier = getTier(simState, 'gantry_drive');
    const nozzleTier = getTier(simState, 'nozzle_z_pitch');
    const valveTier = getTier(simState, 'vacuum_valve_sensor');
    const visionTier = getTier(simState, 'vision_autoteach');
    const preciserTier = getTier(simState, 'preciser_align');

    const isMaglev = driveTier === 'future';
    portal.setDriveTier(driveTier, animTime);
    dragChain.group.visible = !isMaglev;
    mechBridgeGroup.visible = !isMaglev;
    forcerGroup.visible = driveTier !== 'removed';
    ionizer.setAuraVisible(preciserTier === 'available');

    xCarriage.position.y = isMaglev ? 1.66 + Math.sin(animTime * 4.5 + 1.4) * 0.018 : 1.68;

    if (emo || autoTeaching) {
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      rowDrops.fill(0);
      rowHolding.fill(false);
      gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying: false, time: animTime });
      gangHead.updateGang({ pitchFactor: 0.5, rowDrops, rowHolding, rowColors, emo, lockPitch: nozzleTier === 'removed' });
      gangHead.visionPod.update(dt, {
        active: autoTeaching,
        autoTeaching,
        emo,
        worldHeadY: xCarriage.position.y - 0.075,
        targetDeckY: 1.155,
        visionTier,
      });
      if (!isMaglev) dragChain.update(xCarriage.position.x);
      return;
    }

    const sortTargets = getOutputSortTargets(roles);
    if (sortTargets.length === 0) {
      xCarriage.position.x = THREE.MathUtils.lerp(xCarriage.position.x, 0.86, Math.min(1, dt * 6));
      gangHead.zPlunger.position.y = THREE.MathUtils.lerp(gangHead.zPlunger.position.y, -0.065, Math.min(1, dt * 8));
      rowDrops.fill(0);
      rowHolding.fill(false);
      gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying: false, time: animTime });
      gangHead.updateGang({ pitchFactor: 0.5, rowDrops, rowHolding, rowColors, emo: false, lockPitch: nozzleTier === 'removed' });
      gangHead.visionPod.update(dt, { active: false, autoTeaching: false, emo: false, worldHeadY: 1.605, visionTier });
      if (!isMaglev) dragChain.update(xCarriage.position.x);
      return;
    }

    const driveRate = driveTier === 'removed' ? 2.4 : driveTier === 'future' ? 5.2 : 4.0;
    const tripFloat = (phase * driveRate + 0.35) % sortTargets.length;
    const tripIdx = Math.floor(tripFloat);
    const sub = tripFloat - tripIdx;
    const target = sortTargets[tripIdx % sortTargets.length];

    // Pick from Right-Side DESOAK Exit Test Tray (`X = +0.86, Z = +0.42`) and sort selectively
    // onto dedicated `Unload Plate (80)` (`X = +0.88 ± 0.06, Y = 1.06, Z = +0.76`),
    // while `3rd Transfer (130)` delivers the completed C-Tray to the active BIN Stocker (`STK4`–`STK7`).
    const pickX = 0.86;
    const pickZOff = -0.09;
    const dropX = target.role === 'pass' ? 0.82 : target.role === 'retest' ? 0.89 : 0.95;
    const dropZOff = 0.25;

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
      xPos = THREE.MathUtils.lerp(pickX, dropX, smooth);
      zOff = THREE.MathUtils.lerp(pickZOff, dropZOff, smooth);
      pitchFactor = 1 - smooth;
      carrying = true;
    } else if (sub < 0.74) {
      const u = (sub - 0.52) / 0.22;
      xPos = dropX;
      zOff = dropZOff;
      selectivePulse = Math.sin(u * Math.PI);
      dropStroke = selectivePulse * 0.27;
      pitchFactor = 0;
      carrying = u < 0.55;
    } else {
      const u = (sub - 0.74) / 0.26;
      const smooth = u * u * (3 - 2 * u);
      xPos = THREE.MathUtils.lerp(dropX, pickX, smooth);
      zOff = THREE.MathUtils.lerp(dropZOff, pickZOff, smooth);
      pitchFactor = smooth;
      carrying = false;
    }

    xCarriage.position.x = xPos;
    gangHead.yzHead.position.z = zOff;
    gangHead.zPlunger.position.y = -0.065 - dropStroke;
    if (!isMaglev) dragChain.update(xPos);

    for (let r = 0; r < 4; r++) {
      const isMatchingRow =
        target.role === 'pass' ? r < 2 : target.role === 'retest' ? r === 2 : r === 3;
      rowColors[r] = isMatchingRow ? target.color : (r < 2 ? 0x22c55e : r === 2 ? 0xf59e0b : 0xef4444);
      rowDrops[r] = isMatchingRow ? selectivePulse * 0.042 : 0;
      rowHolding[r] = carrying ? true : (!isMatchingRow && sub >= 0.52 && sub < 0.74);
    }

    gangHead.setHeadTiers({ driveTier, nozzleTier, valveTier, carrying, time: animTime });
    gangHead.updateGang({ pitchFactor, rowDrops, rowHolding, rowColors, emo: false, lockPitch: nozzleTier === 'removed' });

    gangHead.visionPod.update(dt, {
      active: (sub >= 0.0 && sub <= 0.24) || (sub >= 0.50 && sub <= 0.76),
      autoTeaching: false,
      emo: false,
      worldHeadY: xCarriage.position.y - 0.075,
      targetDeckY: zOff > 0.1 ? 1.06 : 1.155,
      visionTier,
    });
  }

  return { group, update };
}

/**
 * 11. `output-unloader` — 4-Bay Front Modular Vertical Elevator Stocker (`STK4`–`STK7`) +
 *                         SEMES Unloader Buffer Shuttle (`X=+0.22..+0.64, Z=+0.54`) +
 *                         Dedicated `Unload Plate (80)` Working Stage + `KR101452095B1` 3rd Transfer (`130`)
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

  // --- A. SEMES Unloader Buffer / Preciser Shuttle Table (`preciser_align` 4-tier) ---
  // Positioned cleanly at `Z = +0.54` (50mm+ clearance from stocker walls `Z=+0.632` and `Unload Plate (80)` `Z=+0.76`)
  const upOut = resolveUpgradeMaterials(sharedMaterials, disposables);
  const preciserMechGroup = new THREE.Group();
  preciserMechGroup.name = 'unloader-preciser-mech';

  const bufBase = helpers.makeRoundedBox(0.42, 0.022, 0.105, 0.005, 2, sharedMaterials.structuralCharcoal, 'unloader-buffer-base');
  bufBase.position.set(0.43, 1.02, 0.54);
  preciserMechGroup.add(bufBase);

  for (const bz of [0.505, 0.575]) {
    const bRail = helpers.makeBox(0.40, 0.010, 0.009, sharedMaterials.polishedChrome);
    bRail.position.set(0.43, 1.036, bz);
    preciserMechGroup.add(bRail);
  }
  const bufServo = helpers.makeRoundedBox(0.050, 0.040, 0.062, 0.006, 2, sharedMaterials.anodizedBlue);
  bufServo.position.set(0.22, 1.042, 0.54);
  preciserMechGroup.add(bufServo);

  const bufferShuttle = new THREE.Group();
  bufferShuttle.name = 'unloader-buffer-shuttle';
  bufferShuttle.position.set(0.43, 1.048, 0.54);

  const shuttlePlateBase = helpers.makeRoundedBox(0.23, 0.014, 0.095, 0.004, 2, sharedMaterials.machinedStainless);
  bufferShuttle.add(shuttlePlateBase);

  const shuttlePlateCeramic = helpers.makeRoundedBox(0.24, 0.016, 0.100, 0.004, 2, upOut.ceramicWhite);
  shuttlePlateCeramic.visible = false;
  bufferShuttle.add(shuttlePlateCeramic);

  const nestSpecs = [
    { nx: -0.055, color: 0x22c55e },
    { nx: 0.055, color: 0xf59e0b },
  ];
  for (const ns of nestSpecs) {
    const nest = helpers.makeBox(0.092, 0.008, 0.078, sharedMaterials.esdTray);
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
        const chip = helpers.makeBox(0.018, 0.006, 0.020, cMat);
        chip.position.set(ns.nx + (c - 1) * 0.026, 0.017, (r - 0.5) * 0.028);
        bufferShuttle.add(chip);
      }
    }
  }
  preciserMechGroup.add(bufferShuttle);
  group.add(preciserMechGroup);

  const bypassArrowsGroup = new THREE.Group();
  bypassArrowsGroup.visible = false;
  for (let i = 0; i < 3; i++) {
    const arrow = helpers.makeBox(0.09, 0.008, 0.024, upOut.availableGlow);
    arrow.position.set(0.28 + i * 0.14, 1.06, 0.54);
    bypassArrowsGroup.add(arrow);
  }
  group.add(bypassArrowsGroup);

  const holoAlignGroup = new THREE.Group();
  holoAlignGroup.visible = false;
  const holoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.12, 8, 4), upOut.hologramGrid);
  holoPlane.rotation.x = -Math.PI / 2;
  holoPlane.position.set(0.43, 1.08, 0.54);
  holoAlignGroup.add(holoPlane);
  const holoRing = new THREE.Mesh(new THREE.RingGeometry(0.048, 0.062, 24), upOut.laserViolet);
  holoRing.rotation.x = -Math.PI / 2;
  holoRing.position.set(0.43, 1.09, 0.54);
  holoAlignGroup.add(holoRing);
  group.add(holoAlignGroup);

  // --- B. Dedicated `Unload Plate (80)` Working Stage with C-Tray Adjust Clamps (`X = +0.88, Y = 1.035, Z = +0.76`) ---
  const unloadPlateStage = buildWorkingStagePlate({
    name: 'sth5800-unload-plate-80',
    x: 0.88,
    y: 1.035,
    z: 0.76,
    accentColor: 0x22c55e,
    isUnload: true,
    sharedMaterials,
    disposables,
  });
  group.add(unloadPlateStage.group);

  // --- C. `KR101452095B1` Continuous Overhead 3-Transfer Linear Rail (Right Half, `Y = 0.995, Z = +0.640`) + 3rd Transfer (`130`) ---
  const transferRailRight = helpers.makeBox(1.88, 0.020, 0.026, sharedMaterials.machinedStainless, 'kr-transfer-rail-right');
  transferRailRight.position.set(0.70, 0.995, 0.640);
  group.add(transferRailRight);

  const transferRailGuideR = helpers.makeBox(1.86, 0.008, 0.010, sharedMaterials.polishedChrome);
  transferRailGuideR.position.set(0.70, 1.008, 0.648);
  group.add(transferRailGuideR);

  // 3rd Transfer (`130`): Carries sorted full C-Tray from `Unload Plate (80)` (`X = +0.88`) -> Active BIN Unload Stocker (`STK4`–`STK7`)
  const transfer3 = buildOverheadTransferGripper({
    name: 'kr-3rd-transfer-130',
    accentMat: sharedMaterials.semesBlue,
    sharedMaterials,
  });
  transfer3.group.position.set(0.88, 1.055, 0.76);
  group.add(transfer3.group);

  const TRAY_PITCH = 0.0175;
  const _ribColor = new THREE.Color();
  let outAnimTime = 0;

  function update(dt, simState) {
    outAnimTime += dt;
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const roles = getSthStockerRoles(simState);

    const rfidTier = getTier(simState, 'traceability_rfid_2d');
    const traySensorTier = getTier(simState, 'tray_optical_laser');
    const preciserTier = getTier(simState, 'preciser_align');
    const visionTier = getTier(simState, 'vision_autoteach');

    preciserMechGroup.visible = preciserTier === 'baseline' || preciserTier === 'available';
    shuttlePlateBase.visible = preciserTier === 'baseline';
    shuttlePlateCeramic.visible = preciserTier === 'available';
    bypassArrowsGroup.visible = preciserTier === 'removed' && (visionTier === 'available' || visionTier === 'future');
    holoAlignGroup.visible = preciserTier === 'future';
    if (holoAlignGroup.visible) {
      holoRing.rotation.z = outAnimTime * 2.5;
    }

    const sortTargets = getOutputSortTargets(roles);
    let activeLocalIdx = -1;
    let activeBinColor = 0x22c55e;
    let isDropping = false;
    let dropPulse = 0;

    if (sortTargets.length > 0) {
      const tripFloat = (phase * 4.0 + 0.35) % sortTargets.length;
      const tripIdx = Math.floor(tripFloat);
      const sub = tripFloat - tripIdx;
      const target = sortTargets[tripIdx % sortTargets.length];
      activeLocalIdx = target.localIdx;
      activeBinColor = target.color;
      isDropping = sub >= 0.46 && sub <= 0.78;
      dropPulse = isDropping ? Math.sin(((sub - 0.46) / 0.32) * Math.PI) : 0;
    }

    // Oscillate Unloader Buffer Shuttle cleanly at Z = +0.54
    bufferShuttle.position.x = 0.43 + Math.sin(phase * Math.PI * 4) * 0.068;

    // --- Animate `KR101452095B1` 3rd Transfer (`130`): `Unload Plate (80)` (`X = +0.88`) -> Active BIN Stocker (`STK4`–`STK7`) ---
    const unloadPlateX = 0.88;
    const binTargetX = activeLocalIdx >= 0 ? STH_BAY_X[activeLocalIdx + 3] : 0.48;
    const t3Cycle = (phase * 2.0 + 0.25) % 1.0;
    if (!emo && sortTargets.length > 0 && t3Cycle < 0.48) {
      const u = t3Cycle / 0.48;
      const smooth = u * u * (3 - 2 * u);
      transfer3.group.position.x = THREE.MathUtils.lerp(unloadPlateX, binTargetX, smooth);
      transfer3.group.position.y = 1.045 + Math.sin(u * Math.PI) * 0.028;
      transfer3.carriedTray.visible = u > 0.05 && u < 0.94;
    } else {
      const retU = Math.min(1, Math.max(0, (t3Cycle - 0.48) / 0.52));
      const smooth = retU * retU * (3 - 2 * retU);
      transfer3.group.position.x = THREE.MathUtils.lerp(binTargetX, unloadPlateX, smooth);
      transfer3.group.position.y = 1.055;
      transfer3.carriedTray.visible = false;
    }

    // Animate 4-Corner C-Tray Adjust Clamps & Active BIN Rim on `Unload Plate (80)`
    const upUnlock = !emo && t3Cycle < 0.09 ? 0.012 : 0;
    for (let c = 0; c < unloadPlateStage.clamps.length; c++) {
      const cl = unloadPlateStage.clamps[c];
      cl.group.position.x = cl.baseX + cl.cx * upUnlock;
      cl.group.position.z = cl.baseZ + cl.cz * upUnlock;
    }
    if (unloadPlateStage.statusRim.material?.emissive) {
      const rimHex = emo ? 0xef4444 : activeBinColor;
      unloadPlateStage.statusRim.material.color.setHex(rimHex);
      unloadPlateStage.statusRim.material.emissive.setHex(rimHex);
      unloadPlateStage.statusRim.material.emissiveIntensity = isDropping || stage === 7 ? 2.1 : 1.05;
    }
    if (unloadPlateStage.chipInst.material?.emissive) {
      unloadPlateStage.chipInst.material.color.setHex(activeBinColor);
      unloadPlateStage.chipInst.material.emissive.setHex(activeBinColor);
    }

    let instIdx = 0;

    for (let b = 0; b < bays.length; b++) {
      const bay = bays[b];
      const roleKey = normalizeRole(roles[bay.globalIdx]);
      syncBayRoleVisuals(bay, roleKey, headerTexCache, disposables);

      bay.rfidBasePod.visible = rfidTier === 'baseline';
      bay.rfidArchGroup.visible = rfidTier === 'available' || rfidTier === 'future';
      if (bay.rfidArchGroup.visible && bay.rfidArchTop.material?.emissive) {
        const rHex = rfidTier === 'future' ? 0xa855f7 : 0x10b981;
        bay.rfidArchTop.material.color.setHex(rHex);
        bay.rfidArchTop.material.emissive.setHex(rHex);
      }
      bay.limitSwitchGroup.visible = traySensorTier === 'removed';
      bay.heightSensorBeam.visible = traySensorTier !== 'removed';

      const activeDrop = b === activeLocalIdx ? dropPulse : 0;
      const { platY, visibleCount } = computeElevatorMotion(roleKey, phase, bay.phaseOffset, activeDrop);
      bay.elevGroup.position.y = platY;

      // Subtly actuate 4-point side tray-retaining pawls as sorted C-Trays seat into the active BIN bay
      const pawlSwing = b === activeLocalIdx && !emo ? Math.max(0, Math.sin(t3Cycle * Math.PI * 4)) * 0.24 : 0;
      for (let p = 0; p < bay.pawls.length; p++) {
        bay.pawls[p].pivot.rotation.z = bay.pawls[p].side * pawlSwing;
      }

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
