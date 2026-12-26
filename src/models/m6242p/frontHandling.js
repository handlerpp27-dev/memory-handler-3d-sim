import * as THREE from 'three';
import {
  buildJedecTray,
  build512PTestTray,
  buildStockerBay,
  M6242P_STOCKER_ROLE_META,
  smoothstep,
  stageProgress,
  pingPongSmooth,
} from './geometryUtils.js';

// Exact X centers of all 8 identical modular front stocker bays (ST1..ST8)
const M6242P_BAY_CENTERS = [-1.54, -1.10, -0.66, -0.22, 0.22, 0.66, 1.10, 1.54];
const DEFAULT_M6242P_ROLES = ['load', 'load', 'empty', 'pass', 'pass', 'pass', 'retest', 'fail'];

function getM6242PRoles(simState) {
  const cfg = simState?.stockerConfig?.m6242p;
  return Array.isArray(cfg) && cfg.length === 8 ? cfg : DEFAULT_M6242P_ROLES;
}

/**
 * Formats a dynamic indexed bay role label (e.g., LD1, LD2, EMP, GD1..GD3, RT, NG)
 * based on how many bays share that role across ST1..ST8.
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
 *  01. `loader-stocker`        (ST1–ST3 Front Vertical Elevator Stockers: X:-1.76..-0.44, Y:0.14..1.04, Z:+0.57..+0.97)
 *  02. `load-complex-arm`      (Dual Complex Arm P&P Gantry: X:-1.80..-0.34, Y:1.16..1.88, Z:+0.12..+0.86)
 *  03. `test-tray-shuttle`     (512P Test Tray 2-Tier Shuttle: X:-0.98..+0.98, Y:0.62..1.10, Z:+0.08..+0.55)
 *  04. `align-vision-unit`     (Set Plate, Latch Opener & Vision Bridge: X:-0.30..+0.30, Y:1.12..1.62, Z:+0.12..+0.56)
 *  10. `unload-complex-arm`    (Dual Sorting Complex Arm P&P: X:+0.34..+1.80, Y:1.16..1.88, Z:+0.12..+0.86)
 *  11. `unloader-bin-stocker`  (ST4–ST8 Front Multi-BIN Elevator Stockers: X:-0.44..+1.76, Y:0.14..1.04, Z:+0.57..+0.97)
 */

// =============================================================================
// 01. INPUT LOADER / FRONT VERTICAL ELEVATOR STOCKERS (ST1, ST2, ST3) & C-TRAY ADJUST
// =============================================================================
export function buildLoaderStocker(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-loader-stocker';

  // 3 Front Vertical Elevator Stocker Bays across X: -1.76 .. -0.44 (pitch 0.44m)
  //   ST1 (LD1): Load Supply 1 — Cyan LED (#38BDF8), 24 ribbed JEDEC trays
  //   ST2 (LD2): Load Supply 2 — Cyan LED (#38BDF8), 22 ribbed JEDEC trays
  //   ST3 (EMP): Empty C-Tray Buffer — White/Silver LED (#E2E8F0), 20 empty JEDEC trays
  const baySpecs = [
    {
      centerX: -1.54,
      code: 'ST1',
      roleKey: 'load',
      role: 'LD1',
      sublabel: 'LOAD SUPPLY',
      accentHex: '#38BDF8',
      ledHex: 0x38bdf8,
      trayCount: 24,
      baseElevY: 0.25,
      isEmpty: false,
    },
    {
      centerX: -1.10,
      code: 'ST2',
      roleKey: 'load',
      role: 'LD2',
      sublabel: 'LOAD SUPPLY',
      accentHex: '#38BDF8',
      ledHex: 0x38bdf8,
      trayCount: 22,
      baseElevY: 0.22,
      isEmpty: false,
    },
    {
      centerX: -0.66,
      code: 'ST3',
      roleKey: 'empty',
      role: 'EMP',
      sublabel: 'EMPTY BUFFER',
      accentHex: '#E2E8F0',
      ledHex: 0xe2e8f0,
      trayCount: 20,
      baseElevY: 0.24,
      isEmpty: true,
    },
  ];

  const bays = baySpecs.map((spec) => {
    const bay = buildStockerBay(sharedMaterials, spec);
    group.add(bay.group);
    return bay;
  });

  // Upper `C-Tray Adjust` Shuttle Deck spanning above ST1..ST3 (Y = 0.96, Z = 0.62..0.88)
  const adjustDeck = helpers.makeRoundedBox(1.30, 0.022, 0.34, 0.005, 2, sharedMaterials.brushedAluminum);
  adjustDeck.position.set(-1.10, 0.955, 0.74);
  group.add(adjustDeck);

  // Advantest official `C-Tray Adjust` Crimson Clamp Bar & Stainless Side Rails
  const adjustCrimson = helpers.makeRoundedBox(1.26, 0.020, 0.024, 0.004, 2, sharedMaterials.advantestCrimson);
  adjustCrimson.position.set(-1.10, 0.975, 0.585);
  group.add(adjustCrimson);

  // Active top picking JEDEC customer tray riding the C-Tray Adjust shuttle (Y = 0.98)
  const activeTray = buildJedecTray(sharedMaterials, {
    width: 0.31,
    depth: 0.23,
    height: 0.013,
    cols: 8,
    rows: 4,
    populated: true,
    name: 'Loader_Active_JEDEC_Tray',
  });
  activeTray.group.position.set(-1.54, 0.98, 0.74);
  group.add(activeTray.group);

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

      // Find active Load & Empty bay coordinates within ST1..ST3 for shuttle tray slide
      let firstLoadX = -1.54;
      let secondLoadX = -1.10;
      let emptyX = -0.66;
      const leftLoads = [];
      for (let i = 0; i < 3; i++) {
        if (roles[i] === 'load') leftLoads.push(M6242P_BAY_CENTERS[i]);
        else if (roles[i] === 'empty') emptyX = M6242P_BAY_CENTERS[i];
      }
      if (leftLoads.length >= 1) firstLoadX = leftLoads[0];
      if (leftLoads.length >= 2) secondLoadX = leftLoads[1];
      else if (leftLoads.length === 1) secondLoadX = leftLoads[0];

      // Active C-Tray slides smoothly between Load supply & Empty return stations
      const slideToPick = smoothstep(0.0, 0.11, phase);
      const slideToEmpty = smoothstep(0.84, 0.96, phase);
      activeTray.group.position.x =
        THREE.MathUtils.lerp(
          THREE.MathUtils.lerp(firstLoadX, secondLoadX, slideToPick),
          emptyX,
          slideToEmpty
        );
      activeTray.group.position.y = 0.98 + (s1 > 0 && s1 < 1 ? Math.sin(s1 * Math.PI) * 0.008 : 0);

      // Update ST1..ST3 dynamic roles, elevator direction (▲ Load / ⇅ Empty / ▼ BIN), and LEDs
      for (let i = 0; i < bays.length; i++) {
        const b = bays[i];
        const role = roles[i];
        const label = computeM6242PRoleLabel(roles, i);
        b.applyRole(role, label);

        if (role === 'load') {
          // ▲ Rise-feed upward (supplying trays up to picker)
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
    },
  };
}

