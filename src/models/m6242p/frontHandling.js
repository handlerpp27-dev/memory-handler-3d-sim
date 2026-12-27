import * as THREE from 'three';
import {
  M6242P_TEST_TRAY_DIMS,
  build512PTestTray,
  buildStockerBay,
  buildWindowSetStage,
  buildUnderDeckTransferArm,
  buildPortalGantryBeam,
  buildAdvantestGangPickerHead,
  buildBufferShuttleTable,
  buildIonizerBar,
  M6242P_STOCKER_ROLE_META,
  smoothstep,
  stageProgress,
  pingPongSmooth,
} from './geometryUtils.js';
import { getM6242PTiers, getTier, resolveUpgradeMaterials } from './upgradeKit.js';

// Module-scoped reusable scratch vector (zero per-frame allocations in feedback arc animation)
const _tmpFeedbackPos = new THREE.Vector3();

// Exact X centers of all 9 verified Advantest M6242P modular front stocker bays (ST1..ST9, GATT10006)
// Bay width 0.372m, pitch 0.39m -> outer span X: -1.746 .. +1.746 (clean 34mm margin inside ±1.77m frame)
const M6242P_BAY_CENTERS = [-1.56, -1.17, -0.78, -0.39, 0.0, 0.39, 0.78, 1.17, 1.56];
const DEFAULT_M6242P_ROLES = ['load', 'load', 'load', 'empty', 'pass', 'pass', 'pass', 'retest', 'fail'];

// Dedicated Window Set Stage X/Z positions (`306` Loader / `406` Unloader, Z = +0.542, US7642795B2)
const LOADER_WINDOW_STAGES = Object.freeze([
  { x: -1.44, z: 0.542, label: 'WindowStage_306A_Load' },
  { x: -1.04, z: 0.542, label: 'WindowStage_306B_Load' },
]);
const UNLOADER_WINDOW_STAGES = Object.freeze([
  { x: -0.18, z: 0.542, label: 'WindowStage_406_1A_UL1', ledHex: 0x22c55e },
  { x: 0.38,  z: 0.542, label: 'WindowStage_406_1B_UL1', ledHex: 0x22c55e },
  { x: 1.18,  z: 0.542, label: 'WindowStage_406_2A_UL2', ledHex: 0xf59e0b },
  { x: 1.56,  z: 0.542, label: 'WindowStage_406_2B_UL2', ledHex: 0xef4444 },
]);

function getM6242PRoles(simState) {
  const cfg = simState?.stockerConfig?.m6242p;
  if (Array.isArray(cfg) && cfg.length === 9) return cfg;
  if (Array.isArray(cfg) && cfg.length === 8) {
    // Graceful fallback if legacy 8-bay config is supplied before 9-bay config syncs
    return [cfg[0], cfg[1], cfg[2], cfg[3], cfg[4], cfg[5], cfg[5], cfg[6], cfg[7]];
  }
  return DEFAULT_M6242P_ROLES;
}

/**
 * Formats a dynamic indexed bay role label (e.g., LD1..LD3, EMP, GD1..GD3, RT, NG)
 * based on how many bays share that role across ST1..ST9.
 */
function computeM6242PRoleLabel(roles, globalIdx) {
  const roleKey = roles[globalIdx] || 'pass';
  const meta = M6242P_STOCKER_ROLE_META[roleKey] || M6242P_STOCKER_ROLE_META.pass;
  let total = 0;
  let ord = 0;
  for (let i = 0; i < roles.length; i++) {
    if (roles[i] === roleKey) {
      total++;
      if (i <= globalIdx) ord++;
    }
  }
  return total > 1 ? `${meta.short}${ord}` : meta.short;
}

/**
 * Builds the 6 front-zone ambient handling & sorting subsystems of the Advantest M6242P:
 *  01. `loader-stocker`        (ST1–ST3 Front Timing-Belt Stockers + Window 306 + Under-Deck Arm 205-L: X:-1.75..-0.59, Z:+0.44..+0.96)
 *  02. `load-complex-arm`      (Dual Complex Arm P&P Gantry picking from Window 306 -> Test Tray: X:-1.80..-0.40, Y:1.12..1.89)
 *  03. `test-tray-shuttle`     (Unified 512P Test Tray 2-Tier Shuttle: X:-1.32..+1.48, Y:0.62..1.10, Z:+0.08..+0.44)
 *  04. `align-vision-unit`     (Set Plate, Latch Opener & Vision Bridge: X:-0.30..+0.30, Y:1.12..1.62, Z:+0.08..+0.44)
 *  10. `unload-complex-arm`    (Dual Sorting Complex Arm P&P placing Test Tray -> Window 406: X:-0.34..+1.80, Y:1.12..1.89)
 *  11. `unloader-bin-stocker`  (ST4–ST9 Front Multi-BIN Stockers + Window 406 + Under-Deck Arm 205-U: X:-0.58..+1.75, Z:+0.44..+0.96)
 */

// =============================================================================
// 01. INPUT LOADER / FRONT TIMING-BELT STOCKERS (ST1–ST3) + WINDOW SET STAGES (306)
//     + UNDER-DECK TRAY TRANSFER ARM (205-L) WITH ANTI-JUMP COVER PLATE
// =============================================================================
export function buildLoaderStocker(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-loader-stocker';

  // 3 Front Vertical Timing-Belt Stocker Bays across X: -1.75 .. -0.59 (pitch 0.39m, bayW 0.372m)
  //   ST1 (LD1): Load Supply 1 — Cyan LED (#38BDF8), 24 ribbed JEDEC trays
  //   ST2 (LD2): Load Supply 2 — Cyan LED (#38BDF8), 22 ribbed JEDEC trays
  //   ST3 (LD3): Load Supply 3 — Cyan LED (#38BDF8), 21 ribbed JEDEC trays (dynamically role-switchable!)
  const baySpecs = [
    {
      centerX: M6242P_BAY_CENTERS[0],
      code: 'ST1',
      roleKey: 'load',
      role: 'LD1',
      sublabel: 'LOAD SUPPLY',
      accentHex: '#38BDF8',
      ledHex: 0x38bdf8,
      trayCount: 24,
      baseElevY: 0.25,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[1],
      code: 'ST2',
      roleKey: 'load',
      role: 'LD2',
      sublabel: 'LOAD SUPPLY',
      accentHex: '#38BDF8',
      ledHex: 0x38bdf8,
      trayCount: 22,
      baseElevY: 0.23,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[2],
      code: 'ST3',
      roleKey: 'load',
      role: 'LD3',
      sublabel: 'LOAD SUPPLY',
      accentHex: '#38BDF8',
      ledHex: 0x38bdf8,
      trayCount: 21,
      baseElevY: 0.24,
      isEmpty: false,
      bayW: 0.372,
    },
  ];

  const bays = baySpecs.map((spec) => {
    const bay = buildStockerBay(sharedMaterials, spec);
    group.add(bay.group);
    return bay;
  });

  // Upper Stocker Transfer Deck Collar spanning above ST1..ST3 (Y = 0.955, Z = 0.65..0.95)
  const adjustDeck = helpers.makeRoundedBox(1.16, 0.020, 0.29, 0.005, 2, sharedMaterials.brushedAluminum);
  adjustDeck.position.set(-1.17, 0.955, 0.80);
  group.add(adjustDeck);

  // Advantest Crimson C-Tray Transfer Frame Trim along front of Window-to-Stocker interface
  const adjustCrimson = helpers.makeRoundedBox(1.14, 0.018, 0.020, 0.004, 2, sharedMaterials.advantestCrimson);
  adjustCrimson.position.set(-1.17, 0.972, 0.655);
  group.add(adjustCrimson);

  // 2 Dedicated Loader Window Set Stages (`306-A` & `306-B`, US7642795B2) flush with working deck (Z = +0.542)
  // P&P Complex Arms pick ONLY from these Window Set Stages, never plunging into ST1..ST3!
  const windowStages = LOADER_WINDOW_STAGES.map((cfg) => {
    const ws = buildWindowSetStage(sharedMaterials, {
      centerX: cfg.x,
      y: 0.995,
      z: cfg.z,
      ledHex: 0x38bdf8,
      label: cfg.label,
    });
    group.add(ws.group);
    return ws;
  });

  // Patented Under-Deck Tray Transfer Arm (`205-L`, US6522125B1) with Overhead Anti-Jump Cover Plate
  // Shuttles single JEDEC C-Trays: Load Stocker (ST1..ST3, Z=0.78) <-> Window Set Stage 306 (Z=0.542) <-> Empty Return
  const transferArmL = buildUnderDeckTransferArm(sharedMaterials, {
    minX: -1.62,
    maxX: -0.72,
    y: 0.905,
    accentMat: sharedMaterials.advantestCrimson,
    label: 'Loader_UnderDeckArm_205L',
  });
  group.add(transferArmL.group);

  return {
    id: 'loader-stocker',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const roles = getM6242PRoles(simState);

      const s1 = stageProgress(phase, 0.0, 0.14);
      const liftPulse = pingPongSmooth(s1);
      const sortProg = stageProgress(phase, 0.76, 0.98);
      const cycleWave = Math.sin(phase * Math.PI * 2);

      // Resolve active Load bays & Empty bay X positions for Under-Deck Transfer Arm 205-L
      const leftLoads = [];
      let emptyReturnX = M6242P_BAY_CENTERS[2];
      for (let i = 0; i < 3; i++) {
        if (roles[i] === 'load') leftLoads.push(M6242P_BAY_CENTERS[i]);
        else if (roles[i] === 'empty') emptyReturnX = M6242P_BAY_CENTERS[i];
      }
      const loadSrc1X = leftLoads[0] ?? M6242P_BAY_CENTERS[0];
      const loadSrc2X = leftLoads[1] ?? loadSrc1X;
      const winAX = LOADER_WINDOW_STAGES[0].x;
      const winBX = LOADER_WINDOW_STAGES[1].x;
      const winZ = LOADER_WINDOW_STAGES[0].z;
      const stockerZ = 0.78;

      // Animate Under-Deck Transfer Arm `205-L`: Stocker -> Window 306-A -> Stocker -> Window 306-B -> Empty Return
      const armT = (phase * 1.0) % 1.0;
      let armX = loadSrc1X;
      let armY = 0.905;
      let armZ = stockerZ;
      let armHasTray = true;
      let winALift = 0;
      let winBLift = 0;
      let armClawDockIdx = -1;

      if (armT < 0.26) {
        // Extract single C-Tray from Load Stocker 1 -> deliver forward to Window Set Stage 306-A
        const k = smoothstep(0.0, 0.26, armT);
        armX = THREE.MathUtils.lerp(loadSrc1X, winAX, k);
        armZ = THREE.MathUtils.lerp(stockerZ, winZ, k);
        armY = 0.905 + (k > 0.78 ? ((k - 0.78) / 0.22) * 0.042 : 0);
        armHasTray = true;
        winALift = k > 0.78 ? ((k - 0.78) / 0.22) * 0.012 : 0;
        if (k < 0.22) armClawDockIdx = 0;
      } else if (armT < 0.50) {
        // Return empty under-deck from 306-A -> Load Stocker 2
        const k = smoothstep(0.26, 0.50, armT);
        armX = THREE.MathUtils.lerp(winAX, loadSrc2X, k);
        armZ = THREE.MathUtils.lerp(winZ, stockerZ, k);
        armY = 0.905;
        armHasTray = false;
        if (k > 0.78) armClawDockIdx = 1;
      } else if (armT < 0.76) {
        // Deliver fresh C-Tray from Load Stocker 2 -> Window Set Stage 306-B
        const k = smoothstep(0.50, 0.76, armT);
        armX = THREE.MathUtils.lerp(loadSrc2X, winBX, k);
        armZ = THREE.MathUtils.lerp(stockerZ, winZ, k);
        armY = 0.905 + (k > 0.78 ? ((k - 0.78) / 0.22) * 0.042 : 0);
        armHasTray = true;
        winBLift = k > 0.78 ? ((k - 0.78) / 0.22) * 0.012 : 0;
      } else {
        // Return emptied C-Tray from Window 306-B -> Empty/Transfer Stocker position
        const k = smoothstep(0.76, 1.0, armT);
        armX = THREE.MathUtils.lerp(winBX, emptyReturnX, k);
        armZ = THREE.MathUtils.lerp(winZ, stockerZ, k);
        armY = 0.905;
        armHasTray = true;
        if (k > 0.78) armClawDockIdx = 2;
      }
      transferArmL.setPose(armX, armY, armZ, armHasTray);

      // Update Loader Window Set Stages `306-A` & `306-B`
      windowStages[0].setState({
        liftOffset: winALift,
        trayVisible: true,
        colorHex: emo ? 0xef4444 : 0x38bdf8,
        intensity: emo ? 0.5 : 1.25 + 0.45 * Math.sin(elapsed * 6),
      });
      windowStages[1].setState({
        liftOffset: winBLift,
        trayVisible: true,
        colorHex: emo ? 0xef4444 : 0x38bdf8,
        intensity: emo ? 0.5 : 1.25 + 0.45 * Math.sin(elapsed * 6 + 1.5),
      });

      // Update ST1..ST3 dynamic roles, traceability RFID gates, 4-point side retaining claws, elevators, and LEDs
      const tiers = getM6242PTiers(simState);
      const traceTier = getTier(tiers, 'traceability_rfid_2d');

      for (let i = 0; i < bays.length; i++) {
        const b = bays[i];
        const role = roles[i];
        const label = computeM6242PRoleLabel(roles, i);
        b.applyRole(role, label);
        b.applyTraceabilityTier(traceTier, elapsed);

        // Engage 4-point side tray-retaining claws when isolating top tray for under-deck transfer arm
        const clawEngaged = armClawDockIdx === i ? 0.15 : 1.0;
        b.setClawEngage(clawEngaged, elapsed);

        if (role === 'load') {
          // ▲ Rise-feed upward (supplying trays up to under-deck transfer arm 205-L)
          const phaseLift = i === 0 ? liftPulse * 0.14 + Math.max(0, cycleWave) * 0.03 : (0.5 + 0.5 * Math.sin(phase * Math.PI * 2 + i * 1.1)) * 0.10;
          b.elevGroup.position.y = 0.24 + phaseLift;
        } else if (role === 'empty') {
          // ⇅ Neutral buffer oscillation
          b.elevGroup.position.y = 0.25 + (1 - liftPulse) * 0.08 + Math.sin(phase * Math.PI * 2 + i) * 0.02;
        } else {
          // ▼ Descend-accumulate downward (reassigned to Pass/Retest/Fail BIN!)
          const wave = Math.sin(phase * Math.PI * 2 + i * 0.9) * 0.022;
          b.elevGroup.position.y = 0.33 + wave - pingPongSmooth(sortProg) * 0.095;
        }

        const mat = b.ledStrip.material;
        if (!mat) continue;
        if (emo) {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 0.45 + 0.95 * Math.sin(elapsed * 9);
        } else {
          const isActive =
            (role === 'load' && phase < 0.42) ||
            (role === 'empty' && phase >= 0.80) ||
            ((role === 'pass' || role === 'retest' || role === 'fail') && sortProg > 0);
          mat.emissive.setHex(b.ledHex);
          mat.emissiveIntensity = isActive ? 1.65 + 0.55 * Math.sin(elapsed * 8 + i) : 0.72;
        }
      }
    },
    dispose() {
      for (const b of bays) b.dispose();
      for (const ws of windowStages) ws.dispose();
    },
  };
}

