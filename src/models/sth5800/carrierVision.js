import * as THREE from 'three';

/**
 * Builds the Central Carrier & Optical Alignment Subsystems of SEMES STH-5800:
 *  3. `test-tray-loop`   (X: -1.32..+1.32, Y: 0.98..1.48, Z: -0.78..+0.62)
 *  4. `vision-autoteach` (X: -0.28..+0.28, Y: 1.44..1.78, Z: +0.20..+0.64)
 *
 * High-Contrast Machined Metallic 512P Test Trays (Carrier Trays) circulating around the
 * entire closed loop (Elevated Front Deck Y=1.14 clearly visible through upper viewing windows,
 * Lower Empty Return Track Y=1.01, Rear Thermal Track, and 90° Vertical Tilt at the Test Site).
 */

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _cLoaded = new THREE.Color(0x5b6b82);    // Crisp metallic-slate BGA top cap (clearly distinct from dark PEEK pocket)
const _cPass = new THREE.Color(0x22c55e);      // BIN1 Pass (Emerald Green)
const _cRetest = new THREE.Color(0xf59e0b);    // BIN2 Retest (Amber)
const _cFail = new THREE.Color(0xef4444);      // BIN3 Fail (Crimson Red)
const _cTestPulse = new THREE.Color(0x38bdf8); // Active 512P electrical test pulse
const _cThermal = new THREE.Color();
const _cFlowCyan = new THREE.Color(0x38bdf8);
const _cFlowReturn = new THREE.Color(0x94a3b8);

/**
 * 03. `test-tray-loop` — High-Contrast 512P Carrier Test Trays & Illuminated Closed-Loop Shuttle Track
 */
