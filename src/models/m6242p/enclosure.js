import * as THREE from 'three';
import { getM6242PTiers, getTier, getDominantTier, resolveUpgradeMaterials } from './upgradeKit.js';

/**
 * Module 14: `exterior-enclosure`
 * Advantest M6242P Signature Cleanroom Chassis Housing & Safety Interlock Doors.
 *
 * Envelope: 3.80m (W) × 2.15m (H) × 1.96m (D)
 * Bounds: X: -1.90 .. +1.90, Y: 0.00 .. 2.15, Z: -0.98 .. +0.98
 *
 * Industrial Design Palette:
 * - Cool Silver-Gray (`advantestChassisGray`) main exterior panels
 * - Medium Tech Gray (`advantestPanelSilver`) lower service & chamber cladding
 * - Dark Charcoal (`advantestTrimCharcoal`) high-rigidity frame, mullions, base plinth
 * - Advantest Crimson Burgundy (`advantestCrimson`) signature upper fascia stripe
 * - Smoked Bronze-Gray polycarbonate safety doors (`safetyWindow`)
 * - Crisp `ADVANTEST M6242P` nameplate on front upper fascia
 *
 * All meshes are cleanly tagged with `tagEnclosure(mesh, opacity)` so `cutaway`
 * reveals the entire glowing mechanical interior without blocking raycasts.
 */
