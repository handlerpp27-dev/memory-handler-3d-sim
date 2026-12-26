import * as THREE from 'three';

/**
 * Builds the Central Carrier & REAL Dual Vision Auto-Teaching Subsystems of SEMES STH-5800:
 *  3. `test-tray-loop`   (X: -1.32..+1.32, Y: 0.98..1.48, Z: -0.78..+0.62)
 *  4. `vision-autoteach` (Central Top-Down Auto-Teach Bridge + L/R Deck-Mounted Bottom-Up Alignment Vision Stations)
 *
 * Dual Vision Auto-Teaching Hardware:
 *  - Deck-Mounted Bottom-Up Alignment Vision Station L (X = -0.52, Y = 0.99..1.10, Z = +0.56..+0.72)
 *  - Deck-Mounted Bottom-Up Alignment Vision Station R (X = +0.86, Y = 0.99..1.10, Z = +0.56..+0.72)
 *    -> Each features dark-anodized optical housing, recessed AR optical glass, upward Telecentric Lens,
 *       ALWAYS-ON coaxial blue/red ring LEDs, and flashing upward FOV optical projection cones when
 *       the 32-picker gang heads fly over!
 *  - Upgraded Central Top-Down Verification Bridge (Y = 1.48..1.72, Z = +0.42) with crisp
 *    `VISION AUTO-TEACH` nameplate, stainless micrometer alignment stages, always-lit coaxial ring LEDs,
 *    and sweeping emerald/cyan calibration laser curtain + reticle.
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

  // Loading & Right-Side Unloading Station Locator Bases (X = -0.52 & X = +0.86 in front of DESOAK exit)
  for (const stX of [-0.52, 0.86]) {
    const base = helpers.makeRoundedBox(0.58, 0.020, 0.36, 0.006, 2, sharedMaterials.anodizedBlue);
    base.position.set(stX, 1.095, 0.42);
    group.add(base);
  }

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
  const LOOP_POINTS = [
    new THREE.Vector3(-0.52, 1.148, 0.42),  // 0: Front-Left Loading Station
    new THREE.Vector3(-1.10, 1.148, 0.14),  // 1: Left Z-Shuttle into Soak Chamber
    new THREE.Vector3(-1.10, 1.165, -0.42), // 2: Inside Soak Chamber
    new THREE.Vector3(0.00,  1.380, -0.73), // 3: Central 512P Vertical Test Site (tilts 90° upright!)
    new THREE.Vector3(1.10,  1.165, -0.42), // 4: Inside Desoak Chamber
    new THREE.Vector3(1.10,  1.148, 0.14),  // 5: Right Z-Shuttle out of Desoak Chamber
    new THREE.Vector3(0.86,  1.148, 0.42),  // 6: Front-Right Unloading Station (in front of DESOAK exit!)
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

    const distFromTest = Math.abs(scaled - 3.0);
    let tiltFactor = 0;
    if (distFromTest < 0.72) {
      const k = 1.0 - Math.min(1.0, Math.max(0.0, (distFromTest - 0.18) / 0.54));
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
  const CHIPS_COLS = 16;
  const CHIPS_ROWS = 8;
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

    for (let lb = 0; lb < 4; lb++) {
      const lz = -0.102 + lb * 0.068;
      const bar = helpers.makeBox(0.495, 0.006, 0.008, latchBarMat);
      bar.position.set(0, 0.005, lz);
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
  const chipGeo = new THREE.BoxGeometry(0.022, 0.009, 0.024);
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
  z = 0.64,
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
  st.position.set(x, 1.045, z);

  // Rigid Dark-Anodized Optical Housing Box (0.36m W x 0.105m H x 0.16m D)
  const box = helpers.makeRoundedBox(0.36, 0.102, 0.16, 0.008, 2, sharedMaterials.structuralCharcoal);
  st.add(box);

  // Signature SEMES Cobalt-Blue trim band around housing
  const blueTrim = helpers.makeBox(0.366, 0.018, 0.166, sharedMaterials.semesBlue);
  blueTrim.position.set(0, -0.028, 0);
  st.add(blueTrim);

  // Front crisp CanvasTexture Vision Station nameplate
  const badgeTex = createVisionBadgeTexture(title, subtitle, primaryHex === 0x38bdf8 ? '#38bdf8' : '#f43f5e');
  disposables.textures.push(badgeTex);
  const badgeMat = new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.30, metalness: 0.15 });
  disposables.materials.push(badgeMat);
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.056), badgeMat);
  badge.position.set(0, 0.012, 0.082);
  st.add(badge);

  // Machined Stainless Top Optical Aperture Bezel
  const bezel = helpers.makeRoundedBox(0.31, 0.012, 0.125, 0.004, 2, sharedMaterials.machinedStainless);
  bezel.position.set(0, 0.052, 0);
  st.add(bezel);

  // Dark optical well cavity & Upward-Facing Stepped Telecentric Lens Barrel
  const well = helpers.makeBox(0.26, 0.010, 0.092, sharedMaterials.darkMatte);
  well.position.set(0, 0.054, 0);
  st.add(well);

  const lensBarrel = helpers.makeCyl(0.032, 0.036, 0.022, 20, sharedMaterials.polishedChrome);
  lensBarrel.position.set(0, 0.052, 0);
  st.add(lensBarrel);

  const objGlass = helpers.makeCyl(0.024, 0.024, 0.008, 18, sharedMaterials.siliconDie);
  objGlass.position.set(0, 0.062, 0);
  st.add(objGlass);

  // Always-Lit Coaxial Multi-Angle Dome & Ring LED Illuminators (outer + inner rings)
  const outerRingMat = helpers.createLedMaterial(primaryHex, 1.45);
  const innerRingMat = helpers.createLedMaterial(secondaryHex, 1.30);
  disposables.materials.push(outerRingMat, innerRingMat);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.008, 12, 28), outerRingMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, 0.059, 0);
  outerRing.name = `${name}-ring-outer`;
  st.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0055, 10, 24), innerRingMat);
  innerRing.rotation.x = Math.PI / 2;
  innerRing.position.set(0, 0.064, 0);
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
  const arGlass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.006, 0.105), arGlassMat);
  arGlass.position.set(0, 0.064, 0);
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

  function update({ strobe = false, autoTeaching = false, emo = false, time = 0 }) {
    const activeHex = autoTeaching ? 0x10b981 : primaryHex;
    const boost = strobe || autoTeaching;

    if (outerRing.material?.emissive) {
      outerRing.material.color.setHex(emo ? 0xef4444 : activeHex);
      outerRing.material.emissive.setHex(emo ? 0xef4444 : activeHex);
      outerRing.material.emissiveIntensity = emo ? 0.5 : boost ? 2.55 : 1.05 + 0.15 * Math.sin(time * 3.5);
    }
    if (innerRing.material?.emissive) {
      innerRing.material.color.setHex(emo ? 0xef4444 : autoTeaching ? 0x22c55e : secondaryHex);
      innerRing.material.emissive.setHex(emo ? 0xef4444 : autoTeaching ? 0x22c55e : secondaryHex);
      innerRing.material.emissiveIntensity = emo ? 0.4 : boost ? 2.25 : 0.95;
    }

    fovCone.visible = !emo;
    fovGrid.visible = !emo;
    if (fovCone.material) {
      fovCone.material.color.setHex(activeHex);
      fovCone.material.opacity = boost ? 0.34 + 0.10 * Math.sin(time * 18) : 0.08;
    }
    if (fovGrid.material) {
      fovGrid.material.color.setHex(activeHex);
      fovGrid.material.opacity = boost ? 0.82 : 0.22;
    }
    fovGrid.rotation.z = time * (boost ? 2.4 : 0.5);
  }

  return { group: st, update };
}

/**
 * 04. `vision-autoteach` — REAL Dual Vision Auto-Teaching System:
 *  - Central Top-Down Verification Bridge (lowered into prime front window Y=1.48..1.72 with `VISION AUTO-TEACH` badge)
 *  - Deck-Mounted Bottom-Up Alignment Vision Station L (X = -0.52, Z = +0.64)
 *  - Deck-Mounted Bottom-Up Alignment Vision Station R (X = +0.86, Z = +0.64)
 */