// =============================================================================
// 02. LOADING DUAL COMPLEX ARM P&P GANTRY (16-SPINDLE GANG PICKER × 2 = 32 SPINDLES,
//     REPLACE UNIT N-PITCH SH4-913993, SMC SOLENOID BANK, BUFFER UNIT & IONIZER)
// =============================================================================
export function buildLoadComplexArm(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-load-complex-arm';
  const ownedMaterials = [];
  const up = resolveUpgradeMaterials(sharedMaterials);

  // Bounds: X: -1.80..-0.40, Y: 1.12..1.89, Z: +0.12..+0.88 (cleanly clears UL-1 gantry at -0.34)
  const portal = buildPortalGantryBeam(sharedMaterials, {
    spanW: 1.38,
    centerX: -1.09,
    railY: 1.81,
    beamMat: sharedMaterials.brushedAluminum,
    trimMat: sharedMaterials.advantestCrimson,
    endBlockMat: sharedMaterials.advantestTrimCharcoal,
    servoSide: 'left',
    servoCapMat: sharedMaterials.advantestCrimson,
    dragLinkCount: 20,
  });
  group.add(portal.group);

  // Verified GATT10006 `Buffer Unit` Pre-Staging Shuttle Table cleanly beside Window 306-B (X=-0.58, Z=+0.542)
  const loadBuffer = buildBufferShuttleTable(sharedMaterials, {
    centerX: -0.58,
    y: 1.015,
    z: 0.542,
    width: 0.34,
    accentMat: sharedMaterials.advantestCrimson,
    ledHex: 0x38bdf8,
  });
  group.add(loadBuffer.group);

  // Verified GATT10006 Overhead ESD `Ionizer Kit (SH4-913885)` — Left Handling Span
  const loadIonizer = buildIonizerBar(sharedMaterials, {
    spanW: 1.38,
    centerX: -1.09,
    y: 1.66,
    z: 0.865,
    pinCount: 9,
  });
  group.add(loadIonizer.group);

  // Twin Independent 16-Spindle (`2×8`) Gang Picker Complex Arms (32 spindles total on Loader!)
  const armA = buildAdvantestGangPickerHead(sharedMaterials, {
    label: 'Load_ComplexArm_A_16P',
    bridgeMat: sharedMaterials.advantestPanelSilver,
    accentMat: sharedMaterials.advantestCrimson,
    headTrimMat: sharedMaterials.advantestCrimson,
    bridgeY: 1.72,
    initialLedHex: 0x38bdf8,
    chipMode: 'load',
  });
  const armB = buildAdvantestGangPickerHead(sharedMaterials, {
    label: 'Load_ComplexArm_B_16P',
    bridgeMat: sharedMaterials.advantestChassisGray,
    accentMat: sharedMaterials.advantestBlue,
    headTrimMat: sharedMaterials.advantestBlue,
    bridgeY: 1.72,
    initialLedHex: 0x38bdf8,
    chipMode: 'load',
  });
  armA.carriage.position.x = -1.32;
  armB.carriage.position.x = -0.60;
  group.add(armA.carriage, armB.carriage);

  // ---------------------------------------------------------------------------
  // FUTURE-ONLY (`vision_autoteach === 'future'`) Loader DVS Event-Cam (`1µs`)
  // + Multi-Direction DFP 3D Warpage Pre-Screen Fringe Arch (HIDDEN in baseline/removed/available!)
  // Positioned over loading corridor (X: -1.46..-0.70, Z: +0.43, Y: 1.03..1.23) cleanly below arm transit!
  // ---------------------------------------------------------------------------
  const futureLoaderVisionGroup = new THREE.Group();
  futureLoaderVisionGroup.name = 'Future_Loader_DVS_DFP_PreScreen';
  futureLoaderVisionGroup.visible = false;

  const dfpCenterX = -1.08;
  const dfpZ = 0.43;
  for (const px of [-1.46, -0.70]) {
    const post = helpers.makeRoundedBox(0.028, 0.16, 0.032, 0.004, 2, up.piezoViolet);
    post.position.set(px, 1.11, dfpZ);
    futureLoaderVisionGroup.add(post);
  }
  const dfpBar = helpers.makeRoundedBox(0.80, 0.036, 0.056, 0.006, 2, up.maglevDeck);
  dfpBar.position.set(dfpCenterX, 1.19, dfpZ);
  futureLoaderVisionGroup.add(dfpBar);

  const dfpGlowTrim = helpers.makeBox(0.76, 0.009, 0.060, up.maglevCoil);
  dfpGlowTrim.position.set(dfpCenterX, 1.21, dfpZ);
  futureLoaderVisionGroup.add(dfpGlowTrim);

  // Dual Multi-Direction DFP Fringe Projector Emitting Lenses
  for (const lx of [-1.26, -0.90]) {
    const projLens = helpers.makeCyl(0.015, 0.013, 0.022, 14, up.piezoViolet);
    projLens.position.set(lx, 1.164, dfpZ);
    futureLoaderVisionGroup.add(projLens);
  }

  // Compact DVS Neuromorphic Event-Camera (`1µs`) Micro-Pod perched on DFP bridge center
  const dvsBody = helpers.makeRoundedBox(0.092, 0.052, 0.068, 0.006, 2, sharedMaterials.darkMatte);
  dvsBody.position.set(dfpCenterX, 1.236, dfpZ + 0.006);
  futureLoaderVisionGroup.add(dvsBody);

  const dvsCollar = helpers.makeBox(0.096, 0.012, 0.072, up.piezoViolet);
  dvsCollar.position.set(dfpCenterX, 1.258, dfpZ + 0.006);
  futureLoaderVisionGroup.add(dvsCollar);

  const dvsLens = helpers.makeCyl(0.016, 0.014, 0.026, 14, sharedMaterials.siliconDie);
  dvsLens.rotation.x = 0.35;
  dvsLens.position.set(dfpCenterX, 1.232, dfpZ + 0.044);
  futureLoaderVisionGroup.add(dvsLens);

  const dvsPulseMat = helpers.createLedMaterial(0x22d3ee, 2.0);
  ownedMaterials.push(dvsPulseMat);
  const dvsPulseLed = helpers.makeBox(0.036, 0.010, 0.008, dvsPulseMat);
  dvsPulseLed.position.set(dfpCenterX, 1.246, dfpZ + 0.042);
  futureLoaderVisionGroup.add(dvsPulseLed);

  // Sweeping Multi-Direction DFP 3D Warpage Pre-Screen Fringe Sheet + Deck Projection
  const dfpSheetMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(dfpSheetMat);
  const dfpFringeSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.14), dfpSheetMat);
  dfpFringeSheet.position.set(dfpCenterX, 1.10, dfpZ);
  futureLoaderVisionGroup.add(dfpFringeSheet);

  const dfpFootprintMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(dfpFootprintMat);
  const dfpFootprint = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.032), dfpFootprintMat);
  dfpFootprint.rotation.x = -Math.PI / 2;
  dfpFootprint.position.set(dfpCenterX, 1.032, dfpZ);
  futureLoaderVisionGroup.add(dfpFootprint);
  group.add(futureLoaderVisionGroup);

  function updateSingleArm(arm, localT, pickWindowX, elapsed, emo, tierOpts) {
    // Picks 2×8=16 DRAM chips from dedicated Loader Window Set Stages `306-A/B` (Z = +0.542) —
    // NEVER plunging directly into front stockers ST1..ST3 (Z = +0.80)! — and places onto
    // unified 512P Test Tray Load Bed (X = -0.58, Z = +0.26) while expanding Replace Unit pitch!
    const pickZ = 0.542;
    const placeX = -0.58;
    const placeZ = 0.26;
    const isMaglev = tierOpts.gantryTier === 'future';
    const isRemovedGantry = tierOpts.gantryTier === 'removed';
    const hoverBob = isMaglev ? Math.sin(elapsed * 7.2 + pickWindowX) * 0.018 : 0;
    const highY = (isMaglev ? 1.56 : 1.54) + hoverBob;
    const lowY = 1.21;

    // Slightly stiffer/slower motion profile when gantry_drive === 'removed' (belt-stepper)
    const effT = isRemovedGantry ? Math.floor(localT * 18) / 18 : localT;

    let x = pickWindowX;
    let y = highY;
    let z = pickZ;
    let pitchFactor = 0;
    let carrying = false;

    if (effT < 0.18) {
      const k = pingPongSmooth(effT / 0.18);
      x = pickWindowX;
      z = pickZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 0;
      carrying = effT > 0.09;
    } else if (effT < 0.52) {
      const k = smoothstep(0.18, 0.52, effT);
      x = THREE.MathUtils.lerp(pickWindowX, placeX, k);
      z = THREE.MathUtils.lerp(pickZ, placeZ, k);
      y = highY + Math.sin(k * Math.PI) * 0.028;
      pitchFactor = k;
      carrying = true;
    } else if (effT < 0.70) {
      const k = pingPongSmooth((effT - 0.52) / 0.18);
      x = placeX;
      z = placeZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 1;
      carrying = effT < 0.61;
    } else {
      const k = smoothstep(0.70, 1.0, effT);
      x = THREE.MathUtils.lerp(placeX, pickWindowX, k);
      z = THREE.MathUtils.lerp(placeZ, pickZ, k);
      y = highY + Math.sin(k * Math.PI) * 0.022;
      pitchFactor = 1 - k;
      carrying = false;
    }

    arm.carriage.position.x = x;
    arm.headPivot.position.set(0, y, z);
    arm.updatePlungers(pitchFactor, carrying, 0x00e5ff, emo, tierOpts);

    const ledMat = arm.statusLed.material;
    if (ledMat) {
      if (emo) {
        ledMat.emissive.setHex(0xef4444);
        ledMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(elapsed * 8);
      } else if (isMaglev) {
        ledMat.emissive.setHex(carrying ? 0x22d3ee : 0xa855f7);
        ledMat.emissiveIntensity = carrying ? 1.9 : 1.1;
      } else {
        // Left Loading arm stays distinctively Cyan/Blue (never Pass-Green!)
        ledMat.emissive.setHex(carrying ? 0x00e5ff : 0x38bdf8);
        ledMat.emissiveIntensity = carrying ? 1.65 : 0.75;
      }
    }
  }

  return {
    id: 'load-complex-arm',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const roles = getM6242PRoles(simState);
      const cycleCount = simState?.metrics?.m6242p?.cycleCount ?? 0;
      const tiers = getM6242PTiers(simState);
      const gantryTier = getTier(tiers, 'gantry_drive');
      const nozzleTier = getTier(tiers, 'nozzle_z_pitch');
      const vacTier = getTier(tiers, 'vacuum_valve_sensor');
      const preciserTier = getTier(tiers, 'preciser_align');
      const visionTier = getTier(tiers, 'vision_autoteach');

      const tierOpts = { gantryTier, nozzleTier, vacTier, elapsed };
      portal.applyTier(gantryTier, elapsed);

      // Future-only (`vision_autoteach === 'future'`) DVS Event-Cam + DFP 3D Warpage Pre-Screen Arch
      // Strictly hidden in baseline, removed, and available!
      const showFutureLoaderVision = visionTier === 'future';
      futureLoaderVisionGroup.visible = showFutureLoaderVision;
      if (showFutureLoaderVision) {
        const sweepOff = emo ? 0 : Math.sin(elapsed * 7.2) * 0.065;
        dfpFringeSheet.position.z = dfpZ + sweepOff;
        dfpFootprint.position.z = dfpZ + sweepOff;
        dfpFringeSheet.visible = !emo;
        dfpFootprint.visible = !emo;
        if (dfpFringeSheet.material) {
          dfpFringeSheet.material.color.setHex(Math.sin(elapsed * 9.0) > 0 ? 0x22d3ee : 0xa855f7);
          dfpFringeSheet.material.opacity = 0.24 + 0.16 * Math.abs(Math.sin(elapsed * 11));
        }
        if (dvsPulseLed.material) {
          if (emo) {
            dvsPulseLed.material.emissive.setHex(0xef4444);
            dvsPulseLed.material.emissiveIntensity = 0.4;
          } else {
            // Fast 1µs neuromorphic event-stream pulse indicator
            const pulse = 0.5 + 0.5 * Math.sin(elapsed * 26);
            dvsPulseLed.material.emissive.setHex(pulse > 0.55 ? 0x22d3ee : 0xe879f9);
            dvsPulseLed.material.emissiveIntensity = 1.2 + pulse * 1.4;
          }
        }
      }

      // Pick alternately from dedicated Loader Window Set Stages `306-A` (-1.44) & `306-B` (-1.04)
      const step = cycleCount + Math.floor(phase * 2);
      const pickXA = LOADER_WINDOW_STAGES[step % LOADER_WINDOW_STAGES.length].x;
      const pickXB = LOADER_WINDOW_STAGES[(step + 1) % LOADER_WINDOW_STAGES.length].x;

      const tA = (phase * 2.0 + 0.72) % 1.0;
      const tB = (tA + 0.5) % 1.0;
      updateSingleArm(armA, tA, pickXA, elapsed, emo, tierOpts);
      updateSingleArm(armB, tB, pickXB, elapsed, emo, tierOpts);

      // Flex articulated U-loop drag-chain with primary carriage + animate Buffer & Ionizer
      portal.updateDragChain(armA.carriage.position.x);
      loadBuffer.group.visible = preciserTier !== 'removed';
      if (loadBuffer.group.visible) loadBuffer.update(phase, elapsed, emo);
      loadIonizer.update(elapsed, emo, preciserTier);
    },
    dispose() {
      up.dispose();
      portal.dispose();
      armA.dispose();
      armB.dispose();
      loadBuffer.dispose();
      loadIonizer.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 03. 512P TEST TRAY & 2-TIER CIRCULATION SHUTTLE / RETURN LOOP
//     Bright metallic rails + directional guide LEDs + 5 visibly circulating
//     machined-metallic 512P Test Trays (Loading fill -> Soak transfer ->
//     Unloading BIN-coded drain -> 2 Empty metallic trays returning Right->Left!)
// =============================================================================
export function buildTestTrayShuttle(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-test-tray-shuttle';

  const ownedMaterials = [];
  const ownedTrays = [];

  // Bounds: X: -1.32..+1.48, Y: 0.62..1.10, Z: +0.08..+0.44 (cleanly clears Window Stages 306/406 at Z=+0.542!)
  const midZ = 0.26;

  // Heavy structural shuttle stanchions
  for (const sx of [-1.02, -0.34, 0.34, 1.24]) {
    for (const sz of [0.095, 0.425]) {
      const leg = helpers.makeBox(0.032, 0.42, 0.032, sharedMaterials.structuralCharcoal);
      leg.position.set(sx, 0.82, sz);
      group.add(leg);
    }
  }

  // Bright Machined Stainless Upper & Lower Circulation Guide Rails (X: -1.07..+1.47, supporting Dual Unload Beds!)
  for (const deckY of [0.71, 0.985]) {
    for (const sz of [0.095, 0.425]) {
      const rail = helpers.makeRoundedBox(2.54, 0.030, 0.028, 0.005, 2, sharedMaterials.machinedStainless);
      rail.position.set(0.20, deckY - 0.016, sz);
      group.add(rail);

      const chromeTop = helpers.makeBox(2.52, 0.010, 0.016, sharedMaterials.polishedChrome);
      chromeTop.position.set(0.20, deckY + 0.002, sz);
      group.add(chromeTop);
    }
  }

  // Glowing Directional Motion Guide LED Chevrons along Upper (Cyan) & Lower Return (Amber) Tracks
  const upperGuideLeds = [];
  const lowerReturnLeds = [];
  for (let i = 0; i < 6; i++) {
    const gx = -0.85 + i * 0.34;
    const upMat = helpers.createLedMaterial(0x38bdf8, 1.1);
    ownedMaterials.push(upMat);
    const upLed = helpers.makeBox(0.14, 0.009, 0.010, upMat);
    upLed.position.set(gx, 0.988, 0.436);
    group.add(upLed);
    upperGuideLeds.push(upLed);

    const lowMat = helpers.createLedMaterial(0xf59e0b, 1.0);
    ownedMaterials.push(lowMat);
    const lowLed = helpers.makeBox(0.14, 0.009, 0.010, lowMat);
    lowLed.position.set(gx, 0.712, 0.436);
    group.add(lowLed);
    lowerReturnLeds.push(lowLed);
  }

  // Polished steel conveyor rollers along upper and lower tiers (X: -0.96..+1.36)
  const rollerGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.32, 12);
  rollerGeo.rotateX(Math.PI / 2);
  for (const deckY of [0.692, 0.968]) {
    for (let rx = -0.96; rx <= 1.36; rx += 0.19) {
      const roller = new THREE.Mesh(rollerGeo, sharedMaterials.polishedChrome);
      roller.position.set(rx, deckY, midZ);
      group.add(roller);
    }
  }

  // Left & Right End Vertical Transfer Elevators (connecting Lower Empty Return <-> Upper Working Deck)
  const leftLift = helpers.makeRoundedBox(0.048, 0.030, 0.35, 0.005, 2, sharedMaterials.advantestCrimson);
  leftLift.position.set(-1.05, 0.84, midZ);
  group.add(leftLift);

  const rightLift = helpers.makeRoundedBox(0.048, 0.030, 0.35, 0.005, 2, sharedMaterials.advantestBlue);
  rightLift.position.set(1.48, 0.84, midZ);
  group.add(rightLift);

  // Rear Transfer Bridges connecting Loading -> Soak Intake (X=-1.22) & Desoak Exit -> Dual Unload Beds (X=+1.20)
  for (const cx of [-1.22, 1.20]) {
    for (const dx of [-0.21, 0.21]) {
      const bridgeRail = helpers.makeBox(0.024, 0.026, 0.36, sharedMaterials.machinedStainless);
      bridgeRail.position.set(cx + dx, 0.975, 0.16);
      group.add(bridgeRail);
    }
  }

  // ---------------------------------------------------------------------------
  // 6 Unified-Scale (`M6242P_TEST_TRAY_DIMS`: 0.50m × 0.32m × 0.028m) 512P Carrier Test Trays!
  // Zero size-morph anywhere across Front Shuttle, Soak, Test Site Contact, or Desoak!
  // ---------------------------------------------------------------------------
  // 1. Loading Bed Test Tray (TFE 32×16 = 512P, 4×2 modular 8×8 insert blocks!)
  const loadTray = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: true,
    showLatches: true,
    mode: 'loading',
    name: 'TestTray_LoadBed_512P',
  });
  loadTray.group.position.set(-0.58, 1.006, midZ);
  group.add(loadTray.group);
  ownedTrays.push(loadTray);

  // 2. Loaded Transfer Tray sliding cleanly from Loading -> Soak Chamber rear intake bridge!
  const transferInTray = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: true,
    showLatches: true,
    mode: 'loading',
    name: 'TestTray_TransferToSoak_512P',
  });
  transferInTray.group.position.set(-1.22, 1.005, 0.24);
  group.add(transferInTray.group);
  ownedTrays.push(transferInTray);

  // 3A & 3B. TWO Staged Tested Test Trays at Right Unloading Zone (unified 0.50m×0.32m, clean 8cm gap!):
  //   - Unload Bed 1 (X = +0.62, Z = +0.26): served by Unloader 1 (UL-1 · Pass Priority)
  //   - Unload Bed 2 (X = +1.20, Z = +0.26): directly in front of Desoak exit, served by Unloader 2 (UL-2 · Multi-BIN)
  const unloadTray1 = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: true,
    showLatches: true,
    mode: 'sorting',
    name: 'TestTray_UnloadBed1_512P',
  });
  unloadTray1.group.position.set(0.62, 1.006, midZ);
  group.add(unloadTray1.group);
  ownedTrays.push(unloadTray1);

  const unloadTray2 = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: true,
    showLatches: true,
    mode: 'sorting',
    name: 'TestTray_UnloadBed2_512P',
  });
  unloadTray2.group.position.set(1.20, 1.006, midZ);
  group.add(unloadTray2.group);
  ownedTrays.push(unloadTray2);

  // 4 & 5. TWO Clearly EMPTY Bright-Metallic 32×16 (512P) Test Trays rolling Right -> Left on Lower Return Track!
  const returnTrayA = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: false,
    showLatches: true,
    mode: 'empty',
    name: 'TestTray_EmptyReturn_A',
  });
  returnTrayA.group.position.set(0.28, 0.732, midZ);
  group.add(returnTrayA.group);
  ownedTrays.push(returnTrayA);

  const returnTrayB = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
    populated: false,
    showLatches: true,
    mode: 'empty',
    name: 'TestTray_EmptyReturn_B',
  });
  returnTrayB.group.position.set(-0.48, 0.732, midZ);
  group.add(returnTrayB.group);
  ownedTrays.push(returnTrayB);

  // ---------------------------------------------------------------------------
  // `tray_optical_laser` 4-Tier Sensor Hardware across Test Tray Shuttle:
  //   - removed   : Mechanical limit-switch roller blocks + pulsing red jam-risk dots
  //   - available : 3D Laser Line Profiler bridge (LJ-X8000 class) + sweeping cyan-emerald laser line
  //   - future    : Inline White-Light Interferometer (WLI) 4D Warpage Scanner arch + violet-cyan bands
  // ---------------------------------------------------------------------------
  const up = resolveUpgradeMaterials(sharedMaterials);

  const removedLimitGroup = new THREE.Group();
  removedLimitGroup.visible = false;
  const jamDots = [];
  for (const lx of [-0.62, 0.0, 0.62, 1.12]) {
    const swBox = helpers.makeBox(0.055, 0.036, 0.036, up.removedSteel);
    swBox.position.set(lx, 0.995, 0.436);
    removedLimitGroup.add(swBox);
    const jamMat = helpers.createLedMaterial(0xef4444, 1.6);
    ownedMaterials.push(jamMat);
    const dot = helpers.makeBox(0.018, 0.014, 0.010, jamMat);
    dot.position.set(lx, 1.018, 0.444);
    removedLimitGroup.add(dot);
    jamDots.push(dot);
  }
  group.add(removedLimitGroup);

  // Available (TRL 9): LJ-X8000 Class 3D Laser Line Profiler Bridge spanning Load & Unload shuttle
  const availableProfilerGroup = new THREE.Group();
  availableProfilerGroup.visible = false;
  const profilerLasers = [];
  for (const px of [-0.58, 0.62]) {
    for (const sz of [0.095, 0.425]) {
      const leg = helpers.makeBox(0.024, 0.16, 0.024, up.availableEmerald);
      leg.position.set(px, 1.06, sz);
      availableProfilerGroup.add(leg);
    }
    const headBar = helpers.makeRoundedBox(0.075, 0.048, 0.36, 0.006, 2, sharedMaterials.structuralCharcoal);
    headBar.position.set(px, 1.14, midZ);
    availableProfilerGroup.add(headBar);

    const emStrip = helpers.makeBox(0.080, 0.012, 0.32, up.availableGlow);
    emStrip.position.set(px, 1.168, midZ);
    availableProfilerGroup.add(emStrip);

    const lineMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ownedMaterials.push(lineMat);
    const laserSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.14), lineMat);
    laserSheet.rotation.y = Math.PI / 2;
    laserSheet.position.set(px, 1.07, midZ);
    const laserLine = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.32), lineMat);
    laserLine.rotation.x = -Math.PI / 2;
    laserLine.position.set(px, 1.024, midZ);
    availableProfilerGroup.add(laserLine);
    profilerLasers.push({ baseX: px, line: laserLine, sheet: laserSheet });
    availableProfilerGroup.add(laserSheet);
  }
  group.add(availableProfilerGroup);

  // Future (TRL 5-7): Inline White-Light Interferometer (WLI) 4D Warpage Scanner Arch
  const futureWliGroup = new THREE.Group();
  futureWliGroup.visible = false;
  const wliBands = [];
  for (const wx of [-0.58, 0.62]) {
    for (const sz of [0.09, 0.43]) {
      const archPost = helpers.makeRoundedBox(0.032, 0.20, 0.032, 0.005, 2, up.piezoViolet);
      archPost.position.set(wx, 1.08, sz);
      futureWliGroup.add(archPost);
    }
    const archTop = helpers.makeRoundedBox(0.095, 0.055, 0.38, 0.008, 2, up.maglevDeck);
    archTop.position.set(wx, 1.18, midZ);
    futureWliGroup.add(archTop);

    const wliGlowBar = helpers.makeBox(0.10, 0.014, 0.34, up.maglevCoil);
    wliGlowBar.position.set(wx, 1.21, midZ);
    futureWliGroup.add(wliGlowBar);

    const bandMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ownedMaterials.push(bandMat);
    const bandPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.31), bandMat);
    bandPlane.rotation.x = -Math.PI / 2;
    bandPlane.position.set(wx, 1.028, midZ);
    futureWliGroup.add(bandPlane);

    const vertVeilMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    ownedMaterials.push(vertVeilMat);
    const vertVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), vertVeilMat);
    vertVeil.rotation.y = Math.PI / 2;
    vertVeil.position.set(wx, 1.095, midZ);
    futureWliGroup.add(vertVeil);

    wliBands.push({ baseX: wx, band: bandPlane, veil: vertVeil });
  }
  group.add(futureWliGroup);

  return {
    id: 'test-tray-shuttle',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const tiers = getM6242PTiers(simState);
      const trayLaserTier = getTier(tiers, 'tray_optical_laser');

      // Toggle `tray_optical_laser` 4-tier visuals
      const isRemovedLaser = trayLaserTier === 'removed';
      removedLimitGroup.visible = isRemovedLaser;
      availableProfilerGroup.visible = trayLaserTier === 'available';
      futureWliGroup.visible = trayLaserTier === 'future';

      if (isRemovedLaser) {
        for (let i = 0; i < jamDots.length; i++) {
          const jm = jamDots[i].material;
          if (jm) jm.emissiveIntensity = 0.6 + 1.1 * Math.abs(Math.sin(elapsed * 7 + i));
        }
      } else if (trayLaserTier === 'available') {
        for (let i = 0; i < profilerLasers.length; i++) {
          const p = profilerLasers[i];
          const sweep = Math.sin(elapsed * 5.2 + i * 1.5) * 0.19;
          p.line.position.x = p.baseX + sweep;
          p.sheet.position.x = p.baseX + sweep;
        }
      } else if (trayLaserTier === 'future') {
        for (let i = 0; i < wliBands.length; i++) {
          const w = wliBands[i];
          const sweep = Math.sin(elapsed * 6.5 + i * 1.7) * 0.18;
          w.veil.position.x = w.baseX + sweep;
          if (w.band.material) {
            w.band.material.color.setHex(Math.sin(elapsed * 5 + i) > 0 ? 0xa855f7 : 0x22d3ee);
            w.band.material.opacity = 0.24 + 0.22 * Math.abs(Math.sin(elapsed * 6 + i));
          }
        }
      }

      // 1. Loading Bed Tray: fills progressively during Stages 1-3, shifts slightly toward center Vision Alignment
      const fillProg = THREE.MathUtils.clamp(0.18 + stageProgress(phase, 0.02, 0.28) * 0.82, 0.18, 1.0);
      loadTray.setFillRatio(phase > 0.92 ? 0.18 : fillProg, false);
      const alignShift = pingPongSmooth(stageProgress(phase, 0.21, 0.34)) * 0.16;
      loadTray.group.position.set(-0.58 + alignShift, 1.006, midZ);

      // 2. Transfer-to-Soak Tray: visibly glides rearward along the transfer bridge into Soak intake (Stage 4)
      const soakFeed = pingPongSmooth(stageProgress(phase, 0.30, 0.46));
      transferInTray.group.position.set(
        THREE.MathUtils.lerp(-1.18, -1.26, soakFeed),
        1.005,
        THREE.MathUtils.lerp(0.26, 0.14, soakFeed)
      );

      // 3A & 3B. Dual Unloading Bed BIN-Coded Trays:
      //   Bed 2 (X=+1.20) glides straight out of RIGHT-side DESOAK exit (Z: +0.12 -> +0.26) in Stage 7;
      //   Bed 1 (X=+0.62) stages in parallel; both drain progressively during Stage 8-9 as UL-1 & UL-2 sort!
      const desoakExit = pingPongSmooth(stageProgress(phase, 0.66, 0.80));
      unloadTray2.group.position.set(1.20, 1.006, THREE.MathUtils.lerp(midZ, 0.12, desoakExit));
      unloadTray1.group.position.set(0.62, 1.006, midZ - desoakExit * 0.05);

      const drainProg1 = stageProgress(phase, 0.74, 0.96);
      const drainProg2 = stageProgress(phase, 0.78, 0.98);
      unloadTray1.setFillRatio(1.0 - drainProg1 * 0.84, false);
      unloadTray2.setFillRatio(1.0 - drainProg2 * 0.84, true);

      // 4 & 5. Two Empty Metallic Test Trays continuously circulating Right (+1.18) -> Left (-0.74) along lower track!
      const tA = (phase + 0.0) % 1.0;
      const tB = (phase + 0.5) % 1.0;

      const xA = THREE.MathUtils.lerp(1.18, -0.74, tA);
      const yA = 0.732 + (tA > 0.90 ? ((tA - 0.90) / 0.10) * 0.14 : tA < 0.08 ? ((0.08 - tA) / 0.08) * 0.14 : 0);
      returnTrayA.group.position.set(xA, yA, midZ);

      const xB = THREE.MathUtils.lerp(1.18, -0.74, tB);
      const yB = 0.732 + (tB > 0.90 ? ((tB - 0.90) / 0.10) * 0.14 : tB < 0.08 ? ((0.08 - tB) / 0.08) * 0.14 : 0);
      returnTrayB.group.position.set(xB, yB, midZ);

      leftLift.position.y = 0.74 + Math.max(tA > 0.88 ? (tA - 0.88) / 0.12 : 0, tB > 0.88 ? (tB - 0.88) / 0.12 : 0) * 0.24;
      rightLift.position.y = 0.96 - Math.max(tA < 0.12 ? tA / 0.12 : 0, tB < 0.12 ? tB / 0.12 : 0) * 0.22;

      // Running directional chase pulse on upper & lower guide LEDs (hidden when optical sensors removed)
      for (let i = 0; i < upperGuideLeds.length; i++) {
        upperGuideLeds[i].visible = !isRemovedLaser;
        lowerReturnLeds[i].visible = !isRemovedLaser;
        if (isRemovedLaser) continue;
        const upMat = upperGuideLeds[i].material;
        if (upMat) {
          if (emo) {
            upMat.emissive.setHex(0xef4444);
            upMat.emissiveIntensity = 0.35;
          } else {
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.0 - i * 0.9);
            upMat.emissive.setHex(trayLaserTier === 'future' ? 0xa855f7 : trayLaserTier === 'available' ? 0x10b981 : 0x38bdf8);
            upMat.emissiveIntensity = 0.45 + wave * 1.15;
          }
        }
        const lowMat = lowerReturnLeds[i].material;
        if (lowMat) {
          if (emo) {
            lowMat.emissive.setHex(0xef4444);
            lowMat.emissiveIntensity = 0.35;
          } else {
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.5 + i * 0.9);
            lowMat.emissive.setHex(0xf59e0b);
            lowMat.emissiveIntensity = 0.40 + wave * 1.15;
          }
        }
      }
    },
    dispose() {
      up.dispose();
      for (const t of ownedTrays) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 04. MECHANICAL ALIGNMENT UNIT: SET PLATE, LATCH OPENER, REPLACE UNIT (N-PITCH)
//     & OPTIONAL UPGRADE VISION BRIDGE (M6242/M6243 Baseline = NO Vision Camera!)
// =============================================================================
export function buildAlignVisionUnit(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-align-vision-unit';

  const ownedMaterials = [];
  const up = resolveUpgradeMaterials(sharedMaterials);

  // Centered over test-tray shuttle path (Z = 0.26) cleanly clear of Window Set Stages (Z = 0.542) & stockers!
  const midZ = 0.26;

  // Low-profile mechanical support brackets for Set Plate & Latch Opener (always present, NO tall camera bridge!)
  for (const sz of [0.09, 0.43]) {
    const lowPost = helpers.makeRoundedBox(0.044, 0.24, 0.044, 0.006, 2, sharedMaterials.structuralCharcoal);
    lowPost.position.set(0, 1.16, sz);
    group.add(lowPost);
  }

  // Compact Optical Fiber Presence Sensors (`DCB-ES16431X01`) on Set Plate front edge (NOT vision cameras!)
  const fiberSensorLeds = [];
  for (const fx of [-0.19, 0.19]) {
    const fiberHead = helpers.makeBox(0.018, 0.020, 0.022, sharedMaterials.darkMatte);
    fiberHead.position.set(fx, 1.175, 0.425);
    group.add(fiberHead);
    const fLedMat = helpers.createLedMaterial(0x22c55e, 1.0);
    ownedMaterials.push(fLedMat);
    const fLed = helpers.makeBox(0.007, 0.007, 0.006, fLedMat);
    fLed.position.set(fx, 1.178, 0.438);
    group.add(fLed);
    fiberSensorLeds.push(fLed);
  }

  // ---------------------------------------------------------------------------
  // `preciser_align` 4-Tier Set Plate & Mechanical Replace Unit (`SH4-913993`) Sub-Groups:
  // ---------------------------------------------------------------------------
  // 1. Baseline Mechanical Aluminum Set Plate (Tapered-Pocket Preciser) + N-Pitch Scissor Linkage
  const mechSetPlateGroup = new THREE.Group();
  const setPlate = helpers.makeRoundedBox(0.46, 0.022, 0.34, 0.004, 2, sharedMaterials.brushedAluminum);
  setPlate.position.set(0, 1.15, midZ);
  mechSetPlateGroup.add(setPlate);

  // Tapered-pocket preciser wells machined across the Set Plate surface
  for (let px = -0.15; px <= 0.151; px += 0.10) {
    for (const pz of [-0.068, 0.068]) {
      const pocketRim = helpers.makeBox(0.076, 0.008, 0.092, sharedMaterials.machinedStainless);
      pocketRim.position.set(px, 1.164, midZ + pz);
      mechSetPlateGroup.add(pocketRim);
      const pocketWell = helpers.makeBox(0.062, 0.006, 0.078, sharedMaterials.darkMatte);
      pocketWell.position.set(px, 1.166, midZ + pz);
      mechSetPlateGroup.add(pocketWell);
    }
  }

  // 4 Gold Precision Datum Alignment Pins + Crimson Side Guide Clamps
  for (const dx of [-0.195, 0.195]) {
    for (const dz of [-0.135, 0.135]) {
      const pin = helpers.makeCyl(0.007, 0.007, 0.028, 12, sharedMaterials.gold);
      pin.position.set(dx, 1.168, midZ + dz);
      mechSetPlateGroup.add(pin);
    }
    const sideClamp = helpers.makeBox(0.016, 0.018, 0.28, sharedMaterials.advantestCrimson);
    sideClamp.position.set(dx * 1.14, 1.164, midZ);
    mechSetPlateGroup.add(sideClamp);
  }

  // Verified OEM `Replace Unit (N Pitch, SH4-913993)` Scissor-Linkage Pitch-Conversion Bars
  const replaceLinks = [];
  for (const rz of [-0.152, 0.152]) {
    const railRod = helpers.makeCyl(0.0055, 0.0055, 0.42, 10, sharedMaterials.polishedChrome);
    railRod.rotation.z = Math.PI / 2;
    railRod.position.set(0, 1.174, midZ + rz);
    mechSetPlateGroup.add(railRod);

    for (let li = -1; li <= 1; li += 2) {
      const linkPivot = new THREE.Group();
      linkPivot.position.set(li * 0.09, 1.176, midZ + rz);
      const linkBar = helpers.makeBox(0.11, 0.008, 0.014, sharedMaterials.brass);
      linkPivot.add(linkBar);
      mechSetPlateGroup.add(linkPivot);
      replaceLinks.push({ pivot: linkPivot, sign: li });
    }
  }
  group.add(mechSetPlateGroup);

  // 2. Available (TRL 9): Smooth White ESD Ceramic Set Plate + Emerald Alignment Rail
  const ceramicSetPlateGroup = new THREE.Group();
  ceramicSetPlateGroup.visible = false;
  const ceramicSlab = helpers.makeRoundedBox(0.46, 0.024, 0.34, 0.006, 2, up.ceramicWhite);
  ceramicSlab.position.set(0, 1.15, midZ);
  ceramicSetPlateGroup.add(ceramicSlab);
  const ceramicTrim = helpers.makeBox(0.464, 0.010, 0.014, up.availableGlow);
  ceramicTrim.position.set(0, 1.155, midZ + 0.172);
  ceramicSetPlateGroup.add(ceramicTrim);
  group.add(ceramicSetPlateGroup);

  // 3. Removed + Vision Synergy: Glowing Emerald "DIRECT BYPASS" Flow Chevrons!
  const bypassChevronGroup = new THREE.Group();
  bypassChevronGroup.visible = false;
  const bypassChevrons = [];
  for (let i = 0; i < 3; i++) {
    const chMat = helpers.createLedMaterial(0x10b981, 1.8);
    ownedMaterials.push(chMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 4), chMat);
    cone.rotation.z = -Math.PI / 2;
    cone.position.set(-0.14 + i * 0.14, 1.175, midZ);
    bypassChevronGroup.add(cone);
    bypassChevrons.push(cone);
  }
  group.add(bypassChevronGroup);

  // 4. Future (TRL 5-7): Floating 6-DOF Violet-Cyan Holographic Laser Alignment Grid
  const futureHoloAlignGroup = new THREE.Group();
  futureHoloAlignGroup.visible = false;
  const holoPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34, 8, 6), up.hologramGrid);
  holoPlane.rotation.x = -Math.PI / 2;
  holoPlane.position.set(0, 1.175, midZ);
  futureHoloAlignGroup.add(holoPlane);
  const holoRingMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(holoRingMat);
  const holoOuterRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.128, 32), holoRingMat);
  holoOuterRing.rotation.x = -Math.PI / 2;
  holoOuterRing.position.set(0, 1.182, midZ);
  futureHoloAlignGroup.add(holoOuterRing);
  group.add(futureHoloAlignGroup);

  const latchActuator = new THREE.Group();
  latchActuator.position.set(0, 1.24, midZ);
  group.add(latchActuator);

  const openerBar = helpers.makeRoundedBox(0.44, 0.028, 0.048, 0.005, 2, sharedMaterials.anodizedBlue);
  latchActuator.add(openerBar);

  for (let fx = -0.18; fx <= 0.18; fx += 0.06) {
    const finger = helpers.makeBox(0.016, 0.042, 0.018, sharedMaterials.machinedStainless);
    finger.position.set(fx, -0.032, 0);
    latchActuator.add(finger);
  }

  // ---------------------------------------------------------------------------
  // `vision_autoteach` UPGRADE-ONLY Optical Bridge & Camera Hardware
  // REAL OEM BASELINE: Advantest M6242/M6243 has NO loading vision camera!
  //   - `baseline` & `removed`: COMPLETELY HIDDEN (mechanical Set Plate + Replace Unit only)
  //   - `available` (M6245급 / 200fps CoaXPress OTF): Reveals overhead bridge + CoaXPress pods + emerald scan
  //   - `future` (AI Edge 3D Volumetric): Reveals overhead bridge + volumetric violet-cyan planes + Edge NPU
  // ---------------------------------------------------------------------------
  const visionBridgeGroup = new THREE.Group();
  visionBridgeGroup.visible = false;

  for (const sz of [0.09, 0.43]) {
    const col = helpers.makeRoundedBox(0.048, 0.34, 0.048, 0.008, 2, sharedMaterials.structuralCharcoal);
    col.position.set(0, 1.42, sz);
    visionBridgeGroup.add(col);
  }

  const topBar = helpers.makeRoundedBox(0.54, 0.065, 0.38, 0.01, 2, sharedMaterials.advantestPanelSilver);
  topBar.position.set(0, 1.56, midZ);
  visionBridgeGroup.add(topBar);

  for (const sx of [-0.272, 0.272]) {
    const badge = helpers.makeBox(0.012, 0.03, 0.32, sharedMaterials.advantestCrimson);
    badge.position.set(sx, 1.56, midZ);
    visionBridgeGroup.add(badge);
  }

  const ringLedMeshes = [];
  for (const cx of [-0.13, 0.13]) {
    const camBody = helpers.makeRoundedBox(0.085, 0.095, 0.085, 0.008, 2, sharedMaterials.darkMatte);
    camBody.position.set(cx, 1.48, midZ);
    visionBridgeGroup.add(camBody);

    const lensBarrel = helpers.makeCyl(0.026, 0.022, 0.045, 18, sharedMaterials.structuralCharcoal);
    lensBarrel.position.set(cx, 1.415, midZ);
    visionBridgeGroup.add(lensBarrel);

    const lensGlass = helpers.makeCyl(0.019, 0.019, 0.008, 18, sharedMaterials.siliconDie);
    lensGlass.position.set(cx, 1.392, midZ);
    visionBridgeGroup.add(lensGlass);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.1,
    });
    ownedMaterials.push(ringMat);
    const ringGeo = new THREE.TorusGeometry(0.042, 0.007, 10, 24);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(cx, 1.398, midZ);
    visionBridgeGroup.add(ringMesh);
    ringLedMeshes.push(ringMesh);
  }
  group.add(visionBridgeGroup);

  // Available (TRL 9): M6245-class 200fps CoaXPress Multi-Angle Emerald Strobe Rings
  const availableVisionGroup = new THREE.Group();
  availableVisionGroup.visible = false;
  const availStrobeRings = [];
  for (const cx of [-0.13, 0.13]) {
    const domeMat = helpers.createLedMaterial(0x10b981, 1.9);
    ownedMaterials.push(domeMat);
    const outerRingGeo = new THREE.TorusGeometry(0.062, 0.009, 10, 24);
    outerRingGeo.rotateX(Math.PI / 2);
    const outerRing = new THREE.Mesh(outerRingGeo, domeMat);
    outerRing.position.set(cx, 1.385, midZ);
    availableVisionGroup.add(outerRing);
    availStrobeRings.push(outerRing);

    const camCollar = helpers.makeBox(0.092, 0.020, 0.092, up.availableEmerald);
    camCollar.position.set(cx, 1.515, midZ);
    availableVisionGroup.add(camCollar);
  }
  group.add(availableVisionGroup);

  // Future (TRL 5-7): AI Edge 3D Line-Laser Volumetric Violet-Cyan Scan Planes + Wireframe Defect-Map Hologram + Edge NPU
  const futureVisionGroup = new THREE.Group();
  futureVisionGroup.visible = false;
  // Glowing Violet Edge NPU Compute Module perched on top of bridge
  const npuBox = helpers.makeRoundedBox(0.24, 0.062, 0.18, 0.008, 2, up.maglevDeck);
  npuBox.position.set(0, 1.622, midZ);
  futureVisionGroup.add(npuBox);
  const npuTrim = helpers.makeBox(0.246, 0.014, 0.186, up.maglevCoil);
  npuTrim.position.set(0, 1.648, midZ);
  futureVisionGroup.add(npuTrim);

  // Floating Wireframe AI Bounding-Box / Defect-Map Hologram
  const aiHoloBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.24, 4, 2, 3), up.hologramGrid);
  aiHoloBox.position.set(0, 1.24, midZ);
  futureVisionGroup.add(aiHoloBox);

  // Crossed Volumetric 3D Violet-Cyan Laser Scan Planes
  const volScanX = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.24), up.laserViolet);
  volScanX.position.set(0, 1.28, midZ);
  futureVisionGroup.add(volScanX);

  const volScanZ = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), up.laserCyan);
  volScanZ.rotation.y = Math.PI / 2;
  volScanZ.position.set(0, 1.28, midZ);
  futureVisionGroup.add(volScanZ);
  group.add(futureVisionGroup);

  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(scanMat);

  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.23), scanMat);
  scanBeam.position.set(0, 1.275, midZ);
  scanBeam.visible = false;
  group.add(scanBeam);

  const reticleMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(reticleMat);
  const reticleRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.072, 32), reticleMat);
  reticleRing.rotation.x = -Math.PI / 2;
  reticleRing.position.set(0, 1.164, midZ);
  reticleRing.visible = false;
  group.add(reticleRing);

  return {
    id: 'align-vision-unit',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const autoTeach = simState?.autoTeaching ?? false;
      const emo = simState?.emoStop ?? false;
      const tiers = getM6242PTiers(simState);
      const preciserTier = getTier(tiers, 'preciser_align');
      const visionTier = getTier(tiers, 'vision_autoteach');

      const stage3 = stageProgress(phase, 0.22, 0.34);
      const pitchPulse = pingPongSmooth(stage3);

      // 1. `preciser_align` 4-tier Set Plate & Replace Unit (N-Pitch) transformations
      mechSetPlateGroup.visible = preciserTier === 'baseline';
      ceramicSetPlateGroup.visible = preciserTier === 'available';
      const showDirectBypass =
        preciserTier === 'removed' && (visionTier === 'available' || visionTier === 'future');
      bypassChevronGroup.visible = showDirectBypass;
      futureHoloAlignGroup.visible = preciserTier === 'future';

      // Animate mechanical `Replace Unit (N Pitch, SH4-913993)` scissor linkage during alignment stage
      if (mechSetPlateGroup.visible) {
        for (const item of replaceLinks) {
          item.pivot.rotation.y = item.sign * (0.28 + pitchPulse * 0.36);
        }
      }

      // Subtle optical fiber presence sensor micro-LEDs (`DCB-ES16431X01`)
      for (let i = 0; i < fiberSensorLeds.length; i++) {
        const fm = fiberSensorLeds[i].material;
        if (!fm) continue;
        if (emo) {
          fm.emissive.setHex(0xef4444);
          fm.emissiveIntensity = 0.4;
        } else {
          fm.emissive.setHex(pitchPulse > 0.2 ? 0x38bdf8 : 0x22c55e);
          fm.emissiveIntensity = 0.75 + 0.35 * Math.sin(elapsed * 5 + i);
        }
      }

      if (showDirectBypass) {
        for (let i = 0; i < bypassChevrons.length; i++) {
          const cm = bypassChevrons[i].material;
          if (cm) cm.emissiveIntensity = 0.8 + 1.4 * Math.abs(Math.sin(elapsed * 7 - i * 1.1));
        }
      }
      if (preciserTier === 'future') {
        holoOuterRing.rotation.z = elapsed * 1.4;
        holoPlane.position.y = 1.175 + Math.sin(elapsed * 4.0) * 0.008;
      }

      const latchDrop = pitchPulse * 0.048;
      latchActuator.position.y = 1.24 - latchDrop;

      // 2. `vision_autoteach` 4-tier Optical Hardware:
      //    Advantest M6242/M6243 `baseline` & `removed` have ZERO vision cameras or FOV cones!
      //    Vision bridge, cameras & scan planes ONLY appear on `available` (M6245급 CoaXPress) or `future` (AI 3D)!
      const hasUpgradedVision = visionTier === 'available' || visionTier === 'future';
      visionBridgeGroup.visible = hasUpgradedVision;
      availableVisionGroup.visible = visionTier === 'available';
      futureVisionGroup.visible = !emo && visionTier === 'future';

      if (visionTier === 'available') {
        for (let i = 0; i < availStrobeRings.length; i++) {
          const sm = availStrobeRings[i].material;
          if (sm) sm.emissiveIntensity = 1.2 + 1.4 * Math.abs(Math.sin(elapsed * 14 + i));
        }
      } else if (visionTier === 'future') {
        volScanX.position.z = midZ + Math.sin(elapsed * 8.5) * 0.14;
        volScanZ.position.x = Math.cos(elapsed * 7.2) * 0.16;
        aiHoloBox.rotation.y = elapsed * 0.9;
        aiHoloBox.position.y = 1.245 + Math.sin(elapsed * 4.5) * 0.012;
      }

      const activeScan = !emo && hasUpgradedVision;
      const sweepSpeed = visionTier === 'available' ? 11.0 : 8.5;
      const sweepZ = activeScan ? Math.sin(elapsed * sweepSpeed) * 0.13 : 0;
      scanBeam.position.z = midZ + sweepZ;
      scanBeam.visible = activeScan;

      const curScanMat = scanBeam.material;
      if (curScanMat) {
        curScanMat.color.setHex(visionTier === 'future' ? 0xa855f7 : 0x10b981);
        curScanMat.opacity = activeScan ? 0.24 + 0.18 * Math.abs(Math.sin(elapsed * 8)) : 0;
      }

      reticleRing.visible = activeScan;
      if (activeScan && autoTeach) {
        const off = simState?.autoTeachOffset || { dx: 0, dy: 0, dTheta: 0 };
        reticleRing.position.x = off.dx * 0.5;
        reticleRing.position.z = midZ + off.dy * 0.5;
        reticleRing.rotation.z = off.dTheta * 2.0;
      } else {
        reticleRing.position.x = 0;
        reticleRing.position.z = midZ;
      }
      const curRetMat = reticleRing.material;
      if (curRetMat) {
        curRetMat.color.setHex(visionTier === 'future' ? 0xa855f7 : 0x10b981);
      }

      for (const rm of ringLedMeshes) {
        const m = rm.material;
        if (!m) continue;
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 0.3;
        } else if (visionTier === 'future') {
          m.emissive.setHex(0xa855f7);
          m.emissiveIntensity = 1.9 + 0.5 * Math.sin(elapsed * 10);
        } else if (visionTier === 'available') {
          m.emissive.setHex(0x10b981);
          m.emissiveIntensity = 1.8 + 0.5 * Math.sin(elapsed * 14);
        }
      }
    },
    dispose() {
      up.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// Shared dynamic BIN-sort target resolver for DUAL INDEPENDENT UNLOADER UNITS across 9 Stockers (`ST1..ST9`):
//   - Unloader 1 (UL-1 · Pass Priority): Left/Center BIN zone ST4..ST6 (globalIdx 3..5) -> Window Stages `406-1A/1B` (Z = +0.542)
//   - Unloader 2 (UL-2 · Multi-BIN / RT & NG): Right BIN zone ST7..ST9 (globalIdx 6..8) -> Window Stages `406-2A/2B` (Z = +0.542)
// P&P heads ALWAYS place onto Dedicated Window Set Stages `406` (Z = +0.542); Under-Deck Arm `205-U` shuttles completed
// C-Trays from `Window 406` back into the assigned BIN Stocker (`ST4..ST9`, Z = +0.78)!
const FALLBACK_UL1_TARGETS = [
  { globalIdx: 4, localIdx: 1, stockerX: 0.00, x: UNLOADER_WINDOW_STAGES[0].x, z: 0.542, windowIdx: 0, color: 0x22c55e, role: 'pass' },
  { globalIdx: 5, localIdx: 2, stockerX: 0.39, x: UNLOADER_WINDOW_STAGES[1].x, z: 0.542, windowIdx: 1, color: 0x22c55e, role: 'pass' },
];

const FALLBACK_UL2_TARGETS = [
  { globalIdx: 6, localIdx: 3, stockerX: 0.78, x: UNLOADER_WINDOW_STAGES[2].x, z: 0.542, windowIdx: 2, color: 0x22c55e, role: 'pass' },
  { globalIdx: 7, localIdx: 4, stockerX: 1.17, x: UNLOADER_WINDOW_STAGES[2].x, z: 0.542, windowIdx: 2, color: 0xf59e0b, role: 'retest' },
  { globalIdx: 8, localIdx: 5, stockerX: 1.56, x: UNLOADER_WINDOW_STAGES[3].x, z: 0.542, windowIdx: 3, color: 0xef4444, role: 'fail' },
];

function getDynamicUnloadSortState(phase, cycleCount, roles) {
  const ul1List = [];
  const ul2List = [];
  for (let i = 3; i < 9; i++) {
    const r = roles[i];
    if (r === 'pass' || r === 'retest' || r === 'fail') {
      const meta = M6242P_STOCKER_ROLE_META[r] || M6242P_STOCKER_ROLE_META.pass;
      const isUl1 = i <= 5; // ST4, ST5, ST6 -> UL-1; ST7, ST8, ST9 -> UL-2
      const windowIdx = isUl1 ? (i <= 4 ? 0 : 1) : (i <= 7 ? 2 : 3);
      const ws = UNLOADER_WINDOW_STAGES[windowIdx];
      const entry = {
        globalIdx: i,
        localIdx: i - 3,
        stockerX: M6242P_BAY_CENTERS[i],
        x: ws.x,
        z: ws.z,
        windowIdx,
        color: meta.ledHex,
        role: r,
      };
      if (isUl1) ul1List.push(entry);
      else ul2List.push(entry);
    }
  }

  const activeUl1 = ul1List.length > 0 ? ul1List : FALLBACK_UL1_TARGETS;
  const activeUl2 = ul2List.length > 0 ? ul2List : FALLBACK_UL2_TARGETS;

  // Out-of-phase parallel high-speed cycles for UL-1 and UL-2
  const tA = (phase * 2.0 + 0.15) % 1.0;
  const tB = (phase * 2.0 + 0.65) % 1.0;
  const stepA = cycleCount * 2 + Math.floor(phase * 4);
  const stepB = cycleCount * 2 + Math.floor((phase + 0.25) * 4);

  const targetA = activeUl1[stepA % activeUl1.length];
  const targetB = activeUl2[stepB % activeUl2.length];

  return {
    tA,
    tB,
    targetA,
    targetB,
    droppingA: tA >= 0.44 && tA <= 0.74,
    droppingB: tB >= 0.44 && tB <= 0.74,
  };
}

/**
 * Generates a crisp industrial CanvasTexture unit badge for UL-1 / UL-2 gantry headers.
 */
function createUnloaderUnitBadgeTexture(code, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#141b26';
  ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 88, 56);
  ctx.fillRect(0, 50, 256, 6);

  ctx.fillStyle = '#07101c';
  ctx.font = '800 28px "Consolas", "Segoe UI", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 44, 28);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 18px "Consolas", "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(subtitle, 98, 28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// =============================================================================
// 10. DUAL INDEPENDENT UNLOADER UNITS: UL-1 (PASS PRIORITY) & UL-2 (MULTI-BIN)
//     Each with Heavy Portal X-Y Beams, Articulated U-Loop Drag-Chain,
//     16-Spindle (`2×8`) Gang Picker (32 total!), Replace Unit N-Pitch, SMC Valve Bank,
//     Unloader Buffer Shuttle Table & Overhead ESD Ionizer Kit!
// =============================================================================
export function buildUnloadComplexArm(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-unload-complex-arm';

  const ownedMaterials = [];
  const ownedTextures = [];
  const ownedGeometries = [];
  const up = resolveUpgradeMaterials(sharedMaterials);

  // ---------------------------------------------------------------------------
  // A. Independent Heavy Portal 1 — UNLOADER 1 (UL-1 · PASS PRIORITY)
  //    X: -0.34 .. +0.76 (spanW=1.10, centerX=+0.21), rail Y = 1.81
  // ---------------------------------------------------------------------------
  const ul1Center = 0.21;
  const ul1RailY = 1.81;
  const portal1 = buildPortalGantryBeam(sharedMaterials, {
    spanW: 1.10,
    centerX: ul1Center,
    railY: ul1RailY,
    beamMat: sharedMaterials.brushedAluminum,
    trimMat: sharedMaterials.ledGreen,
    endBlockMat: sharedMaterials.advantestTrimCharcoal,
    servoSide: 'left',
    servoCapMat: sharedMaterials.advantestCrimson,
    dragLinkCount: 18,
  });
  group.add(portal1.group);

  // Crisp UL-1 Front Gantry Identification Badge Plate
  const ul1BadgeTex = createUnloaderUnitBadgeTexture('UL-1', 'PASS PRIORITY', '#22C55E');
  ownedTextures.push(ul1BadgeTex);
  const ul1BadgeMat = new THREE.MeshStandardMaterial({ map: ul1BadgeTex, roughness: 0.28, metalness: 0.15 });
  ownedMaterials.push(ul1BadgeMat);
  const ul1BadgeBack = helpers.makeRoundedBox(0.32, 0.072, 0.016, 0.004, 2, sharedMaterials.advantestTrimCharcoal);
  ul1BadgeBack.position.set(ul1Center, ul1RailY + 0.005, 0.836);
  group.add(ul1BadgeBack);
  const ul1BadgeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.062), ul1BadgeMat);
  ul1BadgeFace.position.set(ul1Center, ul1RailY + 0.005, 0.846);
  group.add(ul1BadgeFace);

  // ---------------------------------------------------------------------------
  // B. Independent Heavy Portal 2 — UNLOADER 2 (UL-2 · MULTI-BIN / RT & NG)
  //    X: +0.82 .. +1.80 (spanW=0.98, centerX=+1.31), stepped rail Y = 1.85
  // ---------------------------------------------------------------------------
  const ul2Center = 1.31;
  const ul2RailY = 1.85;
  const portal2 = buildPortalGantryBeam(sharedMaterials, {
    spanW: 0.98,
    centerX: ul2Center,
    railY: ul2RailY,
    beamMat: sharedMaterials.advantestPanelSilver,
    trimMat: sharedMaterials.ledAmber,
    endBlockMat: sharedMaterials.structuralCharcoal,
    servoSide: 'right',
    servoCapMat: sharedMaterials.advantestBlue,
    dragLinkCount: 18,
  });
  group.add(portal2.group);

  // Crisp UL-2 Front Gantry Identification Badge Plate
  const ul2BadgeTex = createUnloaderUnitBadgeTexture('UL-2', 'MULTI-BIN RT/NG', '#F59E0B');
  ownedTextures.push(ul2BadgeTex);
  const ul2BadgeMat = new THREE.MeshStandardMaterial({ map: ul2BadgeTex, roughness: 0.28, metalness: 0.15 });
  ownedMaterials.push(ul2BadgeMat);
  const ul2BadgeBack = helpers.makeRoundedBox(0.32, 0.072, 0.016, 0.004, 2, sharedMaterials.advantestTrimCharcoal);
  ul2BadgeBack.position.set(ul2Center, ul2RailY + 0.005, 0.836);
  group.add(ul2BadgeBack);
  const ul2BadgeFace = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.062), ul2BadgeMat);
  ul2BadgeFace.position.set(ul2Center, ul2RailY + 0.005, 0.846);
  group.add(ul2BadgeFace);

  // Verified GATT10006 Unloader `Buffer Unit` Shuttle Table cleanly centered between Window 406-1B & 406-2A (X=+0.80, Z=+0.542)
  const unloadBuffer = buildBufferShuttleTable(sharedMaterials, {
    centerX: 0.80,
    y: 1.015,
    z: 0.542,
    width: 0.32,
    accentMat: sharedMaterials.advantestBlue,
    ledHex: 0x22c55e,
  });
  group.add(unloadBuffer.group);

  // Verified GATT10006 Overhead ESD `Ionizer Kit (SH4-913885)` — Right Unloading Span
  const unloadIonizer = buildIonizerBar(sharedMaterials, {
    spanW: 2.08,
    centerX: 0.74,
    y: 1.66,
    z: 0.865,
    pinCount: 12,
  });
  group.add(unloadIonizer.group);

  // ---------------------------------------------------------------------------
  // C. Independent 16-Spindle (`2×8`) Gang Picker Units (UL-1 & UL-2 = 32 Spindles!)
  // ---------------------------------------------------------------------------
  const unloader1 = buildAdvantestGangPickerHead(sharedMaterials, {
    label: 'Unloader_1_PassPriority_16P',
    bridgeMat: sharedMaterials.advantestPanelSilver,
    accentMat: sharedMaterials.ledGreen,
    headTrimMat: sharedMaterials.advantestCrimson,
    bridgeY: 1.72,
    initialLedHex: 0x22c55e,
    chipMode: 'bin',
  });
  const unloader2 = buildAdvantestGangPickerHead(sharedMaterials, {
    label: 'Unloader_2_MultiBin_16P',
    bridgeMat: sharedMaterials.advantestChassisGray,
    accentMat: sharedMaterials.ledAmber,
    headTrimMat: sharedMaterials.advantestBlue,
    bridgeY: 1.76,
    initialLedHex: 0xf59e0b,
    chipMode: 'bin',
  });
  unloader1.carriage.position.x = 0.62;
  unloader2.carriage.position.x = 1.20;
  group.add(unloader1.carriage, unloader2.carriage);

  // ---------------------------------------------------------------------------
  // FUTURE-ONLY (`vision_autoteach === 'future'`) Unloader BGA Witness-Mark (접촉흔)
  // Vision Bridge + Animated Closed-Loop Feedback Arc to 512P Contact Chamber
  // + Zero-Mixup 2D DPM / 3D Pocket-Seating Laser Bar across BIN Window Stages `406`
  // Strictly HIDDEN in `baseline`, `removed`, and `available`!
  // ---------------------------------------------------------------------------
  const futureUnloaderVisionGroup = new THREE.Group();
  futureUnloaderVisionGroup.name = 'Future_Unloader_WitnessMark_Feedback';
  futureUnloaderVisionGroup.visible = false;

  // A. Sleek BGA Witness-Mark Vision Bridge over unloading deck (X: +0.50..+1.22, Z: +0.42, Y: 1.03..1.19)
  const wmCenterX = 0.86;
  const wmZ = 0.42;
  for (const px of [0.50, 1.22]) {
    const pillar = helpers.makeRoundedBox(0.026, 0.155, 0.032, 0.004, 2, up.piezoViolet);
    pillar.position.set(px, 1.105, wmZ);
    futureUnloaderVisionGroup.add(pillar);
  }
  const wmTopBar = helpers.makeRoundedBox(0.76, 0.034, 0.062, 0.006, 2, up.maglevDeck);
  wmTopBar.position.set(wmCenterX, 1.182, wmZ);
  futureUnloaderVisionGroup.add(wmTopBar);

  const wmGlowStrip = helpers.makeBox(0.72, 0.009, 0.066, up.maglevCoil);
  wmGlowStrip.position.set(wmCenterX, 1.202, wmZ);
  futureUnloaderVisionGroup.add(wmGlowStrip);

  const wmRings = [];
  for (const podX of [0.68, 1.04]) {
    const pod = helpers.makeRoundedBox(0.072, 0.044, 0.056, 0.005, 2, sharedMaterials.darkMatte);
    pod.position.set(podX, 1.156, wmZ);
    futureUnloaderVisionGroup.add(pod);

    const ringMat = helpers.createLedMaterial(0x22d3ee, 1.9);
    ownedMaterials.push(ringMat);
    const ringGeo = new THREE.TorusGeometry(0.028, 0.005, 8, 20);
    ringGeo.rotateX(Math.PI / 2);
    ownedGeometries.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(podX, 1.132, wmZ);
    futureUnloaderVisionGroup.add(ring);
    wmRings.push(ring);
  }

  const wmCurtainMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.30,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(wmCurtainMat);
  const wmScanCurtain = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.13), wmCurtainMat);
  wmScanCurtain.position.set(wmCenterX, 1.095, wmZ);
  futureUnloaderVisionGroup.add(wmScanCurtain);

  // B. Animated Glowing Cyan-Violet Closed-Loop Feedback Arc (Witness-Mark Vision -> Rear 512P Contact Chamber!)
  const feedbackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(wmCenterX, 1.205, wmZ),
    new THREE.Vector3(0.76, 1.62, 0.14),
    new THREE.Vector3(0.42, 1.86, -0.18),
    new THREE.Vector3(0.02, 1.68, -0.46),
  ]);

  const outerArcGeo = new THREE.TubeGeometry(feedbackCurve, 36, 0.011, 8, false);
  const innerArcGeo = new THREE.TubeGeometry(feedbackCurve, 36, 0.0045, 6, false);
  ownedGeometries.push(outerArcGeo, innerArcGeo);

  const outerArcMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerArcMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(outerArcMat, innerArcMat);

  const feedbackArcOuter = new THREE.Mesh(outerArcGeo, outerArcMat);
  const feedbackArcInner = new THREE.Mesh(innerArcGeo, innerArcMat);
  futureUnloaderVisionGroup.add(feedbackArcOuter, feedbackArcInner);

  // 4 Pre-allocated Traveling Data-Pulse Spheres routing Witness-Mark offset back to 512P Piezo Press
  const pulseSphereGeo = new THREE.SphereGeometry(0.020, 10, 10);
  ownedGeometries.push(pulseSphereGeo);
  const feedbackPulses = [];
  for (let p = 0; p < 4; p++) {
    const pMat = helpers.createLedMaterial(p % 2 === 0 ? 0x22d3ee : 0xc084fc, 2.4);
    ownedMaterials.push(pMat);
    const sphere = new THREE.Mesh(pulseSphereGeo, pMat);
    feedbackCurve.getPointAt(p * 0.25, sphere.position);
    futureUnloaderVisionGroup.add(sphere);
    feedbackPulses.push(sphere);
  }

  // Glowing feedback target node on Rear 512P Contact Chamber
  const targetRingGeo = new THREE.TorusGeometry(0.044, 0.006, 8, 22);
  targetRingGeo.rotateX(Math.PI / 2);
  ownedGeometries.push(targetRingGeo);
  const targetRingMat = helpers.createLedMaterial(0x22d3ee, 1.8);
  ownedMaterials.push(targetRingMat);
  const feedbackTargetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
  feedbackTargetRing.position.set(0.02, 1.68, -0.46);
  futureUnloaderVisionGroup.add(feedbackTargetRing);

  // C. Sweeping Zero-Mixup 2D DPM / 3D Pocket-Seating Laser Bar across BIN Window Stages `406`
  const dpmRailY = 1.125;
  const dpmRailZ = 0.625;
  const dpmGuideRail = helpers.makeRoundedBox(1.94, 0.022, 0.024, 0.004, 2, up.maglevDeck);
  dpmGuideRail.position.set(0.69, dpmRailY, dpmRailZ);
  futureUnloaderVisionGroup.add(dpmGuideRail);

  const dpmTrim = helpers.makeBox(1.90, 0.007, 0.028, up.maglevCoil);
  dpmTrim.position.set(0.69, dpmRailY + 0.012, dpmRailZ);
  futureUnloaderVisionGroup.add(dpmTrim);

  for (const sx of [-0.26, 1.64]) {
    const bracket = helpers.makeBox(0.022, 0.12, 0.026, up.piezoViolet);
    bracket.position.set(sx, 1.065, dpmRailZ);
    futureUnloaderVisionGroup.add(bracket);
  }

  const dpmScanHead = new THREE.Group();
  dpmScanHead.position.set(0.69, dpmRailY, dpmRailZ);
  const dpmHeadBody = helpers.makeRoundedBox(0.095, 0.036, 0.044, 0.005, 2, up.piezoViolet);
  dpmScanHead.add(dpmHeadBody);

  const dpmLaserMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(dpmLaserMat);
  const dpmLaserFan = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), dpmLaserMat);
  dpmLaserFan.position.set(0, -0.068, -0.068);
  dpmLaserFan.rotation.x = 0.58;
  dpmScanHead.add(dpmLaserFan);

  const dpmLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.018), dpmLaserMat);
  dpmLine.rotation.x = -Math.PI / 2;
  dpmLine.position.set(0, -0.112, -0.083);
  dpmScanHead.add(dpmLine);
  futureUnloaderVisionGroup.add(dpmScanHead);

  group.add(futureUnloaderVisionGroup);

  function updateSortArm(arm, localT, pickX, target, minX, maxX, baseHighY, elapsed, emo, tierOpts) {
    // Picks tested DRAMs from unified 512P Unload Bed (Z = +0.26) and places onto dedicated
    // Unloader Window Set Stages `406` (Z = +0.542) — NEVER plunging directly into front stockers ST4..ST9!
    const pickZ = 0.26;
    const lowY = 1.21;
    const clampedTargetX = THREE.MathUtils.clamp(target.x, minX, maxX);
    const isMaglev = tierOpts.gantryTier === 'future';
    const isRemovedGantry = tierOpts.gantryTier === 'removed';
    const hoverBob = isMaglev ? Math.sin(elapsed * 7.5 + pickX) * 0.018 : 0;
    const highY = (isMaglev ? baseHighY + 0.02 : baseHighY) + hoverBob;
    const effT = isRemovedGantry ? Math.floor(localT * 18) / 18 : localT;

    let x = pickX;
    let y = highY;
    let z = pickZ;
    let pitchFactor = 1;
    let carrying = false;

    if (effT < 0.18) {
      const k = pingPongSmooth(effT / 0.18);
      x = pickX;
      z = pickZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      carrying = effT > 0.09;
    } else if (effT < 0.52) {
      const kx = smoothstep(0.22, 0.52, effT);
      const kz = smoothstep(0.18, 0.34, effT);
      x = THREE.MathUtils.lerp(pickX, clampedTargetX, kx);
      z = THREE.MathUtils.lerp(pickZ, target.z, kz);
      y = highY + Math.sin(kx * Math.PI) * 0.028;
      pitchFactor = 1 - kx;
      carrying = true;
    } else if (effT < 0.70) {
      const k = pingPongSmooth((effT - 0.52) / 0.18);
      x = clampedTargetX;
      z = target.z;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 0;
      carrying = effT < 0.61;
    } else {
      const kx = smoothstep(0.70, 0.94, effT);
      const kz = smoothstep(0.84, 1.0, effT);
      x = THREE.MathUtils.lerp(clampedTargetX, pickX, kx);
      z = THREE.MathUtils.lerp(target.z, pickZ, kz);
      y = highY + Math.sin(kx * Math.PI) * 0.022;
      pitchFactor = kx;
      carrying = false;
    }

    arm.carriage.position.x = THREE.MathUtils.clamp(x, minX, maxX);
    arm.headPivot.position.set(0, y, z);
    arm.updatePlungers(pitchFactor, carrying, target.color, emo, tierOpts);

    const ledMat = arm.statusLed.material;
    if (ledMat) {
      if (emo) {
        ledMat.emissive.setHex(0xef4444);
        ledMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(elapsed * 8);
      } else {
        ledMat.emissive.setHex(target.color);
        ledMat.emissiveIntensity = carrying ? 1.85 : 0.80;
      }
    }
  }

  return {
    id: 'unload-complex-arm',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const cycleCount = simState?.metrics?.m6242p?.cycleCount ?? 0;
      const roles = getM6242PRoles(simState);
      const tiers = getM6242PTiers(simState);
      const gantryTier = getTier(tiers, 'gantry_drive');
      const nozzleTier = getTier(tiers, 'nozzle_z_pitch');
      const vacTier = getTier(tiers, 'vacuum_valve_sensor');
      const preciserTier = getTier(tiers, 'preciser_align');
      const visionTier = getTier(tiers, 'vision_autoteach');

      const tierOpts = { gantryTier, nozzleTier, vacTier, elapsed };
      portal1.applyTier(gantryTier, elapsed);
      portal2.applyTier(gantryTier, elapsed);

      // Future-only (`vision_autoteach === 'future'`) Unloader BGA Witness-Mark Vision Bridge,
      // Closed-Loop Feedback Arc to 512P Contact Chamber, and 2D DPM / 3D Pocket-Seating Scanner!
      const showFutureUnloadVision = visionTier === 'future';
      futureUnloaderVisionGroup.visible = showFutureUnloadVision;
      if (showFutureUnloadVision) {
        const activeOptics = !emo;
        wmScanCurtain.visible = activeOptics;
        feedbackArcOuter.visible = activeOptics;
        feedbackArcInner.visible = activeOptics;
        feedbackTargetRing.visible = activeOptics;
        dpmLaserFan.visible = activeOptics;
        dpmLine.visible = activeOptics;

        if (activeOptics) {
          wmScanCurtain.position.z = wmZ + Math.sin(elapsed * 8.0) * 0.05;
          if (wmScanCurtain.material) {
            wmScanCurtain.material.opacity = 0.20 + 0.16 * Math.abs(Math.sin(elapsed * 9.5));
          }
          for (let i = 0; i < wmRings.length; i++) {
            const rm = wmRings[i].material;
            if (rm) rm.emissiveIntensity = 1.4 + 0.8 * Math.abs(Math.sin(elapsed * 12 + i));
          }

          // Glide 4 data-pulse spheres cleanly along the closed-loop arc toward 512P Contact Chamber
          for (let p = 0; p < feedbackPulses.length; p++) {
            const u = (elapsed * 0.42 + p * 0.25) % 1.0;
            feedbackCurve.getPointAt(u, _tmpFeedbackPos);
            feedbackPulses[p].position.copy(_tmpFeedbackPos);
            feedbackPulses[p].visible = true;
            const pulseScale = 0.8 + 0.45 * Math.sin(u * Math.PI);
            feedbackPulses[p].scale.setScalar(pulseScale);
          }
          feedbackTargetRing.rotation.z = elapsed * 2.2;
          if (feedbackTargetRing.material) {
            feedbackTargetRing.material.emissiveIntensity = 1.3 + 0.9 * Math.abs(Math.sin(elapsed * 6.5));
          }

          // Sweep Zero-Mixup 2D DPM / 3D Pocket-Seating Scanner across all 4 BIN Window Stages `406`
          const sweepX = THREE.MathUtils.lerp(-0.18, 1.56, 0.5 + 0.5 * Math.sin(elapsed * 2.4));
          dpmScanHead.position.x = sweepX;
          if (dpmLaserFan.material) {
            dpmLaserFan.material.color.setHex(Math.sin(elapsed * 8.0) > 0 ? 0x22d3ee : 0xa855f7);
          }
        } else {
          for (let p = 0; p < feedbackPulses.length; p++) feedbackPulses[p].visible = false;
        }
      }

      const sortState = getDynamicUnloadSortState(phase, cycleCount, roles);

      // UL-1: picks from Unload Bed 1 (+0.62, Z=+0.26), strictly bounded X in [-0.24, +0.66] (Window 406-1A/1B)
      updateSortArm(unloader1, sortState.tA, 0.62, sortState.targetA, -0.24, 0.66, 1.54, elapsed, emo, tierOpts);
      // UL-2: picks from Unload Bed 2 (+1.20, Z=+0.26), strictly bounded X in [+0.96, +1.68] (Window 406-2A/2B)
      updateSortArm(unloader2, sortState.tB, 1.20, sortState.targetB, 0.96, 1.68, 1.57, elapsed, emo, tierOpts);

      // Flex both articulated U-loop drag-chains + animate Unloader Buffer & Ionizer
      portal1.updateDragChain(unloader1.carriage.position.x);
      portal2.updateDragChain(unloader2.carriage.position.x);
      unloadBuffer.group.visible = preciserTier !== 'removed';
      if (unloadBuffer.group.visible) unloadBuffer.update(phase + 0.25, elapsed, emo);
      unloadIonizer.update(elapsed, emo, preciserTier);
    },
    dispose() {
      up.dispose();
      portal1.dispose();
      portal2.dispose();
      unloader1.dispose();
      unloader2.dispose();
      unloadBuffer.dispose();
      unloadIonizer.dispose();
      for (const g of ownedGeometries) g.dispose();
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 11. MULTI-BIN FRONT TIMING-BELT UNLOADER STOCKERS (ST4–ST9) + WINDOW SET STAGES (406)
//     + UNDER-DECK TRAY TRANSFER ARM (205-U) WITH ANTI-JUMP COVER PLATE
// =============================================================================
export function buildUnloaderBinStocker(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-unloader-bin-stocker';

  // 6 Front Multi-BIN Vertical Timing-Belt Stocker Bays across X: -0.58 .. +1.75 (pitch 0.39m, bayW 0.372m)
  //   ST4 (EMP): Empty C-Tray Buffer — Silver/White LED (#E2E8F0), 20 empty JEDEC trays
  //   ST5 (GD1): Pass/Good Unload 1 — Emerald Green LED (#22C55E), 25 JEDEC trays
  //   ST6 (GD2): Pass/Good Unload 2 — Emerald Green LED (#22C55E), 23 JEDEC trays
  //   ST7 (GD3): Pass/Good Unload 3 — Emerald Green LED (#22C55E), 21 JEDEC trays
  //   ST8 (RT):  Retest / Grade-B   — Amber LED (#F59E0B), 20 JEDEC trays
  //   ST9 (NG):  Fail / Reject      — Crimson Red LED (#EF4444), 20 JEDEC trays
  const baySpecs = [
    {
      centerX: M6242P_BAY_CENTERS[3],
      code: 'ST4',
      roleKey: 'empty',
      role: 'EMP',
      sublabel: 'EMPTY BUFFER',
      accentHex: '#E2E8F0',
      ledHex: 0xe2e8f0,
      trayCount: 20,
      baseElevY: 0.25,
      isEmpty: true,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[4],
      code: 'ST5',
      roleKey: 'pass',
      role: 'GD1',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 25,
      baseElevY: 0.33,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[5],
      code: 'ST6',
      roleKey: 'pass',
      role: 'GD2',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 23,
      baseElevY: 0.34,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[6],
      code: 'ST7',
      roleKey: 'pass',
      role: 'GD3',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 21,
      baseElevY: 0.35,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[7],
      code: 'ST8',
      roleKey: 'retest',
      role: 'RT',
      sublabel: 'RETEST BIN',
      accentHex: '#F59E0B',
      ledHex: 0xf59e0b,
      trayCount: 20,
      baseElevY: 0.31,
      isEmpty: false,
      bayW: 0.372,
    },
    {
      centerX: M6242P_BAY_CENTERS[8],
      code: 'ST9',
      roleKey: 'fail',
      role: 'NG',
      sublabel: 'FAIL REJECT',
      accentHex: '#EF4444',
      ledHex: 0xef4444,
      trayCount: 20,
      baseElevY: 0.30,
      isEmpty: false,
      bayW: 0.372,
    },
  ];

  const bays = baySpecs.map((spec) => {
    const bay = buildStockerBay(sharedMaterials, spec);
    group.add(bay.group);
    return bay;
  });

  // Upper BIN Transfer Apron Deck spanning above ST4..ST9 (Y = 0.955, Z = 0.65..0.95)
  const sortDeck = helpers.makeRoundedBox(2.33, 0.020, 0.29, 0.005, 2, sharedMaterials.brushedAluminum);
  sortDeck.position.set(0.585, 0.955, 0.80);
  group.add(sortDeck);

  // 4 Dedicated Unloader Window Set Stages (`406-1A/1B` for UL-1 & `406-2A/2B` for UL-2, Z = +0.542, US7642795B2)
  // UL-1 & UL-2 place sorted DRAMs ONLY here — never directly into front stockers ST4..ST9!
  const windowStages = UNLOADER_WINDOW_STAGES.map((cfg) => {
    const ws = buildWindowSetStage(sharedMaterials, {
      centerX: cfg.x,
      y: 0.995,
      z: cfg.z,
      ledHex: cfg.ledHex,
      label: cfg.label,
    });
    group.add(ws.group);
    return ws;
  });

  // Patented Under-Deck Tray Transfer Arm (`205-U`, US6522125B1) with Overhead Anti-Jump Cover Plate
  // Shuttles sorted BIN C-Trays: Window 406 (Z=0.542) <-> Active BIN Stocker (ST4..ST9, Z=0.78)
  const transferArmU = buildUnderDeckTransferArm(sharedMaterials, {
    minX: -0.44,
    maxX: 1.62,
    y: 0.905,
    accentMat: sharedMaterials.advantestBlue,
    label: 'Unloader_UnderDeckArm_205U',
  });
  group.add(transferArmU.group);

  return {
    id: 'unloader-bin-stocker',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const s1 = stageProgress(phase, 0.0, 0.14);
      const liftPulse = pingPongSmooth(s1);
      const sortProg = stageProgress(phase, 0.76, 0.98);
      const cycleCount = simState?.metrics?.m6242p?.cycleCount ?? 0;
      const roles = getM6242PRoles(simState);

      // Sync active bay LEDs, traceability RFID arches, 4-point side claws, Window 406 & Under-Deck Arm 205-U!
      const sortState = getDynamicUnloadSortState(phase, cycleCount, roles);
      const tiers = getM6242PTiers(simState);
      const traceTier = getTier(tiers, 'traceability_rfid_2d');

      // Find Empty supply bay in ST4..ST9 (default ST4 @ -0.39) for replenishing Window 406
      let emptyBayX = M6242P_BAY_CENTERS[3];
      for (let i = 3; i < 9; i++) {
        if (roles[i] === 'empty') {
          emptyBayX = M6242P_BAY_CENTERS[i];
          break;
        }
      }

      // Animate Under-Deck Transfer Arm `205-U`:
      //   Window 406 (targetA) -> BIN Stocker A -> Empty Stocker -> Window 406 (targetB) -> BIN Stocker B
      const armT = (phase + 0.35) % 1.0;
      const tgtA = sortState.targetA;
      const tgtB = sortState.targetB;
      const winZ = 0.542;
      const stockerZ = 0.78;
      let armX = tgtA.x;
      let armY = 0.905;
      let armZ = winZ;
      let armHasTray = true;
      let armDockGlobalIdx = -1;
      const winLifts = [0, 0, 0, 0];

      if (armT < 0.28) {
        // Carry completed Pass BIN tray from Window 406-1 -> active UL-1 BIN Stocker
        const k = smoothstep(0.0, 0.28, armT);
        armX = THREE.MathUtils.lerp(tgtA.x, tgtA.stockerX, k);
        armZ = THREE.MathUtils.lerp(winZ, stockerZ, k);
        armY = 0.905 + (k < 0.20 ? (1 - k / 0.20) * 0.038 : 0);
        armHasTray = true;
        winLifts[tgtA.windowIdx] = k < 0.20 ? (1 - k / 0.20) * 0.010 : 0;
        if (k > 0.76) armDockGlobalIdx = tgtA.globalIdx;
      } else if (armT < 0.52) {
        // Shuttle fresh empty C-Tray from Empty Stocker -> UL-2 Window Stage 406-2
        const k = smoothstep(0.28, 0.52, armT);
        armX = THREE.MathUtils.lerp(emptyBayX, tgtB.x, k);
        armZ = THREE.MathUtils.lerp(stockerZ, winZ, k);
        armY = 0.905 + (k > 0.80 ? ((k - 0.80) / 0.20) * 0.038 : 0);
        armHasTray = true;
        winLifts[tgtB.windowIdx] = k > 0.80 ? ((k - 0.80) / 0.20) * 0.010 : 0;
      } else if (armT < 0.78) {
        // Carry completed Multi-BIN tray from Window 406-2 -> active UL-2 BIN Stocker (RT / NG / GD)
        const k = smoothstep(0.52, 0.78, armT);
        armX = THREE.MathUtils.lerp(tgtB.x, tgtB.stockerX, k);
        armZ = THREE.MathUtils.lerp(winZ, stockerZ, k);
        armY = 0.905;
        armHasTray = true;
        if (k > 0.76) armDockGlobalIdx = tgtB.globalIdx;
      } else {
        // Return empty under-deck -> UL-1 Window Stage 406-1
        const k = smoothstep(0.78, 1.0, armT);
        armX = THREE.MathUtils.lerp(tgtB.stockerX, tgtA.x, k);
        armZ = THREE.MathUtils.lerp(stockerZ, winZ, k);
        armY = 0.905;
        armHasTray = false;
      }
      transferArmU.setPose(armX, armY, armZ, armHasTray);

      // Update all 4 Unloader Window Set Stages (`406-1A/1B`, `406-2A/2B`)
      for (let w = 0; w < windowStages.length; w++) {
        const isActiveWinA = sortState.targetA.windowIdx === w && sortState.droppingA;
        const isActiveWinB = sortState.targetB.windowIdx === w && sortState.droppingB;
        const winColor = emo
          ? 0xef4444
          : isActiveWinA
            ? sortState.targetA.color
            : isActiveWinB
              ? sortState.targetB.color
              : UNLOADER_WINDOW_STAGES[w].ledHex;
        windowStages[w].setState({
          liftOffset: winLifts[w],
          trayVisible: true,
          colorHex: winColor,
          intensity: emo ? 0.5 : (isActiveWinA || isActiveWinB ? 1.85 : 0.95),
        });
      }

      for (let i = 0; i < bays.length; i++) {
        const globalIdx = i + 3;
        const b = bays[i];
        const role = roles[globalIdx];
        const label = computeM6242PRoleLabel(roles, globalIdx);
        b.applyRole(role, label);
        b.applyTraceabilityTier(traceTier, elapsed);

        // Engage 4-point side tray-retaining claws (open momentarily when Under-Deck Arm 205-U deposits tray)
        b.setClawEngage(armDockGlobalIdx === globalIdx ? 0.15 : 1.0, elapsed);

        const targetedA = sortState.targetA.globalIdx === globalIdx && sortState.droppingA;
        const targetedB = sortState.targetB.globalIdx === globalIdx && sortState.droppingB;
        const isTargeted = targetedA || targetedB || armDockGlobalIdx === globalIdx;
        const wave = Math.sin(phase * Math.PI * 2 + i * 0.9) * 0.025;

        if (role === 'load') {
          // ▲ Reassigned to Load: elevator rises upward!
          b.elevGroup.position.y = 0.24 + liftPulse * 0.13 + Math.max(0, wave);
        } else if (role === 'empty') {
          // ⇅ Reassigned to Empty: neutral cyclic buffer motion
          b.elevGroup.position.y = 0.25 + (1 - liftPulse) * 0.07 + wave;
        } else {
          // ▼ Pass / Retest / Fail BIN: elevator descends downward to stack sorted trays!
          const accumulateDrop = isTargeted ? -0.075 : -pingPongSmooth(sortProg) * (role === 'pass' ? 0.06 : 0.03);
          b.elevGroup.position.y = b.baseElevY + wave + accumulateDrop;
        }

        const mat = b.ledStrip.material;
        if (!mat) continue;
        if (emo) {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 0.45 + 0.95 * Math.sin(elapsed * 9);
        } else {
          const isHot =
            isTargeted ||
            (role === 'load' && phase < 0.35) ||
            (role === 'empty' && phase > 0.80) ||
            ((role === 'pass' || role === 'retest' || role === 'fail') &&
              sortProg > 0 &&
              (sortState.targetA.globalIdx === globalIdx || sortState.targetB.globalIdx === globalIdx));
          mat.emissive.setHex(b.ledHex);
          mat.emissiveIntensity = isHot ? 1.85 + 0.65 * Math.sin(elapsed * 11 + i) : 0.72;
        }
      }
    },
    dispose() {
      for (const b of bays) b.dispose();
      for (const ws of windowStages) ws.dispose();
    },
  };
}