export function buildTestTrayLoopModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-test-tray-loop';

  // --- 1. Bright Brushed-Stainless Closed-Loop Guide Rails & Return Conveyor ---
  // Elevated Front Ambient Shuttle Deck rails (Y = 1.115, Z = +0.42 -> clearly visible through upper glass!)
  for (const rz of [0.24, 0.60]) {
    const rail = helpers.makeBox(2.58, 0.028, 0.026, sharedMaterials.machinedStainless);
    rail.position.set(0, 1.115, rz);
    group.add(rail);

    const chromeTop = helpers.makeBox(2.56, 0.010, 0.012, sharedMaterials.polishedChrome);
    chromeTop.position.set(0, 1.132, rz);
    group.add(chromeTop);
  }

  // Lower Empty-Tray Return Conveyor rails (Y = 0.995, Z = +0.42)
  for (const rz of [0.26, 0.58]) {
    const retRail = helpers.makeBox(2.44, 0.022, 0.022, sharedMaterials.brushedAluminum);
    retRail.position.set(0, 0.995, rz);
    group.add(retRail);
  }

  // 11 Brushed-Stainless Return Conveyor Rollers visibly moving empty trays Right -> Left
  for (let i = 0; i < 11; i++) {
    const rx = -1.05 + i * 0.21;
    const roller = helpers.makeCyl(0.011, 0.011, 0.30, 10, sharedMaterials.polishedChrome);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(rx, 0.998, 0.42);
    group.add(roller);
  }

  // Rear Thermal Transfer Rails bridging Soak -> 90° Vertical Test Site -> Desoak (Y = 1.13, Z = -0.42)
  for (const rz of [-0.60, -0.24]) {
    const rearRail = helpers.makeBox(2.54, 0.026, 0.024, sharedMaterials.machinedStainless);
    rearRail.position.set(0, 1.13, rz);
    group.add(rearRail);
  }

  // Left & Right Z-Transfer Cross-Shuttle Tracks (X = -1.10 and X = +1.10, Z: -0.58..+0.58)
  for (const sx of [-1.10, 1.10]) {
    for (const dx of [-0.16, 0.16]) {
      const zRail = helpers.makeBox(0.024, 0.026, 1.18, sharedMaterials.machinedStainless);
      zRail.position.set(sx + dx, 1.12, 0.00);
      group.add(zRail);
    }

    // End vertical elevator guide posts linking lower empty return (Y=0.995) and upper deck (Y=1.14)
    for (const dz of [-0.17, 0.17]) {
      const elevPost = helpers.makeCyl(0.011, 0.011, 0.30, 10, sharedMaterials.polishedChrome);
      elevPost.position.set(sx + (sx < 0 ? -0.15 : 0.15), 1.07, 0.42 + dz);
      group.add(elevPost);
    }

    // SEMES Anodized-Blue Z-Shuttle Transfer Drive Actuator
    const shuttleDrive = helpers.makeRoundedBox(0.08, 0.055, 0.14, 0.008, 2, sharedMaterials.anodizedBlue);
    shuttleDrive.position.set(sx, 1.07, 0.06);
    group.add(shuttleDrive);
  }

  // Loading & Right-Side Unloading Station Locator Bases (X = -0.52 & X = +0.86 in front of DESOAK exit)
  for (const stX of [-0.52, 0.86]) {
    const base = helpers.makeRoundedBox(0.58, 0.020, 0.36, 0.006, 2, sharedMaterials.anodizedBlue);
    base.position.set(stX, 1.095, 0.42);
    group.add(base);
  }

  // --- 2. Directional Motion Guide LED Chevrons Along Closed Loop (InstancedMesh) ---
  const LED_NODES = [
    // Upper front -> Left Z-shuttle into Soak
    [-0.78, 1.135, 0.59, true], [-1.10, 1.135, 0.22, true], [-1.10, 1.135, -0.05, true], [-1.10, 1.135, -0.28, true],
    // Rear thermal bridge Soak -> Test Site -> Desoak
    [-0.65, 1.145, -0.25, true], [-0.25, 1.145, -0.25, true], [0.25, 1.145, -0.25, true], [0.65, 1.145, -0.25, true],
    // Right Z-shuttle out of Desoak -> Unloading
    [1.10, 1.135, -0.28, true], [1.10, 1.135, -0.05, true], [1.10, 1.135, 0.22, true], [0.78, 1.135, 0.59, true],
    // Lower empty return Right -> Left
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
  // Closed loop waypoints: Load -> Left Shuttle -> Soak -> 90° Vertical Test Site -> Desoak -> Right Shuttle -> Unload -> Lower Empty Return
  const LOOP_POINTS = [
    new THREE.Vector3(-0.52, 1.148, 0.42),  // 0: Front-Left Loading Station (receiving BGA chips!)
    new THREE.Vector3(-1.10, 1.148, 0.14),  // 1: Left Z-Shuttle into Soak Chamber
    new THREE.Vector3(-1.10, 1.165, -0.42), // 2: Inside Soak Chamber
    new THREE.Vector3(0.00,  1.380, -0.73), // 3: Central 512P Vertical Test Site (tilts 90° upright!)
    new THREE.Vector3(1.10,  1.165, -0.42), // 4: Inside Desoak Chamber
    new THREE.Vector3(1.10,  1.148, 0.14),  // 5: Right Z-Shuttle out of Desoak Chamber
    new THREE.Vector3(0.86,  1.148, 0.42),  // 6: Front-Right Unloading Station (directly in front of DESOAK exit!)
    new THREE.Vector3(0.92,  1.022, 0.42),  // 7: Right Lower Return Descent (empty!)
    new THREE.Vector3(0.00,  1.022, 0.42),  // 8: Center Lower Empty-Tray Return Conveyor
    new THREE.Vector3(-0.76, 1.022, 0.42),  // 9: Left Lower Return Ascent -> Loading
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

    // Smooth 90° vertical tilt (-PI/2 around X so BGA chip plane faces -Z rear vertical 512P socket wall)
    const distFromTest = Math.abs(scaled - 3.0);
    let tiltFactor = 0;
    if (distFromTest < 0.72) {
      const k = 1.0 - Math.min(1.0, Math.max(0.0, (distFromTest - 0.18) / 0.54));
      tiltFactor = k * k * (3 - 2 * k);
    }
    return -Math.PI * 0.5 * tiltFactor;
  }

  // Dedicated high-contrast machined titanium/aluminum carrier frame material (pops unmistakably in dark interior!)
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
  const CHIPS_COLS = 16;
  const CHIPS_ROWS = 8; // 128 visually crisp BGA pockets per tray representing 512P matrix
  const CHIPS_PER_TRAY = CHIPS_COLS * CHIPS_ROWS;

  const trays = [];
  for (let i = 0; i < TRAY_COUNT; i++) {
    const trayGroup = new THREE.Group();
    trayGroup.name = `test-tray-512p-${i}`;

    // High-contrast Machined Titanium/Aluminum Outer Carrier Frame (0.56 x 0.030 x 0.34 m)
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

    // Signature SEMES Cobalt-Blue side alignment tabs & front ID stripe so every Test Tray reads crisply!
    const frontIdStripe = helpers.makeBox(0.42, 0.012, 0.008, sharedMaterials.semesBlue);
    frontIdStripe.position.set(0, 0.002, 0.171);
    trayGroup.add(frontIdStripe);

    for (const sx of [-0.282, 0.282]) {
      const tab = helpers.makeBox(0.010, 0.020, 0.10, sharedMaterials.anodizedBlue);
      tab.position.set(sx, 0, 0);
      trayGroup.add(tab);
    }

    // Recessed dark ESD PEEK Floating Insert Carrier Grid
    const insertDeck = helpers.makeBox(0.50, 0.014, 0.284, sharedMaterials.carrierInsert);
    insertDeck.position.set(0, -0.004, 0);
    trayGroup.add(insertDeck);

    // 4 Bright Silver Transverse Micro-Latch Bars across the PEEK insert grid (clearly visible on Empty Return Trays!)
    for (let lb = 0; lb < 4; lb++) {
      const lz = -0.102 + lb * 0.068;
      const bar = helpers.makeBox(0.495, 0.006, 0.008, latchBarMat);
      bar.position.set(0, 0.005, lz);
      trayGroup.add(bar);
    }

    // 4 Gold Precision Corner Guide Bushings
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

  // Single InstancedMesh for ALL BGA IC packages across all 7 circulating trays (896 instances -> 1 draw call!)
  const totalChipInstances = TRAY_COUNT * CHIPS_PER_TRAY;
  const chipGeo = new THREE.BoxGeometry(0.022, 0.009, 0.024);
  const chipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.28,
    roughness: 0.34,
  });
  disposables.materials.push(chipMat);
  const chipsInstanced = new THREE.InstancedMesh(chipGeo, chipMat, totalChipInstances);
  chipsInstanced.name = 'test-tray-512p-chips-instanced';
  chipsInstanced.castShadow = false;
  chipsInstanced.receiveShadow = true;
  group.add(chipsInstanced);

  // Deterministic BIN assignment per chip slot (92% BIN1 Pass, 5% BIN2 Retest, 3% BIN3 Fail)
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

    helpers.getThermalColor(temp, _cThermal);

    // Animate directional guide LED chevrons along loop rails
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

      // Zones along 0..1 closed loop:
      // 0.00..0.12 Loading | 0.12..0.28 Soak | 0.28..0.42 Vertical Test Site | 0.42..0.58 Desoak | 0.58..0.70 Unload | 0.70..0.96 Empty Return
      const isEmptyReturn = u >= 0.70 && u < 0.96;
      const isLoading = u >= 0.96 || u < 0.12;
      const isSoaking = u >= 0.12 && u < 0.28;
      const isTesting = u >= 0.28 && u < 0.42;
      const isDesoaking = u >= 0.42 && u < 0.58;
      const isUnloading = u >= 0.58 && u < 0.70;

      for (let r = 0; r < CHIPS_ROWS; r++) {
        for (let c = 0; c < CHIPS_COLS; c++) {
          const slot = r * CHIPS_COLS + c;
          const lx = ((c + 0.5) / CHIPS_COLS - 0.5) * 0.46;
          const ly = 0.011;
          const lz = ((r + 0.5) / CHIPS_ROWS - 0.5) * 0.24;

          // Empty return trays have NO devices -> exposes empty dark PEEK pockets & silver latch bars!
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

          // High-contrast device color reflecting exact test lifecycle state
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
 * 04. `vision-autoteach` — Dedicated Vision Auto-Teaching Optical Gantry Bridge
 * Bounds: X: -0.28..+0.28, Y: 1.44..1.78, Z: +0.20..+0.64
 */
export function buildVisionAutoTeachModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-vision-autoteach';

  // Rigid anodized-blue optical bridge arch
  const mainBridge = helpers.makeRoundedBox(0.54, 0.055, 0.14, 0.01, 2, sharedMaterials.anodizedBlue, 'vision-bridge');
  mainBridge.position.set(0, 1.71, 0.42);
  group.add(mainBridge);

  // Side vibration-isolated support arms
  for (const sx of [-0.25, 0.25]) {
    const strut = helpers.makeRoundedBox(0.042, 0.14, 0.40, 0.008, 2, sharedMaterials.structuralCharcoal);
    strut.position.set(sx, 1.68, 0.42);
    group.add(strut);
  }

  // Precision optical traverse carriage
  const opticalHead = new THREE.Group();
  opticalHead.name = 'vision-optical-carriage';
  opticalHead.position.set(0, 1.58, 0.42);

  const subPlate = helpers.makeRoundedBox(0.42, 0.026, 0.15, 0.006, 2, sharedMaterials.machinedStainless);
  subPlate.position.set(0, 0.08, 0);
  opticalHead.add(subPlate);

  const ringLedMeshes = [];

  // Dual High-Resolution Industrial Telecentric Cameras
  for (const [idx, cx] of [[-0.125, -0.125], [0.125, 0.125]].entries()) {
    const camGroup = new THREE.Group();
    camGroup.position.set(cx[0], 0, 0);

    const body = helpers.makeRoundedBox(0.072, 0.085, 0.072, 0.008, 2, sharedMaterials.darkMatte);
    body.position.set(0, 0.02, 0);
    camGroup.add(body);

    const band = helpers.makeBox(0.075, 0.014, 0.075, sharedMaterials.semesBlue);
    band.position.set(0, 0.048, 0);
    camGroup.add(band);

    const barrel = helpers.makeCyl(0.024, 0.027, 0.075, 18, sharedMaterials.brushedAluminum);
    barrel.position.set(0, -0.055, 0);
    camGroup.add(barrel);

    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.4,
      transparent: true,
      opacity: 0.78,
    });
    disposables.materials.push(lensMat);
    const lens = helpers.makeCyl(0.019, 0.019, 0.012, 16, lensMat);
    lens.position.set(0, -0.092, 0);
    camGroup.add(lens);

    const ringMat = helpers.createLedMaterial(0x38bdf8, 1.15);
    disposables.materials.push(ringMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0085, 12, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.095, 0);
    ring.name = `vision-ring-led-${idx}`;
    camGroup.add(ring);
    ringLedMeshes.push(ring);

    opticalHead.add(camGroup);
  }

  // Center Laser Auto-Teaching Emitter Module
  const laserPod = helpers.makeRoundedBox(0.06, 0.06, 0.06, 0.006, 2, sharedMaterials.structuralCharcoal);
  laserPod.position.set(0, -0.01, 0);
  opticalHead.add(laserPod);

  const laserTipMat = helpers.createLedMaterial(0x10b981, 1.4);
  disposables.materials.push(laserTipMat);
  const laserTip = helpers.makeCyl(0.012, 0.012, 0.018, 14, laserTipMat, 'vision-laser-tip');
  laserTip.position.set(0, -0.046, 0);
  opticalHead.add(laserTip);

  group.add(opticalHead);

  // --- Animated Cyan/Green Laser Scan Curtain & Calibration Reticle (aligned to elevated Y=1.17 tray deck) ---
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(scanMat);

  const scanSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), scanMat);
  scanSheet.name = 'vision-laser-scan-sheet';
  scanSheet.position.set(0, 1.33, 0.42);
  group.add(scanSheet);

  const reticleGroup = new THREE.Group();
  reticleGroup.name = 'vision-calibration-reticle';
  reticleGroup.position.set(0, 1.168, 0.42);

  const retMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.88,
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

  let animTime = 0;

  function update(dt, simState) {
    const stage = simState?.activeStage ?? 0;
    const autoTeaching = Boolean(simState?.autoTeaching);
    const emo = Boolean(simState?.emoStop);
    const playing = simState?.playing ?? true;
    const offset = simState?.autoTeachOffset || { dx: 0, dy: 0, dTheta: 0 };

    if (!emo && (autoTeaching || playing)) {
      animTime += dt * (autoTeaching ? 1.0 : simState?.speed ?? 1.0);
    }

    const active = !emo && (autoTeaching || stage === 2);

    scanSheet.visible = active;
    reticleGroup.visible = active;

    if (active) {
      const sweepSpeed = autoTeaching ? 7.5 : 3.6;
      const sweepZ = Math.sin(animTime * sweepSpeed) * 0.14;
      scanSheet.position.z = 0.42 + sweepZ;

      const dxVisual = autoTeaching ? offset.dx * 0.35 : Math.sin(animTime * 2.5) * 0.015;
      const dzVisual = autoTeaching ? offset.dy * 0.35 : sweepZ * 0.4;
      reticleGroup.position.set(dxVisual, 1.168, 0.42 + dzVisual);
      reticleGroup.rotation.y = autoTeaching ? offset.dTheta * 0.8 : animTime * 0.6;

      opticalHead.position.x = dxVisual * 0.5;

      const activeHex = autoTeaching ? 0x10b981 : 0x38bdf8;
      if (scanSheet.material) {
        scanSheet.material.color.setHex(activeHex);
        scanSheet.material.opacity = autoTeaching ? 0.36 + 0.14 * Math.sin(animTime * 16) : 0.24;
      }
      reticleGroup.children.forEach((m) => {
        if (m.material) {
          m.material.color.setHex(activeHex);
          m.material.opacity = autoTeaching ? 0.95 : 0.78;
        }
      });
    } else {
      opticalHead.position.x = THREE.MathUtils.lerp(opticalHead.position.x, 0, Math.min(1, dt * 6));
    }

    for (const ring of ringLedMeshes) {
      if (ring.material?.emissive) {
        if (emo) {
          ring.material.emissive.setHex(0xef4444);
          ring.material.emissiveIntensity = 0.4;
        } else {
          ring.material.emissive.setHex(autoTeaching ? 0x10b981 : 0x38bdf8);
          ring.material.emissiveIntensity = active ? 2.1 : 0.45;
        }
      }
    }
    if (laserTip.material?.emissive) {
      laserTip.material.emissive.setHex(autoTeaching ? 0x22c55e : 0x38bdf8);
      laserTip.material.emissiveIntensity = active ? 2.2 : 0.25;
    }
  }

  return { group, update };
}