// =============================================================================
// 02. LOADING DUAL COMPLEX ARM P&P GANTRY (SIGNATURE ADVANTEST 42,200 UPH)
// =============================================================================
export function buildLoadComplexArm(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-load-complex-arm';

  const ownedMaterials = [];

  // Bounds: X: -1.80..-0.40, Y: 1.16..1.88, Z: +0.12..+0.86 (cleanly clears extended right Unload gantry at -0.34)
  const spanW = 1.38;
  const centerX = -1.09;

  for (const bz of [0.18, 0.80]) {
    const beam = helpers.makeRoundedBox(spanW, 0.075, 0.068, 0.008, 2, sharedMaterials.brushedAluminum);
    beam.position.set(centerX, 1.81, bz);
    group.add(beam);

    const lmRail = helpers.makeBox(spanW - 0.06, 0.018, 0.022, sharedMaterials.polishedChrome);
    lmRail.position.set(centerX, 1.765, bz);
    group.add(lmRail);
  }

  for (const sx of [-1.77, -0.40]) {
    const bridgeEnd = helpers.makeRoundedBox(0.048, 0.09, 0.72, 0.008, 2, sharedMaterials.advantestTrimCharcoal);
    bridgeEnd.position.set(sx, 1.80, 0.49);
    group.add(bridgeEnd);
  }

  const servoBody = helpers.makeRoundedBox(0.14, 0.09, 0.09, 0.01, 2, sharedMaterials.darkMatte);
  servoBody.position.set(-1.72, 1.82, 0.16);
  group.add(servoBody);

  const servoCap = helpers.makeBox(0.025, 0.078, 0.078, sharedMaterials.advantestCrimson);
  servoCap.position.set(-1.79, 1.82, 0.16);
  group.add(servoCap);

  const dragChain = helpers.makeBox(spanW - 0.12, 0.032, 0.028, sharedMaterials.cableBlack);
  dragChain.position.set(centerX, 1.862, 0.18);
  group.add(dragChain);

  function createComplexArmCarriage(label, accentMat) {
    const carriage = new THREE.Group();
    carriage.name = label;

    const yBridge = helpers.makeRoundedBox(0.13, 0.062, 0.68, 0.008, 2, sharedMaterials.advantestPanelSilver);
    yBridge.position.set(0, 1.72, 0.49);
    carriage.add(yBridge);

    const stripe = helpers.makeBox(0.134, 0.016, 0.62, accentMat);
    stripe.position.set(0, 1.752, 0.49);
    carriage.add(stripe);

    const yRail = helpers.makeBox(0.024, 0.016, 0.60, sharedMaterials.polishedChrome);
    yRail.position.set(0, 1.682, 0.49);
    carriage.add(yRail);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.54, 0.50);
    carriage.add(headPivot);

    const headHousing = helpers.makeRoundedBox(0.15, 0.16, 0.24, 0.012, 2, sharedMaterials.structuralCharcoal);
    headPivot.add(headHousing);

    const headPlate = helpers.makeBox(0.156, 0.032, 0.22, sharedMaterials.brushedAluminum);
    headPlate.position.y = -0.072;
    headPivot.add(headPlate);

    const vacLedMat = helpers.createLedMaterial(0x38bdf8, 1.2);
    ownedMaterials.push(vacLedMat);
    const vacLed = helpers.makeBox(0.09, 0.014, 0.012, vacLedMat);
    vacLed.position.set(0, 0.03, 0.124);
    headPivot.add(vacLed);

    const hose = helpers.makePipe(
      [
        [-0.04, 0.14, -0.08],
        [-0.08, 0.08, -0.04],
        [-0.04, 0.02, 0.0],
      ],
      0.0085,
      sharedMaterials.pneumaticBlue,
      14
    );
    headPivot.add(hose);

    const nozzleGroup = new THREE.Group();
    nozzleGroup.position.y = -0.095;
    headPivot.add(nozzleGroup);

    const nozzles = [];
    const carriedChips = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const nz = new THREE.Group();
        const barrel = helpers.makeCyl(0.0065, 0.0045, 0.095, 10, sharedMaterials.polishedChrome);
        barrel.position.y = -0.045;
        nz.add(barrel);

        const collar = helpers.makeCyl(0.009, 0.009, 0.018, 10, sharedMaterials.brass);
        collar.position.y = -0.01;
        nz.add(collar);

        const tip = helpers.makeCyl(0.004, 0.0055, 0.014, 10, sharedMaterials.darkMatte);
        tip.position.y = -0.096;
        nz.add(tip);

        const chip = helpers.makeBox(0.016, 0.005, 0.013, sharedMaterials.icPackage);
        chip.position.y = -0.106;
        nz.add(chip);
        carriedChips.push(chip);

        nozzleGroup.add(nz);
        nozzles.push({ node: nz, row: r - 0.5, col: c - 1.5 });
      }
    }

    return { carriage, headPivot, nozzles, carriedChips, vacLed };
  }

  const armA = createComplexArmCarriage('Load_ComplexArm_A', sharedMaterials.advantestCrimson);
  const armB = createComplexArmCarriage('Load_ComplexArm_B', sharedMaterials.advantestBlue);
  armA.carriage.position.x = -1.32;
  armB.carriage.position.x = -0.60;
  group.add(armA.carriage);
  group.add(armB.carriage);

  function updateSingleArm(arm, localT, pickBayX, elapsed, emo) {
    // Picks from front Loader Stockers (ST1/ST2 at Z = +0.74) and places onto
    // 512P Test Tray Load Bed right behind them (X = -0.58, Z = +0.34)!
    const pickZ = 0.73;
    const placeX = -0.58;
    const placeZ = 0.34;
    const highY = 1.54;
    const lowY = 1.21;

    let x = pickBayX;
    let y = highY;
    let z = pickZ;
    let pitchFactor = 0;
    let carrying = false;

    if (localT < 0.18) {
      const k = pingPongSmooth(localT / 0.18);
      x = pickBayX;
      z = pickZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 0;
      carrying = localT > 0.09;
    } else if (localT < 0.52) {
      const k = smoothstep(0.18, 0.52, localT);
      x = THREE.MathUtils.lerp(pickBayX, placeX, k);
      z = THREE.MathUtils.lerp(pickZ, placeZ, k);
      y = highY + Math.sin(k * Math.PI) * 0.035;
      pitchFactor = k;
      carrying = true;
    } else if (localT < 0.70) {
      const k = pingPongSmooth((localT - 0.52) / 0.18);
      x = placeX;
      z = placeZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 1;
      carrying = localT < 0.61;
    } else {
      const k = smoothstep(0.70, 1.0, localT);
      x = THREE.MathUtils.lerp(placeX, pickBayX, k);
      z = THREE.MathUtils.lerp(placeZ, pickZ, k);
      y = highY + Math.sin(k * Math.PI) * 0.025;
      pitchFactor = 1 - k;
      carrying = false;
    }

    arm.carriage.position.x = x;
    arm.headPivot.position.set(0, y, z);

    const pitchX = THREE.MathUtils.lerp(0.026, 0.034, pitchFactor);
    const pitchZ = THREE.MathUtils.lerp(0.030, 0.048, pitchFactor);
    for (const n of arm.nozzles) {
      n.node.position.set(n.row * pitchX, 0, n.col * pitchZ);
    }
    for (const chip of arm.carriedChips) {
      chip.visible = carrying;
    }

    const ledMat = arm.vacLed.material;
    if (ledMat) {
      if (emo) {
        ledMat.emissive.setHex(0xef4444);
        ledMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(elapsed * 8);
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

      // Dynamically pick from bays assigned 'load' within left gantry reach (X <= -0.45 -> ST1..ST3)
      const loadXs = [];
      for (let i = 0; i < 8; i++) {
        if (roles[i] === 'load' && M6242P_BAY_CENTERS[i] <= -0.45) {
          loadXs.push(M6242P_BAY_CENTERS[i]);
        }
      }
      if (loadXs.length === 0) {
        loadXs.push(-1.54, -1.10);
      }
      const step = cycleCount + Math.floor(phase * 2);
      const pickXA = loadXs[step % loadXs.length];
      const pickXB = loadXs[(step + 1) % loadXs.length];

      const tA = (phase * 2.0 + 0.72) % 1.0;
      const tB = (tA + 0.5) % 1.0;
      updateSingleArm(armA, tA, pickXA, elapsed, emo);
      updateSingleArm(armB, tB, pickXB, elapsed, emo);
    },
    dispose() {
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

  // Bounds: X: -1.32..+1.32 (upper transfer bridges into Soak/Desoak), Y: 0.62..1.10, Z: +0.06..+0.55
  const midZ = 0.34;

  // Heavy structural shuttle stanchions (extended rightward to support Desoak-exit Unload Bed @ X=+0.96)
  for (const sx of [-1.02, -0.34, 0.34, 1.24]) {
    for (const sz of [0.13, 0.53]) {
      const leg = helpers.makeBox(0.032, 0.42, 0.032, sharedMaterials.structuralCharcoal);
      leg.position.set(sx, 0.82, sz);
      group.add(leg);
    }
  }

  // Bright Machined Stainless Upper & Lower Circulation Guide Rails (X: -1.07..+1.47, supporting Dual Unload Beds!)
  for (const deckY of [0.71, 0.985]) {
    for (const sz of [0.15, 0.53]) {
      const rail = helpers.makeRoundedBox(2.54, 0.030, 0.030, 0.005, 2, sharedMaterials.machinedStainless);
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
    const upLed = helpers.makeBox(0.14, 0.009, 0.012, upMat);
    upLed.position.set(gx, 0.988, 0.546);
    group.add(upLed);
    upperGuideLeds.push(upLed);

    const lowMat = helpers.createLedMaterial(0xf59e0b, 1.0);
    ownedMaterials.push(lowMat);
    const lowLed = helpers.makeBox(0.14, 0.009, 0.012, lowMat);
    lowLed.position.set(gx, 0.712, 0.546);
    group.add(lowLed);
    lowerReturnLeds.push(lowLed);
  }

  // Polished steel conveyor rollers along upper and lower tiers (X: -0.96..+1.36)
  const rollerGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.36, 12);
  rollerGeo.rotateX(Math.PI / 2);
  for (const deckY of [0.692, 0.968]) {
    for (let rx = -0.96; rx <= 1.36; rx += 0.19) {
      const roller = new THREE.Mesh(rollerGeo, sharedMaterials.polishedChrome);
      roller.position.set(rx, deckY, midZ);
      group.add(roller);
    }
  }

  // Left & Right End Vertical Transfer Elevators (connecting Lower Empty Return <-> Upper Working Deck)
  const leftLift = helpers.makeRoundedBox(0.048, 0.030, 0.42, 0.005, 2, sharedMaterials.advantestCrimson);
  leftLift.position.set(-1.05, 0.84, midZ);
  group.add(leftLift);

  const rightLift = helpers.makeRoundedBox(0.048, 0.030, 0.42, 0.005, 2, sharedMaterials.advantestBlue);
  rightLift.position.set(1.48, 0.84, midZ);
  group.add(rightLift);

  // Rear Transfer Bridges connecting Loading -> Soak Intake (X=-1.22) & Desoak Exit -> Dual Unload Beds (X=+1.18)
  for (const cx of [-1.22, 1.18]) {
    for (const dx of [-0.22, 0.22]) {
      const bridgeRail = helpers.makeBox(0.024, 0.026, 0.42, sharedMaterials.machinedStainless);
      bridgeRail.position.set(cx + dx, 0.975, 0.21);
      group.add(bridgeRail);
    }
  }

  // ---------------------------------------------------------------------------
  // 5 High-Contrast Metallic 512P Carrier Test Trays in the Front Shuttle Loop:
  // ---------------------------------------------------------------------------
  // 1. Loading Bed Test Tray (progressively fills with bright cyan-marked DRAM chips!)
  const loadTray = build512PTestTray(sharedMaterials, {
    width: 0.54,
    depth: 0.34,
    height: 0.030,
    cols: 16,
    rows: 8,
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
    width: 0.46,
    depth: 0.30,
    height: 0.028,
    cols: 16,
    rows: 8,
    populated: true,
    showLatches: true,
    mode: 'loading',
    name: 'TestTray_TransferToSoak_512P',
  });
  transferInTray.group.position.set(-1.22, 1.005, 0.28);
  group.add(transferInTray.group);
  ownedTrays.push(transferInTray);

  // 3A & 3B. TWO Staged Tested Test Trays at Right Unloading Zone (0.48m×0.32m, clean 8cm gap!):
  //   - Unload Bed 1 (X = +0.62, Z = +0.34): served by Unloader 1 (UL-1 · Pass Priority)
  //   - Unload Bed 2 (X = +1.18, Z = +0.34): directly in front of Desoak exit, served by Unloader 2 (UL-2 · Multi-BIN)
  const unloadTray1 = build512PTestTray(sharedMaterials, {
    width: 0.48,
    depth: 0.32,
    height: 0.030,
    cols: 16,
    rows: 8,
    populated: true,
    showLatches: true,
    mode: 'sorting',
    name: 'TestTray_UnloadBed1_512P',
  });
  unloadTray1.group.position.set(0.62, 1.006, midZ);
  group.add(unloadTray1.group);
  ownedTrays.push(unloadTray1);

  const unloadTray2 = build512PTestTray(sharedMaterials, {
    width: 0.48,
    depth: 0.32,
    height: 0.030,
    cols: 16,
    rows: 8,
    populated: true,
    showLatches: true,
    mode: 'sorting',
    name: 'TestTray_UnloadBed2_512P',
  });
  unloadTray2.group.position.set(1.18, 1.006, midZ);
  group.add(unloadTray2.group);
  ownedTrays.push(unloadTray2);

  // 4 & 5. TWO Clearly EMPTY Bright-Metallic Test Trays rolling Right -> Left on Lower Return Track!
  const returnTrayA = build512PTestTray(sharedMaterials, {
    width: 0.54,
    depth: 0.34,
    height: 0.028,
    cols: 12,
    rows: 6,
    populated: false,
    showLatches: true,
    mode: 'empty',
    name: 'TestTray_EmptyReturn_A',
  });
  returnTrayA.group.position.set(0.28, 0.732, midZ);
  group.add(returnTrayA.group);
  ownedTrays.push(returnTrayA);

  const returnTrayB = build512PTestTray(sharedMaterials, {
    width: 0.54,
    depth: 0.34,
    height: 0.028,
    cols: 12,
    rows: 6,
    populated: false,
    showLatches: true,
    mode: 'empty',
    name: 'TestTray_EmptyReturn_B',
  });
  returnTrayB.group.position.set(-0.48, 0.732, midZ);
  group.add(returnTrayB.group);
  ownedTrays.push(returnTrayB);

  return {
    id: 'test-tray-shuttle',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;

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
        THREE.MathUtils.lerp(0.34, 0.18, soakFeed)
      );

      // 3A & 3B. Dual Unloading Bed BIN-Coded Trays:
      //   Bed 2 (X=+1.18) glides straight out of RIGHT-side DESOAK exit (Z: +0.12 -> +0.34) in Stage 7;
      //   Bed 1 (X=+0.62) stages in parallel; both drain progressively during Stage 8-9 as UL-1 & UL-2 sort!
      const desoakExit = pingPongSmooth(stageProgress(phase, 0.66, 0.80));
      unloadTray2.group.position.set(1.18, 1.006, THREE.MathUtils.lerp(midZ, 0.12, desoakExit));
      unloadTray1.group.position.set(0.62, 1.006, midZ - desoakExit * 0.06);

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

      // Running directional chase pulse on upper & lower guide LEDs
      for (let i = 0; i < upperGuideLeds.length; i++) {
        const upMat = upperGuideLeds[i].material;
        if (upMat) {
          if (emo) {
            upMat.emissive.setHex(0xef4444);
            upMat.emissiveIntensity = 0.35;
          } else {
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.0 - i * 0.9);
            upMat.emissive.setHex(0x38bdf8);
            upMat.emissiveIntensity = 0.45 + wave * 1.15;
          }
        }
        const lowMat = lowerReturnLeds[i].material;
        if (lowMat) {
          if (emo) {
            lowMat.emissive.setHex(0xef4444);
            lowMat.emissiveIntensity = 0.35;
          } else {
            // Chase Right -> Left (matching empty tray return direction!)
            const wave = 0.5 + 0.5 * Math.sin(elapsed * 5.5 + i * 0.9);
            lowMat.emissive.setHex(0xf59e0b);
            lowMat.emissiveIntensity = 0.40 + wave * 1.15;
          }
        }
      }
    },
    dispose() {
      for (const t of ownedTrays) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 04. SET PLATE, LATCH OPENER & PRECISION VISION ALIGNMENT BRIDGE
// =============================================================================
export function buildAlignVisionUnit(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-align-vision-unit';

  const ownedMaterials = [];

  // Centered over test-tray shuttle path (Z = 0.34) cleanly clear of front stockers!
  const midZ = 0.34;

  for (const sz of [0.14, 0.54]) {
    const col = helpers.makeRoundedBox(0.052, 0.46, 0.052, 0.008, 2, sharedMaterials.structuralCharcoal);
    col.position.set(0, 1.36, sz);
    group.add(col);
  }

  const topBar = helpers.makeRoundedBox(0.54, 0.065, 0.46, 0.01, 2, sharedMaterials.advantestPanelSilver);
  topBar.position.set(0, 1.56, midZ);
  group.add(topBar);

  for (const sx of [-0.272, 0.272]) {
    const badge = helpers.makeBox(0.012, 0.03, 0.38, sharedMaterials.advantestCrimson);
    badge.position.set(sx, 1.56, midZ);
    group.add(badge);
  }

  const setPlate = helpers.makeRoundedBox(0.46, 0.022, 0.34, 0.004, 2, sharedMaterials.brushedAluminum);
  setPlate.position.set(0, 1.15, midZ);
  group.add(setPlate);

  for (const dx of [-0.19, 0.19]) {
    for (const dz of [-0.13, 0.13]) {
      const pin = helpers.makeCyl(0.007, 0.007, 0.028, 12, sharedMaterials.gold);
      pin.position.set(dx, 1.168, midZ + dz);
      group.add(pin);
    }
  }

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

  const ringLedMeshes = [];
  for (const cx of [-0.13, 0.13]) {
    const camBody = helpers.makeRoundedBox(0.085, 0.095, 0.085, 0.008, 2, sharedMaterials.darkMatte);
    camBody.position.set(cx, 1.48, midZ);
    group.add(camBody);

    const lensBarrel = helpers.makeCyl(0.026, 0.022, 0.045, 18, sharedMaterials.structuralCharcoal);
    lensBarrel.position.set(cx, 1.415, midZ);
    group.add(lensBarrel);

    const lensGlass = helpers.makeCyl(0.019, 0.019, 0.008, 18, sharedMaterials.siliconDie);
    lensGlass.position.set(cx, 1.392, midZ);
    group.add(lensGlass);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.1,
    });
    ownedMaterials.push(ringMat);
    const ringGeo = new THREE.TorusGeometry(0.042, 0.007, 10, 24);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.set(cx, 1.398, midZ);
    group.add(ringMesh);
    ringLedMeshes.push(ringMesh);
  }

  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(scanMat);

  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.23), scanMat);
  scanBeam.position.set(0, 1.275, midZ);
  group.add(scanBeam);

  const reticleMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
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
  group.add(reticleRing);

  return {
    id: 'align-vision-unit',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const autoTeach = simState?.autoTeaching ?? false;
      const emo = simState?.emoStop ?? false;
      const stage3 = stageProgress(phase, 0.22, 0.34);
      const isVisionStage = (stage3 > 0 && stage3 < 1) || autoTeach;

      const latchDrop = pingPongSmooth(stage3) * 0.048;
      latchActuator.position.y = 1.24 - latchDrop;

      const sweepZ = isVisionStage ? Math.sin(elapsed * (autoTeach ? 9.5 : 5.5)) * 0.13 : 0;
      scanBeam.position.z = midZ + sweepZ;
      scanBeam.visible = !emo && isVisionStage;

      const curScanMat = scanBeam.material;
      if (curScanMat) {
        curScanMat.color.setHex(autoTeach ? 0xc084fc : 0x38bdf8);
        curScanMat.opacity = isVisionStage ? 0.22 + 0.16 * Math.abs(Math.sin(elapsed * 8)) : 0;
      }

      reticleRing.visible = !emo && isVisionStage;
      if (autoTeach) {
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
        curRetMat.color.setHex(autoTeach ? 0xe879f9 : 0x22d3ee);
      }

      for (const rm of ringLedMeshes) {
        const m = rm.material;
        if (!m) continue;
        if (emo) {
          m.emissive.setHex(0xef4444);
          m.emissiveIntensity = 0.3;
        } else if (autoTeach) {
          m.emissive.setHex(0xc084fc);
          m.emissiveIntensity = 1.6 + 0.6 * Math.sin(elapsed * 12);
        } else {
          m.emissive.setHex(0x38bdf8);
          m.emissiveIntensity = isVisionStage ? 1.8 : 0.45;
        }
      }
    },
    dispose() {
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// Shared dynamic BIN-sort target resolver for DUAL INDEPENDENT UNLOADER UNITS:
//   - Unloader 1 (UL-1 · Pass Priority): Left/Center BIN zone ST4..ST6 (globalIdx 3..5, X <= +0.70)
//   - Unloader 2 (UL-2 · Multi-BIN / RT & NG): Right BIN zone ST7..ST8 (globalIdx 6..7, X >= +0.94)
// Keeps `unload-complex-arm` and `unloader-bin-stocker` 100% synchronized with ZERO carriage collision!
const FALLBACK_UL1_TARGETS = [
  { globalIdx: 3, localIdx: 0, x: -0.22, z: 0.73, color: 0x22c55e, role: 'pass' },
  { globalIdx: 4, localIdx: 1, x: 0.22,  z: 0.73, color: 0x22c55e, role: 'pass' },
  { globalIdx: 5, localIdx: 2, x: 0.66,  z: 0.73, color: 0x22c55e, role: 'pass' },
];

const FALLBACK_UL2_TARGETS = [
  { globalIdx: 6, localIdx: 3, x: 1.10,  z: 0.73, color: 0xf59e0b, role: 'retest' },
  { globalIdx: 7, localIdx: 4, x: 1.54,  z: 0.73, color: 0xef4444, role: 'fail' },
];

function getDynamicUnloadSortState(phase, cycleCount, roles) {
  const ul1List = [];
  const ul2List = [];
  for (let i = 3; i < 8; i++) {
    const r = roles[i];
    if (r === 'pass' || r === 'retest' || r === 'fail') {
      const meta = M6242P_STOCKER_ROLE_META[r] || M6242P_STOCKER_ROLE_META.pass;
      const entry = {
        globalIdx: i,
        localIdx: i - 3,
        x: M6242P_BAY_CENTERS[i],
        z: 0.73,
        color: meta.ledHex,
        role: r,
      };
      if (i <= 5) ul1List.push(entry); // ST4, ST5, ST6 -> Unloader 1 zone
      else ul2List.push(entry);        // ST7, ST8      -> Unloader 2 zone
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
// =============================================================================
export function buildUnloadComplexArm(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-unload-complex-arm';

  const ownedMaterials = [];
  const ownedTextures = [];

  // ---------------------------------------------------------------------------
  // A. Independent Gantry Frame 1 — UNLOADER 1 (UL-1 · PASS PRIORITY)
  //    X: -0.34 .. +0.76 (spanW=1.10, centerX=+0.21), rail Y = 1.81
  // ---------------------------------------------------------------------------
  const ul1Span = 1.10;
  const ul1Center = 0.21;
  const ul1RailY = 1.81;

  for (const bz of [0.18, 0.80]) {
    const beam = helpers.makeRoundedBox(ul1Span, 0.072, 0.064, 0.008, 2, sharedMaterials.brushedAluminum);
    beam.position.set(ul1Center, ul1RailY, bz);
    group.add(beam);

    const lmRail = helpers.makeBox(ul1Span - 0.06, 0.016, 0.022, sharedMaterials.polishedChrome);
    lmRail.position.set(ul1Center, ul1RailY - 0.044, bz);
    group.add(lmRail);
  }
  const ul1Trim = helpers.makeBox(ul1Span - 0.04, 0.016, 0.010, sharedMaterials.ledGreen);
  ul1Trim.position.set(ul1Center, ul1RailY + 0.024, 0.834);
  group.add(ul1Trim);

  for (const sx of [-0.33, 0.75]) {
    const endBlock = helpers.makeRoundedBox(0.044, 0.09, 0.72, 0.008, 2, sharedMaterials.advantestTrimCharcoal);
    endBlock.position.set(sx, ul1RailY - 0.01, 0.49);
    group.add(endBlock);
  }

  // UL-1 Left Servo Motor Housing with Advantest Crimson End Cap
  const ul1Servo = helpers.makeRoundedBox(0.12, 0.085, 0.085, 0.01, 2, sharedMaterials.darkMatte);
  ul1Servo.position.set(-0.26, ul1RailY + 0.01, 0.16);
  group.add(ul1Servo);

  const ul1Cap = helpers.makeBox(0.024, 0.074, 0.074, sharedMaterials.advantestCrimson);
  ul1Cap.position.set(-0.33, ul1RailY + 0.01, 0.16);
  group.add(ul1Cap);

  const ul1DragChain = helpers.makeBox(ul1Span - 0.10, 0.028, 0.026, sharedMaterials.cableBlack);
  ul1DragChain.position.set(ul1Center, ul1RailY + 0.050, 0.18);
  group.add(ul1DragChain);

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
  // B. Independent Gantry Frame 2 — UNLOADER 2 (UL-2 · MULTI-BIN / RT & NG)
  //    X: +0.82 .. +1.80 (spanW=0.98, centerX=+1.31), stepped rail Y = 1.85
  // ---------------------------------------------------------------------------
  const ul2Span = 0.98;
  const ul2Center = 1.31;
  const ul2RailY = 1.85;

  for (const bz of [0.18, 0.80]) {
    const beam = helpers.makeRoundedBox(ul2Span, 0.072, 0.064, 0.008, 2, sharedMaterials.advantestPanelSilver);
    beam.position.set(ul2Center, ul2RailY, bz);
    group.add(beam);

    const lmRail = helpers.makeBox(ul2Span - 0.06, 0.016, 0.022, sharedMaterials.polishedChrome);
    lmRail.position.set(ul2Center, ul2RailY - 0.044, bz);
    group.add(lmRail);
  }
  const ul2Trim = helpers.makeBox(ul2Span - 0.04, 0.016, 0.010, sharedMaterials.ledAmber);
  ul2Trim.position.set(ul2Center, ul2RailY + 0.024, 0.834);
  group.add(ul2Trim);

  for (const sx of [0.83, 1.79]) {
    const endBlock = helpers.makeRoundedBox(0.044, 0.09, 0.72, 0.008, 2, sharedMaterials.structuralCharcoal);
    endBlock.position.set(sx, ul2RailY - 0.01, 0.49);
    group.add(endBlock);
  }

  // UL-2 Right Servo Motor Housing with Cobalt Blue End Cap
  const ul2Servo = helpers.makeRoundedBox(0.12, 0.085, 0.085, 0.01, 2, sharedMaterials.darkMatte);
  ul2Servo.position.set(1.72, ul2RailY + 0.01, 0.16);
  group.add(ul2Servo);

  const ul2Cap = helpers.makeBox(0.024, 0.074, 0.074, sharedMaterials.advantestBlue);
  ul2Cap.position.set(1.79, ul2RailY + 0.01, 0.16);
  group.add(ul2Cap);

  const ul2DragChain = helpers.makeBox(ul2Span - 0.10, 0.028, 0.026, sharedMaterials.cableBlack);
  ul2DragChain.position.set(ul2Center, ul2RailY + 0.050, 0.18);
  group.add(ul2DragChain);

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

  // ---------------------------------------------------------------------------
  // C. Independent Carriages (UL-1 Emerald/Crimson vs UL-2 Amber/Cobalt)
  // ---------------------------------------------------------------------------
  function createSortArm(label, bridgeMat, accentMat, headTrimMat, bridgeY) {
    const carriage = new THREE.Group();
    carriage.name = label;

    const yBridge = helpers.makeRoundedBox(0.13, 0.062, 0.68, 0.008, 2, bridgeMat);
    yBridge.position.set(0, bridgeY, 0.49);
    carriage.add(yBridge);

    const stripe = helpers.makeBox(0.134, 0.018, 0.62, accentMat);
    stripe.position.set(0, bridgeY + 0.032, 0.49);
    carriage.add(stripe);

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.54, 0.50);
    carriage.add(headPivot);

    const headHousing = helpers.makeRoundedBox(0.15, 0.16, 0.24, 0.012, 2, sharedMaterials.structuralCharcoal);
    headPivot.add(headHousing);

    const headCap = helpers.makeBox(0.154, 0.022, 0.244, headTrimMat);
    headCap.position.y = 0.074;
    headPivot.add(headCap);

    const binLedMat = helpers.createLedMaterial(0x22c55e, 1.4);
    ownedMaterials.push(binLedMat);
    const binLed = helpers.makeBox(0.12, 0.022, 0.016, binLedMat);
    binLed.position.set(0, 0.028, 0.125);
    headPivot.add(binLed);

    const hose = helpers.makePipe(
      [
        [0.04, 0.14, -0.08],
        [0.08, 0.08, -0.04],
        [0.04, 0.02, 0.0],
      ],
      0.0085,
      sharedMaterials.pneumaticBlue,
      14
    );
    headPivot.add(hose);

    const nozzleGroup = new THREE.Group();
    nozzleGroup.position.y = -0.095;
    headPivot.add(nozzleGroup);

    const nozzles = [];
    const carriedChips = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const nz = new THREE.Group();
        const barrel = helpers.makeCyl(0.0065, 0.0045, 0.095, 10, sharedMaterials.polishedChrome);
        barrel.position.y = -0.045;
        nz.add(barrel);

        const tip = helpers.makeCyl(0.004, 0.0055, 0.014, 10, sharedMaterials.darkMatte);
        tip.position.y = -0.096;
        nz.add(tip);

        const chipMat = new THREE.MeshStandardMaterial({
          color: 0x22c55e,
          emissive: new THREE.Color(0x22c55e),
          emissiveIntensity: 0.72,
          roughness: 0.28,
          metalness: 0.18,
        });
        ownedMaterials.push(chipMat);
        const chip = helpers.makeBox(0.018, 0.006, 0.015, chipMat);
        chip.position.y = -0.106;
        nz.add(chip);
        carriedChips.push(chip);

        nozzleGroup.add(nz);
        nozzles.push({ node: nz, row: r - 0.5, col: c - 1.5 });
      }
    }

    return { carriage, headPivot, nozzles, carriedChips, binLed };
  }

  const unloader1 = createSortArm(
    'Unloader_1_PassPriority',
    sharedMaterials.advantestPanelSilver,
    sharedMaterials.ledGreen,
    sharedMaterials.advantestCrimson,
    1.72
  );
  const unloader2 = createSortArm(
    'Unloader_2_MultiBin',
    sharedMaterials.advantestChassisGray,
    sharedMaterials.ledAmber,
    sharedMaterials.advantestBlue,
    1.76
  );
  unloader1.carriage.position.x = 0.62;
  unloader2.carriage.position.x = 1.18;
  group.add(unloader1.carriage);
  group.add(unloader2.carriage);

  function updateSortArm(arm, localT, pickX, target, minX, maxX, highY, elapsed, emo) {
    const pickZ = 0.34;
    const lowY = 1.21;
    const clampedTargetX = THREE.MathUtils.clamp(target.x, minX, maxX);

    let x = pickX;
    let y = highY;
    let z = pickZ;
    let pitchFactor = 1;
    let carrying = false;

    if (localT < 0.18) {
      const k = pingPongSmooth(localT / 0.18);
      x = pickX;
      z = pickZ;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      carrying = localT > 0.09;
    } else if (localT < 0.52) {
      // Sweep out along +Z early so trips to ST4/ST5 cleanly pass in front of align-vision-unit (Z <= 0.54)!
      const kx = smoothstep(0.22, 0.52, localT);
      const kz = smoothstep(0.18, 0.34, localT);
      x = THREE.MathUtils.lerp(pickX, clampedTargetX, kx);
      z = THREE.MathUtils.lerp(pickZ, target.z, kz);
      y = highY + Math.sin(kx * Math.PI) * 0.032;
      pitchFactor = 1 - kx;
      carrying = true;
    } else if (localT < 0.70) {
      const k = pingPongSmooth((localT - 0.52) / 0.18);
      x = clampedTargetX;
      z = target.z;
      y = THREE.MathUtils.lerp(highY, lowY, k);
      pitchFactor = 0;
      carrying = localT < 0.61;
    } else {
      const kx = smoothstep(0.70, 0.94, localT);
      const kz = smoothstep(0.84, 1.0, localT);
      x = THREE.MathUtils.lerp(clampedTargetX, pickX, kx);
      z = THREE.MathUtils.lerp(target.z, pickZ, kz);
      y = highY + Math.sin(kx * Math.PI) * 0.025;
      pitchFactor = kx;
      carrying = false;
    }

    arm.carriage.position.x = THREE.MathUtils.clamp(x, minX, maxX);
    arm.headPivot.position.set(0, y, z);

    const pitchX = THREE.MathUtils.lerp(0.024, 0.034, pitchFactor);
    const pitchZ = THREE.MathUtils.lerp(0.028, 0.048, pitchFactor);
    for (const n of arm.nozzles) {
      n.node.position.set(n.row * pitchX, 0, n.col * pitchZ);
    }
    for (const chip of arm.carriedChips) {
      chip.visible = carrying;
      const cMat = chip.material;
      if (carrying && cMat) {
        cMat.color.setHex(target.color);
        cMat.emissive.setHex(target.color);
        cMat.emissiveIntensity = emo ? 0.25 : 0.80;
      }
    }

    const ledMat = arm.binLed.material;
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
      const sortState = getDynamicUnloadSortState(phase, cycleCount, roles);

      // UL-1: picks from Unload Bed 1 (+0.62), strictly bounded X in [-0.24, +0.68] (ST4..ST6)
      updateSortArm(unloader1, sortState.tA, 0.62, sortState.targetA, -0.24, 0.68, 1.54, elapsed, emo);
      // UL-2: picks from Unload Bed 2 (+1.18), strictly bounded X in [+0.94, +1.68] (ST7..ST8)
      updateSortArm(unloader2, sortState.tB, 1.18, sortState.targetB, 0.94, 1.68, 1.57, elapsed, emo);
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 11. MULTI-BIN FRONT VERTICAL ELEVATOR UNLOADER STOCKERS (ST4, ST5, ST6, ST7, ST8)
// =============================================================================
export function buildUnloaderBinStocker(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-unloader-bin-stocker';

  // 5 Front Multi-BIN Vertical Elevator Stocker Bays across X: -0.44 .. +1.76 (pitch 0.44m)
  //   ST4 (GD1): Pass/Good Unload 1 — Emerald Green LED (#22C55E), 25 JEDEC trays
  //   ST5 (GD2): Pass/Good Unload 2 — Emerald Green LED (#22C55E), 23 JEDEC trays
  //   ST6 (GD3): Pass/Good Unload 3 — Emerald Green LED (#22C55E), 21 JEDEC trays
  //   ST7 (RT):  Retest / Grade-B   — Amber LED (#F59E0B), 20 JEDEC trays
  //   ST8 (NG):  Fail / Reject      — Crimson Red LED (#EF4444), 20 JEDEC trays
  const baySpecs = [
    {
      centerX: -0.22,
      code: 'ST4',
      roleKey: 'pass',
      role: 'GD1',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 25,
      baseElevY: 0.33,
      isEmpty: false,
    },
    {
      centerX: 0.22,
      code: 'ST5',
      roleKey: 'pass',
      role: 'GD2',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 23,
      baseElevY: 0.34,
      isEmpty: false,
    },
    {
      centerX: 0.66,
      code: 'ST6',
      roleKey: 'pass',
      role: 'GD3',
      sublabel: 'PASS GOOD',
      accentHex: '#22C55E',
      ledHex: 0x22c55e,
      trayCount: 21,
      baseElevY: 0.35,
      isEmpty: false,
    },
    {
      centerX: 1.10,
      code: 'ST7',
      roleKey: 'retest',
      role: 'RT',
      sublabel: 'RETEST BIN',
      accentHex: '#F59E0B',
      ledHex: 0xf59e0b,
      trayCount: 20,
      baseElevY: 0.31,
      isEmpty: false,
    },
    {
      centerX: 1.54,
      code: 'ST8',
      roleKey: 'fail',
      role: 'NG',
      sublabel: 'FAIL REJECT',
      accentHex: '#EF4444',
      ledHex: 0xef4444,
      trayCount: 20,
      baseElevY: 0.30,
      isEmpty: false,
    },
  ];

  const bays = baySpecs.map((spec) => {
    const bay = buildStockerBay(sharedMaterials, spec);
    group.add(bay.group);
    return bay;
  });

  // Upper BIN Sort Transfer Shuttle Deck spanning ST4..ST8 (Y = 0.955, Z = 0.74)
  const sortDeck = helpers.makeRoundedBox(2.18, 0.022, 0.34, 0.005, 2, sharedMaterials.brushedAluminum);
  sortDeck.position.set(0.66, 0.955, 0.74);
  group.add(sortDeck);

  // Active receiving JEDEC trays seated above ALL 5 BIN bays (ST4..ST8)
  for (const tx of [-0.22, 0.22, 0.66, 1.10, 1.54]) {
    const topTray = buildJedecTray(sharedMaterials, {
      width: 0.31,
      depth: 0.23,
      height: 0.012,
      cols: 8,
      rows: 4,
      populated: true,
    });
    topTray.group.position.set(tx, 0.976, 0.74);
    group.add(topTray.group);
  }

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

      // Sync active bay LEDs & elevator direction dynamically with `simState.stockerConfig.m6242p`!
      const sortState = getDynamicUnloadSortState(phase, cycleCount, roles);

      for (let i = 0; i < bays.length; i++) {
        const globalIdx = i + 3;
        const b = bays[i];
        const role = roles[globalIdx];
        const label = computeM6242PRoleLabel(roles, globalIdx);
        b.applyRole(role, label);

        const targetedA = sortState.targetA.globalIdx === globalIdx && sortState.droppingA;
        const targetedB = sortState.targetB.globalIdx === globalIdx && sortState.droppingB;
        const isTargeted = targetedA || targetedB;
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
    },
  };
}
