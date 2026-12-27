import * as THREE from 'three';
import { getTier, resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Builds the 4 Rear Thermal & 512P High-Parallel Test Contact Modules of SEMES STH-5800:
 *  5. `soak-chamber`      (X: -1.68..-0.60, Y: 0.90..2.04, Z: -0.88..+0.02)
 *  6. `test-site-chamber` (X: -0.58..+0.58, Y: 0.90..2.04, Z: -0.88..+0.02)
 *  7. `pusher-matchplate` (X: -0.44..+0.44, Y: 1.12..1.92, Z: -0.70..-0.14)
 *  9. `desoak-chamber`    (X: +0.60..+1.68, Y: 0.90..2.04, Z: -0.88..+0.02)
 */

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _cAmbient = new THREE.Color(0xcbd5e1);
const _cGold = new THREE.Color(0xe6c25a);
const _cPulse = new THREE.Color(0x38bdf8);
const _cPassPulse = new THREE.Color(0x22c55e);

/**
 * Helper to create a spinning industrial chamber circulation blower turbine.
 */
function buildBlowerTurbine(sharedMaterials, radius = 0.14) {
  const turbine = new THREE.Group();
  const hub = sharedMaterials.helpers.makeCyl(0.035, 0.035, 0.04, 14, sharedMaterials.anodizedBlue);
  turbine.add(hub);

  const bladeCount = 6;
  for (let i = 0; i < bladeCount; i++) {
    const a = (i / bladeCount) * Math.PI * 2;
    const blade = sharedMaterials.helpers.makeBox(radius - 0.02, 0.012, 0.042, sharedMaterials.machinedStainless);
    blade.position.set(Math.cos(a) * (radius * 0.52), 0, Math.sin(a) * (radius * 0.52));
    blade.rotation.y = -a;
    blade.rotation.x = 0.42;
    turbine.add(blade);
  }
  return turbine;
}

/**
 * 05. `soak-chamber` — Wide-Range (-60°C ~ +160°C) Pre-Heat / Soak Chamber
 * Bounds: X: -1.68..-0.60, Y: 0.90..2.04, Z: -0.88..+0.02
 */
export function buildSoakChamberModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-soak-chamber';

  const cx = -1.14;
  const cz = -0.43;

  // --- Double-Wall Insulated Chamber Shell (real 0.045m wall thickness for Cutaway depth) ---
  // Floor plate
  const floorOuter = helpers.makeBox(1.06, 0.036, 0.88, sharedMaterials.chamberInsulation);
  floorOuter.position.set(cx, 0.92, cz);
  group.add(floorOuter);

  const floorInner = helpers.makeBox(0.98, 0.014, 0.80, sharedMaterials.machinedStainless);
  floorInner.position.set(cx, 0.945, cz);
  group.add(floorInner);

  // Roof cap
  const roofOuter = helpers.makeBox(1.06, 0.04, 0.88, sharedMaterials.semesSilver);
  roofOuter.position.set(cx, 2.02, cz);
  group.add(roofOuter);

  const roofInner = helpers.makeBox(0.98, 0.016, 0.80, sharedMaterials.machinedStainless);
  roofInner.position.set(cx, 1.992, cz);
  group.add(roofInner);

  // Left insulated wall & stainless inner liner
  const leftOuter = helpers.makeBox(0.042, 1.06, 0.88, sharedMaterials.chamberInsulation);
  leftOuter.position.set(-1.655, 1.47, cz);
  group.add(leftOuter);

  const leftInner = helpers.makeBox(0.012, 1.02, 0.80, sharedMaterials.machinedStainless);
  leftInner.position.set(-1.625, 1.47, cz);
  group.add(leftInner);

  // Rear insulated bulkhead & stainless liner
  const rearOuter = helpers.makeBox(1.06, 1.06, 0.042, sharedMaterials.chamberInsulation);
  rearOuter.position.set(cx, 1.47, -0.855);
  group.add(rearOuter);

  const rearInner = helpers.makeBox(0.98, 1.02, 0.014, sharedMaterials.machinedStainless);
  rearInner.position.set(cx, 1.47, -0.825);
  group.add(rearInner);

  // Front thermal viewing window frame (leaves interior clearly visible!)
  const frontTopFrame = helpers.makeBox(1.06, 0.09, 0.036, sharedMaterials.semesWhite);
  frontTopFrame.position.set(cx, 1.96, 0.002);
  group.add(frontTopFrame);

  const frontBotFrame = helpers.makeBox(1.06, 0.08, 0.036, sharedMaterials.semesWhite);
  frontBotFrame.position.set(cx, 0.96, 0.002);
  group.add(frontBotFrame);

  const frontWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.92, 0.012),
    sharedMaterials.chamberWindow
  );
  frontWindow.position.set(cx, 1.46, 0.004);
  group.add(frontWindow);

  // --- Dual Rear Finned Heater & LN2 Cryogenic Heat-Exchanger Coils ---
  const upSoak = resolveUpgradeMaterials(sharedMaterials, disposables);
  const soakBaselineThermalGroup = new THREE.Group();
  const thermalGlowMeshes = [];
  for (let i = 0; i < 6; i++) {
    const coilMat = helpers.createThermalCoilMaterial(85);
    disposables.materials.push(coilMat);
    const coil = helpers.makeCyl(0.016, 0.016, 0.78, 12, coilMat, `soak-thermal-coil-${i}`);
    coil.rotation.z = Math.PI / 2;
    coil.position.set(cx, 1.12 + i * 0.135, -0.77);
    soakBaselineThermalGroup.add(coil);
    thermalGlowMeshes.push(coil);
  }

  const ln2Manifold = helpers.makeCyl(0.022, 0.022, 0.88, 14, sharedMaterials.ln2Insulated);
  ln2Manifold.position.set(-1.55, 1.46, -0.75);
  soakBaselineThermalGroup.add(ln2Manifold);

  const ceilingStripMat = helpers.createThermalCoilMaterial(85);
  disposables.materials.push(ceilingStripMat);
  const ceilingStrip = helpers.makeBox(0.84, 0.018, 0.04, ceilingStripMat, 'soak-thermal-glow-bar');
  ceilingStrip.position.set(cx, 1.97, -0.10);
  group.add(ceilingStrip);
  thermalGlowMeshes.push(ceilingStrip);

  // --- Rear Plenum Perforated Laminar Baffle + Twin Centrifugal Blowers + External Rear Drive Motors ---
  // Real SEMES STH-5800 (KR100790988B1 / KR102065972B1): Blowers sit inside a rear thermal plenum behind
  // a perforated laminar baffle (driving horizontal cross-flow across the 6-tier trays) with drive motors
  // isolated OUTSIDE the -60..+160°C rear insulated wall via thermal-break shafts!
  const soakBaffle = helpers.makeBox(0.86, 0.84, 0.014, sharedMaterials.machinedStainless);
  soakBaffle.position.set(cx, 1.46, -0.71);
  soakBaselineThermalGroup.add(soakBaffle);
  for (let by = 1.12; by <= 1.80; by += 0.135) {
    const louver = helpers.makeBox(0.78, 0.022, 0.024, sharedMaterials.structuralCharcoal);
    louver.position.set(cx, by, -0.70);
    louver.rotation.x = 0.25;
    soakBaselineThermalGroup.add(louver);
  }

  const turbines = [];
  for (const tx of [-1.36, -0.92]) {
    const shroud = helpers.makeCyl(0.155, 0.155, 0.055, 20, sharedMaterials.structuralCharcoal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(tx, 1.48, -0.805);
    soakBaselineThermalGroup.add(shroud);

    const turbine = buildBlowerTurbine(sharedMaterials, 0.138);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.set(tx, 1.48, -0.785);
    soakBaselineThermalGroup.add(turbine);
    turbines.push(turbine);

    // Thermal-break shaft + External Rear Fan Drive Motor mounted OUTSIDE rear insulated wall (Z = -0.94)
    const tbShaft = helpers.makeCyl(0.014, 0.014, 0.16, 12, sharedMaterials.polishedChrome);
    tbShaft.rotation.x = Math.PI / 2;
    tbShaft.position.set(tx, 1.48, -0.88);
    const extMotor = helpers.makeCyl(0.068, 0.068, 0.13, 18, sharedMaterials.darkMatte);
    extMotor.rotation.x = Math.PI / 2;
    extMotor.position.set(tx, 1.48, -0.965);
    const motorCap = helpers.makeCyl(0.056, 0.062, 0.032, 16, sharedMaterials.semesBlue);
    motorCap.rotation.x = Math.PI / 2;
    motorCap.position.set(tx, 1.48, -1.04);
    soakBaselineThermalGroup.add(tbShaft, extMotor, motorCap);
  }
  group.add(soakBaselineThermalGroup);

  // --- `thermal_sensor_atc` 4-Tier Soak Hardware ---
  // `removed`: coarse red/orange thermal gradient warning bars
  const soakRemovedGrad = new THREE.Group();
  soakRemovedGrad.visible = false;
  for (let i = 0; i < 3; i++) {
    const gBar = helpers.makeBox(0.88, 0.024, 0.022, upSoak.removedWarning);
    gBar.position.set(cx, 1.15 + i * 0.30, -0.02);
    soakRemovedGrad.add(gBar);
  }
  group.add(soakRemovedGrad);

  // `available`: IR pyrometer heads with glowing emerald target dots + finned local ATC manifold
  const soakAvailAtc = new THREE.Group();
  soakAvailAtc.visible = false;
  for (const px of [-1.42, -0.86]) {
    const pyro = helpers.makeCyl(0.024, 0.020, 0.065, 14, sharedMaterials.structuralCharcoal);
    pyro.position.set(px, 1.89, -0.14);
    soakAvailAtc.add(pyro);
    const dot = helpers.makeCyl(0.012, 0.012, 0.012, 12, upSoak.availableGlow);
    dot.position.set(px, 1.855, -0.14);
    soakAvailAtc.add(dot);
  }
  const atcManifold = helpers.makeRoundedBox(0.82, 0.085, 0.09, 0.008, 2, upSoak.availableEmerald);
  atcManifold.position.set(cx, 1.91, -0.68);
  soakAvailAtc.add(atcManifold);
  group.add(soakAvailAtc);

  // `future`: Per-DUT Multi-Stage TEC + 2-Phase Micro-Channel Direct ATC + NIR Laser Thermal-Boost Array
  const soakFutureTec = new THREE.Group();
  soakFutureTec.name = 'soak-future-tec-2phase-atc';
  soakFutureTec.visible = false;
  // Stacked copper/violet Peltier (TEC) micro-channel cold-plates along rear & top
  for (let i = 0; i < 4; i++) {
    const tecCopperPlate = helpers.makeRoundedBox(0.76, 0.032, 0.075, 0.006, 2, upSoak.tecCopper);
    tecCopperPlate.position.set(cx, 1.16 + i * 0.19, -0.74);
    soakFutureTec.add(tecCopperPlate);

    const tecVioletStage = helpers.makeBox(0.72, 0.018, 0.082, upSoak.piezoViolet);
    tecVioletStage.position.set(cx, 1.185 + i * 0.19, -0.74);
    soakFutureTec.add(tecVioletStage);
  }
  // Glowing cyan 2-phase micro-coolant manifolds framing both sides of the TEC stack
  for (const mx of [-1.54, -0.74]) {
    const microTube = helpers.makeCyl(0.020, 0.020, 0.86, 14, upSoak.laserCyan);
    microTube.position.set(mx, 1.48, -0.72);
    soakFutureTec.add(microTube);
  }
  // Upper Pre-Chilled Liquid Chiller Distribution Header (Layer A base + Layer B conductive TEC trim; NO NIR on EMC molded chips!)
  const chillerHeader = helpers.makeRoundedBox(0.84, 0.048, 0.24, 0.008, 2, upSoak.availableEmerald);
  chillerHeader.position.set(cx, 1.92, -0.44);
  soakFutureTec.add(chillerHeader);
  group.add(soakFutureTec);

  // --- 6-Slot Multi-Tray Vertical Elevator Rack + US11892500B2 Rotary Corrective-Fastener Joints ---
  for (const [rx, rz] of [[-1.48, -0.22], [-0.80, -0.22], [-1.48, -0.62], [-0.80, -0.62]]) {
    const rod = helpers.makeCyl(0.009, 0.009, 0.96, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 1.45, rz);
    group.add(rod);
  }
  // Wrapping belt/chain vertical drive connectors on left & right rack walls (US11892500B2 / KR102568868B1)
  for (const bx of [-1.52, -0.76]) {
    const belt = helpers.makeBox(0.012, 0.92, 0.028, sharedMaterials.cableBlack);
    belt.position.set(bx, 1.45, -0.42);
    group.add(belt);
  }

  const rackGroup = new THREE.Group();
  rackGroup.name = 'soak-elevator-rack';
  rackGroup.position.set(cx, 1.42, -0.42);

  // US11892500B2 Rotary Corrective-Fastener Joints coupling guide blocks to wrapping belt (prevents eccentric tilt!)
  for (const side of [-1, 1]) {
    const fixedBlock = helpers.makeRoundedBox(0.036, 0.068, 0.056, 0.005, 2, sharedMaterials.anodizedBlue);
    fixedBlock.position.set(side * 0.34, 0.08, 0);
    rackGroup.add(fixedBlock);
    const rotaryPivot = helpers.makeCyl(0.013, 0.013, 0.066, 12, sharedMaterials.brass);
    rotaryPivot.rotation.x = Math.PI / 2;
    rotaryPivot.position.set(side * 0.365, 0.08, 0);
    rackGroup.add(rotaryPivot);
    const compLink = helpers.makeBox(0.026, 0.044, 0.024, sharedMaterials.machinedStainless);
    compLink.position.set(side * 0.382, 0.08, 0);
    rackGroup.add(compLink);
  }

  // High-contrast titanium carrier frame material for Soak buffered 512P Test Trays
  const soakTrayFrameMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    emissive: new THREE.Color(0x1b2638),
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.24,
  });
  disposables.materials.push(soakTrayFrameMat);

  // Slots 0 & 1 left OPEN as bottom pass-through channel (Y=1.08..1.24) so circulating Test Trays NEVER clip static buffered trays!
  // Populate 4 upper buffered slots with authentic TFE 32×16 = 512P (4×2 modular 8×8 blocks) arrays!
  const SOAK_BUFFERED_SLOTS = 4;
  const SOAK_CHIP_ROWS = 16;
  const SOAK_CHIP_COLS = 32;
  const soakChipGeo = new THREE.BoxGeometry(0.0096, 0.007, 0.0102);
  const soakChipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.26, roughness: 0.36 });
  disposables.materials.push(soakChipMat);
  const soakChipsInst = new THREE.InstancedMesh(soakChipGeo, soakChipMat, SOAK_BUFFERED_SLOTS * SOAK_CHIP_ROWS * SOAK_CHIP_COLS);
  soakChipsInst.name = 'soak-rack-tray-chips';
  let scIdx = 0;

  for (let slot = 0; slot < 6; slot++) {
    const sy = -0.34 + slot * 0.135;
    for (const dx of [-0.29, 0.29]) {
      const ledge = helpers.makeBox(0.025, 0.012, 0.36, sharedMaterials.brushedAluminum);
      ledge.position.set(dx, sy, 0);
      rackGroup.add(ledge);
    }

    // Populate slots 2..5 only; bottom pass-through slots 0..1 stay clear for circulating Test Tray at Y=1.165!
    if (slot >= 2) {
      const trayBody = helpers.makeRoundedBox(0.54, 0.024, 0.32, 0.004, 2, soakTrayFrameMat);
      trayBody.position.set(0, sy + 0.016, 0);
      rackGroup.add(trayBody);

      const idStripe = helpers.makeBox(0.40, 0.010, 0.008, sharedMaterials.semesBlue);
      idStripe.position.set(0, sy + 0.016, 0.162);
      rackGroup.add(idStripe);

      const trayPad = helpers.makeBox(0.47, 0.010, 0.25, sharedMaterials.carrierInsert);
      trayPad.position.set(0, sy + 0.025, 0);
      rackGroup.add(trayPad);

      // TFE 4×2 structural cross-ribs
      const sSpine = helpers.makeBox(0.47, 0.014, 0.009, soakTrayFrameMat);
      sSpine.position.set(0, sy + 0.026, 0);
      rackGroup.add(sSpine);
      for (const rx of [-0.118, 0, 0.118]) {
        const sRib = helpers.makeBox(0.008, 0.014, 0.25, soakTrayFrameMat);
        sRib.position.set(rx, sy + 0.026, 0);
        rackGroup.add(sRib);
      }

      for (let r = 0; r < SOAK_CHIP_ROWS; r++) {
        const br = r < 8 ? 0 : 1;
        const ir = r % 8;
        const bz = (br === 0 ? -0.063 : 0.063) + ((ir + 0.5) / 8 - 0.5) * 0.106;
        for (let c = 0; c < SOAK_CHIP_COLS; c++) {
          const bc = Math.floor(c / 8);
          const ic = c % 8;
          const bx = (-0.176 + bc * 0.1175) + ((ic + 0.5) / 8 - 0.5) * 0.100;
          _dummy.position.set(bx, sy + 0.034, bz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          soakChipsInst.setMatrixAt(scIdx, _dummy.matrix);
          soakChipsInst.setColorAt(scIdx, _cAmbient);
          scIdx++;
        }
      }
    }
  }
  soakChipsInst.instanceMatrix.needsUpdate = true;
  if (soakChipsInst.instanceColor) soakChipsInst.instanceColor.needsUpdate = true;
  rackGroup.add(soakChipsInst);
  group.add(rackGroup);

  // --- Animated Thermal Airflow Stream (InstancedMesh ribbons circulating inside Soak Chamber) ---
  const FLOW_COUNT = 32;
  const flowGeo = new THREE.BoxGeometry(0.09, 0.009, 0.022);
  const flowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(flowMat);
  const flowInst = new THREE.InstancedMesh(flowGeo, flowMat, FLOW_COUNT);
  flowInst.name = 'soak-airflow-stream';
  group.add(flowInst);

  let animTime = 0;
  const _soakChipCol = new THREE.Color();

  function update(dt, simState) {
    const temp = simState?.temperature ?? 85;
    const phase = simState?.cyclePhase ?? 0;
    const playing = simState?.playing ?? true;
    const emo = Boolean(simState?.emoStop);
    const speed = simState?.speed ?? 1.0;
    const thermalTier = getTier(simState, 'thermal_sensor_atc');

    // Toggle 4-tier `thermal_sensor_atc` hardware inside Soak Chamber
    const isFutureTec = thermalTier === 'future';
    soakBaselineThermalGroup.visible = !isFutureTec;
    soakRemovedGrad.visible = thermalTier === 'removed';
    soakAvailAtc.visible = thermalTier === 'available';
    soakFutureTec.visible = isFutureTec;
    flowInst.visible = !isFutureTec;

    helpers.getThermalColor(temp, _tmpColor);
    const intensity = helpers.getThermalIntensity(temp);

    // Always keep thermal coil colors & glow reactive to temperature slider even when paused!
    for (const mesh of thermalGlowMeshes) {
      if (mesh.material?.emissive) {
        mesh.material.color.copy(_tmpColor);
        mesh.material.emissive.copy(_tmpColor);
        mesh.material.emissiveIntensity = 0.25 + intensity * 1.15;
      }
    }

    // Advance fan & airflow animation only when actively playing and not EMO stopped
    const isRunning = playing && !emo;
    const flowRate = isRunning ? speed * (1.0 + intensity * 1.1) : 0.0;
    animTime += dt * flowRate;

    if (isRunning) {
      for (let i = 0; i < turbines.length; i++) {
        turbines[i].rotation.y += dt * speed * (7.5 + intensity * 6.5) * (i === 0 ? 1 : -1);
      }
    }

    // Vertical indexing oscillation of 6-slot rack + thermal color progression on the 4 upper buffered trays
    rackGroup.position.y = 1.42 + Math.sin(phase * Math.PI * 2) * 0.045;
    for (let s = 0; s < SOAK_BUFFERED_SLOTS; s++) {
      const blend = 0.25 + (s / Math.max(1, SOAK_BUFFERED_SLOTS - 1)) * 0.65;
      _soakChipCol.setHex(0x475569).lerp(_tmpColor, blend);
      const base = s * SOAK_CHIP_ROWS * SOAK_CHIP_COLS;
      for (let k = 0; k < SOAK_CHIP_ROWS * SOAK_CHIP_COLS; k++) {
        soakChipsInst.setColorAt(base + k, _soakChipCol);
      }
    }
    if (soakChipsInst.instanceColor) soakChipsInst.instanceColor.needsUpdate = true;

    // Update circulating thermal airflow stream particles (horizontal cross-flow from rear plenum baffle -Z -> +Z across tray tiers!)
    for (let i = 0; i < FLOW_COUNT; i++) {
      const u = (animTime * 0.45 + i / FLOW_COUNT) % 1.0;
      const lane = i % 4;
      const tierBand = Math.floor(i / 4) % 5;
      const fx = cx + (lane - 1.5) * 0.20 + Math.sin(u * Math.PI * 2 + i) * 0.02;
      const fy = 1.12 + tierBand * 0.16 + Math.sin(u * Math.PI) * 0.025;
      const fz = -0.69 + u * 0.62;

      _dummy.position.set(fx, fy, fz);
      _dummy.rotation.set(0, 0, 0);
      const pulseScale = 0.65 + 0.45 * Math.sin(u * Math.PI);
      _dummy.scale.set(pulseScale, 1, 1.35);
      _dummy.updateMatrix();
      flowInst.setMatrixAt(i, _dummy.matrix);
      flowInst.setColorAt(i, _tmpColor);
    }
    flowInst.instanceMatrix.needsUpdate = true;
    if (flowInst.instanceColor) flowInst.instanceColor.needsUpdate = true;
  }

  return { group, update };
}