export function buildVisionAutoTeachModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-vision-autoteach';

  // --- A. Upgraded Central Top-Down Verification & Auto-Teaching Bridge (Y: 1.48..1.72, Z = +0.42) ---
  const mainBridge = helpers.makeRoundedBox(0.56, 0.068, 0.16, 0.010, 2, sharedMaterials.anodizedBlue, 'vision-bridge');
  mainBridge.position.set(0, 1.685, 0.42);
  group.add(mainBridge);

  // Crisp `VISION AUTO-TEACH` nameplate on front face of central bridge
  const bridgeTex = createVisionBadgeTexture('VISION AUTO-TEACH', 'DUAL TELECENTRIC · LASER', '#38bdf8');
  disposables.textures.push(bridgeTex);
  const bridgeBadgeMat = new THREE.MeshStandardMaterial({ map: bridgeTex, roughness: 0.28, metalness: 0.15 });
  disposables.materials.push(bridgeBadgeMat);
  const bridgeBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.056), bridgeBadgeMat);
  bridgeBadge.name = 'vision-bridge-nameplate';
  bridgeBadge.position.set(0, 1.685, 0.503);
  group.add(bridgeBadge);

  // Side vibration-isolated support arms
  for (const sx of [-0.26, 0.26]) {
    const strut = helpers.makeRoundedBox(0.044, 0.16, 0.40, 0.008, 2, sharedMaterials.structuralCharcoal);
    strut.position.set(sx, 1.65, 0.42);
    group.add(strut);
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

    // ALWAYS-ON Coaxial Ring LED Illuminator (never dark!)
    const ringMat = helpers.createLedMaterial(0x38bdf8, 1.35);
    disposables.materials.push(ringMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.010, 12, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.102, 0);
    ring.name = `vision-ring-led-${idx}`;
    camGroup.add(ring);
    ringLedMeshes.push(ring);

    opticalHead.add(camGroup);
  }

  // Center Laser Auto-Teaching Emitter Module
  const laserPod = helpers.makeRoundedBox(0.068, 0.068, 0.068, 0.006, 2, sharedMaterials.structuralCharcoal);
  laserPod.position.set(0, -0.01, 0);
  opticalHead.add(laserPod);

  const laserTipMat = helpers.createLedMaterial(0x10b981, 1.5);
  disposables.materials.push(laserTipMat);
  const laserTip = helpers.makeCyl(0.014, 0.014, 0.020, 14, laserTipMat, 'vision-laser-tip');
  laserTip.position.set(0, -0.050, 0);
  opticalHead.add(laserTip);

  group.add(opticalHead);

  // --- Sweeping Cyan/Emerald Laser Scan Curtain & Always-Visible Optical Reticle ---
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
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
  group.add(scanSheet);

  const reticleGroup = new THREE.Group();
  reticleGroup.name = 'vision-calibration-reticle';
  reticleGroup.position.set(0, 1.168, 0.42);

  const retMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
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

  // --- B. Deck-Mounted Bottom-Up Alignment Vision Stations (L @ X=-0.52 & R @ X=+0.86, Z=+0.64) ---
  const bottomVisionLeft = buildBottomUpVisionStation({
    x: -0.52,
    z: 0.64,
    title: 'BOTTOM VISION L',
    subtitle: 'LOAD BGA ALIGNMENT',
    primaryHex: 0x38bdf8,
    secondaryHex: 0x10b981,
    sharedMaterials,
    disposables,
    name: 'vision-bottom-up-left',
  });
  group.add(bottomVisionLeft.group);

  const bottomVisionRight = buildBottomUpVisionStation({
    x: 0.86,
    z: 0.64,
    title: 'BOTTOM VISION R',
    subtitle: 'UNLOAD MARK · SORT',
    primaryHex: 0x38bdf8,
    secondaryHex: 0xf43f5e,
    sharedMaterials,
    disposables,
    name: 'vision-bottom-up-right',
  });
  group.add(bottomVisionRight.group);

  let animTime = 0;

  function update(dt, simState) {
    const phase = simState?.cyclePhase ?? 0;
    const stage = simState?.activeStage ?? 0;
    const autoTeaching = Boolean(simState?.autoTeaching);
    const emo = Boolean(simState?.emoStop);
    const playing = simState?.playing ?? true;
    const offset = simState?.autoTeachOffset || { dx: 0, dy: 0, dTheta: 0 };

    if (!emo && (autoTeaching || playing)) {
      animTime += dt * (autoTeaching ? 1.0 : simState?.speed ?? 1.0);
    }

    const highEnergy = !emo && (autoTeaching || stage === 2);

    // Keep subtle standby cyan reticle visible so users always recognize Vision Auto-Teach,
    // expanding into high-energy sweeping laser curtain during Stage 2 or Auto-Teaching!
    scanSheet.visible = highEnergy;
    reticleGroup.visible = !emo;

    if (highEnergy) {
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
        scanSheet.material.opacity = autoTeaching ? 0.38 + 0.14 * Math.sin(animTime * 16) : 0.26;
      }
      reticleGroup.children.forEach((m) => {
        if (m.material) {
          m.material.color.setHex(activeHex);
          m.material.opacity = autoTeaching ? 0.95 : 0.82;
        }
      });
    } else {
      opticalHead.position.x = THREE.MathUtils.lerp(opticalHead.position.x, 0, Math.min(1, dt * 6));
      reticleGroup.position.set(0, 1.168, 0.42);
      reticleGroup.rotation.y = animTime * 0.25;
      reticleGroup.children.forEach((m) => {
        if (m.material) {
          m.material.color.setHex(0x38bdf8);
          m.material.opacity = 0.34;
        }
      });
    }

    // Always-on Coaxial Ring LEDs on central bridge (bright standby 1.15 -> surge 2.45 in Auto-Teach)
    for (const ring of ringLedMeshes) {
      if (ring.material?.emissive) {
        if (emo) {
          ring.material.emissive.setHex(0xef4444);
          ring.material.emissiveIntensity = 0.5;
        } else {
          ring.material.emissive.setHex(autoTeaching ? 0x10b981 : 0x38bdf8);
          ring.material.emissiveIntensity = highEnergy ? 2.45 : 1.15;
        }
      }
    }
    if (laserTip.material?.emissive) {
      laserTip.material.emissive.setHex(autoTeaching ? 0x22c55e : 0x38bdf8);
      laserTip.material.emissiveIntensity = highEnergy ? 2.4 : 0.9;
    }

    // Flash Deck-Mounted Bottom-Up Vision Stations whenever Input/Output Pickers fly across Z = +0.64!
    const inSub = (phase * 3.0) % 1.0;
    const inputOverVision = (inSub > 0.25 && inSub < 0.48) || (inSub > 0.74 && inSub < 0.94);

    const outSub = (phase * 4.0 + 0.35) % 1.0;
    const outputOverVision = (outSub > 0.24 && outSub < 0.50) || (outSub > 0.76 && outSub < 0.94);

    bottomVisionLeft.update({ strobe: inputOverVision, autoTeaching, emo, time: animTime });
    bottomVisionRight.update({ strobe: outputOverVision, autoTeaching, emo, time: animTime });
  }

  return { group, update };
}