export function buildExteriorEnclosure(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-exterior-enclosure';

  const ownedTextures = [];
  const ownedMaterials = [];

  const W = 3.80;
  const H = 2.15;
  const D = 1.96;
  const halfW = W * 0.5; // 1.90
  const halfD = D * 0.5; // 0.98

  // ---------------------------------------------------------------------------
  // 1. Base Plinth & 6-Point Anti-Vibration Leveling Feet / Casters (Y: 0.00..0.11)
  // ---------------------------------------------------------------------------
  const baseGroup = new THREE.Group();
  baseGroup.name = 'enclosure-base-frame';

  // Perimeter dark charcoal welded steel rails (leaving center rear open for T5503HS docking!)
  const frontSkirt = helpers.makeRoundedBox(W - 0.04, 0.085, 0.09, 0.01, 2, sharedMaterials.advantestTrimCharcoal);
  frontSkirt.position.set(0, 0.068, halfD - 0.055);
  baseGroup.add(frontSkirt);

  const leftSkirt = helpers.makeRoundedBox(0.09, 0.085, D - 0.16, 0.01, 2, sharedMaterials.advantestTrimCharcoal);
  leftSkirt.position.set(-halfW + 0.055, 0.068, 0);
  baseGroup.add(leftSkirt);

  const rightSkirt = helpers.makeRoundedBox(0.09, 0.085, D - 0.16, 0.01, 2, sharedMaterials.advantestTrimCharcoal);
  rightSkirt.position.set(halfW - 0.055, 0.068, 0);
  baseGroup.add(rightSkirt);

  // Rear left & right plinth stubs (center X: -0.82..+0.82 stays clear for T5503HS manipulator)
  for (const sx of [-1, 1]) {
    const rearStub = helpers.makeRoundedBox(1.06, 0.085, 0.09, 0.01, 2, sharedMaterials.advantestTrimCharcoal);
    rearStub.position.set(sx * 1.35, 0.068, -halfD + 0.055);
    baseGroup.add(rearStub);

    // Lower chassis sub-floor trays under left/right bays
    const subDeck = helpers.makeBox(1.04, 0.03, D - 0.14, sharedMaterials.darkMatte);
    subDeck.position.set(sx * 1.34, 0.095, 0);
    baseGroup.add(subDeck);
  }

  // Front central cross-deck under test-tray zone (Z: +0.06..+0.90)
  const frontDeck = helpers.makeBox(1.76, 0.03, 0.86, sharedMaterials.darkMatte);
  frontDeck.position.set(0, 0.095, 0.48);
  baseGroup.add(frontDeck);

  // 6 heavy-duty leveling feet + machined stainless threaded shafts resting squarely at Y = 0
  const footCoords = [
    [-1.76, 0.84],
    [0.0, 0.84],
    [1.76, 0.84],
    [-1.76, -0.84],
    [-0.90, -0.84],
    [0.90, -0.84],
    [1.76, -0.84],
  ];
  for (const [fx, fz] of footCoords) {
    const pad = helpers.makeCyl(0.055, 0.062, 0.022, 16, sharedMaterials.darkMatte);
    pad.position.set(fx, 0.011, fz);
    baseGroup.add(pad);

    const stem = helpers.makeCyl(0.018, 0.018, 0.045, 12, sharedMaterials.machinedStainless);
    stem.position.set(fx, 0.038, fz);
    baseGroup.add(stem);
  }

  helpers.tagEnclosure(baseGroup, 0.42);
  group.add(baseGroup);

  // ---------------------------------------------------------------------------
  // 2. Dark Charcoal Structural Corner Columns & Frame Beams
  // ---------------------------------------------------------------------------
  const frameGroup = new THREE.Group();
  frameGroup.name = 'enclosure-structural-frame';

  const colPositions = [
    [-halfW + 0.04, halfD - 0.04],
    [halfW - 0.04, halfD - 0.04],
    [-halfW + 0.04, -halfD + 0.04],
    [halfW - 0.04, -halfD + 0.04],
    [-0.82, -halfD + 0.04],
    [0.82, -halfD + 0.04],
    [-halfW + 0.04, 0.04],
    [halfW - 0.04, 0.04],
  ];
  for (const [cx, cz] of colPositions) {
    const col = helpers.makeRoundedBox(0.068, H - 0.14, 0.068, 0.008, 2, sharedMaterials.advantestTrimCharcoal);
    col.position.set(cx, 0.10 + (H - 0.14) * 0.5, cz);
    frameGroup.add(col);
  }

  // Front horizontal waist rail separating lower stacker doors from upper viewing doors
  const waistRail = helpers.makeRoundedBox(W - 0.06, 0.055, 0.055, 0.008, 2, sharedMaterials.advantestTrimCharcoal);
  waistRail.position.set(0, 1.075, halfD - 0.032);
  frameGroup.add(waistRail);

  // Side horizontal mid-rails
  for (const sx of [-1, 1]) {
    const sideMid = helpers.makeBox(0.05, 0.05, D - 0.12, sharedMaterials.advantestTrimCharcoal);
    sideMid.position.set(sx * (halfW - 0.035), 1.075, 0);
    frameGroup.add(sideMid);

    const sideTop = helpers.makeBox(0.055, 0.06, D - 0.08, sharedMaterials.advantestTrimCharcoal);
    sideTop.position.set(sx * (halfW - 0.035), H - 0.05, 0);
    frameGroup.add(sideTop);
  }

  // Rear horizontal docking arch beam (above T5503HS docking bay at Y = 0.89)
  const dockArch = helpers.makeBox(1.68, 0.06, 0.065, sharedMaterials.advantestTrimCharcoal);
  dockArch.position.set(0, 0.89, -halfD + 0.035);
  frameGroup.add(dockArch);

  helpers.tagEnclosure(frameGroup, 0.19);
  group.add(frameGroup);

  // ---------------------------------------------------------------------------
  // 3. Upper Fascia Crown + Advantest Crimson Burgundy Stripe + Crisp Nameplate
  // ---------------------------------------------------------------------------
  const crownGroup = new THREE.Group();
  crownGroup.name = 'enclosure-crown-fascia';

  // Main upper fascia box (Y: 1.92..2.15)
  const frontFascia = helpers.makeRoundedBox(W - 0.02, 0.22, 0.075, 0.014, 3, sharedMaterials.advantestChassisGray);
  frontFascia.position.set(0, 2.035, halfD - 0.038);
  crownGroup.add(frontFascia);

  const rearFascia = helpers.makeRoundedBox(W - 0.02, 0.16, 0.06, 0.012, 2, sharedMaterials.advantestChassisGray);
  rearFascia.position.set(0, 2.065, -halfD + 0.032);
  crownGroup.add(rearFascia);

  // Top roof canopy panel (with recessed thermal service hatches)
  const roofPanel = helpers.makeRoundedBox(W - 0.04, 0.055, D - 0.04, 0.012, 2, sharedMaterials.advantestChassisGray);
  roofPanel.position.set(0, H - 0.028, 0);
  crownGroup.add(roofPanel);

  // Subtle recessed dark roof equipment hatches over Soak / Pusher / Desoak
  for (const hx of [-1.28, 0.0, 1.28]) {
    const hatch = helpers.makeRoundedBox(0.92, 0.022, 0.82, 0.008, 2, sharedMaterials.advantestPanelSilver);
    hatch.position.set(hx, H + 0.004, -0.45);
    crownGroup.add(hatch);
  }

  helpers.tagEnclosure(crownGroup, 0.13);
  group.add(crownGroup);

  // Signature Advantest Crimson Burgundy (#A6192E / advantestCrimson) Perimeter Accent Band
  const brandGroup = new THREE.Group();
  brandGroup.name = 'enclosure-advantest-crimson-stripe';

  const frontCrimsonTop = helpers.makeBox(W + 0.004, 0.036, 0.018, sharedMaterials.advantestCrimson);
  frontCrimsonTop.position.set(0, 2.11, halfD - 0.004);
  brandGroup.add(frontCrimsonTop);

  const frontCrimsonLow = helpers.makeBox(W + 0.004, 0.026, 0.018, sharedMaterials.advantestCrimson);
  frontCrimsonLow.position.set(0, 1.94, halfD - 0.004);
  brandGroup.add(frontCrimsonLow);

  for (const sx of [-1, 1]) {
    const sideCrimson = helpers.makeBox(0.018, 0.052, D + 0.002, sharedMaterials.advantestCrimson);
    sideCrimson.position.set(sx * (halfW - 0.002), 2.055, 0);
    brandGroup.add(sideCrimson);
  }

  const rearCrimson = helpers.makeBox(W + 0.004, 0.042, 0.018, sharedMaterials.advantestCrimson);
  rearCrimson.position.set(0, 2.075, -halfD + 0.004);
  brandGroup.add(rearCrimson);

  // Crisp Advantest M6242P Nameplate centered on front upper fascia
  const nameplateTex = helpers.createAdvantestNameplateTexture();
  ownedTextures.push(nameplateTex);
  const nameplateMat = new THREE.MeshStandardMaterial({
    map: nameplateTex,
    roughness: 0.30,
    metalness: 0.12,
  });
  ownedMaterials.push(nameplateMat);

  const nameplateBack = helpers.makeRoundedBox(1.24, 0.20, 0.014, 0.004, 2, sharedMaterials.advantestTrimCharcoal);
  nameplateBack.position.set(0, 2.035, halfD + 0.002);
  brandGroup.add(nameplateBack);

  const nameplateFace = new THREE.Mesh(new THREE.PlaneGeometry(1.20, 0.18), nameplateMat);
  nameplateFace.position.set(0, 2.035, halfD + 0.011);
  brandGroup.add(nameplateFace);

  helpers.tagEnclosure(brandGroup, 0.28);
  group.add(brandGroup);

  // ---------------------------------------------------------------------------
  // 4. Exterior Side, Rear & Lower Front Cleanroom Service Panels
  // ---------------------------------------------------------------------------
  const shellPanels = new THREE.Group();
  shellPanels.name = 'enclosure-cladding-panels';

  // Left & Right upper & lower exterior panels (with recessed cleanroom panel seams)
  for (const sx of [-1, 1]) {
    // Upper rear thermal side cladding
    const upperRearSide = helpers.makeRoundedBox(0.036, 0.84, 0.94, 0.008, 2, sharedMaterials.advantestChassisGray);
    upperRearSide.position.set(sx * (halfW - 0.022), 1.52, -0.46);
    shellPanels.add(upperRearSide);

    // Upper front side observation window frame + smoked glass
    const upperFrontFrameTop = helpers.makeBox(0.036, 0.06, 0.88, sharedMaterials.advantestChassisGray);
    upperFrontFrameTop.position.set(sx * (halfW - 0.022), 1.90, 0.50);
    shellPanels.add(upperFrontFrameTop);

    const sideGlass = helpers.makeBox(0.014, 0.78, 0.82, sharedMaterials.safetyWindow);
    sideGlass.position.set(sx * (halfW - 0.022), 1.49, 0.50);
    helpers.tagEnclosure(sideGlass, 0.06);
    group.add(sideGlass);

    // Lower front & rear service doors (Medium Tech Gray)
    const lowRearDoor = helpers.makeRoundedBox(0.036, 0.92, 0.92, 0.008, 2, sharedMaterials.advantestPanelSilver);
    lowRearDoor.position.set(sx * (halfW - 0.022), 0.58, -0.46);
    shellPanels.add(lowRearDoor);

    const lowFrontDoor = helpers.makeRoundedBox(0.036, 0.92, 0.88, 0.008, 2, sharedMaterials.advantestPanelSilver);
    lowFrontDoor.position.set(sx * (halfW - 0.022), 0.58, 0.50);
    shellPanels.add(lowFrontDoor);
  }

  // Rear upper 3-chamber service doors (Soak left, Contact center, Desoak right)
  const rearChamberSpecs = [
    { x: -1.32, w: 1.04 },
    { x: 0.0, w: 1.54 },
    { x: 1.32, w: 1.04 },
  ];
  for (const spec of rearChamberSpecs) {
    const door = helpers.makeRoundedBox(spec.w, 1.04, 0.038, 0.008, 2, sharedMaterials.advantestPanelSilver);
    door.position.set(spec.x, 1.46, -halfD + 0.022);
    shellPanels.add(door);

    const handle = helpers.makeBox(0.022, 0.14, 0.024, sharedMaterials.brushedAluminum);
    handle.position.set(spec.x + spec.w * 0.40, 1.44, -halfD - 0.006);
    shellPanels.add(handle);
  }

  // Rear lower left (Utility) & right (PLC) louvered access doors (leaving center docking bay open!)
  const louverTex = helpers.createLouverTexture('#c4ccd6');
  ownedTextures.push(louverTex);
  const louverMat = new THREE.MeshStandardMaterial({
    map: louverTex,
    roughness: 0.42,
    metalness: 0.25,
  });
  ownedMaterials.push(louverMat);

  for (const sx of [-1, 1]) {
    const lowBackDoor = helpers.makeRoundedBox(1.02, 0.78, 0.038, 0.008, 2, sharedMaterials.advantestPanelSilver);
    lowBackDoor.position.set(sx * 1.34, 0.50, -halfD + 0.022);
    shellPanels.add(lowBackDoor);

    const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), louverMat);
    vent.position.set(sx * 1.34, 0.48, -halfD - 0.001);
    vent.rotation.y = Math.PI;
    shellPanels.add(vent);
  }

  // Front lower perimeter framing apron — leaves X: -1.77..+1.77, Y: 0.14..1.04 OPEN
  // so all 9 Front Timing-Belt Elevator Stocker Bays (ST1-ST9) are prominently visible in normal & cutaway views!
  for (const sx of [-1, 1]) {
    const cheekPilaster = helpers.makeRoundedBox(0.11, 0.92, 0.045, 0.008, 2, sharedMaterials.advantestChassisGray);
    cheekPilaster.position.set(sx * 1.835, 0.59, halfD - 0.022);
    shellPanels.add(cheekPilaster);
  }

  // Front lower kickplate & brushed-stainless Tray-Cart Docking Bumper Rail across full stocker frontage
  const kickPlate = helpers.makeBox(3.74, 0.055, 0.028, sharedMaterials.advantestTrimCharcoal);
  kickPlate.position.set(0, 0.118, halfD - 0.008);
  shellPanels.add(kickPlate);

  const cartBumper = helpers.makeCyl(0.016, 0.016, 3.64, 14, sharedMaterials.machinedStainless);
  cartBumper.rotation.z = Math.PI / 2;
  cartBumper.position.set(0, 0.135, halfD + 0.028);
  shellPanels.add(cartBumper);

  for (const bx of [-1.78, -0.88, 0.0, 0.88, 1.78]) {
    const bumperBracket = helpers.makeBox(0.028, 0.036, 0.036, sharedMaterials.advantestTrimCharcoal);
    bumperBracket.position.set(bx, 0.135, halfD + 0.012);
    shellPanels.add(bumperBracket);
  }

  helpers.tagEnclosure(shellPanels, 0.11);
  group.add(shellPanels);

  // ---------------------------------------------------------------------------
  // 5. Twin Large Front Smoked Bronze-Gray Polycarbonate Safety Interlock Doors
  // ---------------------------------------------------------------------------
  const doorsGroup = new THREE.Group();
  doorsGroup.name = 'enclosure-front-safety-doors';

  const doorW = 1.80;
  const doorH = 0.82;
  const doorY = 1.51;
  const doorZ = halfD - 0.018;

  for (const sx of [-1, 1]) {
    const cx = sx * 0.92;

    // Slim dark charcoal perimeter frame around each safety door
    const topBar = helpers.makeBox(doorW, 0.036, 0.032, sharedMaterials.advantestTrimCharcoal);
    topBar.position.set(cx, doorY + doorH * 0.5 - 0.018, doorZ);
    doorsGroup.add(topBar);

    const botBar = helpers.makeBox(doorW, 0.036, 0.032, sharedMaterials.advantestTrimCharcoal);
    botBar.position.set(cx, doorY - doorH * 0.5 + 0.018, doorZ);
    doorsGroup.add(botBar);

    const outerBar = helpers.makeBox(0.036, doorH, 0.032, sharedMaterials.advantestTrimCharcoal);
    outerBar.position.set(cx + sx * (doorW * 0.5 - 0.018), doorY, doorZ);
    doorsGroup.add(outerBar);

    const innerBar = helpers.makeBox(0.032, doorH, 0.032, sharedMaterials.advantestTrimCharcoal);
    innerBar.position.set(cx - sx * (doorW * 0.5 - 0.016), doorY, doorZ);
    doorsGroup.add(innerBar);

    // Smoked bronze-gray polycarbonate glass pane
    const pane = helpers.makeBox(doorW - 0.068, doorH - 0.072, 0.012, sharedMaterials.safetyWindow);
    pane.position.set(cx, doorY, doorZ);
    doorsGroup.add(pane);

    // Brushed stainless ergonomic door handle
    const handleBar = helpers.makeRoundedBox(0.022, 0.24, 0.028, 0.006, 2, sharedMaterials.machinedStainless);
    handleBar.position.set(cx - sx * (doorW * 0.5 - 0.07), doorY - 0.04, doorZ + 0.032);
    doorsGroup.add(handleBar);

    for (const sy of [-1, 1]) {
      const standoff = helpers.makeBox(0.018, 0.018, 0.026, sharedMaterials.advantestTrimCharcoal);
      standoff.position.set(cx - sx * (doorW * 0.5 - 0.07), doorY - 0.04 + sy * 0.095, doorZ + 0.016);
      doorsGroup.add(standoff);
    }

    // SEMI S2 Safety Interlock Magnetic Switch Block at top inner edge
    const interlock = helpers.makeBox(0.055, 0.032, 0.036, sharedMaterials.safetyYellow);
    interlock.position.set(cx - sx * 0.72, doorY + doorH * 0.5 + 0.012, doorZ - 0.008);
    doorsGroup.add(interlock);

    const interlockHead = helpers.makeBox(0.024, 0.024, 0.024, sharedMaterials.emoRed);
    interlockHead.position.set(cx - sx * 0.72, doorY + doorH * 0.5 - 0.016, doorZ - 0.008);
    doorsGroup.add(interlockHead);
  }

  helpers.tagEnclosure(doorsGroup, 0.06);
  group.add(doorsGroup);

  // ---------------------------------------------------------------------------
  // 6. 4-Tier Upgrade Accent Trim (`traceability_rfid_2d` future) + 1.0s Apply Scan-Pulse
  // ---------------------------------------------------------------------------
  const up = resolveUpgradeMaterials(sharedMaterials);

  // Futuristic Violet-Cyan Chassis Accent Trim (shown when traceability_rfid_2d === 'future' or dominant === 'future')
  const futureAccentGroup = new THREE.Group();
  futureAccentGroup.name = 'enclosure-future-accent-trim';
  futureAccentGroup.visible = false;

  const futureTopGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 1.55,
    roughness: 0.20,
    metalness: 0.25,
  });
  ownedMaterials.push(futureTopGlowMat);

  const frontCrownNeon = helpers.makeBox(W + 0.012, 0.020, 0.014, futureTopGlowMat);
  frontCrownNeon.position.set(0, 1.922, halfD + 0.004);
  futureAccentGroup.add(frontCrownNeon);

  for (const sx of [-1, 1]) {
    const cornerNeon = helpers.makeBox(0.016, H - 0.26, 0.016, futureTopGlowMat);
    cornerNeon.position.set(sx * (halfW + 0.002), 1.06, halfD + 0.002);
    futureAccentGroup.add(cornerNeon);

    const sideNeon = helpers.makeBox(0.014, 0.018, D - 0.06, futureTopGlowMat);
    sideNeon.position.set(sx * (halfW + 0.002), 1.922, 0);
    futureAccentGroup.add(sideNeon);
  }
  helpers.tagEnclosure(futureAccentGroup, 0.72);
  group.add(futureAccentGroup);

  // Instant 1.0s Visual Confirmation Scan-Pulse Bar when `simState.appliedAt` updates!
  const scanPulseMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(scanPulseMat);

  const scanPulseBar = new THREE.Mesh(new THREE.BoxGeometry(W + 0.06, 0.048, D + 0.06), scanPulseMat);
  scanPulseBar.position.set(0, 2.12, 0);
  scanPulseBar.visible = false;
  helpers.tagEnclosure(scanPulseBar, 0.85);
  group.add(scanPulseBar);

  let lastAppliedAt = 0;
  let pulseTimer = 0;
  let pulseHex = 0x22d3ee;

  return {
    id: 'exterior-enclosure',
    object3D: group,
    isEnclosure: true,
    update(dt, simState, elapsed) {
      const tiers = getM6242PTiers(simState);
      const traceTier = getTier(tiers, 'traceability_rfid_2d');
      const domTier = getDominantTier(tiers);

      // Show futuristic violet-cyan chassis accent trim on future tier
      const showFutureTrim = traceTier === 'future' || domTier === 'future';
      futureAccentGroup.visible = showFutureTrim;
      if (showFutureTrim && frontCrownNeon.material) {
        frontCrownNeon.material.emissiveIntensity = 1.25 + 0.55 * Math.sin((elapsed || 0) * 3.5);
      }

      // Detect `simState.appliedAt` update -> launch 1.0s sweeping chassis confirmation pulse!
      const appliedAt = simState?.appliedAt ?? simState?.mechatronicsAppliedAt?.m6242p ?? 0;
      if (appliedAt && appliedAt !== lastAppliedAt) {
        lastAppliedAt = appliedAt;
        pulseTimer = 1.0;
        if (domTier === 'future') pulseHex = 0xa855f7;
        else if (domTier === 'available') pulseHex = 0x10b981;
        else if (domTier === 'removed') pulseHex = 0xef4444;
        else pulseHex = 0x38bdf8;
      }

      if (pulseTimer > 0) {
        pulseTimer = Math.max(0, pulseTimer - (dt || 0.016));
        const progress = 1.0 - pulseTimer; // 0 -> 1 over 1.0s
        scanPulseBar.visible = true;
        scanPulseBar.position.y = THREE.MathUtils.lerp(2.12, 0.12, progress);
        const pMat = scanPulseBar.material;
        if (pMat) {
          pMat.color.setHex(pulseHex);
          pMat.opacity = Math.sin(progress * Math.PI) * 0.62;
        }
      } else if (scanPulseBar.visible) {
        scanPulseBar.visible = false;
      }
    },
    dispose() {
      up.dispose();
      for (const tex of ownedTextures) tex.dispose();
      for (const mat of ownedMaterials) mat.dispose();
    },
  };
}