/**
 * 06. `test-site-chamber` — Central Insulated 512P VERTICAL Test Contact Chamber
 * Bounds: X: -0.58..+0.58, Y: 0.90..2.04, Z: -0.88..+0.02
 *
 * True 90° Vertical Head Docking architecture:
 *  - Rear vertical 512P Hi-Fix / Socket Board stands 90° upright in the XY plane at Z = -0.84,
 *    facing forward (+Z) into the chamber and backed by the rear docking cutout where the upright
 *    Teradyne Magnum / Advantest ATE test head docks directly onto its backside.
 *  - 90° Vertical Tilt/Flipper Carrier lifts & rotates the incoming 512P test tray upright at Z = -0.73.
 */
export function buildTestSiteChamberModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-test-site-chamber';

  const cz = -0.43;

  // --- Thermal Seal Shroud & Insulated Structural Framing ---
  const deck = helpers.makeBox(1.14, 0.036, 0.88, sharedMaterials.chamberInsulation);
  deck.position.set(0, 0.918, cz);
  group.add(deck);

  const deckLiner = helpers.makeBox(1.06, 0.012, 0.80, sharedMaterials.machinedStainless);
  deckLiner.position.set(0, 0.942, cz);
  group.add(deckLiner);

  // Top chamber ceiling & thermal manifold cap
  const ceiling = helpers.makeBox(1.14, 0.042, 0.88, sharedMaterials.semesWhite);
  ceiling.position.set(0, 2.019, cz);
  group.add(ceiling);

  const ceilingLiner = helpers.makeBox(1.06, 0.016, 0.80, sharedMaterials.machinedStainless);
  ceilingLiner.position.set(0, 1.99, cz);
  group.add(ceilingLiner);

  // Rear insulated vertical docking frame (leaving central 0.84 x 0.64m aperture open for Vertical Hi-Fix & Docking)
  const rearTop = helpers.makeBox(1.14, 0.24, 0.04, sharedMaterials.chamberInsulation);
  rearTop.position.set(0, 1.88, -0.855);
  group.add(rearTop);

  const rearBot = helpers.makeBox(1.14, 0.14, 0.04, sharedMaterials.chamberInsulation);
  rearBot.position.set(0, 0.99, -0.855);
  group.add(rearBot);

  for (const sx of [-0.50, 0.50]) {
    const rearSide = helpers.makeBox(0.14, 0.72, 0.04, sharedMaterials.chamberInsulation);
    rearSide.position.set(sx, 1.40, -0.855);
    group.add(rearSide);
  }

  // Front thermal shroud framing + clear inspection glass
  const frontTopBar = helpers.makeBox(1.14, 0.085, 0.036, sharedMaterials.semesBlue);
  frontTopBar.position.set(0, 1.96, 0.002);
  group.add(frontTopBar);

  const frontBotBar = helpers.makeBox(1.14, 0.075, 0.036, sharedMaterials.semesWhite);
  frontBotBar.position.set(0, 0.955, 0.002);
  group.add(frontBotBar);

  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.04, 0.92, 0.012),
    sharedMaterials.chamberWindow
  );
  frontGlass.position.set(0, 1.46, 0.004);
  group.add(frontGlass);

  // 4 Hardened-Chrome Structural Corner Guide Pillars
  for (const [px, pz] of [[-0.48, -0.78], [0.48, -0.78], [-0.48, -0.08], [0.48, -0.08]]) {
    const pillar = helpers.makeCyl(0.016, 0.016, 1.04, 14, sharedMaterials.polishedChrome);
    pillar.position.set(px, 1.46, pz);
    group.add(pillar);
  }

  // --- Pneumatic Left & Right Thermal Airlock Shutter Doors ---
  const leftShutter = helpers.makeBox(0.024, 0.26, 0.42, sharedMaterials.machinedStainless, 'test-site-airlock-left');
  leftShutter.position.set(-0.565, 1.07, -0.42);
  group.add(leftShutter);

  const rightShutter = helpers.makeBox(0.024, 0.26, 0.42, sharedMaterials.machinedStainless, 'test-site-airlock-right');
  rightShutter.position.set(0.565, 1.07, -0.42);
  group.add(rightShutter);

  // --- REAR VERTICAL 512P Hi-Fix / Socket Load Board (90° Upright in XY Plane at Z = -0.84) ---
  const loadBoardTex = helpers.createLoadBoardTexture('SEMES STH-5800  512P VERTICAL HI-FIX');
  disposables.textures.push(loadBoardTex);
  const loadBoardMat = new THREE.MeshStandardMaterial({
    map: loadBoardTex,
    roughness: 0.32,
    metalness: 0.26,
  });
  disposables.materials.push(loadBoardMat);

  // Machined stainless vertical Hi-Fix docking bulkhead flange
  const hiFixFlange = helpers.makeRoundedBox(
    0.84, 0.64, 0.032, 0.01, 2, sharedMaterials.machinedStainless, 'vertical-hifix-flange'
  );
  hiFixFlange.position.set(0, 1.38, -0.855);
  group.add(hiFixFlange);

  // Vertical 512P PCB Load Board mounted on the front (+Z) face of the flange
  const loadBoard = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.022), loadBoardMat);
  loadBoard.name = 'test-site-512p-vertical-load-board';
  loadBoard.position.set(0, 1.38, -0.832);
  loadBoard.receiveShadow = true;
  group.add(loadBoard);

  // 4 Horizontal Tapered Gold Alignment Guide Pins projecting forward (+Z) from Load Board corners
  for (const [gx, gy] of [[-0.25, 1.24], [0.25, 1.24], [-0.25, 1.52], [0.25, 1.52]]) {
    const pin = helpers.makeCyl(0.004, 0.011, 0.068, 12, sharedMaterials.gold);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(gx, gy, -0.79);
    group.add(pin);
  }

  // True 512-site (32 x 16 = 512) VERTICAL InstancedMesh Gold Ni/Au Conductive Particle Column Matrix (1 draw call, facing +Z!)
  const SOCK_COLS = 32;
  const SOCK_ROWS = 16;
  const SOCK_COUNT = SOCK_COLS * SOCK_ROWS;
  const sockGeo = new THREE.BoxGeometry(0.011, 0.012, 0.014);
  const sockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.74,
    roughness: 0.25,
  });
  disposables.materials.push(sockMat);
  const socketsInst = new THREE.InstancedMesh(sockGeo, sockMat, SOCK_COUNT);
  socketsInst.name = 'test-site-512p-vertical-sockets';

  let sIdx = 0;
  for (let r = 0; r < SOCK_ROWS; r++) {
    for (let c = 0; c < SOCK_COLS; c++) {
      const sx = ((c + 0.5) / SOCK_COLS - 0.5) * 0.45;
      const sy = 1.38 + ((r + 0.5) / SOCK_ROWS - 0.5) * 0.26;
      _dummy.position.set(sx, sy, -0.816);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      socketsInst.setMatrixAt(sIdx, _dummy.matrix);
      socketsInst.setColorAt(sIdx, _cGold);
      sIdx++;
    }
  }
  socketsInst.instanceMatrix.needsUpdate = true;
  if (socketsInst.instanceColor) socketsInst.instanceColor.needsUpdate = true;
  group.add(socketsInst);

  // --- Authentic ISC `iSC` Conductive Silicone Rubber Socket Layers (`KR101366171B1`, `CN104884964A`) ---
  const iscSocketGroup = new THREE.Group();
  iscSocketGroup.name = 'test-site-isc-silicone-socket';

  // 1. Low-profile vertical Translucent Smoky Silicone Elastomer Sheet embedding the 512P Ni/Au columns
  const smokySiliconeMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b2f26,
    roughness: 0.42,
    metalness: 0.04,
    transparent: true,
    opacity: 0.50,
    depthWrite: false,
  });
  disposables.materials.push(smokySiliconeMat);
  const siliconeSheet = new THREE.Mesh(new THREE.BoxGeometry(0.476, 0.286, 0.011), smokySiliconeMat);
  siliconeSheet.name = 'isc-silicone-elastomer-sheet';
  siliconeSheet.position.set(0, 1.38, -0.8155);
  iscSocketGroup.add(siliconeSheet);

  // 2. Amber Polyimide (PI) Reinforcement Film Border locking pitch & preventing lateral elastomer bulge
  const polyimideMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: new THREE.Color(0x78350f),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.14,
  });
  disposables.materials.push(polyimideMat);
  for (const sy of [-0.151, 0.151]) {
    const piH = helpers.makeBox(0.520, 0.026, 0.008, polyimideMat);
    piH.position.set(0, 1.38 + sy, -0.811);
    iscSocketGroup.add(piH);
  }
  for (const sx of [-0.247, 0.247]) {
    const piV = helpers.makeBox(0.026, 0.278, 0.008, polyimideMat);
    piV.position.set(sx, 1.38, -0.811);
    iscSocketGroup.add(piV);
  }

  // 3. Chamfered CNC Metallic Socket Guide Perimeter Frame + Over-Compression Hard-Stop Bushings
  for (const sy of [-0.175, 0.175]) {
    const gH = helpers.makeRoundedBox(0.576, 0.032, 0.020, 0.004, 2, sharedMaterials.machinedStainless);
    gH.position.set(0, 1.38 + sy, -0.806);
    iscSocketGroup.add(gH);
  }
  for (const sx of [-0.272, 0.272]) {
    const gV = helpers.makeRoundedBox(0.032, 0.320, 0.020, 0.004, 2, sharedMaterials.machinedStainless);
    gV.position.set(sx, 1.38, -0.806);
    iscSocketGroup.add(gV);
  }
  for (const [bx, by] of [[-0.25, 1.24], [0.25, 1.24], [-0.25, 1.52], [0.25, 1.52]]) {
    const bush = helpers.makeCyl(0.015, 0.016, 0.018, 12, sharedMaterials.polishedChrome);
    bush.rotation.x = Math.PI / 2;
    bush.position.set(bx, by, -0.804);
    iscSocketGroup.add(bush);
  }
  group.add(iscSocketGroup);

  // --- 90° Vertical Tilt / Flipper Carrier Cradle (rotates incoming tray upright for Vertical Contact) ---
  for (const tx of [-0.34, 0.34]) {
    const trunnion = helpers.makeRoundedBox(0.042, 0.16, 0.08, 0.008, 2, sharedMaterials.structuralCharcoal);
    trunnion.position.set(tx, 1.03, -0.71);
    group.add(trunnion);

    const servoCap = helpers.makeCyl(0.028, 0.028, 0.05, 14, sharedMaterials.anodizedBlue);
    servoCap.rotation.z = Math.PI / 2;
    servoCap.position.set(tx + (tx < 0 ? -0.035 : 0.035), 1.09, -0.71);
    group.add(servoCap);
  }

  const flipperArm = new THREE.Group();
  flipperArm.name = 'test-site-90deg-flipper-carrier';
  flipperArm.position.set(0, 1.09, -0.71);

  const pivotShaft = helpers.makeCyl(0.012, 0.012, 0.68, 12, sharedMaterials.polishedChrome);
  pivotShaft.rotation.z = Math.PI / 2;
  flipperArm.add(pivotShaft);

  // Hinged U-bracket holding the test tray as it pivots 90° upright parallel to the vertical socket wall
  for (const fx of [-0.28, 0.28]) {
    const rail = helpers.makeBox(0.022, 0.018, 0.34, sharedMaterials.anodizedBlue);
    rail.position.set(fx, 0, 0.17);
    flipperArm.add(rail);
  }
  const crossTie = helpers.makeBox(0.58, 0.018, 0.024, sharedMaterials.brushedAluminum);
  crossTie.position.set(0, 0, 0.33);
  flipperArm.add(crossTie);

  // Small upright tray backing indicator plate on the flipper
  const backupPlate = helpers.makeBox(0.50, 0.008, 0.28, sharedMaterials.carrierInsert);
  backupPlate.position.set(0, -0.012, 0.17);
  flipperArm.add(backupPlate);

  group.add(flipperArm);

  // Chamber Thermal & Vertical Contact Active LED Strip
  const upTest = resolveUpgradeMaterials(sharedMaterials, disposables);
  const statusMat = helpers.createThermalCoilMaterial(85);
  disposables.materials.push(statusMat);
  const statusStrip = helpers.makeBox(0.96, 0.018, 0.024, statusMat, 'test-site-status-strip');
  statusStrip.position.set(0, 1.915, -0.01);
  group.add(statusStrip);

  // --- Test-Site 4-Tier Upgrade Hardware (`pusher_press_loadcell`, `thermal_sensor_atc`, `dewpoint_n2_purge`) ---
  // 1. `pusher_press_loadcell === 'future'`: Animated 0.3s Vertical UV Cyan-Violet Laser Socket Self-Cleaning Sweep Bar!
  const uvCleanGroup = new THREE.Group();
  uvCleanGroup.name = 'test-site-future-uv-laser-cleaner';
  uvCleanGroup.visible = false;
  const uvHeadBar = helpers.makeRoundedBox(0.036, 0.56, 0.028, 0.006, 2, upTest.piezoViolet);
  uvHeadBar.position.set(0, 1.38, -0.785);
  uvCleanGroup.add(uvHeadBar);
  const uvBeamPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.54), upTest.laserViolet);
  uvBeamPlane.position.set(0, 1.38, -0.805);
  uvCleanGroup.add(uvBeamPlane);
  const uvCoreLine = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 0.54), upTest.laserCyan);
  uvCoreLine.position.set(0, 1.38, -0.803);
  uvCleanGroup.add(uvCoreLine);
  group.add(uvCleanGroup);

  // 2. `thermal_sensor_atc === 'future'`: Direct Vertical Multi-Stage TEC + 2-Phase Micro-Channel Coolant Frame
  const siteFutureTec = new THREE.Group();
  siteFutureTec.visible = false;
  for (const ty of [1.06, 1.70]) {
    const tecBar = helpers.makeRoundedBox(0.84, 0.044, 0.055, 0.008, 2, upTest.tecCopper);
    tecBar.position.set(0, ty, -0.82);
    siteFutureTec.add(tecBar);
    const coolLine = helpers.makeBox(0.86, 0.016, 0.062, upTest.laserCyan);
    coolLine.position.set(0, ty + (ty > 1.4 ? -0.028 : 0.028), -0.82);
    siteFutureTec.add(coolLine);
  }
  const siteNirBar = helpers.makeRoundedBox(0.66, 0.036, 0.08, 0.006, 2, upTest.piezoViolet);
  siteNirBar.position.set(0, 1.92, -0.58);
  siteFutureTec.add(siteNirBar);
  group.add(siteFutureTec);

  // 3. `dewpoint_n2_purge` portals on Test Site (`removed` cryo frost warning | `available` emerald PID nozzles | `future` TDLAS laser veil)
  const frostWarnMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(frostWarnMat);
  const frostWarnPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.58), frostWarnMat);
  frostWarnPlane.position.set(0, 1.38, -0.78);
  frostWarnPlane.visible = false;
  group.add(frostWarnPlane);

  const siteN2AvailGroup = new THREE.Group();
  siteN2AvailGroup.visible = false;
  for (const sx of [-0.54, 0.54]) {
    const n2Post = helpers.makeBox(0.020, 0.32, 0.44, upTest.availableGlow);
    n2Post.position.set(sx, 1.24, -0.42);
    siteN2AvailGroup.add(n2Post);
  }
  group.add(siteN2AvailGroup);

  const siteTdlasFuture = new THREE.Group();
  siteTdlasFuture.visible = false;
  for (const sx of [-0.545, 0.545]) {
    const tdPost = helpers.makeCyl(0.016, 0.016, 0.86, 12, upTest.piezoViolet);
    tdPost.position.set(sx, 1.46, -0.18);
    siteTdlasFuture.add(tdPost);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.78), upTest.laserViolet);
    veil.rotation.y = Math.PI / 2;
    veil.position.set(sx, 1.46, -0.42);
    siteTdlasFuture.add(veil);
  }
  group.add(siteTdlasFuture);

  let pulseTime = 0;
  let wasTesting = false;

  function update(dt, simState) {
    const temp = simState?.temperature ?? 85;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;
    const playing = simState?.playing ?? true;

    const pusherTier = getTier(simState, 'pusher_press_loadcell');
    const thermalTier = getTier(simState, 'thermal_sensor_atc');
    const dewTier = getTier(simState, 'dewpoint_n2_purge');

    if (playing && !emo) {
      pulseTime += dt * (simState?.speed ?? 1.0);
    }

    // Update Test-Site upgrade hardware
    const showUvSweep = pusherTier === 'future' && !emo;
    uvCleanGroup.visible = showUvSweep;
    if (showUvSweep) {
      // Rapid 0.3s-style laser socket self-cleaning sweep across the 90° vertical 512P socket wall!
      const sweepX = Math.sin(pulseTime * 9.5) * 0.34;
      uvCleanGroup.position.x = sweepX;
    }

    siteFutureTec.visible = thermalTier === 'future';
    frostWarnPlane.visible = dewTier === 'removed' && temp < 0;
    if (frostWarnPlane.visible && frostWarnPlane.material) {
      frostWarnPlane.material.opacity = 0.24 + 0.16 * Math.sin(pulseTime * 7.0);
    }
    siteN2AvailGroup.visible = dewTier === 'available';
    siteTdlasFuture.visible = dewTier === 'future';

    // Airlock shutters lift open smoothly during transfer stages (3 entry, 6 exit)
    const leftOpen = stage === 3 ? 0.16 : 0.0;
    const rightOpen = stage === 6 ? 0.16 : 0.0;
    leftShutter.position.y = THREE.MathUtils.lerp(leftShutter.position.y, 1.07 + leftOpen, Math.min(1, dt * 8));
    rightShutter.position.y = THREE.MathUtils.lerp(rightShutter.position.y, 1.07 + rightOpen, Math.min(1, dt * 8));

    // Synchronize 90° Vertical Flipper Carrier directly with the circulating 512P Test Tray tilt phase!
    // Matches `carrierVision.js` 12-waypoint loop (TRAY_COUNT = 7, test site centered at scaled = 4.0)
    const phase = simState?.cyclePhase ?? 0;
    let maxTilt = 0;
    for (let t = 0; t < 7; t++) {
      const u = (phase + t / 7) % 1.0;
      const dist = Math.abs(u * 12.0 - 4.0);
      if (dist < 0.72) {
        const k = 1.0 - Math.min(1.0, Math.max(0.0, (dist - 0.22) / 0.50));
        const tf = k * k * (3 - 2 * k);
        if (tf > maxTilt) maxTilt = tf;
      }
    }
    const targetFlipAngle = !emo ? -Math.PI * 0.5 * maxTilt : 0.0;
    flipperArm.rotation.x = THREE.MathUtils.lerp(flipperArm.rotation.x, targetFlipAngle, Math.min(1, dt * 16));

    // Update chamber thermal accent strip
    helpers.getThermalColor(temp, _tmpColor);
    if (statusStrip.material?.emissive) {
      if (emo) {
        statusStrip.material.emissive.setHex(0xef4444);
        statusStrip.material.emissiveIntensity = 1.4;
      } else if (stage === 5 && docked) {
        statusStrip.material.emissive.setHex(0x22c55e);
        statusStrip.material.emissiveIntensity = 1.5;
      } else {
        statusStrip.material.color.copy(_tmpColor);
        statusStrip.material.emissive.copy(_tmpColor);
        statusStrip.material.emissiveIntensity = 0.45 + 0.65 * helpers.getThermalIntensity(temp);
      }
    }

    // Animate 512P electrical signal wave across the VERTICAL socket matrix during Stage 5
    const isTesting = !emo && docked && stage === 5;
    if (isTesting || wasTesting) {
      let idx = 0;
      for (let r = 0; r < SOCK_ROWS; r++) {
        for (let c = 0; c < SOCK_COLS; c++) {
          if (isTesting) {
            const wave = Math.sin(c * 0.45 + r * 0.35 - pulseTime * 14.0);
            if (wave > 0.35) {
              _tmpColor.copy(_cPulse);
            } else if (wave < -0.35) {
              _tmpColor.copy(_cPassPulse);
            } else {
              _tmpColor.copy(_cGold);
            }
          } else {
            _tmpColor.copy(_cGold);
          }
          socketsInst.setColorAt(idx, _tmpColor);
          idx++;
        }
      }
      if (socketsInst.instanceColor) socketsInst.instanceColor.needsUpdate = true;
      wasTesting = isTesting;
    }
  }

  return { group, update };
}

