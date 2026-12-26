import * as THREE from 'three';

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
  const thermalGlowMeshes = [];
  for (let i = 0; i < 6; i++) {
    const coilMat = helpers.createThermalCoilMaterial(85);
    disposables.materials.push(coilMat);
    const coil = helpers.makeCyl(0.016, 0.016, 0.78, 12, coilMat, `soak-thermal-coil-${i}`);
    coil.rotation.z = Math.PI / 2;
    coil.position.set(cx, 1.12 + i * 0.135, -0.77);
    group.add(coil);
    thermalGlowMeshes.push(coil);
  }

  // LN2 cryo distribution manifold bar at rear left
  const ln2Manifold = helpers.makeCyl(0.022, 0.022, 0.88, 14, sharedMaterials.ln2Insulated);
  ln2Manifold.position.set(-1.55, 1.46, -0.75);
  group.add(ln2Manifold);

  // Thermal glow ambient strip inside top ceiling
  const ceilingStripMat = helpers.createThermalCoilMaterial(85);
  disposables.materials.push(ceilingStripMat);
  const ceilingStrip = helpers.makeBox(0.84, 0.018, 0.04, ceilingStripMat, 'soak-thermal-glow-bar');
  ceilingStrip.position.set(cx, 1.97, -0.10);
  group.add(ceilingStrip);
  thermalGlowMeshes.push(ceilingStrip);

  // --- Dual Top Forced-Convection Blower Fan Turbines ---
  const turbines = [];
  for (const tx of [-1.36, -0.92]) {
    const shroud = helpers.makeCyl(0.165, 0.165, 0.04, 20, sharedMaterials.structuralCharcoal);
    shroud.position.set(tx, 1.96, -0.46);
    group.add(shroud);

    const turbine = buildBlowerTurbine(sharedMaterials, 0.145);
    turbine.position.set(tx, 1.94, -0.46);
    group.add(turbine);
    turbines.push(turbine);
  }

  // --- 6-Slot Multi-Tray Vertical Elevator Rack ---
  // Twin vertical lift leadscrews
  for (const [rx, rz] of [[-1.48, -0.22], [-0.80, -0.22], [-1.48, -0.62], [-0.80, -0.62]]) {
    const rod = helpers.makeCyl(0.009, 0.009, 0.96, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 1.45, rz);
    group.add(rod);
  }

  const rackGroup = new THREE.Group();
  rackGroup.name = 'soak-elevator-rack';
  rackGroup.position.set(cx, 1.42, -0.42);

  // High-contrast titanium carrier frame material for Soak buffered 512P Test Trays
  const soakTrayFrameMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    emissive: new THREE.Color(0x1b2638),
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.24,
  });
  disposables.materials.push(soakTrayFrameMat);

  // InstancedMesh for thermal-tinted BGA chips riding on all 5 buffered Soak Test Trays (1 draw call!)
  const SOAK_CHIP_ROWS = 4;
  const SOAK_CHIP_COLS = 8;
  const soakChipGeo = new THREE.BoxGeometry(0.036, 0.008, 0.036);
  const soakChipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.26, roughness: 0.36 });
  disposables.materials.push(soakChipMat);
  const soakChipsInst = new THREE.InstancedMesh(soakChipGeo, soakChipMat, 5 * SOAK_CHIP_ROWS * SOAK_CHIP_COLS);
  soakChipsInst.name = 'soak-rack-tray-chips';
  let scIdx = 0;

  for (let slot = 0; slot < 6; slot++) {
    const sy = -0.34 + slot * 0.135;
    for (const dx of [-0.29, 0.29]) {
      const ledge = helpers.makeBox(0.025, 0.012, 0.36, sharedMaterials.brushedAluminum);
      ledge.position.set(dx, sy, 0);
      rackGroup.add(ledge);
    }

    // Buffered high-contrast metallic 512P Test Tray in 5 of the 6 slots
    if (slot < 5) {
      const trayBody = helpers.makeRoundedBox(0.54, 0.024, 0.32, 0.004, 2, soakTrayFrameMat);
      trayBody.position.set(0, sy + 0.016, 0);
      rackGroup.add(trayBody);

      const idStripe = helpers.makeBox(0.40, 0.010, 0.008, sharedMaterials.semesBlue);
      idStripe.position.set(0, sy + 0.016, 0.162);
      rackGroup.add(idStripe);

      const trayPad = helpers.makeBox(0.47, 0.010, 0.25, sharedMaterials.carrierInsert);
      trayPad.position.set(0, sy + 0.025, 0);
      rackGroup.add(trayPad);

      for (let r = 0; r < SOAK_CHIP_ROWS; r++) {
        for (let c = 0; c < SOAK_CHIP_COLS; c++) {
          _dummy.position.set(
            ((c + 0.5) / SOAK_CHIP_COLS - 0.5) * 0.42,
            sy + 0.034,
            ((r + 0.5) / SOAK_CHIP_ROWS - 0.5) * 0.21
          );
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

    // Vertical indexing oscillation of 6-slot rack + thermal color progression on buffered tray chips
    rackGroup.position.y = 1.42 + Math.sin(phase * Math.PI * 2) * 0.055;
    for (let s = 0; s < 5; s++) {
      const blend = 0.25 + (s / 4) * 0.65;
      _soakChipCol.setHex(0x475569).lerp(_tmpColor, blend);
      const base = s * SOAK_CHIP_ROWS * SOAK_CHIP_COLS;
      for (let k = 0; k < SOAK_CHIP_ROWS * SOAK_CHIP_COLS; k++) {
        soakChipsInst.setColorAt(base + k, _soakChipCol);
      }
    }
    if (soakChipsInst.instanceColor) soakChipsInst.instanceColor.needsUpdate = true;

    // Update circulating thermal airflow stream particles
    for (let i = 0; i < FLOW_COUNT; i++) {
      const u = (animTime * 0.42 + i / FLOW_COUNT) % 1.0;
      const lane = i % 4;
      // Air flows down from top blowers across trays, loops up rear coils
      const angle = u * Math.PI * 2;
      const fx = cx + (lane - 1.5) * 0.20 + Math.sin(angle) * 0.04;
      const fy = 1.46 + Math.cos(angle) * 0.40;
      const fz = -0.42 + Math.sin(angle) * 0.28;

      _dummy.position.set(fx, fy, fz);
      _dummy.rotation.set(0, 0, -Math.sin(angle) * 0.4);
      const pulseScale = 0.75 + 0.35 * Math.sin(angle * 2);
      _dummy.scale.set(pulseScale, 1, 1);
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

  // True 512-site (32 x 16 = 512) VERTICAL InstancedMesh Gold Socket Matrix (1 draw call, facing +Z!)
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
  const statusMat = helpers.createThermalCoilMaterial(85);
  disposables.materials.push(statusMat);
  const statusStrip = helpers.makeBox(0.96, 0.018, 0.024, statusMat, 'test-site-status-strip');
  statusStrip.position.set(0, 1.915, -0.01);
  group.add(statusStrip);

  let pulseTime = 0;
  let wasTesting = false;

  function update(dt, simState) {
    const temp = simState?.temperature ?? 85;
    const stage = simState?.activeStage ?? 0;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;
    const playing = simState?.playing ?? true;

    if (playing && !emo) {
      pulseTime += dt * (simState?.speed ?? 1.0);
    }

    // Airlock shutters lift open smoothly during transfer stages (3 entry, 6 exit)
    const leftOpen = stage === 3 ? 0.16 : 0.0;
    const rightOpen = stage === 6 ? 0.16 : 0.0;
    leftShutter.position.y = THREE.MathUtils.lerp(leftShutter.position.y, 1.07 + leftOpen, Math.min(1, dt * 8));
    rightShutter.position.y = THREE.MathUtils.lerp(rightShutter.position.y, 1.07 + rightOpen, Math.min(1, dt * 8));

    // 90° Vertical Flipper Carrier stands upright (-PI/2) during Stages 4 & 5 Contact/Test
    const targetFlipAngle = !emo && (stage === 4 || stage === 5) ? -Math.PI * 0.5 : 0.0;
    flipperArm.rotation.x = THREE.MathUtils.lerp(flipperArm.rotation.x, targetFlipAngle, Math.min(1, dt * 8));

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

  // Twin Horizontal Anodized-Blue High-Force Servo Press Actuators + Chrome Rams pointing -Z
  for (const ax of [-0.22, 0.22]) {
    const servoHousing = helpers.makeCyl(0.064, 0.068, 0.14, 18, sharedMaterials.anodizedBlue);
    servoHousing.rotation.x = Math.PI / 2;
    servoHousing.position.set(ax, cy, -0.14);
    group.add(servoHousing);

    const endCap = helpers.makeCyl(0.048, 0.058, 0.036, 16, sharedMaterials.semesBlue);
    endCap.rotation.x = Math.PI / 2;
    endCap.position.set(ax, cy, -0.065);
    group.add(endCap);

    // Horizontal chrome press ram rod extending rearward (-Z)
    const ram = helpers.makeCyl(0.022, 0.022, 0.44, 14, sharedMaterials.polishedChrome);
    ram.rotation.x = Math.PI / 2;
    ram.position.set(ax, cy, -0.38);
    group.add(ram);
  }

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

  // InstancedMesh 16x8 = 128 Horizontal Floating Pusher Pedestals protruding rearward (-Z) from Match Plate
  const P_COLS = 16;
  const P_ROWS = 8;
  const pGeo = new THREE.BoxGeometry(0.019, 0.021, 0.032);
  const pusherPins = new THREE.InstancedMesh(pGeo, sharedMaterials.machinedStainless, P_COLS * P_ROWS);
  pusherPins.name = 'pusher-horizontal-pedestals';
  let pIdx = 0;
  for (let r = 0; r < P_ROWS; r++) {
    for (let c = 0; c < P_COLS; c++) {
      const px = ((c + 0.5) / P_COLS - 0.5) * 0.45;
      const py = ((r + 0.5) / P_ROWS - 0.5) * 0.25;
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

  group.add(pressHead);

  // Horizontal stroke (+Z -> -Z): retracted Z = -0.34, full 512P contact Z = -0.62 (-0.28m rearward press)
  const Z_RETRACT = -0.34;
  const Z_CONTACT = -0.62;

  function update(dt, simState) {
    const stage = simState?.activeStage ?? 0;
    const phase = simState?.cyclePhase ?? 0;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;

    let targetZ = Z_RETRACT;
    let pressing = false;

    if (!emo && docked) {
      if (stage === 4) {
        // Stage 4: Smoothly pressing horizontally rearward (-Z) onto the upright 512P tray
        const localT = THREE.MathUtils.clamp((phase * 9) - 4, 0, 1);
        const smooth = localT * localT * (3 - 2 * localT);
        targetZ = THREE.MathUtils.lerp(Z_RETRACT, Z_CONTACT, smooth);
        pressing = smooth > 0.7;
      } else if (stage === 5) {
        // Stage 5: Holding uniform horizontal contact force against the rear vertical 512P socket wall
        targetZ = Z_CONTACT;
        pressing = true;
      }
    }

    pressHead.position.z = THREE.MathUtils.lerp(pressHead.position.z, targetZ, Math.min(1, dt * 10));

    if (forceLed.material?.emissive) {
      if (emo) {
        forceLed.material.emissive.setHex(0xef4444);
        forceLed.material.emissiveIntensity = 1.4;
      } else if (pressing) {
        forceLed.material.emissive.setHex(0x22c55e);
        forceLed.material.emissiveIntensity = 1.65;
      } else if (stage === 4 && docked) {
        forceLed.material.emissive.setHex(0xf59e0b);
        forceLed.material.emissiveIntensity = 1.25;
      } else {
        forceLed.material.emissive.setHex(0x38bdf8);
        forceLed.material.emissiveIntensity = 0.45;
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

  // --- Dry N2 / CDA Air-Curtain Manifold & Brass Purge Nozzles ---
  const n2Header = helpers.makeCyl(0.022, 0.022, 0.84, 14, sharedMaterials.pneumaticBlue, 'desoak-n2-manifold');
  n2Header.rotation.z = Math.PI / 2;
  n2Header.position.set(cx, 1.88, -0.09);
  group.add(n2Header);

  for (let i = 0; i < 8; i++) {
    const nx = cx - 0.35 + i * 0.10;
    const nozzle = helpers.makeCyl(0.008, 0.012, 0.045, 10, sharedMaterials.brass);
    nozzle.position.set(nx, 1.84, -0.09);
    group.add(nozzle);
  }

  // Rear gentle recovery heat-exchanger louvers
  for (let i = 0; i < 5; i++) {
    const fin = helpers.makeBox(0.80, 0.016, 0.04, sharedMaterials.brushedAluminum);
    fin.position.set(cx, 1.15 + i * 0.15, -0.78);
    group.add(fin);
  }

  // Top Dual Recovery Exhaust Blower Turbines
  const turbines = [];
  for (const tx of [0.92, 1.36]) {
    const shroud = helpers.makeCyl(0.165, 0.165, 0.04, 20, sharedMaterials.structuralCharcoal);
    shroud.position.set(tx, 1.96, -0.46);
    group.add(shroud);

    const turbine = buildBlowerTurbine(sharedMaterials, 0.145);
    turbine.position.set(tx, 1.94, -0.46);
    group.add(turbine);
    turbines.push(turbine);
  }

  // 6-Slot Vertical Recovery Elevator Rack
  for (const [rx, rz] of [[0.80, -0.22], [1.48, -0.22], [0.80, -0.62], [1.48, -0.62]]) {
    const rod = helpers.makeCyl(0.009, 0.009, 0.96, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 1.45, rz);
    group.add(rod);
  }

  const rackGroup = new THREE.Group();
  rackGroup.name = 'desoak-recovery-rack';
  rackGroup.position.set(cx, 1.42, -0.42);

  const desoakTrayFrameMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    emissive: new THREE.Color(0x1b2638),
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.24,
  });
  disposables.materials.push(desoakTrayFrameMat);

  const DESOAK_ROWS = 4;
  const DESOAK_COLS = 8;
  const dChipGeo = new THREE.BoxGeometry(0.036, 0.008, 0.036);
  const dChipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.26, roughness: 0.36 });
  disposables.materials.push(dChipMat);
  const desoakChipsInst = new THREE.InstancedMesh(dChipGeo, dChipMat, 5 * DESOAK_ROWS * DESOAK_COLS);
  desoakChipsInst.name = 'desoak-rack-tray-chips';
  let dcIdx = 0;

  for (let slot = 0; slot < 6; slot++) {
    const sy = -0.34 + slot * 0.135;
    for (const dx of [-0.29, 0.29]) {
      const ledge = helpers.makeBox(0.025, 0.012, 0.36, sharedMaterials.brushedAluminum);
      ledge.position.set(dx, sy, 0);
      rackGroup.add(ledge);
    }
    if (slot < 5) {
      const trayBody = helpers.makeRoundedBox(0.54, 0.024, 0.32, 0.004, 2, desoakTrayFrameMat);
      trayBody.position.set(0, sy + 0.016, 0);
      rackGroup.add(trayBody);

      const idStripe = helpers.makeBox(0.40, 0.010, 0.008, sharedMaterials.semesBlue);
      idStripe.position.set(0, sy + 0.016, 0.162);
      rackGroup.add(idStripe);

      const trayPad = helpers.makeBox(0.47, 0.010, 0.25, sharedMaterials.carrierInsert);
      trayPad.position.set(0, sy + 0.025, 0);
      rackGroup.add(trayPad);

      for (let r = 0; r < DESOAK_ROWS; r++) {
        for (let c = 0; c < DESOAK_COLS; c++) {
          _dummy.position.set(
            ((c + 0.5) / DESOAK_COLS - 0.5) * 0.42,
            sy + 0.034,
            ((r + 0.5) / DESOAK_ROWS - 0.5) * 0.21
          );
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

    const isRunning = playing && !emo;
    animTime += dt * (isRunning ? speed : 0.0);

    if (isRunning) {
      for (let i = 0; i < turbines.length; i++) {
        turbines[i].rotation.y += dt * speed * 6.2 * (i === 0 ? 1 : -1);
      }
    }

    rackGroup.position.y = 1.42 - Math.sin(phase * Math.PI * 2) * 0.055;

    // Buffered Desoak tray chips recover smoothly from thermal color toward BIN-tested green/ambient
    helpers.getThermalColor(temp, _tmpColor);
    for (let s = 0; s < 5; s++) {
      const recoverT = s / 4;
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
