import * as THREE from 'three';
import { getSTHTiers, getAppliedAt, resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Builds the SEMES STH-5800 Cleanroom Exterior Enclosure & Safety Interlock Doors
 * (`enclosure-safety`).
 *
 * Envelope: W = 3.60m (X: -1.80..+1.80), H = 2.20m (Y: 0.00..2.20), D = 1.90m (Z: -0.95..+0.95).
 * Signature Identity: SEMES Cleanroom White (#F0F3F7) + Light Cool Silver (#CFD7E2) +
 * SEMES Corporate Cobalt Blue (#0B4DA2) crown fascia, nameplate, and full-width LED status bar.
 */
export function buildEnclosureModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-enclosure-safety';

  const registerMat = (mat) => {
    disposables.materials.push(mat);
    return mat;
  };

  // --- 1. Heavy-Duty Cleanroom Base Plinth & Leveling Feet (Y: 0.00..0.10) ---
  // Full cleanroom steel base plinth (rear vertical docking sits behind Z = -0.95 on its own floor rails)
  const mainPlinth = helpers.makeRoundedBox(
    3.58, 0.08, 1.88, 0.014, 2, sharedMaterials.structuralCharcoal, 'base-plinth-main'
  );
  mainPlinth.position.set(0, 0.06, 0);
  helpers.tagEnclosure(mainPlinth, 0.35);
  group.add(mainPlinth);

  // Crisp silver lower skirt trim along front base
  const frontSkirt = helpers.makeBox(3.56, 0.025, 0.02, sharedMaterials.semesSilver, 'front-skirt-trim');
  frontSkirt.position.set(0, 0.085, 0.945);
  helpers.tagEnclosure(frontSkirt, 0.28);
  group.add(frontSkirt);

  // 6 Vibration-damping stainless leveling feet (Y: 0.00..0.04)
  const footPositions = [
    [-1.68, 0.82], [-1.68, -0.82],
    [-0.74, 0.82], [0.74, 0.82],
    [1.68, 0.82], [1.68, -0.82],
  ];
  for (let i = 0; i < footPositions.length; i++) {
    const [fx, fz] = footPositions[i];
    const pad = helpers.makeCyl(0.046, 0.052, 0.022, 16, sharedMaterials.darkMatte, `foot-pad-${i}`);
    pad.position.set(fx, 0.011, fz);
    helpers.tagEnclosure(pad, 0.4);
    group.add(pad);

    const stem = helpers.makeCyl(0.022, 0.022, 0.03, 12, sharedMaterials.machinedStainless, `foot-stem-${i}`);
    stem.position.set(fx, 0.032, fz);
    helpers.tagEnclosure(stem, 0.4);
    group.add(stem);
  }

  // --- 2. Corner Structural Extrusion Frame Pillars ---
  const pillarCoords = [
    [-1.78, 0.93],
    [1.78, 0.93],
    [-1.78, -0.93],
    [1.78, -0.93],
  ];
  for (let i = 0; i < pillarCoords.length; i++) {
    const [px, pz] = pillarCoords[i];
    const col = helpers.makeRoundedBox(
      0.045, 2.08, 0.045, 0.008, 2, sharedMaterials.structuralCharcoal, `corner-pillar-${i}`
    );
    col.position.set(px, 1.12, pz);
    helpers.tagEnclosure(col, 0.24);
    group.add(col);
  }

  // Vertical mullions dividing upper viewing bay into 3 doors (Y: 1.00..2.00; leaves lower 7-bay stocker bank open!)
  for (const mx of [-0.98, 0.98]) {
    const mullion = helpers.makeBox(0.036, 1.00, 0.036, sharedMaterials.structuralCharcoal, `front-mullion-${mx}`);
    mullion.position.set(mx, 1.50, 0.932);
    helpers.tagEnclosure(mullion, 0.20);
    group.add(mullion);
  }

  // --- 3. SEMES Cleanroom White Side Panels & Silver Service Covers ---
  // Left exterior wall (X = -1.785)
  const leftUpperWall = helpers.makeRoundedBox(
    0.03, 1.14, 1.84, 0.01, 2, sharedMaterials.semesWhite, 'left-upper-panel'
  );
  leftUpperWall.position.set(-1.785, 1.49, 0);
  helpers.tagEnclosure(leftUpperWall, 0.11);
  group.add(leftUpperWall);

  const leftLowerWall = helpers.makeRoundedBox(
    0.032, 0.80, 1.84, 0.01, 2, sharedMaterials.semesSilver, 'left-lower-panel'
  );
  leftLowerWall.position.set(-1.785, 0.50, 0);
  helpers.tagEnclosure(leftLowerWall, 0.12);
  group.add(leftLowerWall);

  // Left vertical SEMES Cobalt Blue signature stripe
  const leftAccent = helpers.makeBox(0.012, 1.86, 0.055, sharedMaterials.semesBlue, 'left-blue-stripe');
  leftAccent.position.set(-1.802, 1.08, 0.84);
  helpers.tagEnclosure(leftAccent, 0.22);
  group.add(leftAccent);

  // Right exterior wall (X = +1.785)
  const rightUpperWall = helpers.makeRoundedBox(
    0.03, 1.14, 1.84, 0.01, 2, sharedMaterials.semesWhite, 'right-upper-panel'
  );
  rightUpperWall.position.set(1.785, 1.49, 0);
  helpers.tagEnclosure(rightUpperWall, 0.11);
  group.add(rightUpperWall);

  const rightLowerWall = helpers.makeRoundedBox(
    0.032, 0.80, 1.84, 0.01, 2, sharedMaterials.semesSilver, 'right-lower-panel'
  );
  rightLowerWall.position.set(1.785, 0.50, 0);
  helpers.tagEnclosure(rightLowerWall, 0.12);
  group.add(rightLowerWall);

  // Right vertical SEMES Cobalt Blue signature stripe
  const rightAccent = helpers.makeBox(0.012, 1.86, 0.055, sharedMaterials.semesBlue, 'right-blue-stripe');
  rightAccent.position.set(1.802, 1.08, 0.84);
  helpers.tagEnclosure(rightAccent, 0.22);
  group.add(rightAccent);

  // --- 4. Rear Bulkhead Panels with True 90° Vertical Head Docking Cutout (X: -0.54..+0.54, Y: 0.86..1.88) ---
  const rearLeftPanel = helpers.makeRoundedBox(
    1.22, 1.94, 0.03, 0.01, 2, sharedMaterials.semesSilver, 'rear-left-panel'
  );
  rearLeftPanel.position.set(-1.17, 1.07, -0.935);
  helpers.tagEnclosure(rearLeftPanel, 0.11);
  group.add(rearLeftPanel);

  const rearRightPanel = helpers.makeRoundedBox(
    1.22, 1.94, 0.03, 0.01, 2, sharedMaterials.semesSilver, 'rear-right-panel'
  );
  rearRightPanel.position.set(1.17, 1.07, -0.935);
  helpers.tagEnclosure(rearRightPanel, 0.11);
  group.add(rearRightPanel);

  // Solid lower rear apron beneath the vertical test-site docking opening (Y: 0.10..0.85)
  const rearCenterLower = helpers.makeRoundedBox(
    1.12, 0.76, 0.03, 0.01, 2, sharedMaterials.semesSilver, 'rear-center-lower-panel'
  );
  rearCenterLower.position.set(0, 0.48, -0.935);
  helpers.tagEnclosure(rearCenterLower, 0.12);
  group.add(rearCenterLower);

  // Upper rear lintel above the vertical docking opening (Y: 1.89..2.04)
  const rearCenterLintel = helpers.makeRoundedBox(
    1.12, 0.15, 0.03, 0.01, 2, sharedMaterials.semesWhite, 'rear-center-lintel-panel'
  );
  rearCenterLintel.position.set(0, 1.965, -0.935);
  helpers.tagEnclosure(rearCenterLintel, 0.16);
  group.add(rearCenterLintel);

  // Precision SEMES Cobalt-Blue / Charcoal 4-sided gasket collar framing the 90° Vertical Docking Cutout
  const dockFrameTop = helpers.makeBox(1.14, 0.034, 0.048, sharedMaterials.semesBlue, 'rear-dock-frame-top');
  dockFrameTop.position.set(0, 1.885, -0.938);
  helpers.tagEnclosure(dockFrameTop, 0.30);
  group.add(dockFrameTop);

  const dockFrameBot = helpers.makeBox(1.14, 0.034, 0.048, sharedMaterials.semesBlue, 'rear-dock-frame-bot');
  dockFrameBot.position.set(0, 0.855, -0.938);
  helpers.tagEnclosure(dockFrameBot, 0.30);
  group.add(dockFrameBot);

  for (const [fx, name] of [[-0.555, 'rear-dock-frame-left'], [0.555, 'rear-dock-frame-right']]) {
    const sideTrim = helpers.makeBox(0.034, 1.06, 0.048, sharedMaterials.structuralCharcoal, name);
    sideTrim.position.set(fx, 1.37, -0.938);
    helpers.tagEnclosure(sideTrim, 0.28);
    group.add(sideTrim);
  }

  // --- 5. Roof Deck & Signature SEMES Cobalt-Blue Crown Fascia (Y: 2.02..2.20) ---
  const roofPanel = helpers.makeRoundedBox(
    3.58, 0.04, 1.88, 0.012, 2, sharedMaterials.semesWhite, 'roof-panel'
  );
  roofPanel.position.set(0, 2.18, 0);
  helpers.tagEnclosure(roofPanel, 0.10);
  group.add(roofPanel);

  // Upper white fascia apron around perimeter
  const fasciaFront = helpers.makeRoundedBox(
    3.60, 0.16, 0.05, 0.012, 2, sharedMaterials.semesWhite, 'fascia-front'
  );
  fasciaFront.position.set(0, 2.10, 0.925);
  helpers.tagEnclosure(fasciaFront, 0.18);
  group.add(fasciaFront);

  // Iconic SEMES Corporate Cobalt Blue (#0B4DA2) crown wrap-around band
  const blueCrownFront = helpers.makeRoundedBox(
    3.61, 0.058, 0.058, 0.008, 2, sharedMaterials.semesBlue, 'semes-blue-crown-front'
  );
  blueCrownFront.position.set(0, 2.165, 0.928);
  helpers.tagEnclosure(blueCrownFront, 0.28);
  group.add(blueCrownFront);

  const blueCrownLeft = helpers.makeBox(0.045, 0.058, 1.90, sharedMaterials.semesBlue, 'semes-blue-crown-left');
  blueCrownLeft.position.set(-1.785, 2.165, 0);
  helpers.tagEnclosure(blueCrownLeft, 0.25);
  group.add(blueCrownLeft);

  const blueCrownRight = helpers.makeBox(0.045, 0.058, 1.90, sharedMaterials.semesBlue, 'semes-blue-crown-right');
  blueCrownRight.position.set(1.785, 2.165, 0);
  helpers.tagEnclosure(blueCrownRight, 0.25);
  group.add(blueCrownRight);

  const blueCrownRear = helpers.makeBox(3.60, 0.058, 0.045, sharedMaterials.semesBlue, 'semes-blue-crown-rear');
  blueCrownRear.position.set(0, 2.165, -0.932);
  helpers.tagEnclosure(blueCrownRear, 0.25);
  group.add(blueCrownRear);

  // Crisp SEMES STH-5800 Front Nameplate
  const nameplateTex = helpers.createSemesNameplateTexture();
  disposables.textures.push(nameplateTex);
  const nameplateMat = registerMat(
    new THREE.MeshStandardMaterial({
      map: nameplateTex,
      roughness: 0.28,
      metalness: 0.12,
    })
  );
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 0.24), nameplateMat);
  nameplate.name = 'semes-sth5800-nameplate';
  nameplate.position.set(0, 2.095, 0.953);
  helpers.tagEnclosure(nameplate, 0.34);
  group.add(nameplate);

  // Full-width Front Upper LED Status Bar (Y = 2.015) — animated in update()
  const statusBarMat = registerMat(helpers.createLedMaterial(0x1e88ff, 1.25));
  const statusBarMesh = helpers.makeBox(3.44, 0.022, 0.022, statusBarMat, 'front-led-status-bar');
  statusBarMesh.position.set(0, 2.015, 0.946);
  helpers.tagEnclosure(statusBarMesh, 0.42);
  group.add(statusBarMesh);

  // --- 6. Front Lower Stocker Framing & 3 Large Upper Polycarbonate Safety Viewing Doors ---
  // Left & Right narrow lower fascia cheeks framing the full-width 7-bay Front Stocker Bank (X: -1.68..+1.68 open!)
  for (const [cx, name] of [[-1.735, 'front-lower-cheek-left'], [1.735, 'front-lower-cheek-right']]) {
    const cheek = helpers.makeRoundedBox(
      0.085, 0.88, 0.036, 0.008, 2, sharedMaterials.semesWhite, name
    );
    cheek.position.set(cx, 0.54, 0.932);
    helpers.tagEnclosure(cheek, 0.14);
    group.add(cheek);
  }

  // Lower stainless tray-cart docking bumper rail beneath the 7 front stocker bays
  const cartBumper = helpers.makeRoundedBox(
    3.52, 0.028, 0.042, 0.008, 2, sharedMaterials.machinedStainless, 'stocker-cart-bumper'
  );
  cartBumper.position.set(0, 0.115, 0.952);
  helpers.tagEnclosure(cartBumper, 0.30);
  group.add(cartBumper);

  // Horizontal waist belt rail at Y = 0.995 separating the 7-bay stocker bank (Y: 0.12..0.98) from upper doors (Y: 1.02..1.98)
  const waistRail = helpers.makeBox(3.54, 0.036, 0.042, sharedMaterials.semesWhite, 'front-waist-rail');
  waistRail.position.set(0, 0.995, 0.935);
  helpers.tagEnclosure(waistRail, 0.22);
  group.add(waistRail);

  const waistBlueTrim = helpers.makeBox(3.52, 0.012, 0.046, sharedMaterials.semesBlue, 'front-waist-blue-trim');
  waistBlueTrim.position.set(0, 1.015, 0.938);
  helpers.tagEnclosure(waistBlueTrim, 0.28);
  group.add(waistBlueTrim);

  // Helper to build a framed polycarbonate safety door with handle & magnetic interlock sensor
  function buildSafetyDoor(name, centerX, width, centerY, height, handleSide = 1) {
    const door = new THREE.Group();
    door.name = name;
    door.position.set(centerX, centerY, 0.936);

    const frameT = 0.032;
    const frameD = 0.026;
    // Top & bottom aluminum frame rails
    const topBar = helpers.makeBox(width, frameT, frameD, sharedMaterials.semesWhite);
    topBar.position.y = height * 0.5 - frameT * 0.5;
    door.add(topBar);

    const botBar = helpers.makeBox(width, frameT, frameD, sharedMaterials.semesWhite);
    botBar.position.y = -height * 0.5 + frameT * 0.5;
    door.add(botBar);

    // Left & right aluminum frame stiles
    const leftStile = helpers.makeBox(frameT, height - frameT * 2, frameD, sharedMaterials.semesWhite);
    leftStile.position.x = -width * 0.5 + frameT * 0.5;
    door.add(leftStile);

    const rightStile = helpers.makeBox(frameT, height - frameT * 2, frameD, sharedMaterials.semesWhite);
    rightStile.position.x = width * 0.5 - frameT * 0.5;
    door.add(rightStile);

    // Clear / slightly cool-tinted polycarbonate viewing pane
    const pane = new THREE.Mesh(
      new THREE.BoxGeometry(width - frameT * 2, height - frameT * 2, 0.012),
      sharedMaterials.safetyWindow
    );
    pane.name = `${name}-pane`;
    door.add(pane);

    // Brushed aluminum ergonomic door handle
    const hx = handleSide * (width * 0.5 - 0.065);
    const handleBar = helpers.makeCyl(0.009, 0.009, 0.16, 12, sharedMaterials.brushedAluminum);
    handleBar.position.set(hx, -0.04, 0.032);
    door.add(handleBar);

    for (const sy of [-0.065, 0.065]) {
      const stand = helpers.makeCyl(0.007, 0.007, 0.024, 10, sharedMaterials.structuralCharcoal);
      stand.rotation.x = Math.PI / 2;
      stand.position.set(hx, -0.04 + sy, 0.018);
      door.add(stand);
    }

    // Dual-channel magnetic safety interlock switch at top corner
    const interlock = helpers.makeBox(0.044, 0.028, 0.032, sharedMaterials.safetyYellow);
    interlock.position.set(hx, height * 0.5 - 0.015, 0.008);
    door.add(interlock);

    const interlockLed = helpers.makeBox(0.014, 0.008, 0.01, sharedMaterials.ledGreen);
    interlockLed.position.set(hx, height * 0.5 - 0.015, 0.025);
    door.add(interlockLed);

    helpers.tagEnclosure(door, 0.11);
    return door;
  }

  // 3 Front Upper Viewing Doors sitting cleanly above the 7-bay stocker bank (Y: 1.02..1.98)
  group.add(buildSafetyDoor('door-front-left', -1.38, 0.74, 1.50, 0.96, 1));
  group.add(buildSafetyDoor('door-front-center', 0.0, 1.88, 1.50, 0.96, 1));
  group.add(buildSafetyDoor('door-front-right', 1.38, 0.74, 1.50, 0.96, -1));

  // Light-curtain safety emitters framing the outer edges of the 7-bay Front Stocker Bank
  for (const [lx, name] of [
    [-1.71, 'light-curtain-stocker-L'],
    [1.71, 'light-curtain-stocker-R'],
  ]) {
    const lc = helpers.makeBox(0.024, 0.84, 0.028, sharedMaterials.semesBlue, name);
    lc.position.set(lx, 0.55, 0.948);
    helpers.tagEnclosure(lc, 0.25);
    group.add(lc);
  }

  // --- 7. Upgrade-Tier Chassis Accent Trim & 1.0s Apply Scan-Pulse Bar ---
  const upMats = resolveUpgradeMaterials(sharedMaterials, disposables);

  // Futuristic violet-cyan chassis accent bars (visible when future upgrades / traceability future active)
  const futureTrimGroup = new THREE.Group();
  futureTrimGroup.name = 'enclosure-future-accent-trim';
  futureTrimGroup.visible = false;

  const futureTrimMat = registerMat(helpers.createLedMaterial(0x8b5cf6, 1.45));
  const futureTopTrim = helpers.makeBox(3.56, 0.018, 0.026, futureTrimMat, 'future-crown-led');
  futureTopTrim.position.set(0, 2.202, 0.948);
  helpers.tagEnclosure(futureTopTrim, 0.65);
  futureTrimGroup.add(futureTopTrim);

  for (const sx of [-1.795, 1.795]) {
    const sideGlow = helpers.makeBox(0.016, 1.98, 0.026, futureTrimMat, `future-side-led-${sx}`);
    sideGlow.position.set(sx, 1.12, 0.946);
    helpers.tagEnclosure(sideGlow, 0.65);
    futureTrimGroup.add(sideGlow);
  }
  const futureWaistGlow = helpers.makeBox(3.52, 0.014, 0.022, upMats.laserCyan, 'future-waist-led');
  futureWaistGlow.position.set(0, 1.018, 0.955);
  helpers.tagEnclosure(futureWaistGlow, 0.65);
  futureTrimGroup.add(futureWaistGlow);
  group.add(futureTrimGroup);

  // Emerald TRL-9 available chassis accent bars
  const availTrimGroup = new THREE.Group();
  availTrimGroup.name = 'enclosure-available-accent-trim';
  availTrimGroup.visible = false;
  const availTrimMat = registerMat(helpers.createLedMaterial(0x10b981, 1.3));
  const availCrown = helpers.makeBox(3.56, 0.014, 0.024, availTrimMat, 'avail-crown-led');
  availCrown.position.set(0, 2.20, 0.948);
  helpers.tagEnclosure(availCrown, 0.60);
  availTrimGroup.add(availCrown);
  group.add(availTrimGroup);

  // 1.0s Visual Apply Scan-Pulse plane sweeping down the front fascia whenever `appliedAt` updates
  const scanPulseMat = registerMat(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const scanPulseBar = new THREE.Mesh(new THREE.PlaneGeometry(3.64, 0.14), scanPulseMat);
  scanPulseBar.name = 'enclosure-apply-scan-pulse';
  scanPulseBar.position.set(0, 2.15, 0.975);
  scanPulseBar.visible = false;
  group.add(scanPulseBar);

  // --- Update hook for front LED status bar, upgrade accents, and 1.0s apply scan-pulse ---
  const tmpColor = new THREE.Color();
  let animTime = 0;
  let lastAppliedAt = 0;
  let pulseTimer = 0;

  function update(dt, simState) {
    animTime += dt;
    const emo = Boolean(simState?.emoStop);
    const docked = simState?.docked ?? true;
    const playing = simState?.playing ?? true;
    const autoTeaching = Boolean(simState?.autoTeaching);

    const tiers = getSTHTiers(simState);
    let futureCount = 0;
    let availCount = 0;
    for (const v of Object.values(tiers)) {
      if (v === 'future') futureCount++;
      else if (v === 'available') availCount++;
    }
    const isFutureTheme = tiers.traceability_rfid_2d === 'future' || futureCount >= 3;
    const isAvailTheme = !isFutureTheme && (tiers.traceability_rfid_2d === 'available' || availCount >= 3);

    futureTrimGroup.visible = isFutureTheme;
    availTrimGroup.visible = isAvailTheme;

    if (isFutureTheme && futureTopTrim.material?.emissive) {
      const glow = 1.2 + 0.55 * Math.sin(animTime * 4.5);
      futureTopTrim.material.emissiveIntensity = glow;
    }

    // Trigger 1.0s visual scan-pulse across the front chassis when `simState.appliedAt` updates
    const curApplied = getAppliedAt(simState);
    if (curApplied && curApplied !== lastAppliedAt) {
      if (lastAppliedAt !== 0) {
        pulseTimer = 1.0;
      }
      lastAppliedAt = curApplied;
    }

    if (pulseTimer > 0) {
      pulseTimer = Math.max(0, pulseTimer - dt);
      const u = 1.0 - pulseTimer; // 0 -> 1 over 1.0s
      scanPulseBar.visible = true;
      scanPulseBar.position.y = THREE.MathUtils.lerp(2.18, 0.14, u);
      if (scanPulseBar.material) {
        scanPulseBar.material.color.setHex(isFutureTheme ? 0xa855f7 : isAvailTheme ? 0x10b981 : 0x22d3ee);
        scanPulseBar.material.opacity = Math.sin(u * Math.PI) * 0.72;
      }
    } else {
      scanPulseBar.visible = false;
    }

    const mat = statusBarMesh.material;
    if (!mat || !mat.emissive) return;

    if (emo) {
      const flash = Math.sin(animTime * 14) > 0 ? 1.8 : 0.2;
      tmpColor.setHex(0xef4444);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = flash;
    } else if (pulseTimer > 0) {
      tmpColor.setHex(isFutureTheme ? 0xa855f7 : 0x22d3ee);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 2.4;
    } else if (autoTeaching) {
      tmpColor.setHex(0x38bdf8);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 1.0 + 0.65 * Math.sin(animTime * 10);
    } else if (!docked || !playing) {
      tmpColor.setHex(0xf59e0b);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 0.85;
    } else if (isFutureTheme) {
      tmpColor.setHex(0x8b5cf6);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 1.35 + 0.30 * Math.sin(animTime * 3.5);
    } else if (isAvailTheme) {
      tmpColor.setHex(0x10b981);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 1.2 + 0.25 * Math.sin(animTime * 3.0);
    } else {
      tmpColor.setHex(0x1e88ff);
      mat.color.copy(tmpColor);
      mat.emissive.copy(tmpColor);
      mat.emissiveIntensity = 1.05 + 0.18 * Math.sin(animTime * 2.5);
    }
  }

  return { group, update };
}