/**
 * 07. `pusher-matchplate` — Horizontal Front-to-Back (+Z -> -Z) Servo-Press Pusher & Vertical Match Plate (COK)
 * Bounds: X: -0.44..+0.44, Y: 1.08..1.74, Z: -0.78..-0.10
 *
 * Presses horizontally from front (+Z) toward the rear vertical 512P socket wall (-Z) to clamp the
 * upright 512P test tray with uniform coplanarity during Stages 4 & 5.
 */
export function buildPusherMatchPlateModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-pusher-matchplate';

  const cy = 1.38;

  // --- Stationary Front Reaction Bulkhead & Twin Horizontal Servo-Press Actuators (Z = -0.14) ---
  const pressFrame = helpers.makeRoundedBox(
    0.84, 0.56, 0.055, 0.012, 2, sharedMaterials.structuralCharcoal, 'pusher-reaction-frame'
  );
  pressFrame.position.set(0, cy, -0.15);
  group.add(pressFrame);

  // Twin Horizontal Anodized-Blue High-Force Servo Press Actuators (`pusher_press_loadcell`: baseline / available / future)
  const upPush = resolveUpgradeMaterials(sharedMaterials, disposables);
  const servoActGroup = new THREE.Group();
  for (const ax of [-0.22, 0.22]) {
    const servoHousing = helpers.makeCyl(0.064, 0.068, 0.14, 18, sharedMaterials.anodizedBlue);
    servoHousing.rotation.x = Math.PI / 2;
    servoHousing.position.set(ax, cy, -0.14);
    servoActGroup.add(servoHousing);

    const endCap = helpers.makeCyl(0.048, 0.058, 0.036, 16, sharedMaterials.semesBlue);
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(ax, cy, -0.065);
    servoActGroup.add(endCap);

    const ram = helpers.makeCyl(0.022, 0.022, 0.44, 14, sharedMaterials.polishedChrome);
    ram.rotation.x = Math.PI / 2;
    ram.position.set(ax, cy, -0.38);
    servoActGroup.add(ram);
  }
  group.add(servoActGroup);

  // `pusher_press_loadcell === 'removed'`: Plain single grey horizontal pneumatic press cylinder
  const pneuRemovedGroup = new THREE.Group();
  pneuRemovedGroup.visible = false;
  const plainCyl = helpers.makeCyl(0.095, 0.095, 0.18, 16, upPush.removedSteel);
  plainCyl.rotation.x = Math.PI / 2;
  plainCyl.position.set(0, cy, -0.14);
  pneuRemovedGroup.add(plainCyl);
  const plainRam = helpers.makeCyl(0.034, 0.034, 0.42, 12, upPush.removedSteel);
  plainRam.rotation.x = Math.PI / 2;
  plainRam.position.set(0, cy, -0.38);
  pneuRemovedGroup.add(plainRam);
  group.add(pneuRemovedGroup);

  // 4 Horizontal Hardened-Chrome Guide Shafts spanning Z: -0.78 .. -0.15
  for (const [sx, sy] of [[-0.36, 1.15], [0.36, 1.15], [-0.36, 1.61], [0.36, 1.61]]) {
    const shaft = helpers.makeCyl(0.013, 0.013, 0.64, 12, sharedMaterials.polishedChrome);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(sx, sy, -0.47);
    group.add(shaft);
  }

  // --- Moving Vertical Press Platen + Vertical Match Plate / Change Kit (COK) ---
  const pressHead = new THREE.Group();
  pressHead.name = 'pusher-horizontal-press-assembly';
  pressHead.position.set(0, cy, -0.34);

  // Rigid vertical machined aluminum pressure platen
  const platen = helpers.makeRoundedBox(0.78, 0.50, 0.052, 0.01, 2, sharedMaterials.brushedAluminum);
  pressHead.add(platen);

  // 4 Horizontal linear guide bushings riding the chrome guide shafts
  for (const [bx, by] of [[-0.36, -0.23], [0.36, -0.23], [-0.36, 0.23], [0.36, 0.23]]) {
    const bush = helpers.makeCyl(0.025, 0.025, 0.082, 14, sharedMaterials.anodizedBlue);
    bush.rotation.x = Math.PI / 2;
    bush.position.set(bx, by, 0.015);
    pressHead.add(bush);
  }

  // Vertical Quick-Change Match Plate / Change Kit (COK) mounted on the rear (-Z) face of the platen
  const matchPlate = helpers.makeRoundedBox(0.60, 0.36, 0.034, 0.008, 2, sharedMaterials.semesBlue, 'vertical-match-plate-cok');
  matchPlate.position.set(0, 0, -0.044);
  pressHead.add(matchPlate);

  // Brass COK quick-lock clamps on left & right vertical edges
  for (const lx of [-0.32, 0.32]) {
    const latch = helpers.makeBox(0.032, 0.08, 0.032, sharedMaterials.brass);
    latch.position.set(lx, 0, -0.044);
    pressHead.add(latch);
  }

  // Contact Force LED Strip along top edge of vertical platen (clearly visible from front & top)
  const forceLedMat = helpers.createLedMaterial(0x38bdf8, 0.7);
  disposables.materials.push(forceLedMat);
  const forceLed = helpers.makeBox(0.48, 0.02, 0.022, forceLedMat, 'pusher-force-led');
  forceLed.position.set(0, 0.262, 0.0);
  pressHead.add(forceLed);

  // True 512P (32×16 = 512) InstancedMesh Horizontal Floating Pusher Pedestals (1 draw call, 1:1 with 512P sockets!)
  const P_COLS = 32;
  const P_ROWS = 16;
  const pGeo = new THREE.BoxGeometry(0.010, 0.011, 0.030);
  const pusherPins = new THREE.InstancedMesh(pGeo, sharedMaterials.machinedStainless, P_COLS * P_ROWS);
  pusherPins.name = 'pusher-horizontal-pedestals';
  let pIdx = 0;
  for (let r = 0; r < P_ROWS; r++) {
    for (let c = 0; c < P_COLS; c++) {
      const px = ((c + 0.5) / P_COLS - 0.5) * 0.45;
      const py = ((r + 0.5) / P_ROWS - 0.5) * 0.26;
      _dummy.position.set(px, py, -0.075);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      pusherPins.setMatrixAt(pIdx, _dummy.matrix);
      pIdx++;
    }
  }
  pusherPins.instanceMatrix.needsUpdate = true;
  pressHead.add(pusherPins);

  // `pusher_press_loadcell === 'available'`: 4-Corner Glowing Emerald 10kHz Piezo Load-Cell Blocks + Balance Frame
  const loadCellAvailGroup = new THREE.Group();
  loadCellAvailGroup.visible = false;
  for (const [lx, ly] of [[-0.31, -0.19], [0.31, -0.19], [-0.31, 0.19], [0.31, 0.19]]) {
    const lc = helpers.makeRoundedBox(0.075, 0.075, 0.065, 0.008, 2, upPush.availableEmerald);
    lc.position.set(lx, ly, 0.02);
    loadCellAvailGroup.add(lc);
    const lcLed = helpers.makeBox(0.042, 0.016, 0.014, upPush.availableGlow);
    lcLed.position.set(lx, ly, 0.058);
    loadCellAvailGroup.add(lcLed);
  }
  const balTop = helpers.makeBox(0.68, 0.016, 0.016, upPush.availableGlow);
  balTop.position.set(0, 0.22, 0.042);
  loadCellAvailGroup.add(balTop);
  const balBot = helpers.makeBox(0.68, 0.016, 0.016, upPush.availableGlow);
  balBot.position.set(0, -0.22, 0.042);
  loadCellAvailGroup.add(balBot);
  pressHead.add(loadCellAvailGroup);

  // `pusher_press_loadcell === 'future'`: 90° Vertical Multi-Zone Piezo Active Leveling Matrix (4×4 Violet-Gold Grid) + FBG Fiber Harnesses!
  const piezoMatrixFuture = new THREE.Group();
  piezoMatrixFuture.visible = false;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const px = (c - 1.5) * 0.145;
      const py = (r - 1.5) * 0.095;
      const pCell = helpers.makeRoundedBox(0.115, 0.072, 0.042, 0.006, 2, upPush.piezoViolet);
      pCell.position.set(px, py, 0.036);
      piezoMatrixFuture.add(pCell);
      const pGoldCap = helpers.makeBox(0.065, 0.032, 0.012, sharedMaterials.gold);
      pGoldCap.position.set(px, py, 0.060);
      piezoMatrixFuture.add(pGoldCap);
    }
  }
  // Glowing cyan FBG optical fiber-optic harnesses routing from vertical piezo matrix
  for (const fx of [-0.28, 0.28]) {
    const fbg = helpers.makePipe(
      [[fx, 0.16, 0.055], [fx * 1.05, 0.28, 0.11], [fx * 0.9, 0.24, 0.20]],
      0.008,
      upPush.laserCyan,
      12
    );
    piezoMatrixFuture.add(fbg);
  }
  pressHead.add(piezoMatrixFuture);

  group.add(pressHead);

  // Horizontal stroke (+Z -> -Z): retracted Z = -0.34, full 512P contact Z = -0.62 (-0.28m rearward press)
  const Z_RETRACT = -0.34;
  const Z_CONTACT = -0.62;
  let pushTime = 0;

  function update(dt, simState) {
    pushTime += dt;
    const stage = simState?.activeStage ?? 0;
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;
    const pusherTier = getTier(simState, 'pusher_press_loadcell');

    servoActGroup.visible = pusherTier !== 'removed';
    pneuRemovedGroup.visible = pusherTier === 'removed';
    loadCellAvailGroup.visible = pusherTier === 'available';
    piezoMatrixFuture.visible = pusherTier === 'future';

    let targetZ = Z_RETRACT;
    let pressing = false;

    if (!emo && docked) {
      if (stage === 4) {
        const localT = THREE.MathUtils.clamp((phase * 9) - 4, 0, 1);
        const smooth = localT * localT * (3 - 2 * localT);
        targetZ = THREE.MathUtils.lerp(Z_RETRACT, Z_CONTACT, smooth);
        pressing = smooth > 0.7;
      } else if (stage === 5) {
        targetZ = Z_CONTACT;
        pressing = true;
      }
    }

    pressHead.position.z = THREE.MathUtils.lerp(pressHead.position.z, targetZ, Math.min(1, dt * 10));

    if (forceLed.material?.emissive) {
      if (emo) {
        forceLed.material.emissive.setHex(0xef4444);
        forceLed.material.emissiveIntensity = 1.4;
      } else if (pusherTier === 'removed') {
        // Red uneven-force warning pulse when load cells are removed
        forceLed.material.emissive.setHex(0xef4444);
        forceLed.material.emissiveIntensity = 0.8 + 1.0 * Math.abs(Math.sin(pushTime * 8));
      } else if (pusherTier === 'future' && pressing) {
        forceLed.material.emissive.setHex(0xa855f7);
        forceLed.material.emissiveIntensity = 2.0;
      } else if (pressing) {
        forceLed.material.emissive.setHex(0x22c55e);
        forceLed.material.emissiveIntensity = 1.65;
      } else if (stage === 4 && docked) {
        forceLed.material.emissive.setHex(0xf59e0b);
        forceLed.material.emissiveIntensity = 1.25;
      } else {
        forceLed.material.emissive.setHex(pusherTier === 'future' ? 0x22d3ee : pusherTier === 'available' ? 0x10b981 : 0x38bdf8);
        forceLed.material.emissiveIntensity = 0.75;
      }
    }
  }

  return { group, update };
}

