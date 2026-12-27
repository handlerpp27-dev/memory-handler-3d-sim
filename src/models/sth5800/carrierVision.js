import * as THREE from 'three';
import { getTier, resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Builds the Central Carrier & Vision Auto-Teaching Subsystems of SEMES STH-5800:
 *  3. `test-tray-loop`   (X: -1.32..+1.32, Y: 0.98..1.48, Z: -0.78..+0.62)
 *  4. `vision-autoteach` (4-Tier OEM Vision Architecture)
 *
 * Authentic OEM Vision Auto-Teaching Architecture (`vision_autoteach` 4-tier):
 *  - `baseline` (OEM STH-5800): Compact matte-dark COK setup / coordinate `Vision Auto-Teaching`
 *    datum camera + recessed fiducial pad in quiet standby (tiny dim green ready LED during normal
 *    high-speed cyclic production; illuminates calibration crosshair/laser ONLY on `simState.autoTeaching`).
 *    NO oversized always-on bottom-up alignment boxes or glowing scan curtains in production!
 *  - `removed`: Manual jig teaching only (blank cover + subtle amber manual-jig tag).
 *  - `available`: Upgraded 200fps CoaXPress On-the-Fly inline chip vision (Dual-Telecentric bridge +
 *    Deck-Mounted Bottom-Up Vision L/R at Z = +0.54 with emerald strobe & rapid scan sheets).
 *  - `future`: AI Edge Deep-Learning 3D Volumetric Vision (violet Edge NPU pod + dual-spectrum
 *    violet-cyan volumetric scan planes + floating holographic AI defect-map wireframe).
 */

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _cLoaded = new THREE.Color(0x5b6b82);
const _cPass = new THREE.Color(0x22c55e);
const _cRetest = new THREE.Color(0xf59e0b);
const _cFail = new THREE.Color(0xef4444);
const _cTestPulse = new THREE.Color(0x38bdf8);
const _cThermal = new THREE.Color();
const _cFlowCyan = new THREE.Color(0x38bdf8);
const _cFlowReturn = new THREE.Color(0x94a3b8);
const _arcPos = new THREE.Vector3();

/**
 * Generates a striped cyan-violet Digital Fringe Projection (DFP) structured-light texture
 * for `future` tier 3D warpage pre-screening (disposed via `disposables.textures`).
 */
function createDfpFringeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) {
    const x = i * 8;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    if (i % 2 === 0) {
      grad.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
      grad.addColorStop(1, 'rgba(34, 211, 238, 0.14)');
    } else {
      grad.addColorStop(0, 'rgba(168, 85, 247, 0.58)');
      grad.addColorStop(1, 'rgba(168, 85, 247, 0.08)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 4, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates a crisp miniature CanvasTexture badge for Vision Auto-Teaching hardware.
 */
function createVisionBadgeTexture(title, subtitle, accentHex = '#38bdf8') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 56;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = '#0B4DA2';
  ctx.fillRect(0, 0, 12, 56);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 50, 256, 6);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 22, 22);

  ctx.fillStyle = accentHex;
  ctx.font = '700 13px "Consolas", monospace';
  ctx.fillText(subtitle, 22, 41);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * 03. `test-tray-loop` — High-Contrast 512P Carrier Test Trays & Illuminated Closed-Loop Shuttle Track
 */
export function buildTestTrayLoopModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-test-tray-loop';

  // --- 1. Bright Brushed-Stainless Closed-Loop Guide Rails & Return Conveyor ---
  for (const rz of [0.24, 0.60]) {
    const rail = helpers.makeBox(2.58, 0.028, 0.026, sharedMaterials.machinedStainless);
    rail.position.set(0, 1.115, rz);
    group.add(rail);

    const chromeTop = helpers.makeBox(2.56, 0.010, 0.012, sharedMaterials.polishedChrome);
    chromeTop.position.set(0, 1.132, rz);
    group.add(chromeTop);
  }

  for (const rz of [0.26, 0.58]) {
    const retRail = helpers.makeBox(2.44, 0.022, 0.022, sharedMaterials.brushedAluminum);
    retRail.position.set(0, 0.995, rz);
    group.add(retRail);
  }

  for (let i = 0; i < 11; i++) {
    const rx = -1.05 + i * 0.21;
    const roller = helpers.makeCyl(0.011, 0.011, 0.30, 10, sharedMaterials.polishedChrome);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(rx, 0.998, 0.42);
    group.add(roller);
  }

  for (const rz of [-0.60, -0.24]) {
    const rearRail = helpers.makeBox(2.54, 0.026, 0.024, sharedMaterials.machinedStainless);
    rearRail.position.set(0, 1.13, rz);
    group.add(rearRail);
  }

  for (const sx of [-1.10, 1.10]) {
    for (const dx of [-0.16, 0.16]) {
      const zRail = helpers.makeBox(0.024, 0.026, 1.18, sharedMaterials.machinedStainless);
      zRail.position.set(sx + dx, 1.12, 0.00);
      group.add(zRail);
    }

    for (const dz of [-0.17, 0.17]) {
      const elevPost = helpers.makeCyl(0.011, 0.011, 0.30, 10, sharedMaterials.polishedChrome);
      elevPost.position.set(sx + (sx < 0 ? -0.15 : 0.15), 1.07, 0.42 + dz);
      group.add(elevPost);
    }

    const shuttleDrive = helpers.makeRoundedBox(0.08, 0.055, 0.14, 0.008, 2, sharedMaterials.anodizedBlue);
    shuttleDrive.position.set(sx, 1.07, 0.06);
    group.add(shuttleDrive);
  }

  // Loading & Right-Side Unloading Station Locator Bases (`preciser_align`: baseline / available ceramic / removed / future holo)
  const upLoop = resolveUpgradeMaterials(sharedMaterials, disposables);
  const locatorBaseGroup = new THREE.Group();
  const locatorCeramicGroup = new THREE.Group();
  locatorCeramicGroup.visible = false;
  const bypassLoopGroup = new THREE.Group();
  bypassLoopGroup.visible = false;
  const holoLoopGroup = new THREE.Group();
  holoLoopGroup.visible = false;

  for (const stX of [-0.52, 0.86]) {
    const base = helpers.makeRoundedBox(0.58, 0.020, 0.36, 0.006, 2, sharedMaterials.anodizedBlue);
    base.position.set(stX, 1.095, 0.42);
    locatorBaseGroup.add(base);

    const cerBase = helpers.makeRoundedBox(0.58, 0.022, 0.36, 0.006, 2, upLoop.ceramicWhite);
    cerBase.position.set(stX, 1.096, 0.42);
    locatorCeramicGroup.add(cerBase);

    const bypassBar = helpers.makeBox(0.46, 0.008, 0.04, upLoop.availableGlow);
    bypassBar.position.set(stX, 1.105, 0.42);
    bypassLoopGroup.add(bypassBar);

    const holoGrid = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.38, 10, 6), upLoop.hologramGrid);
    holoGrid.rotation.x = -Math.PI / 2;
    holoGrid.position.set(stX, 1.175, 0.42);
    holoLoopGroup.add(holoGrid);
  }
  group.add(locatorBaseGroup, locatorCeramicGroup, bypassLoopGroup, holoLoopGroup);

  // --- `tray_optical_laser` 4-Tier Loop Inspection Hardware ---
  // `removed`: bare grey mechanical limit-switch blocks + red jam-risk dots on loop rails
  const loopLimitGroup = new THREE.Group();
  loopLimitGroup.visible = false;
  for (const lx of [-0.82, 0.0, 0.56]) {
    const sw = helpers.makeBox(0.055, 0.036, 0.036, upLoop.removedSteel);
    sw.position.set(lx, 1.13, 0.61);
    loopLimitGroup.add(sw);
    const dot = helpers.makeBox(0.018, 0.018, 0.014, upLoop.removedWarning);
    dot.position.set(lx, 1.13, 0.632);
    loopLimitGroup.add(dot);
  }
  group.add(loopLimitGroup);

  // `available`: 3D Laser Line Profiler Bridge (LJ-X8000 class) projecting cyan-emerald line across 512P pockets
  const profilerGroup = new THREE.Group();
  profilerGroup.name = 'tray-loop-3d-laser-profiler';
  profilerGroup.visible = false;
  const profArch = helpers.makeRoundedBox(0.12, 0.055, 0.44, 0.008, 2, upLoop.availableEmerald);
  profArch.position.set(-0.22, 1.32, 0.42);
  profilerGroup.add(profArch);
  for (const pz of [0.22, 0.62]) {
    const post = helpers.makeBox(0.032, 0.22, 0.032, sharedMaterials.structuralCharcoal);
    post.position.set(-0.22, 1.21, pz);
    profilerGroup.add(post);
  }
  const profLaser = new THREE.Mesh(new THREE.PlaneGeometry(0.014, 0.38), upLoop.availableGlow);
  profLaser.rotation.y = Math.PI / 2;
  profLaser.scale.set(1, 0.55, 1);
  profLaser.position.set(-0.22, 1.21, 0.42);
  profilerGroup.add(profLaser);
  group.add(profilerGroup);

  // `future`: Inline White-Light Interferometer (WLI) 4D Warpage Scanner Arch sweeping violet-cyan interference bands
  const wliGroup = new THREE.Group();
  wliGroup.name = 'tray-loop-wli-4d-scanner';
  wliGroup.visible = false;
  const wliArch = helpers.makeRoundedBox(0.16, 0.062, 0.48, 0.010, 2, upLoop.piezoViolet);
  wliArch.position.set(0.24, 1.34, 0.42);
  wliGroup.add(wliArch);
  for (const pz of [0.20, 0.64]) {
    const post = helpers.makeBox(0.034, 0.24, 0.034, upLoop.maglevDeck);
    post.position.set(0.24, 1.22, pz);
    wliGroup.add(post);
  }
  const wliBand1 = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), upLoop.laserViolet);
  wliBand1.rotation.y = Math.PI / 2;
  wliBand1.position.set(0.24, 1.22, 0.42);
  wliGroup.add(wliBand1);
  const wliBand2 = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.22), upLoop.laserCyan);
  wliBand2.rotation.y = Math.PI / 2;
  wliBand2.position.set(0.28, 1.22, 0.42);
  wliGroup.add(wliBand2);
  group.add(wliGroup);

  // --- 2. Directional Motion Guide LED Chevrons Along Closed Loop (InstancedMesh) ---
  const LED_NODES = [
    [-0.78, 1.135, 0.59, true], [-1.10, 1.135, 0.22, true], [-1.10, 1.135, -0.05, true], [-1.10, 1.135, -0.28, true],
    [-0.65, 1.145, -0.25, true], [-0.25, 1.145, -0.25, true], [0.25, 1.145, -0.25, true], [0.65, 1.145, -0.25, true],
    [1.10, 1.135, -0.28, true], [1.10, 1.135, -0.05, true], [1.10, 1.135, 0.22, true], [0.78, 1.135, 0.59, true],
    [0.52, 1.010, 0.59, false], [0.22, 1.010, 0.59, false], [-0.08, 1.010, 0.59, false], [-0.38, 1.010, 0.59, false], [-0.68, 1.010, 0.59, false],
  ];
  const ledGeo = new THREE.BoxGeometry(0.055, 0.010, 0.014);
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  disposables.materials.push(ledMat);
  const guideLedsInst = new THREE.InstancedMesh(ledGeo, ledMat, LED_NODES.length);
  guideLedsInst.name = 'test-tray-loop-guide-leds';
  for (let i = 0; i < LED_NODES.length; i++) {
    const [lx, ly, lz] = LED_NODES[i];
    _dummy.position.set(lx, ly, lz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(1, 1, 1);
    _dummy.updateMatrix();
    guideLedsInst.setMatrixAt(i, _dummy.matrix);
    guideLedsInst.setColorAt(i, _cFlowCyan);
  }
  guideLedsInst.instanceMatrix.needsUpdate = true;
  if (guideLedsInst.instanceColor) guideLedsInst.instanceColor.needsUpdate = true;
  group.add(guideLedsInst);

  // --- 3. Seven (7) High-Contrast Machined Metallic 512P Carrier Test Trays ---
  // Waypoints include explicit horizontal airlock entry/exit points so rotX === 0 at X = ±0.565!
  const LOOP_POINTS = [
    new THREE.Vector3(-0.52, 1.148, 0.42),  // 0: Front-Left Loading Station
    new THREE.Vector3(-1.10, 1.148, 0.14),  // 1: Left Z-Shuttle into Soak Chamber
    new THREE.Vector3(-1.10, 1.165, -0.42), // 2: Soak Chamber Pass-Through (below buffered slots 2..5)
    new THREE.Vector3(-0.46, 1.165, -0.42), // 3: Left Airlock Clear (strictly horizontal rotX === 0)
    new THREE.Vector3(0.00,  1.380, -0.73), // 4: Central 512P Vertical Test Site (90° upright!)
    new THREE.Vector3(0.46,  1.165, -0.42), // 5: Right Airlock Clear (strictly horizontal rotX === 0)
    new THREE.Vector3(1.10,  1.165, -0.42), // 6: Desoak Chamber Pass-Through (below buffered slots 2..5)
    new THREE.Vector3(1.10,  1.148, 0.14),  // 7: Right Z-Shuttle out of Desoak Chamber
    new THREE.Vector3(0.86,  1.148, 0.42),  // 8: Front-Right Unloading Station (in front of DESOAK exit)
    new THREE.Vector3(0.92,  1.022, 0.42),  // 9: Right Lower Return Descent (empty!)
    new THREE.Vector3(0.00,  1.022, 0.42),  // 10: Center Lower Empty-Tray Return Conveyor
    new THREE.Vector3(-0.76, 1.022, 0.42),  // 11: Left Lower Return Ascent -> Loading
  ];

  function sampleLoopPose(tNorm, outPos) {
    const t = ((tNorm % 1) + 1) % 1;
    const total = LOOP_POINTS.length;
    const scaled = t * total;
    const i0 = Math.floor(scaled) % total;
    const i1 = (i0 + 1) % total;
    const f = scaled - Math.floor(scaled);
    const smoothF = f * f * (3 - 2 * f);
    outPos.lerpVectors(LOOP_POINTS[i0], LOOP_POINTS[i1], smoothF);

    // Strictly horizontal (rotX === 0) through left/right airlocks (X = ±0.565, scaled <= 3.15 or >= 4.85).
    // Tilts 0° -> -90° ONLY inside the central test site cavity (scaled in 3.25..4.75, X inside ±0.35)!
    const distFromTest = Math.abs(scaled - 4.0);
    let tiltFactor = 0;
    if (distFromTest < 0.72) {
      const k = 1.0 - Math.min(1.0, Math.max(0.0, (distFromTest - 0.22) / 0.50));
      tiltFactor = k * k * (3 - 2 * k);
    }
    return -Math.PI * 0.5 * tiltFactor;
  }

  const carrierFrameMat = new THREE.MeshStandardMaterial({
    color: 0xdce4ee,
    emissive: new THREE.Color(0x1b2638),
    emissiveIntensity: 0.22,
    metalness: 0.72,
    roughness: 0.24,
  });
  const latchBarMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    metalness: 0.88,
    roughness: 0.18,
  });
  disposables.materials.push(carrierFrameMat, latchBarMat);

  const TRAY_COUNT = 7;
  // Authentic TFE 512P Memory Test Tray matrix: 32 cols × 16 rows = 512 pockets
  // divided by 4×2 structural aluminum cross-ribs into 8 modular 8×8 (64P) insert blocks!
  const CHIPS_COLS = 32;
  const CHIPS_ROWS = 16;
  const CHIPS_PER_TRAY = CHIPS_COLS * CHIPS_ROWS;

  const trays = [];
  for (let i = 0; i < TRAY_COUNT; i++) {
    const trayGroup = new THREE.Group();
    trayGroup.name = `test-tray-512p-${i}`;

    const frameFront = helpers.makeRoundedBox(0.56, 0.030, 0.028, 0.005, 2, carrierFrameMat);
    frameFront.position.set(0, 0, 0.156);
    trayGroup.add(frameFront);

    const frameRear = helpers.makeRoundedBox(0.56, 0.030, 0.028, 0.005, 2, carrierFrameMat);
    frameRear.position.set(0, 0, -0.156);
    trayGroup.add(frameRear);

    const frameLeft = helpers.makeRoundedBox(0.030, 0.030, 0.29, 0.005, 2, carrierFrameMat);
    frameLeft.position.set(-0.265, 0, 0);
    trayGroup.add(frameLeft);

    const frameRight = helpers.makeRoundedBox(0.030, 0.030, 0.29, 0.005, 2, carrierFrameMat);
    frameRight.position.set(0.265, 0, 0);
    trayGroup.add(frameRight);

    const frontIdStripe = helpers.makeBox(0.42, 0.012, 0.008, sharedMaterials.semesBlue);
    frontIdStripe.position.set(0, 0.002, 0.171);
    trayGroup.add(frontIdStripe);

    for (const sx of [-0.282, 0.282]) {
      const tab = helpers.makeBox(0.010, 0.020, 0.10, sharedMaterials.anodizedBlue);
      tab.position.set(sx, 0, 0);
      trayGroup.add(tab);
    }

    const insertDeck = helpers.makeBox(0.50, 0.014, 0.284, sharedMaterials.carrierInsert);
    insertDeck.position.set(0, -0.004, 0);
    trayGroup.add(insertDeck);

    // TFE 4×2 structural aluminum cross-ribs dividing 32×16 (512P) into 8 modular 8×8 (64P) insert blocks
    const centerSpine = helpers.makeBox(0.50, 0.022, 0.012, carrierFrameMat);
    centerSpine.position.set(0, 0.001, 0);
    trayGroup.add(centerSpine);
    for (const rx of [-0.125, 0, 0.125]) {
      const crossRib = helpers.makeBox(0.010, 0.021, 0.284, carrierFrameMat);
      crossRib.position.set(rx, 0.001, 0);
      trayGroup.add(crossRib);
    }

    for (let lb = 0; lb < 4; lb++) {
      const lz = -0.105 + lb * 0.070;
      const bar = helpers.makeBox(0.495, 0.004, 0.005, latchBarMat);
      bar.position.set(0, 0.004, lz);
      trayGroup.add(bar);
    }

    for (const [bx, bz] of [[-0.255, -0.142], [0.255, -0.142], [-0.255, 0.142], [0.255, 0.142]]) {
      const bush = helpers.makeCyl(0.011, 0.011, 0.034, 12, sharedMaterials.gold);
      bush.position.set(bx, 0.002, bz);
      trayGroup.add(bush);
    }

    group.add(trayGroup);
    trays.push({
      group: trayGroup,
      phaseOffset: i / TRAY_COUNT,
      pos: new THREE.Vector3(),
    });
  }

  const totalChipInstances = TRAY_COUNT * CHIPS_PER_TRAY;
  const chipGeo = new THREE.BoxGeometry(0.0102, 0.0075, 0.0112);
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.28, roughness: 0.34 });
  disposables.materials.push(chipMat);
  const chipsInstanced = new THREE.InstancedMesh(chipGeo, chipMat, totalChipInstances);
  chipsInstanced.name = 'test-tray-512p-chips-instanced';
  chipsInstanced.castShadow = false;
  chipsInstanced.receiveShadow = true;
  group.add(chipsInstanced);

  const chipBinCodes = new Uint8Array(CHIPS_PER_TRAY);
  for (let k = 0; k < CHIPS_PER_TRAY; k++) {
    const h = (k * 37 + 11) % 100;
    chipBinCodes[k] = h < 3 ? 2 : h < 8 ? 1 : 0;
  }

  let flowAnimTime = 0;

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const temp = simState?.temperature ?? 85;
    const playing = simState?.playing ?? true;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;
    const stage = simState?.activeStage ?? 0;

    if (playing && !emo) {
      flowAnimTime += dt * (simState?.speed ?? 1.0);
    }

    // Update `preciser_align` & `tray_optical_laser` 4-tier visuals on Test Tray Loop
    const preciserTier = getTier(simState, 'preciser_align');
    const visionTier = getTier(simState, 'vision_autoteach');
    const traySensorTier = getTier(simState, 'tray_optical_laser');

    locatorBaseGroup.visible = preciserTier === 'baseline';
    locatorCeramicGroup.visible = preciserTier === 'available';
    bypassLoopGroup.visible = preciserTier === 'removed' && (visionTier === 'available' || visionTier === 'future');
    holoLoopGroup.visible = preciserTier === 'future';

    guideLedsInst.visible = traySensorTier !== 'removed';
    loopLimitGroup.visible = traySensorTier === 'removed';
    profilerGroup.visible = traySensorTier === 'available';
    wliGroup.visible = traySensorTier === 'future';
    if (profilerGroup.visible) {
      profLaser.position.x = -0.22 + Math.sin(flowAnimTime * 6.0) * 0.08;
    }
    if (wliGroup.visible) {
      wliBand1.position.x = 0.24 + Math.sin(flowAnimTime * 5.0) * 0.09;
      wliBand2.position.x = 0.24 - Math.sin(flowAnimTime * 5.0) * 0.09;
    }

    helpers.getThermalColor(temp, _cThermal);

    for (let i = 0; i < LED_NODES.length; i++) {
      const isForward = LED_NODES[i][3];
      const wave = 0.45 + 0.55 * Math.sin(flowAnimTime * 7.5 - i * 0.9);
      if (emo) {
        _tmpColor.setHex(0xef4444).multiplyScalar(0.75);
      } else {
        _tmpColor.copy(isForward ? _cFlowCyan : _cFlowReturn).multiplyScalar(0.55 + 0.65 * wave);
      }
      guideLedsInst.setColorAt(i, _tmpColor);
    }
    if (guideLedsInst.instanceColor) guideLedsInst.instanceColor.needsUpdate = true;

    let instIdx = 0;

    for (let t = 0; t < TRAY_COUNT; t++) {
      const tray = trays[t];
      const u = (phase + tray.phaseOffset) % 1.0;
      const rotX = sampleLoopPose(u, tray.pos);
      tray.group.position.copy(tray.pos);
      tray.group.rotation.x = rotX;

      const cosR = Math.cos(rotX);
      const sinR = Math.sin(rotX);

      const isEmptyReturn = u >= 0.74 && u < 0.96;
      const isLoading = u >= 0.96 || u < 0.10;
      const isSoaking = u >= 0.10 && u < 0.26;
      const isTesting = u >= 0.26 && u < 0.42;
      const isDesoaking = u >= 0.42 && u < 0.62;
      const isUnloading = u >= 0.62 && u < 0.74;

      for (let r = 0; r < CHIPS_ROWS; r++) {
        const blockRow = r < 8 ? 0 : 1;
        const inBlockRow = r % 8;
        const bayCenterZ = blockRow === 0 ? -0.072 : 0.072;
        const lz = bayCenterZ + ((inBlockRow + 0.5) / 8 - 0.5) * 0.122;
        for (let c = 0; c < CHIPS_COLS; c++) {
          const slot = r * CHIPS_COLS + c;
          const blockCol = Math.floor(c / 8);
          const inBlockCol = c % 8;
          const bayCenterX = -0.1875 + blockCol * 0.125;
          const lx = bayCenterX + ((inBlockCol + 0.5) / 8 - 0.5) * 0.106;
          const ly = 0.011;

          let visible = !isEmptyReturn;
          if (isLoading) {
            const fillRatio = u >= 0.96 ? (u - 0.96) / 0.16 : (u + 0.04) / 0.16;
            visible = slot / CHIPS_PER_TRAY <= fillRatio;
          } else if (isUnloading) {
            const remainRatio = 1.0 - (u - 0.58) / 0.12;
            visible = slot / CHIPS_PER_TRAY <= remainRatio;
          }

          if (visible) {
            const wy = tray.pos.y + (ly * cosR - lz * sinR);
            const wz = tray.pos.z + (ly * sinR + lz * cosR);
            _dummy.position.set(tray.pos.x + lx, wy, wz);
            _dummy.rotation.set(rotX, 0, 0);
            _dummy.scale.set(1, 1, 1);
          } else {
            _dummy.position.set(tray.pos.x, tray.pos.y - 0.02, tray.pos.z);
            _dummy.rotation.set(0, 0, 0);
            _dummy.scale.set(0.0001, 0.0001, 0.0001);
          }
          _dummy.updateMatrix();
          chipsInstanced.setMatrixAt(instIdx, _dummy.matrix);

          if (isTesting && !emo && docked && stage === 5) {
            const pulse = Math.sin(c * 0.5 + r * 0.4 - flowAnimTime * 14.0);
            _tmpColor.copy(pulse > 0.25 ? _cTestPulse : _cThermal);
          } else if (isSoaking || isTesting) {
            _tmpColor.copy(_cLoaded).lerp(_cThermal, isTesting ? 0.72 : 0.55);
          } else if (isDesoaking || isUnloading) {
            const bin = chipBinCodes[slot];
            const binCol = bin === 0 ? _cPass : bin === 1 ? _cRetest : _cFail;
            _tmpColor.copy(_cLoaded).lerp(binCol, isUnloading ? 0.82 : 0.62);
          } else {
            _tmpColor.copy(_cLoaded);
          }
          chipsInstanced.setColorAt(instIdx, _tmpColor);
          instIdx++;
        }
      }
    }

    chipsInstanced.instanceMatrix.needsUpdate = true;
    if (chipsInstanced.instanceColor) chipsInstanced.instanceColor.needsUpdate = true;
  }

  return { group, update };
}