/**
 * 09. `desoak-chamber` — Right-Rear Thermal Recovery / Defrost Chamber with Dry N2 Air-Curtain
 * Bounds: X: +0.60..+1.68, Y: 0.90..2.04, Z: -0.88..+0.02
 */
export function buildDesoakChamberModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-desoak-chamber';

  const cx = 1.14;
  const cz = -0.43;

  // Double-wall insulated chamber shell symmetrical to soak-chamber
  const floorOuter = helpers.makeBox(1.06, 0.036, 0.88, sharedMaterials.chamberInsulation);
  floorOuter.position.set(cx, 0.92, cz);
  group.add(floorOuter);

  const floorInner = helpers.makeBox(0.98, 0.014, 0.80, sharedMaterials.machinedStainless);
  floorInner.position.set(cx, 0.945, cz);
  group.add(floorInner);

  const roofOuter = helpers.makeBox(1.06, 0.04, 0.88, sharedMaterials.semesSilver);
  roofOuter.position.set(cx, 2.02, cz);
  group.add(roofOuter);

  const roofInner = helpers.makeBox(0.98, 0.016, 0.80, sharedMaterials.machinedStainless);
  roofInner.position.set(cx, 1.992, cz);
  group.add(roofInner);

  // Right insulated wall & stainless liner
  const rightOuter = helpers.makeBox(0.042, 1.06, 0.88, sharedMaterials.chamberInsulation);
  rightOuter.position.set(1.655, 1.47, cz);
  group.add(rightOuter);

  const rightInner = helpers.makeBox(0.012, 1.02, 0.80, sharedMaterials.machinedStainless);
  rightInner.position.set(1.625, 1.47, cz);
  group.add(rightInner);

  // Rear insulated bulkhead
  const rearOuter = helpers.makeBox(1.06, 1.06, 0.042, sharedMaterials.chamberInsulation);
  rearOuter.position.set(cx, 1.47, -0.855);
  group.add(rearOuter);

  const rearInner = helpers.makeBox(0.98, 1.02, 0.014, sharedMaterials.machinedStainless);
  rearInner.position.set(cx, 1.47, -0.825);
  group.add(rearInner);

  // Front recovery viewing frame + window
  const frontTopFrame = helpers.makeBox(1.06, 0.09, 0.036, sharedMaterials.semesWhite);
  frontTopFrame.position.set(cx, 1.96, 0.002);
  group.add(frontTopFrame);

  const frontBotFrame = helpers.makeBox(1.06, 0.08, 0.036, sharedMaterials.semesWhite);
  frontBotFrame.position.set(cx, 0.96, 0.002);
  group.add(frontBotFrame);

  const frontWindow = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.92, 0.012),
    sharedMaterials.chamberWindow
  );
  frontWindow.position.set(cx, 1.46, 0.004);
  group.add(frontWindow);

  // --- Dry N2 / CDA Air-Curtain Manifold & 4-Tier `dewpoint_n2_purge` / `thermal_sensor_atc` Hardware ---
  const upDes = resolveUpgradeMaterials(sharedMaterials, disposables);
  const n2BaseGroup = new THREE.Group();
  const n2Header = helpers.makeCyl(0.022, 0.022, 0.84, 14, sharedMaterials.pneumaticBlue, 'desoak-n2-manifold');
  n2Header.rotation.z = Math.PI / 2;
  n2Header.position.set(cx, 1.88, -0.09);
  n2BaseGroup.add(n2Header);

  for (let i = 0; i < 8; i++) {
    const nx = cx - 0.35 + i * 0.10;
    const nozzle = helpers.makeCyl(0.008, 0.012, 0.045, 10, sharedMaterials.brass);
    nozzle.position.set(nx, 1.84, -0.09);
    n2BaseGroup.add(nozzle);
  }
  group.add(n2BaseGroup);

  // `dewpoint_n2_purge === 'available'`: Glowing Emerald-Cyan PID N2 Dry-Air Curtain Nozzles
  const n2AvailGroup = new THREE.Group();
  n2AvailGroup.visible = false;
  const pidBar = helpers.makeBox(0.84, 0.024, 0.028, upDes.availableGlow);
  pidBar.position.set(cx, 1.88, -0.05);
  n2AvailGroup.add(pidBar);
  group.add(n2AvailGroup);

  // `dewpoint_n2_purge === 'future'`: TDLAS Laser Moisture Spectrometer Posts + Violet-Cyan Micro Air-Lock Laser Veil
  const n2FutureTdlas = new THREE.Group();
  n2FutureTdlas.visible = false;
  for (const px of [0.68, 1.60]) {
    const post = helpers.makeCyl(0.018, 0.018, 0.88, 12, upDes.piezoViolet);
    post.position.set(px, 1.46, -0.06);
    n2FutureTdlas.add(post);
  }
  const tdlasVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.84), upDes.laserCyan);
  tdlasVeil.position.set(cx, 1.46, -0.06);
  n2FutureTdlas.add(tdlasVeil);
  group.add(n2FutureTdlas);

  // `dewpoint_n2_purge === 'removed'` & temp < 0: Frost / Condensation Warning Glow at Desoak exit
  const desFrostMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(desFrostMat);
  const desFrostPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.86), desFrostMat);
  desFrostPlane.position.set(cx, 1.46, -0.02);
  desFrostPlane.visible = false;
  group.add(desFrostPlane);

  // `thermal_sensor_atc === 'future'`: Direct TEC Recovery Cold-Plates inside Desoak
  const desFutureTec = new THREE.Group();
  desFutureTec.visible = false;
  for (let i = 0; i < 4; i++) {
    const p = helpers.makeRoundedBox(0.76, 0.028, 0.065, 0.005, 2, upDes.tecCopper);
    p.position.set(cx, 1.16 + i * 0.19, -0.75);
    desFutureTec.add(p);
  }
  group.add(desFutureTec);

  // Rear-Plenum Perforated Recovery Baffle + Twin Centrifugal Blowers + External Rear Drive Motors (hidden in future ATC mode)
  const desBaselineConvection = new THREE.Group();
  desBaselineConvection.name = 'desoak-rear-plenum-convection';
  const desBaffle = helpers.makeBox(0.86, 0.84, 0.014, sharedMaterials.machinedStainless);
  desBaffle.position.set(cx, 1.46, -0.71);
  desBaselineConvection.add(desBaffle);
  for (let i = 0; i < 5; i++) {
    const fin = helpers.makeBox(0.78, 0.020, 0.024, sharedMaterials.structuralCharcoal);
    fin.position.set(cx, 1.15 + i * 0.15, -0.70);
    fin.rotation.x = 0.25;
    desBaselineConvection.add(fin);
  }

  const turbines = [];
  for (const tx of [0.92, 1.36]) {
    const shroud = helpers.makeCyl(0.155, 0.155, 0.055, 20, sharedMaterials.structuralCharcoal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(tx, 1.48, -0.805);
    desBaselineConvection.add(shroud);

    const turbine = buildBlowerTurbine(sharedMaterials, 0.138);
    turbine.rotation.x = Math.PI / 2;
    turbine.position.set(tx, 1.48, -0.785);
    desBaselineConvection.add(turbine);
    turbines.push(turbine);

    const tbShaft = helpers.makeCyl(0.014, 0.014, 0.16, 12, sharedMaterials.polishedChrome);
    tbShaft.rotation.x = Math.PI / 2;
    tbShaft.position.set(tx, 1.48, -0.88);
    const extMotor = helpers.makeCyl(0.068, 0.068, 0.13, 18, sharedMaterials.darkMatte);
    extMotor.rotation.x = Math.PI / 2;
    extMotor.position.set(tx, 1.48, -0.965);
    const motorCap = helpers.makeCyl(0.056, 0.062, 0.032, 16, sharedMaterials.semesBlue);
    motorCap.rotation.x = Math.PI / 2;
    motorCap.position.set(tx, 1.48, -1.04);
    desBaselineConvection.add(tbShaft, extMotor, motorCap);
  }
  group.add(desBaselineConvection);

  // 6-Slot Vertical Recovery Elevator Rack + US11892500B2 Rotary Corrective-Fastener Joints
  for (const [rx, rz] of [[0.80, -0.22], [1.48, -0.22], [0.80, -0.62], [1.48, -0.62]]) {
    const rod = helpers.makeCyl(0.009, 0.009, 0.96, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 1.45, rz);
    group.add(rod);
  }
  for (const bx of [0.76, 1.52]) {
    const belt = helpers.makeBox(0.012, 0.92, 0.028, sharedMaterials.cableBlack);
    belt.position.set(bx, 1.45, -0.42);
    group.add(belt);
  }

  const rackGroup = new THREE.Group();
  rackGroup.name = 'desoak-recovery-rack';
  rackGroup.position.set(cx, 1.42, -0.42);

  for (const side of [-1, 1]) {
    const fixedBlock = helpers.makeRoundedBox(0.036, 0.068, 0.056, 0.005, 2, sharedMaterials.anodizedBlue);
    fixedBlock.position.set(side * 0.34, 0.08, 0);
    rackGroup.add(fixedBlock);
    const rotaryPivot = helpers.makeCyl(0.013, 0.013, 0.066, 12, sharedMaterials.brass);
    rotaryPivot.rotation.x = Math.PI / 2;
    rotaryPivot.position.set(side * 0.365, 0.08, 0);
    rackGroup.add(rotaryPivot);
    const compLink = helpers.makeBox(0.026, 0.044, 0.024, sharedMaterials.machinedStainless);
    compLink.position.set(side * 0.382, 0.08, 0);
    rackGroup.add(compLink);
  }

  const desoakTrayFrameMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    emissive: new THREE.Color(0x1b2638),
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.24,
  });
  disposables.materials.push(desoakTrayFrameMat);

  // Slots 0 & 1 left OPEN as bottom pass-through channel so circulating Test Trays NEVER clip static buffered trays!
  // Populate 4 upper buffered slots with authentic TFE 32×16 = 512P (4×2 modular 8×8 blocks) arrays!
  const DESOAK_BUFFERED_SLOTS = 4;
  const DESOAK_ROWS = 16;
  const DESOAK_COLS = 32;
  const dChipGeo = new THREE.BoxGeometry(0.0096, 0.007, 0.0102);
  const dChipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.26, roughness: 0.36 });
  disposables.materials.push(dChipMat);
  const desoakChipsInst = new THREE.InstancedMesh(dChipGeo, dChipMat, DESOAK_BUFFERED_SLOTS * DESOAK_ROWS * DESOAK_COLS);
  desoakChipsInst.name = 'desoak-rack-tray-chips';
  let dcIdx = 0;

  for (let slot = 0; slot < 6; slot++) {
    const sy = -0.34 + slot * 0.135;
    for (const dx of [-0.29, 0.29]) {
      const ledge = helpers.makeBox(0.025, 0.012, 0.36, sharedMaterials.brushedAluminum);
      ledge.position.set(dx, sy, 0);
      rackGroup.add(ledge);
    }
    if (slot >= 2) {
      const trayBody = helpers.makeRoundedBox(0.54, 0.024, 0.32, 0.004, 2, desoakTrayFrameMat);
      trayBody.position.set(0, sy + 0.016, 0);
      rackGroup.add(trayBody);

      const idStripe = helpers.makeBox(0.40, 0.010, 0.008, sharedMaterials.semesBlue);
      idStripe.position.set(0, sy + 0.016, 0.162);
      rackGroup.add(idStripe);

      const trayPad = helpers.makeBox(0.47, 0.010, 0.25, sharedMaterials.carrierInsert);
      trayPad.position.set(0, sy + 0.025, 0);
      rackGroup.add(trayPad);

      const dSpine = helpers.makeBox(0.47, 0.014, 0.009, desoakTrayFrameMat);
      dSpine.position.set(0, sy + 0.026, 0);
      rackGroup.add(dSpine);
      for (const rx of [-0.118, 0, 0.118]) {
        const dRib = helpers.makeBox(0.008, 0.014, 0.25, desoakTrayFrameMat);
        dRib.position.set(rx, sy + 0.026, 0);
        rackGroup.add(dRib);
      }

      for (let r = 0; r < DESOAK_ROWS; r++) {
        const br = r < 8 ? 0 : 1;
        const ir = r % 8;
        const bz = (br === 0 ? -0.063 : 0.063) + ((ir + 0.5) / 8 - 0.5) * 0.106;
        for (let c = 0; c < DESOAK_COLS; c++) {
          const bc = Math.floor(c / 8);
          const ic = c % 8;
          const bx = (-0.176 + bc * 0.1175) + ((ic + 0.5) / 8 - 0.5) * 0.100;
          _dummy.position.set(bx, sy + 0.034, bz);
          _dummy.rotation.set(0, 0, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          desoakChipsInst.setMatrixAt(dcIdx, _dummy.matrix);
          desoakChipsInst.setColorAt(dcIdx, _cPassPulse);
          dcIdx++;
        }
      }
    }
  }
  desoakChipsInst.instanceMatrix.needsUpdate = true;
  if (desoakChipsInst.instanceColor) desoakChipsInst.instanceColor.needsUpdate = true;
  rackGroup.add(desoakChipsInst);
  group.add(rackGroup);

  // --- Animated Dry N2 Air-Curtain & Recovery Airflow Stream (InstancedMesh) ---
  const CURTAIN_COUNT = 28;
  const curtGeo = new THREE.BoxGeometry(0.018, 0.08, 0.018);
  const curtMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(curtMat);
  const curtainInst = new THREE.InstancedMesh(curtGeo, curtMat, CURTAIN_COUNT);
  curtainInst.name = 'desoak-n2-air-curtain';
  group.add(curtainInst);

  let animTime = 0;
  const _cN2 = new THREE.Color(0xbae6fd);
  const _cRecovery = new THREE.Color();

  function update(dt, simState) {
    const temp = simState?.temperature ?? 85;
    const phase = simState?.cyclePhase ?? 0;
    const playing = simState?.playing ?? true;
    const emo = Boolean(simState?.emoStop);
    const speed = simState?.speed ?? 1.0;

    const dewTier = getTier(simState, 'dewpoint_n2_purge');
    const thermalTier = getTier(simState, 'thermal_sensor_atc');

    n2BaseGroup.visible = dewTier !== 'removed';
    n2AvailGroup.visible = dewTier === 'available';
    n2FutureTdlas.visible = dewTier === 'future';
    desFrostPlane.visible = dewTier === 'removed' && temp < 0;
    if (desFrostPlane.visible && desFrostPlane.material) {
      desFrostPlane.material.opacity = 0.25 + 0.16 * Math.sin(animTime * 6.0);
    }
    desFutureTec.visible = thermalTier === 'future';
    desBaselineConvection.visible = thermalTier !== 'future';
    curtainInst.visible = dewTier !== 'removed';

    const isRunning = playing && !emo;
    animTime += dt * (isRunning ? speed : 0.0);

    if (isRunning) {
      for (let i = 0; i < turbines.length; i++) {
        turbines[i].rotation.y += dt * speed * 6.2 * (i === 0 ? 1 : -1);
      }
    }

    rackGroup.position.y = 1.42 - Math.sin(phase * Math.PI * 2) * 0.045;

    // Buffered Desoak tray chips recover smoothly from thermal color toward BIN-tested green/ambient
    helpers.getThermalColor(temp, _tmpColor);
    for (let s = 0; s < DESOAK_BUFFERED_SLOTS; s++) {
      const recoverT = s / Math.max(1, DESOAK_BUFFERED_SLOTS - 1);
      _cRecovery.copy(_tmpColor).lerp(_cPassPulse, 0.30 + recoverT * 0.55);
      const base = s * DESOAK_ROWS * DESOAK_COLS;
      for (let k = 0; k < DESOAK_ROWS * DESOAK_COLS; k++) {
        desoakChipsInst.setColorAt(base + k, _cRecovery);
      }
    }
    if (desoakChipsInst.instanceColor) desoakChipsInst.instanceColor.needsUpdate = true;
    for (let i = 0; i < CURTAIN_COUNT; i++) {
      const u = (animTime * 0.65 + i / CURTAIN_COUNT) % 1.0;
      const col = i % 7;
      const px = cx - 0.36 + col * 0.12;
      const py = 1.84 - u * 0.84;
      const pz = i % 2 === 0 ? -0.10 : -0.44 + Math.sin(u * Math.PI) * 0.18;

      _dummy.position.set(px, py, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 0.8 + 0.5 * Math.sin(u * Math.PI), 1);
      _dummy.updateMatrix();
      curtainInst.setMatrixAt(i, _dummy.matrix);

      // Front curtain = dry N2 cool mist; interior = temperature smoothly neutralizing to ambient
      if (i % 2 === 0) {
        _cRecovery.copy(_cN2);
      } else {
        _cRecovery.copy(_tmpColor).lerp(_cAmbient, u * 0.85);
      }
      curtainInst.setColorAt(i, _cRecovery);
    }
    curtainInst.instanceMatrix.needsUpdate = true;
    if (curtainInst.instanceColor) curtainInst.instanceColor.needsUpdate = true;
  }

  return { group, update };
}