/**
 * Helper: Builds a Deck-Mounted Bottom-Up Alignment Vision Station sitting squarely in the
 * front Stocker <-> Test Tray transit corridor (Y = 0.99..1.10, Z = +0.56..+0.72).
 */
function buildBottomUpVisionStation({
  x,
  z = 0.54,
  title = 'BOTTOM VISION L',
  subtitle = 'BGA BALL · COPLANARITY',
  primaryHex = 0x38bdf8,
  secondaryHex = 0x0ea5e9,
  sharedMaterials,
  disposables,
  name = 'bottom-vision',
}) {
  const { helpers } = sharedMaterials;
  const st = new THREE.Group();
  st.name = name;
  // Positioned cleanly at Z = +0.54 (depth 0.11m -> Z: +0.485..+0.595),
  // leaving a clean 37mm air-gap from front stocker rear walls (Z = +0.632)!
  st.position.set(x, 1.035, z);

  // Rigid Dark-Anodized Optical Housing Box (0.34m W x 0.092m H x 0.11m D)
  const box = helpers.makeRoundedBox(0.34, 0.092, 0.11, 0.008, 2, sharedMaterials.structuralCharcoal);
  st.add(box);

  // Signature SEMES Cobalt-Blue trim band around housing
  const blueTrim = helpers.makeBox(0.346, 0.016, 0.116, sharedMaterials.semesBlue);
  blueTrim.position.set(0, -0.024, 0);
  st.add(blueTrim);

  // Front crisp CanvasTexture Vision Station nameplate
  const badgeTex = createVisionBadgeTexture(title, subtitle, primaryHex === 0x38bdf8 ? '#38bdf8' : '#f43f5e');
  disposables.textures.push(badgeTex);
  const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.30, metalness: 0.15 });
  disposables.materials.push(badgeMat);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.050), badgeMat);
  badge.position.set(0, 0.010, 0.057);
  st.add(badge);

  // Machined Stainless Top Optical Aperture Bezel
  const bezel = helpers.makeRoundedBox(0.29, 0.012, 0.092, 0.004, 2, sharedMaterials.machinedStainless);
  bezel.position.set(0, 0.048, 0);
  st.add(bezel);

  // Dark optical well cavity & Upward-Facing Stepped Telecentric Lens Barrel
  const well = helpers.makeBox(0.24, 0.010, 0.072, sharedMaterials.darkMatte);
  well.position.set(0, 0.050, 0);
  st.add(well);

  const lensBarrel = helpers.makeCyl(0.026, 0.030, 0.020, 20, sharedMaterials.polishedChrome);
  lensBarrel.position.set(0, 0.048, 0);
  st.add(lensBarrel);

  const objGlass = helpers.makeCyl(0.020, 0.020, 0.008, 18, sharedMaterials.siliconDie);
  objGlass.position.set(0, 0.057, 0);
  st.add(objGlass);

  // Always-Lit Coaxial Multi-Angle Dome & Ring LED Illuminators
  const outerRingMat = helpers.createLedMaterial(primaryHex, 1.45);
  const innerRingMat = helpers.createLedMaterial(secondaryHex, 1.30);
  disposables.materials.push(outerRingMat, innerRingMat);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.007, 12, 28), outerRingMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, 0.054, 0);
  outerRing.name = `${name}-ring-outer`;
  st.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 10, 24), innerRingMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, 0.058, 0);
  innerRing.name = `${name}-ring-inner`;
  st.add(innerRing);

  // Recessed Anti-Reflective Optical Glass Window Pane
  const arGlassMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    metalness: 0.05,
    roughness: 0.04,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    reflectivity: 0.85,
  });
  disposables.materials.push(arGlassMat);
  const arGlass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.006, 0.082), arGlassMat);
  arGlass.position.set(0, 0.059, 0);
  st.add(arGlass);

  // Translucent Additive Upward FOV Optical Projection Cone + Holographic Grid
  const fovMat = new THREE.MeshBasicMaterial({
    color: primaryHex,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(fovMat);
  const fovCone = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.058, 0.26, 20, 1, true), fovMat);
  fovCone.position.set(0, 0.195, 0);
  fovCone.name = `${name}-fov-cone`;
  st.add(fovCone);

  const gridMat = new THREE.MeshBasicMaterial({
    color: primaryHex,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(gridMat);
  const fovGrid = new THREE.Mesh(new THREE.RingGeometry(0.095, 0.108, 24), gridMat);
  fovGrid.rotation.x = -Math.PI / 2;
  fovGrid.position.set(0, 0.28, 0);
  st.add(fovGrid);

  function update({ strobe = false, autoTeaching = false, emo = false, time = 0, visionTier = 'baseline' }) {
    const isFuture = visionTier === 'future';
    const isAvail = visionTier === 'available';
    const activeHex = isFuture ? 0xa855f7 : (autoTeaching || isAvail) ? 0x10b981 : primaryHex;
    const boost = strobe || autoTeaching || isFuture || isAvail;

    if (outerRing.material?.emissive) {
      outerRing.material.color.setHex(emo ? 0xef4444 : activeHex);
      outerRing.material.emissive.setHex(emo ? 0xef4444 : activeHex);
      outerRing.material.emissiveIntensity = emo ? 0.5 : boost ? 2.55 : 1.05 + 0.15 * Math.sin(time * 3.5);
    }
    if (innerRing.material?.emissive) {
      const secHex = isFuture ? 0x22d3ee : (autoTeaching || isAvail) ? 0x22c55e : secondaryHex;
      innerRing.material.color.setHex(emo ? 0xef4444 : secHex);
      innerRing.material.emissive.setHex(emo ? 0xef4444 : secHex);
      innerRing.material.emissiveIntensity = emo ? 0.4 : boost ? 2.25 : 0.95;
    }

    fovCone.visible = !emo;
    fovGrid.visible = !emo;
    if (fovCone.material) {
      fovCone.material.color.setHex(activeHex);
      fovCone.material.opacity = isFuture ? 0.36 : boost ? 0.34 + 0.10 * Math.sin(time * 18) : 0.08;
    }
    if (fovGrid.material) {
      fovGrid.material.color.setHex(isFuture ? 0x22d3ee : activeHex);
      fovGrid.material.opacity = boost ? 0.82 : 0.22;
    }
    fovGrid.rotation.z = time * (boost ? 2.4 : 0.5);
  }

  return { group: st, update };
}

/**
 * 04. `vision-autoteach` — Authentic 4-Tier SEMES STH-5800 Vision Architecture:
 *  - `baseline` : Compact OEM Setup / COK Changeover Auto-Teaching Camera + Recessed Datum Pad
 *                 (quiet standby with dim green ready LED in production; active laser/reticle ONLY on `autoTeaching`)
 *  - `removed`  : Manual jig teaching only (compact cover + subtle amber manual-jig tag)
 *  - `available`: 200fps CoaXPress On-the-Fly inline bridge + L/R Deck Bottom-Up Vision (`Z = +0.54`)
 *  - `future`   : AI Edge 3D Volumetric Vision (Edge NPU + dual-spectrum scan planes + holographic wireframe)
 */
export function buildVisionAutoTeachModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-vision-autoteach';

  // --- A0. OEM `baseline` Compact Setup / COK Auto-Teaching Camera Pod (quiet standby in normal production!) ---
  const compactTeachGroup = new THREE.Group();
  compactTeachGroup.name = 'vision-oem-compact-autoteach';

  // Slim matte-dark overhead support rail & compact camera mount (`Y = 1.62, Z = 0.42`)
  const compactMountBar = helpers.makeRoundedBox(0.32, 0.026, 0.056, 0.005, 2, sharedMaterials.structuralCharcoal);
  compactMountBar.position.set(0, 1.655, 0.42);
  compactTeachGroup.add(compactMountBar);

  for (const sx of [-0.145, 0.145]) {
    const slimStrut = helpers.makeBox(0.018, 0.085, 0.044, sharedMaterials.brushedAluminum);
    slimStrut.position.set(sx, 1.695, 0.42);
    compactTeachGroup.add(slimStrut);
  }

  // Compact matte-dark OEM Vision Auto-Teaching CMOS datum camera body
  const compactCamHead = new THREE.Group();
  compactCamHead.name = 'vision-compact-camera-head';
  compactCamHead.position.set(0, 1.605, 0.42);

  const cBody = helpers.makeRoundedBox(0.060, 0.064, 0.058, 0.006, 2, sharedMaterials.darkMatte);
  compactCamHead.add(cBody);

  const cCollar = helpers.makeBox(0.063, 0.012, 0.061, sharedMaterials.semesBlue);
  cCollar.position.set(0, 0.020, 0);
  compactCamHead.add(cCollar);

  const cLens = helpers.makeCyl(0.016, 0.019, 0.036, 16, sharedMaterials.brushedAluminum);
  cLens.position.set(0, -0.046, 0);
  compactCamHead.add(cLens);

  // Tiny dim green Ready LED dot on front face (quiet standby indicator during normal production)
  const readyLedMat = helpers.createLedMaterial(0x22c55e, 0.45);
  disposables.materials.push(readyLedMat);
  const compactReadyLed = helpers.makeBox(0.010, 0.006, 0.004, readyLedMat, 'vision-compact-ready-led');
  compactReadyLed.position.set(0.016, 0.006, 0.030);
  compactCamHead.add(compactReadyLed);

  // Compact coaxial teaching ring LED (dark in standby; illuminates ONLY during `simState.autoTeaching`)
  const compactRingMat = helpers.createLedMaterial(0x10b981, 0.05);
  disposables.materials.push(compactRingMat);
  const compactRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 10, 24), compactRingMat);
  compactRing.rotation.x = Math.PI / 2;
  compactRing.position.set(0, -0.064, 0);
  compactRing.name = 'vision-compact-ring-led';
  compactCamHead.add(compactRing);

  compactTeachGroup.add(compactCamHead);

  // Subtle compact recessed optical datum fiducial pad on the deck (`Y = 1.095, Z = 0.42`)
  const datumPad = helpers.makeRoundedBox(0.11, 0.010, 0.088, 0.003, 2, sharedMaterials.structuralCharcoal);
  datumPad.position.set(0, 1.095, 0.42);
  compactTeachGroup.add(datumPad);
  const datumRing = helpers.makeCyl(0.016, 0.016, 0.003, 18, sharedMaterials.machinedStainless);
  datumRing.position.set(0, 1.101, 0.42);
  compactTeachGroup.add(datumRing);
  group.add(compactTeachGroup);

  // --- A1. Upgraded Inline Vision Bridge (`available` CoaXPress OTF & `future` AI 3D Vision ONLY!) ---
  const inlineBridgeGroup = new THREE.Group();
  inlineBridgeGroup.name = 'vision-inline-upgrade-bridge';
  inlineBridgeGroup.visible = false;

  const mainBridge = helpers.makeRoundedBox(0.56, 0.068, 0.16, 0.010, 2, sharedMaterials.anodizedBlue, 'vision-bridge');
  mainBridge.position.set(0, 1.685, 0.42);
  inlineBridgeGroup.add(mainBridge);

  // Crisp `VISION AUTO-TEACH` nameplate on front face of upgraded inline bridge
  const bridgeTex = createVisionBadgeTexture('COAXPRESS VISION', '200FPS OTF · INLINE', '#10b981');
  disposables.textures.push(bridgeTex);
  const bridgeBadgeMat = new THREE.MeshStandardMaterial({ map: bridgeTex, roughness: 0.28, metalness: 0.15 });
  disposables.materials.push(bridgeBadgeMat);
  const bridgeBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.056), bridgeBadgeMat);
  bridgeBadge.name = 'vision-bridge-nameplate';
  bridgeBadge.position.set(0, 1.685, 0.503);
  inlineBridgeGroup.add(bridgeBadge);

  // Side vibration-isolated support arms
  for (const sx of [-0.26, 0.26]) {
    const strut = helpers.makeRoundedBox(0.044, 0.16, 0.40, 0.008, 2, sharedMaterials.structuralCharcoal);
    strut.position.set(sx, 1.65, 0.42);
    inlineBridgeGroup.add(strut);
  }

  // Lowered high-visibility Optical Carriage + Machined Stainless Micrometer Alignment Stages
  const opticalHead = new THREE.Group();
  opticalHead.name = 'vision-optical-carriage';
  opticalHead.position.set(0, 1.545, 0.42);

  const subPlate = helpers.makeRoundedBox(0.46, 0.028, 0.16, 0.006, 2, sharedMaterials.machinedStainless);
  subPlate.position.set(0, 0.095, 0);
  opticalHead.add(subPlate);

  // Exposed stainless micrometer X/Y adjustment knobs on front edge
  for (const mx of [-0.18, 0.18]) {
    const micro = helpers.makeCyl(0.012, 0.012, 0.032, 12, sharedMaterials.polishedChrome);
    micro.rotation.x = Math.PI / 2;
    micro.position.set(mx, 0.095, 0.092);
    opticalHead.add(micro);
  }

  const ringLedMeshes = [];

  // Dual Bold High-Resolution Industrial Telecentric CMOS Cameras
  for (const [idx, cx] of [-0.135, 0.135].entries()) {
    const camGroup = new THREE.Group();
    camGroup.position.set(cx, 0, 0);

    const body = helpers.makeRoundedBox(0.088, 0.10, 0.088, 0.008, 2, sharedMaterials.darkMatte);
    body.position.set(0, 0.028, 0);
    camGroup.add(body);

    const band = helpers.makeBox(0.092, 0.018, 0.092, sharedMaterials.semesBlue);
    band.position.set(0, 0.056, 0);
    camGroup.add(band);

    const barrel = helpers.makeCyl(0.028, 0.032, 0.082, 18, sharedMaterials.brushedAluminum);
    barrel.position.set(0, -0.056, 0);
    camGroup.add(barrel);

    const focusRing = helpers.makeCyl(0.033, 0.033, 0.014, 18, sharedMaterials.darkMatte);
    focusRing.position.set(0, -0.068, 0);
    camGroup.add(focusRing);

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.4,
      transparent: true,
      opacity: 0.80,
    });
    disposables.materials.push(lensMat);
    const lens = helpers.makeCyl(0.022, 0.022, 0.012, 16, lensMat);
    lens.position.set(0, -0.098, 0);
    camGroup.add(lens);

    // Coaxial Ring LED Illuminator (shown ONLY on `available`/`future` inline upgrades)
    const ringMat = helpers.createLedMaterial(0x10b981, 1.35);
    disposables.materials.push(ringMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.010, 12, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.102, 0);
    ring.name = `vision-ring-led-${idx}`;
    camGroup.add(ring);
    ringLedMeshes.push(ring);

    opticalHead.add(camGroup);
  }

  // Center Laser Emitter Module on upgraded bridge
  const laserPod = helpers.makeRoundedBox(0.068, 0.068, 0.068, 0.006, 2, sharedMaterials.structuralCharcoal);
  laserPod.position.set(0, -0.01, 0);
  opticalHead.add(laserPod);

  const laserTipMat = helpers.createLedMaterial(0x10b981, 1.5);
  disposables.materials.push(laserTipMat);
  const laserTip = helpers.makeCyl(0.014, 0.014, 0.020, 14, laserTipMat, 'vision-laser-tip');
  laserTip.position.set(0, -0.050, 0);
  opticalHead.add(laserTip);

  inlineBridgeGroup.add(opticalHead);
  group.add(inlineBridgeGroup);

  // --- Sweeping Calibration / Inline Laser Scan Curtain & Reticle (hidden during normal baseline production!) ---
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(scanMat);

  const scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.30), scanMat);
  scanSheet.name = 'vision-laser-scan-sheet';
  scanSheet.position.set(0, 1.31, 0.42);
  scanSheet.visible = false;
  group.add(scanSheet);

  const reticleGroup = new THREE.Group();
  reticleGroup.name = 'vision-calibration-reticle';
  reticleGroup.position.set(0, 1.168, 0.42);
  reticleGroup.visible = false;

  const retMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(retMat);

  const crossX = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.009), retMat);
  crossX.rotation.x = -Math.PI / 2;
  reticleGroup.add(crossX);

  const crossZ = new THREE.Mesh(new THREE.PlaneGeometry(0.009, 0.24), retMat);
  crossZ.rotation.x = -Math.PI / 2;
  reticleGroup.add(crossZ);

  const targetRing = new THREE.Mesh(new THREE.RingGeometry(0.052, 0.064, 32), retMat);
  targetRing.rotation.x = -Math.PI / 2;
  reticleGroup.add(targetRing);

  group.add(reticleGroup);

  // --- B. Deck-Mounted Bottom-Up Inline Vision Stations (shown ONLY on `available` CoaXPress & `future` AI 3D!) ---
  const bottomVisionLeft = buildBottomUpVisionStation({
    x: -0.52,
    z: 0.54,
    title: 'COAXPRESS OTF L',
    subtitle: '200FPS BGA INLINE',
    primaryHex: 0x10b981,
    secondaryHex: 0x22d3ee,
    sharedMaterials,
    disposables,
    name: 'vision-bottom-up-left',
  });
  bottomVisionLeft.group.visible = false;
  group.add(bottomVisionLeft.group);

  const bottomVisionRight = buildBottomUpVisionStation({
    x: 0.86,
    z: 0.54,
    title: 'COAXPRESS OTF R',
    subtitle: '200FPS MARK · SORT',
    primaryHex: 0x10b981,
    secondaryHex: 0xf43f5e,
    sharedMaterials,
    disposables,
    name: 'vision-bottom-up-right',
  });
  bottomVisionRight.group.visible = false;
  group.add(bottomVisionRight.group);

  // --- C. `vision_autoteach` 4-Tier Visual Overlays (`removed` manual-jig tag + `future` AI Edge 3D Volumetric NPU) ---
  const upVis = resolveUpgradeMaterials(sharedMaterials, disposables);

  // `removed`: Manual jig teaching only (no camera pods; compact dark bracket + subtle amber manual-jig tag)
  const visionRemovedGroup = new THREE.Group();
  visionRemovedGroup.name = 'vision-removed-covers';
  visionRemovedGroup.visible = false;
  const blankMount = helpers.makeBox(0.24, 0.022, 0.048, sharedMaterials.darkMatte);
  blankMount.position.set(0, 1.655, 0.42);
  visionRemovedGroup.add(blankMount);
  const manualWarnTagMat = helpers.createLedMaterial(0xf59e0b, 0.85);
  disposables.materials.push(manualWarnTagMat);
  const manualWarnTag = helpers.makeRoundedBox(0.16, 0.036, 0.024, 0.005, 2, manualWarnTagMat);
  manualWarnTag.position.set(0, 1.655, 0.452);
  visionRemovedGroup.add(manualWarnTag);
  group.add(visionRemovedGroup);

  // `future`: AI Edge Deep-Learning 3D Volumetric Vision (Edge NPU Pod + Dual-Spectrum Violet-Cyan Scan Planes + Holographic Defect-Map Cube)
  const visionFutureGroup = new THREE.Group();
  visionFutureGroup.name = 'vision-future-ai-npu';
  visionFutureGroup.visible = false;

  // Glowing violet Edge NPU compute pod mounted atop the central Vision Bridge
  const npuBody = helpers.makeRoundedBox(0.36, 0.082, 0.16, 0.010, 2, upVis.piezoViolet);
  npuBody.position.set(0, 1.765, 0.42);
  visionFutureGroup.add(npuBody);
  const npuGlowStrip = helpers.makeBox(0.32, 0.016, 0.016, upVis.laserCyan);
  npuGlowStrip.position.set(0, 1.765, 0.505);
  visionFutureGroup.add(npuGlowStrip);

  // Dual-spectrum violet + cyan 3D line-laser volumetric scan planes
  const volPlaneA = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), upVis.laserViolet);
  volPlaneA.position.set(0, 1.33, 0.42);
  volPlaneA.rotation.y = 0.25;
  visionFutureGroup.add(volPlaneA);

  const volPlaneB = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.34), upVis.laserCyan);
  volPlaneB.position.set(0, 1.33, 0.42);
  volPlaneB.rotation.y = -0.25;
  visionFutureGroup.add(volPlaneB);

  // Floating holographic AI defect-map / bounding-box wireframe over tray deck
  const aiHoloBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.26, 4, 2, 3), upVis.hologramGrid);
  aiHoloBox.position.set(0, 1.24, 0.42);
  visionFutureGroup.add(aiHoloBox);

  // --- C1. `future` Loader Side: DVS Neuromorphic Event-Cam (`1µs`) Pod + Multi-Direction DFP 3D Warpage Fringe Sheet ---
  const dvsGroup = new THREE.Group();
  dvsGroup.name = 'vision-future-dvs-event-cam';
  dvsGroup.position.set(-0.78, 1.35, 0.58);

  const dvsArm = helpers.makeBox(0.018, 0.20, 0.022, sharedMaterials.brushedAluminum);
  dvsArm.position.set(-0.04, -0.10, 0);
  dvsGroup.add(dvsArm);

  const dvsHousing = helpers.makeRoundedBox(0.068, 0.056, 0.056, 0.006, 2, upVis.piezoViolet);
  dvsGroup.add(dvsHousing);

  const dvsLens = helpers.makeCyl(0.014, 0.017, 0.028, 14, sharedMaterials.darkMatte);
  dvsLens.rotation.z = 0.42;
  dvsLens.position.set(0.024, -0.028, -0.012);
  dvsGroup.add(dvsLens);

  const dvsPulseMat = helpers.createLedMaterial(0x22d3ee, 2.2);
  disposables.materials.push(dvsPulseMat);
  const dvsPulseLed = helpers.makeBox(0.026, 0.010, 0.008, dvsPulseMat, 'dvs-1us-event-led');
  dvsPulseLed.position.set(0, 0.012, 0.030);
  dvsGroup.add(dvsPulseLed);
  visionFutureGroup.add(dvsGroup);

  // Multi-Direction DFP 3D Warpage Pre-Screen Fringe Arch & Structured-Light Sheet (`X = -0.52, Z = +0.54`)
  const dfpArchGroup = new THREE.Group();
  dfpArchGroup.name = 'vision-future-dfp-warpage-arch';
  const dfpBar = helpers.makeRoundedBox(0.38, 0.026, 0.044, 0.005, 2, upVis.piezoViolet);
  dfpBar.position.set(-0.52, 1.325, 0.54);
  dfpArchGroup.add(dfpBar);
  for (const dx of [-0.175, 0.175]) {
    const leg = helpers.makeBox(0.018, 0.22, 0.024, sharedMaterials.structuralCharcoal);
    leg.position.set(-0.52 + dx, 1.21, 0.54);
    dfpArchGroup.add(leg);
    const projLens = helpers.makeCyl(0.011, 0.013, 0.018, 12, upVis.laserCyan);
    projLens.rotation.z = dx < 0 ? 0.35 : -0.35;
    projLens.position.set(-0.52 + dx * 0.72, 1.304, 0.54);
    dfpArchGroup.add(projLens);
  }
  const dfpFringeTex = createDfpFringeTexture();
  disposables.textures.push(dfpFringeTex);
  const dfpFringeMat = new THREE.MeshBasicMaterial({
    map: dfpFringeTex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(dfpFringeMat);
  const dfpFringeSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), dfpFringeMat);
  dfpFringeSheet.name = 'vision-future-dfp-fringe-sheet';
  dfpFringeSheet.position.set(-0.52, 1.205, 0.54);
  dfpArchGroup.add(dfpFringeSheet);
  visionFutureGroup.add(dfpArchGroup);

  // --- C2. `future` Unloader Side: BGA Witness-Mark (접촉흔) Vision Gate + Animated Closed-Loop Feedback Arc to 90° 512P Test Site ---
  const witnessGateGroup = new THREE.Group();
  witnessGateGroup.name = 'vision-future-bga-witness-gate';

  const wBridge = helpers.makeRoundedBox(0.40, 0.036, 0.068, 0.006, 2, upVis.piezoViolet);
  wBridge.position.set(0.86, 1.335, 0.54);
  witnessGateGroup.add(wBridge);
  for (const wx of [-0.185, 0.185]) {
    const wPost = helpers.makeBox(0.020, 0.23, 0.028, sharedMaterials.structuralCharcoal);
    wPost.position.set(0.86 + wx, 1.215, 0.54);
    witnessGateGroup.add(wPost);
  }
  const witnessBadgeTex = createVisionBadgeTexture('BGA WITNESS MARK', '512P SOCKET AI LOOP', '#22d3ee');
  disposables.textures.push(witnessBadgeTex);
  const witnessBadgeMat = new THREE.MeshStandardMaterial({ map: witnessBadgeTex, roughness: 0.26, metalness: 0.16 });
  disposables.materials.push(witnessBadgeMat);
  const witnessBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.036), witnessBadgeMat);
  witnessBadge.position.set(0.86, 1.335, 0.576);
  witnessGateGroup.add(witnessBadge);

  const witnessRing = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.006, 10, 28), upVis.laserCyan);
  witnessRing.rotation.x = Math.PI / 2;
  witnessRing.position.set(0.86, 1.29, 0.54);
  witnessGateGroup.add(witnessRing);
  visionFutureGroup.add(witnessGateGroup);

  // Animated glowing cyan-violet Closed-Loop Feedback Arc (Unloader Witness-Mark Gate -> Rear 90° Vertical 512P Contact Chamber!)
  const feedbackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.86, 1.35, 0.54),
    new THREE.Vector3(0.64, 1.72, 0.24),
    new THREE.Vector3(0.36, 1.85, -0.18),
    new THREE.Vector3(0.12, 1.74, -0.54),
    new THREE.Vector3(0.00, 1.54, -0.74),
  ]);
  const arcCore = new THREE.Mesh(new THREE.TubeGeometry(feedbackCurve, 36, 0.007, 8, false), upVis.laserCyan);
  arcCore.name = 'vision-future-closed-loop-arc-core';
  visionFutureGroup.add(arcCore);

  const arcHalo = new THREE.Mesh(new THREE.TubeGeometry(feedbackCurve, 36, 0.014, 8, false), upVis.laserViolet);
  arcHalo.name = 'vision-future-closed-loop-arc-halo';
  visionFutureGroup.add(arcHalo);

  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(pulseMat);
  const pulseGeo = new THREE.SphereGeometry(0.022, 12, 12);
  const feedbackPulses = [];
  for (let p = 0; p < 5; p++) {
    const sp = new THREE.Mesh(pulseGeo, pulseMat);
    sp.name = `vision-future-feedback-pulse-${p}`;
    visionFutureGroup.add(sp);
    feedbackPulses.push(sp);
  }

  // --- C3. `future` Unloader Side: Sweeping Zero-Mixup 2D DPM / 3D Pocket-Seating Scan Bar over `Unload Plate (80)` ---
  const dpmGroup = new THREE.Group();
  dpmGroup.name = 'vision-future-2d-dpm-scan-bar';
  for (const dx of [0.64, 1.12]) {
    const dPost = helpers.makeBox(0.018, 0.24, 0.022, sharedMaterials.brushedAluminum);
    dPost.position.set(dx, 1.155, 0.655);
    dpmGroup.add(dPost);
  }
  const dpmRail = helpers.makeBox(0.50, 0.016, 0.022, sharedMaterials.polishedChrome);
  dpmRail.position.set(0.88, 1.275, 0.655);
  dpmGroup.add(dpmRail);

  const dpmScanHead = new THREE.Group();
  dpmScanHead.position.set(0.88, 1.265, 0.76);
  const dpmBarBody = helpers.makeRoundedBox(0.048, 0.024, 0.22, 0.005, 2, upVis.piezoViolet);
  dpmScanHead.add(dpmBarBody);

  const dpmSheetMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(dpmSheetMat);
  const dpmScanSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.195), dpmSheetMat);
  dpmScanSheet.rotation.y = Math.PI / 2;
  dpmScanSheet.position.set(0, -0.105, 0);
  dpmScanHead.add(dpmScanSheet);

  const dpmLineMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(dpmLineMat);
  const dpmScanLine = new THREE.Mesh(new THREE.PlaneGeometry(0.010, 0.19), dpmLineMat);
  dpmScanLine.rotation.x = -Math.PI / 2;
  dpmScanLine.position.set(0, -0.198, 0);
  dpmScanHead.add(dpmScanLine);
  dpmGroup.add(dpmScanHead);
  visionFutureGroup.add(dpmGroup);

  group.add(visionFutureGroup);

  let animTime = 0;

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const autoTeaching = Boolean(simState?.autoTeaching);
    const emo = Boolean(simState?.emoStop);
    const playing = simState?.playing ?? true;
    const offset = simState?.autoTeachOffset || { dx: 0, dy: 0, dTheta: 0 };
    const visionTier = getTier(simState, 'vision_autoteach');

    const isRemoved = visionTier === 'removed';
    const isBaseline = visionTier === 'baseline';
    const isAvail = visionTier === 'available';
    const isFuture = visionTier === 'future';
    const isUpgradedInline = isAvail || isFuture;

    if (!emo && (autoTeaching || playing)) {
      animTime += dt * (autoTeaching ? 1.0 : simState?.speed ?? 1.0);
    }

    // Strict 4-tier hardware visibility:
    // - `removed`  : manual jig tag only (no cameras, no beams)
    // - `baseline` : compact OEM setup Auto-Teaching camera ONLY (quiet standby unless `autoTeaching === true`)
    // - `available`: full inline 200fps CoaXPress bridge + L/R bottom-up OTF deck stations + emerald strobes
    // - `future`   : AI Edge 3D volumetric NPU + violet-cyan scan planes + holographic defect wireframe + L/R stations
    visionRemovedGroup.visible = isRemoved;
    compactTeachGroup.visible = isBaseline;
    inlineBridgeGroup.visible = isUpgradedInline;
    bottomVisionLeft.group.visible = isUpgradedInline;
    bottomVisionRight.group.visible = isUpgradedInline;
    visionFutureGroup.visible = isFuture && !emo;

    if (isRemoved) {
      scanSheet.visible = false;
      reticleGroup.visible = false;
      return;
    }

    if (isBaseline) {
      // Quiet standby during normal production; crisp calibration crosshair/laser ONLY when `autoTeaching === true`!
      const teachActive = !emo && autoTeaching;
      scanSheet.visible = teachActive;
      reticleGroup.visible = teachActive;

      if (compactReadyLed.material?.emissive) {
        compactReadyLed.material.emissive.setHex(emo ? 0xef4444 : 0x22c55e);
        compactReadyLed.material.emissiveIntensity = emo ? 1.1 : teachActive ? 1.8 : 0.45;
      }
      if (compactRing.material?.emissive) {
        compactRing.material.emissive.setHex(emo ? 0xef4444 : 0x10b981);
        compactRing.material.emissiveIntensity = teachActive ? 2.15 : 0.04;
      }

      if (teachActive) {
        const sweepZ = Math.sin(animTime * 7.2) * 0.11;
        scanSheet.scale.set(0.55, 1.0, 1.0);
        scanSheet.position.set(offset.dx * 0.25, 1.32, 0.42 + sweepZ);
        if (scanSheet.material) {
          scanSheet.material.color.setHex(0x10b981);
          scanSheet.material.opacity = 0.34 + 0.10 * Math.sin(animTime * 16);
        }
        reticleGroup.position.set(offset.dx * 0.35, 1.168, 0.42 + offset.dy * 0.35);
        reticleGroup.rotation.y = offset.dTheta * 0.8;
        reticleGroup.children.forEach((m) => {
          if (m.material) {
            m.material.color.setHex(0x22d3ee);
            m.material.opacity = 0.92;
          }
        });
        compactCamHead.position.x = offset.dx * 0.25;
      } else {
        compactCamHead.position.x = THREE.MathUtils.lerp(compactCamHead.position.x, 0, Math.min(1, dt * 6));
      }
      return;
    }

    // --- `available` (200fps CoaXPress OTF) & `future` (AI Edge 3D Volumetric) ---
    scanSheet.scale.set(1.0, 1.0, 1.0);
    if (visionFutureGroup.visible) {
      volPlaneA.position.z = 0.42 + Math.sin(animTime * 6.5) * 0.12;
      volPlaneB.position.z = 0.42 - Math.sin(animTime * 6.5) * 0.12;
      aiHoloBox.rotation.y = Math.sin(animTime * 1.4) * 0.12;

      // 1. DVS 1µs Event-Cam rapid spike strobe + DFP 3D Warpage Fringe Sweep
      if (dvsPulseLed.material?.emissive) {
        dvsPulseLed.material.emissiveIntensity = 1.1 + 1.4 * Math.abs(Math.sin(animTime * 28.0));
      }
      dfpFringeSheet.position.z = 0.54 + Math.sin(animTime * 5.2) * 0.085;
      dfpFringeTex.offset.x = (animTime * 0.9) % 1.0;

      // 2. BGA Witness-Mark Gate Ring + Closed-Loop Feedback Pulse Spheres -> Rear 90° 512P Test Site
      witnessRing.rotation.z = animTime * 3.0;
      for (let p = 0; p < feedbackPulses.length; p++) {
        const u = (animTime * 0.55 + p / feedbackPulses.length) % 1.0;
        feedbackCurve.getPointAt(u, _arcPos);
        feedbackPulses[p].position.copy(_arcPos);
        const s = 0.78 + 0.45 * Math.sin(u * Math.PI);
        feedbackPulses[p].scale.setScalar(s);
      }

      // 3. Zero-Mixup 2D DPM / 3D Pocket-Seating Scan Bar sweeping over `Unload Plate (80)`
      dpmScanHead.position.x = 0.88 + Math.sin(animTime * 4.4) * 0.17;
    }

    scanSheet.visible = !emo && isAvail;
    reticleGroup.visible = !emo;

    const sweepZ = Math.sin(animTime * 7.5) * 0.14;
    scanSheet.position.set(0, 1.31, 0.42 + sweepZ);

    const dxVisual = autoTeaching ? offset.dx * 0.35 : Math.sin(animTime * 2.5) * 0.015;
    const dzVisual = autoTeaching ? offset.dy * 0.35 : sweepZ * 0.4;
    reticleGroup.position.set(dxVisual, 1.168, 0.42 + dzVisual);
    reticleGroup.rotation.y = autoTeaching ? offset.dTheta * 0.8 : animTime * 0.6;
    opticalHead.position.x = dxVisual * 0.5;

    const activeHex = isFuture ? 0xa855f7 : 0x10b981;
    if (scanSheet.material) {
      scanSheet.material.color.setHex(activeHex);
      scanSheet.material.opacity = 0.36 + 0.12 * Math.sin(animTime * 16);
    }
    reticleGroup.children.forEach((m) => {
      if (m.material) {
        m.material.color.setHex(isFuture ? 0x22d3ee : activeHex);
        m.material.opacity = (autoTeaching || isFuture) ? 0.95 : 0.82;
      }
    });

    for (const ring of ringLedMeshes) {
      if (ring.material?.emissive) {
        if (emo) {
          ring.material.emissive.setHex(0xef4444);
          ring.material.emissiveIntensity = 0.5;
        } else {
          ring.material.color.setHex(activeHex);
          ring.material.emissive.setHex(activeHex);
          ring.material.emissiveIntensity = 2.35;
        }
      }
    }
    if (laserTip.material?.emissive) {
      laserTip.material.emissive.setHex(isFuture ? 0xa855f7 : 0x22c55e);
      laserTip.material.emissiveIntensity = 2.3;
    }

    const inSub = (phase * 3.0) % 1.0;
    const inputOverVision = (inSub > 0.25 && inSub < 0.48) || (inSub > 0.74 && inSub < 0.94);

    const outSub = (phase * 4.0 + 0.35) % 1.0;
    const outputOverVision = (outSub > 0.24 && outSub < 0.50) || (outSub > 0.76 && outSub < 0.94);

    bottomVisionLeft.update({ strobe: inputOverVision, autoTeaching, emo, time: animTime, visionTier });
    bottomVisionRight.update({ strobe: outputOverVision, autoTeaching, emo, time: animTime, visionTier });
  }

  return { group, update };
}
