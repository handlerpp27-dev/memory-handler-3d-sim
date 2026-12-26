import * as THREE from 'three';

/**
 * Reusable OEM-grade SEMES STH-5800 / STH-5600 Mechatronics Builders:
 *  - Heavy Box-Section Iron-Core Linear-Motor Portal Beams + Copper Magnet Stator Tracks + Gold Linear Scales
 *  - Articulated Ribbed U-Loop Cable Drag-Chains (`InstancedMesh`, dynamic U-bend tracking carriage X)
 *  - Wide Flat `4×8 = 32` Precision Z-Plunger Gang Picker Head (`InstancedMesh` plungers + brass bushings +
 *    32 BGA chips + Twin Stacked 16-ch SMC Micro-Solenoid Valve Banks + Pneumatic Pitch Cylinder `KR20160001004A` +
 *    Fanned Blue/Black Pneumatic Tubing Bundles)
 *  - Head-Mounted Downward Vision Auto-Teaching CMOS Camera + Coaxial Ring LED + Green Laser Pod
 *  - Overhead Cleanroom ESD Ionizer Bar
 */

const _dummy = new THREE.Object3D();
const _tmpCol = new THREE.Color();
const _cSlate = new THREE.Color(0x1e293b);

/**
 * Builds twin box-section linear-motor portal gantry beams with gusseted stanchions,
 * exposed alternating copper/dark permanent-magnet stator tracks (`InstancedMesh`),
 * twin chrome THK LM guide rails, and gold optical linear scale tape.
 */
export function buildLinearMotorPortalBeams({
  xMin,
  xMax,
  yBeam = 1.76,
  zFront = 0.78,
  zRear = 0.24,
  sharedMaterials,
  disposables,
  prefix = 'portal',
}) {
  const { helpers } = sharedMaterials;
  const g = new THREE.Group();
  g.name = `${prefix}-portal-frame`;

  const span = xMax - xMin;
  const centerX = (xMin + xMax) * 0.5;

  // Heavy gusseted cast-aluminum end stanchions at xMin and xMax
  for (const sx of [xMin + 0.02, xMax - 0.02]) {
    for (const sz of [zRear - 0.02, zFront + 0.02]) {
      const post = helpers.makeRoundedBox(0.048, 0.24, 0.058, 0.008, 2, sharedMaterials.structuralCharcoal);
      post.position.set(sx, yBeam - 0.03, sz);
      g.add(post);

      // Triangular-style stepped corner stiffener gusset
      const gusset = helpers.makeBox(0.068, 0.085, 0.038, sharedMaterials.semesSilver);
      gusset.position.set(sx + (sx < centerX ? 0.035 : -0.035), yBeam - 0.075, sz);
      g.add(gusset);
    }
    // End tie-bar linking front & rear stanchions
    const tie = helpers.makeBox(0.042, 0.062, zFront - zRear + 0.06, sharedMaterials.structuralCharcoal);
    tie.position.set(sx, yBeam + 0.01, (zFront + zRear) * 0.5);
    g.add(tie);
  }

  // Twin Box-Section Structural Beams + LM Rails + Gold Optical Linear Scale Tape
  const magnetCountPerBeam = 18;
  const magGeo = new THREE.BoxGeometry((span - 0.14) / magnetCountPerBeam * 0.76, 0.028, 0.012);
  const magMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.78, roughness: 0.28 });
  disposables.materials.push(magMat);
  const magnetInst = new THREE.InstancedMesh(magGeo, magMat, magnetCountPerBeam * 2);
  magnetInst.name = `${prefix}-linear-motor-magnets`;
  const cCopper = new THREE.Color(0xc2713a);
  const cFerrite = new THREE.Color(0x1f2937);

  let mIdx = 0;
  for (const [bIdx, bz] of [zRear, zFront].entries()) {
    const innerSign = bIdx === 0 ? 1 : -1;

    // Main silver box-section extrusion body
    const core = helpers.makeRoundedBox(span, 0.086, 0.064, 0.010, 2, sharedMaterials.semesSilver);
    core.position.set(centerX, yBeam, bz);
    g.add(core);

    // Anodized-blue outer side fascia + SEMES cobalt-blue top crown strip
    const fascia = helpers.makeBox(span - 0.02, 0.044, 0.010, sharedMaterials.anodizedBlue);
    fascia.position.set(centerX, yBeam, bz - innerSign * 0.034);
    g.add(fascia);

    const topTrim = helpers.makeBox(span - 0.02, 0.014, 0.068, sharedMaterials.semesBlue);
    topTrim.position.set(centerX, yBeam + 0.046, bz);
    g.add(topTrim);

    // Twin precision chrome THK/NSK LM guide rails (upper & lower face)
    const railLow = helpers.makeBox(span - 0.06, 0.016, 0.018, sharedMaterials.polishedChrome);
    railLow.position.set(centerX, yBeam - 0.046, bz);
    g.add(railLow);

    const railInner = helpers.makeBox(span - 0.06, 0.014, 0.014, sharedMaterials.polishedChrome);
    railInner.position.set(centerX, yBeam + 0.026, bz + innerSign * 0.032);
    g.add(railInner);

    // Gold optical linear encoder scale strip running full X span
    const scaleTape = helpers.makeBox(span - 0.10, 0.010, 0.004, sharedMaterials.gold);
    scaleTape.position.set(centerX, yBeam - 0.024, bz - innerSign * 0.034);
    g.add(scaleTape);

    // Exposed permanent-magnet linear-motor stator track along inner face
    for (let i = 0; i < magnetCountPerBeam; i++) {
      const mx = xMin + 0.09 + ((i + 0.5) / magnetCountPerBeam) * (span - 0.18);
      _dummy.position.set(mx, yBeam - 0.004, bz + innerSign * 0.033);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      magnetInst.setMatrixAt(mIdx, _dummy.matrix);
      magnetInst.setColorAt(mIdx, i % 2 === 0 ? cCopper : cFerrite);
      mIdx++;
    }
  }
  magnetInst.instanceMatrix.needsUpdate = true;
  if (magnetInst.instanceColor) magnetInst.instanceColor.needsUpdate = true;
  g.add(magnetInst);

  return g;
}

/**
 * Builds twin parallel articulated ribbed U-loop cable drag-chains (power/encoder + pneumatic)
 * using a single GPU-efficient `InstancedMesh` whose U-bend dynamically tracks carriage X.
 */
export function buildArticulatedDragChain({
  anchorX,
  direction = 1, // +1 extends toward +X from anchorX; -1 extends toward -X
  yBase = 1.828,
  zA = 0.185,
  zB = 0.245,
  troughMinX,
  troughMaxX,
  sharedMaterials,
  disposables,
  name = 'drag-chain',
}) {
  const { helpers } = sharedMaterials;
  const g = new THREE.Group();
  g.name = name;

  const troughW = troughMaxX - troughMinX;
  const troughCX = (troughMinX + troughMaxX) * 0.5;

  // Dual anodized cable guide troughs riding atop the rear portal beam
  for (const tz of [zA, zB]) {
    const trough = helpers.makeBox(troughW, 0.018, 0.042, sharedMaterials.darkMatte);
    trough.position.set(troughCX, yBase - 0.012, tz);
    g.add(trough);
  }

  // Single InstancedMesh for ALL ribbed chain links across BOTH parallel chains (2 × 24 = 48 links -> 1 draw call!)
  const LINKS_PER_CHAIN = 24;
  const TOTAL_LINKS = LINKS_PER_CHAIN * 2;
  const linkGeo = new THREE.BoxGeometry(0.026, 0.022, 0.034);
  const linkMat = new THREE.MeshStandardMaterial({
    color: 0x1a202c,
    metalness: 0.20,
    roughness: 0.62,
  });
  disposables.materials.push(linkMat);
  const linksInst = new THREE.InstancedMesh(linkGeo, linkMat, TOTAL_LINKS);
  linksInst.name = `${name}-links-inst`;
  g.add(linksInst);

  const zOffsets = [zA, zB];
  const bendRadius = 0.028;

  function update(carriageX) {
    // Bend apex sits cleanly halfway between anchor and carriage, clamped outside carriage
    const span = Math.max(0.18, direction * (carriageX - anchorX));
    const loopEnd = anchorX + direction * (span * 0.55 + 0.14);
    const clampedBendX = THREE.MathUtils.clamp(loopEnd, troughMinX + 0.06, troughMaxX - 0.06);

    let idx = 0;
    for (let c = 0; c < 2; c++) {
      const lz = zOffsets[c];
      for (let i = 0; i < LINKS_PER_CHAIN; i++) {
        let lx, ly, rotZ = 0;
        if (i < 9) {
          // Lower stationary run inside trough (anchorX -> clampedBendX)
          const t = i / 8;
          lx = THREE.MathUtils.lerp(anchorX, clampedBendX, t);
          ly = yBase + 0.008;
        } else if (i < 15) {
          // 6-link semicircular 180° U-loop bend at clampedBendX
          const t = (i - 9) / 5;
          const ang = -Math.PI * 0.5 + t * Math.PI;
          lx = clampedBendX + direction * Math.cos(ang) * bendRadius;
          ly = yBase + 0.008 + bendRadius + Math.sin(ang) * bendRadius;
          rotZ = direction * (ang + Math.PI * 0.5);
        } else {
          // Upper moving run (clampedBendX -> carriageX)
          const t = (i - 15) / 8;
          lx = THREE.MathUtils.lerp(clampedBendX, carriageX, t);
          ly = yBase + 0.008 + bendRadius * 2;
        }
        _dummy.position.set(lx, ly, lz);
        _dummy.rotation.set(0, 0, rotZ);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        linksInst.setMatrixAt(idx++, _dummy.matrix);
      }
    }
    linksInst.instanceMatrix.needsUpdate = true;
  }

  update(anchorX + direction * 0.45);
  return { group: g, update };
}

/**
 * Builds a realistic SEMES Head-Mounted Downward Vision Auto-Teaching CMOS Camera +
 * Telecentric Lens + Coaxial Ring LED + Green Triangulation Laser Pod bolted directly
 * onto the front shoulder of a multi-picker head.
 */
export function buildHeadMountedVisionPod({
  side = 1, // +1 right shoulder (input-picker), -1 left shoulder (output-picker)
  sharedMaterials,
  disposables,
  name = 'head-vision-pod',
}) {
  const { helpers } = sharedMaterials;
  const pod = new THREE.Group();
  pod.name = name;
  pod.position.set(side * 0.195, -0.015, 0.072);

  // Machined mounting bracket bolting pod to gang head shoulder
  const bracket = helpers.makeBox(0.052, 0.022, 0.044, sharedMaterials.brushedAluminum);
  bracket.position.set(-side * 0.022, 0.024, -0.018);
  pod.add(bracket);

  // Industrial CMOS Camera Housing + SEMES blue accent band
  const camBody = helpers.makeRoundedBox(0.052, 0.058, 0.052, 0.006, 2, sharedMaterials.darkMatte);
  pod.add(camBody);

  const camStripe = helpers.makeBox(0.055, 0.012, 0.055, sharedMaterials.semesBlue);
  camStripe.position.set(0, 0.018, 0);
  pod.add(camStripe);

  // Downward Stepped Telecentric C-Mount Lens Barrel
  const lensUpper = helpers.makeCyl(0.014, 0.016, 0.028, 16, sharedMaterials.brushedAluminum);
  lensUpper.position.set(0, -0.040, 0);
  pod.add(lensUpper);

  const lensLower = helpers.makeCyl(0.011, 0.013, 0.024, 16, sharedMaterials.polishedChrome);
  lensLower.position.set(0, -0.062, 0);
  pod.add(lensLower);

  // Always-lit miniature Coaxial Ring LED
  const ringMat = helpers.createLedMaterial(0x10b981, 1.45);
  disposables.materials.push(ringMat);
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 10, 22), ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.set(0, -0.072, 0);
  ringMesh.name = `${name}-ring-led`;
  pod.add(ringMesh);

  // Side-Bolted Laser Displacement / Fiducial Height Sensor Pod
  const laserBox = helpers.makeRoundedBox(0.026, 0.044, 0.032, 0.004, 2, sharedMaterials.structuralCharcoal);
  laserBox.position.set(side * 0.036, -0.008, 0);
  pod.add(laserBox);

  const laserEmitMat = helpers.createLedMaterial(0x22c55e, 1.8);
  disposables.materials.push(laserEmitMat);
  const laserEmit = helpers.makeCyl(0.006, 0.006, 0.008, 10, laserEmitMat, `${name}-laser-aperture`);
  laserEmit.position.set(side * 0.036, -0.032, 0);
  pod.add(laserEmit);

  // Crisp Vertical Green Triangulation Laser Beam + Projected Fiducial Target Dot
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(beamMat);
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.42, 8), beamMat);
  laserBeam.position.set(side * 0.036, -0.24, 0);
  laserBeam.name = `${name}-laser-beam`;
  pod.add(laserBeam);

  const dotMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(dotMat);
  const laserDot = new THREE.Mesh(new THREE.RingGeometry(0.005, 0.015, 16), dotMat);
  laserDot.rotation.x = -Math.PI / 2;
  laserDot.position.set(side * 0.036, -0.445, 0);
  laserDot.name = `${name}-laser-dot`;
  pod.add(laserDot);

  function update(dt, { active, autoTeaching, emo, worldHeadY, targetDeckY = 1.155 }) {
    const heightSpan = Math.max(0.08, worldHeadY - 0.045 - targetDeckY);
    laserBeam.scale.y = heightSpan / 0.42;
    laserBeam.position.y = -0.035 - heightSpan * 0.5;
    laserDot.position.y = -0.035 - heightSpan + 0.004;

    const showLaser = !emo && (autoTeaching || active);
    laserBeam.visible = showLaser;
    laserDot.visible = showLaser;

    if (ringMesh.material?.emissive) {
      if (emo) {
        ringMesh.material.emissive.setHex(0xef4444);
        ringMesh.material.emissiveIntensity = 0.5;
      } else {
        ringMesh.material.emissive.setHex(autoTeaching ? 0x22c55e : 0x38bdf8);
        ringMesh.material.emissiveIntensity = autoTeaching ? 2.4 : active ? 1.85 : 0.95;
      }
    }
    if (laserBeam.material) {
      laserBeam.material.opacity = autoTeaching ? 0.72 : 0.34;
    }
    if (laserDot.material) {
      laserDot.material.opacity = autoTeaching ? 0.95 : 0.65;
    }
  }

  return { group: pod, update };
}

/**
 * Builds a wide, flat, low-CG SEMES `4×8 = 32` Precision Z-Plunger Gang Picker Head
 * (representing SEMES 32/64-Picker Multi-P&P class):
 *  - Machined aluminum gang chassis + twin shoulder Z linear actuators
 *  - Twin stacked 16-channel SMC Micro-Solenoid Valve & Vacuum Ejector Manifold Banks (`InstancedMesh`)
 *  - 4 Row-level glowing SMC Vacuum/BIN Status LED strips
 *  - Fanned curved Ø4mm blue/black pneumatic tubing bundles (`makePipe`)
 *  - Pneumatic variable-pitch cylinder & sliding cam rails (`KR20160001004A`)
 *  - `4×8 = 32` precision stainless Z-plungers + brass bushings + suction tips (`InstancedMesh`)
 *  - `4×8 = 32` carried BGA memory packages (`InstancedMesh`) supporting per-row selective-vacuum drop!
 */
export function buildMultiPicker32Head({
  isOutput = false,
  sharedMaterials,
  disposables,
  prefix = 'picker32',
}) {
  const { helpers } = sharedMaterials;
  const yzHead = new THREE.Group();
  yzHead.name = `${prefix}-yz-head`;

  // --- 1. Wide Flat Low-CG Machined Gang Chassis (0.34m W x 0.095m H x 0.21m D) ---
  const chassis = helpers.makeRoundedBox(0.34, 0.092, 0.21, 0.010, 2, sharedMaterials.brushedAluminum);
  yzHead.add(chassis);

  // Signature SEMES Cobalt-Blue front fascia trim
  const frontTrim = helpers.makeBox(0.344, 0.030, 0.012, sharedMaterials.semesBlue);
  frontTrim.position.set(0, 0.016, 0.104);
  yzHead.add(frontTrim);

  // Twin Left & Right Z-Axis Servo Linear Actuators on head shoulders
  for (const sx of [-0.145, 0.145]) {
    const zMotor = helpers.makeRoundedBox(0.048, 0.115, 0.052, 0.008, 2, sharedMaterials.anodizedBlue);
    zMotor.position.set(sx, 0.072, -0.055);
    yzHead.add(zMotor);

    const encoderCap = helpers.makeCyl(0.016, 0.018, 0.022, 12, sharedMaterials.darkMatte);
    encoderCap.position.set(sx, 0.140, -0.055);
    yzHead.add(encoderCap);
  }

  // --- 2. Twin Stacked 16-Channel SMC Micro-Solenoid Valve & Vacuum Ejector Manifold Banks (32 ch!) ---
  const smcGroup = new THREE.Group();
  smcGroup.name = `${prefix}-smc-valve-banks`;
  smcGroup.position.set(0, 0.068, 0.015);

  const coilGeo = new THREE.BoxGeometry(0.013, 0.028, 0.026);
  const coilMat = new THREE.MeshStandardMaterial({ color: 0x161b24, metalness: 0.22, roughness: 0.55 });
  const tabGeo = new THREE.BoxGeometry(0.007, 0.008, 0.007);
  const tabMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.12, roughness: 0.35 });
  disposables.materials.push(coilMat, tabMat);

  const coilsInst = new THREE.InstancedMesh(coilGeo, coilMat, 32);
  const tabsInst = new THREE.InstancedMesh(tabGeo, tabMat, 32);
  let vIdx = 0;

  for (const [bankIdx, bz] of [-0.036, 0.036].entries()) {
    const manifold = helpers.makeBox(0.285, 0.022, 0.038, sharedMaterials.machinedStainless);
    manifold.position.set(0, 0.0, bz);
    smcGroup.add(manifold);

    for (let c = 0; c < 16; c++) {
      const vx = ((c + 0.5) / 16 - 0.5) * 0.268;
      _dummy.position.set(vx, 0.022, bz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      coilsInst.setMatrixAt(vIdx, _dummy.matrix);

      _dummy.position.set(vx, 0.038, bz + (bankIdx === 0 ? -0.006 : 0.006));
      _dummy.updateMatrix();
      tabsInst.setMatrixAt(vIdx, _dummy.matrix);
      vIdx++;
    }
  }
  coilsInst.instanceMatrix.needsUpdate = true;
  tabsInst.instanceMatrix.needsUpdate = true;
  smcGroup.add(coilsInst, tabsInst);
  yzHead.add(smcGroup);

  // 4 Row-Level Glowing SMC Valve / Vacuum / BIN Status LED Bars on front face
  const rowLedMeshes = [];
  const defaultRowColors = isOutput
    ? [0x22c55e, 0x22c55e, 0xf59e0b, 0xef4444]
    : [0x00e5ff, 0x38bdf8, 0x38bdf8, 0x00e5ff];

  for (let r = 0; r < 4; r++) {
    const lMat = helpers.createLedMaterial(defaultRowColors[r], 1.25);
    disposables.materials.push(lMat);
    const bar = helpers.makeBox(0.068, 0.018, 0.014, lMat, `${prefix}-row-led-${r}`);
    bar.position.set((r - 1.5) * 0.078, -0.018, 0.106);
    yzHead.add(bar);
    rowLedMeshes.push(bar);
  }

  // Fanned Curved Ø4mm Blue & Black Pneumatic Tubing Bundles arching from SMC manifolds to upper carriage
  for (let i = 0; i < 6; i++) {
    const tx = (i - 2.5) * 0.044;
    const isBlue = i % 2 === 0;
    const tube = helpers.makePipe(
      [
        [tx, 0.095, 0.015 + (isBlue ? 0.028 : -0.028)],
        [tx * 1.05, 0.175, -0.04],
        [tx * 0.72, 0.195, -0.14],
        [tx * 0.45, 0.125, -0.22],
      ],
      0.0046,
      isBlue ? sharedMaterials.pneumaticBlue : sharedMaterials.cableBlack,
      14
    );
    yzHead.add(tube);
  }

  // --- 3. Z-Plunger Block + Pneumatic Variable-Pitch Cylinder (`KR20160001004A`) + 32 Plungers (`4×8`) ---
  const zPlunger = new THREE.Group();
  zPlunger.name = `${prefix}-z-plunger`;
  zPlunger.position.set(0, -0.065, 0);

  // 4 Precision Chrome Vertical Guide Rods spanning into head shoulders
  for (const [rx, rz] of [[-0.14, -0.06], [0.14, -0.06], [-0.14, 0.06], [0.14, 0.06]]) {
    const rod = helpers.makeCyl(0.0075, 0.0075, 0.40, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 0.17, rz);
    zPlunger.add(rod);
  }

  // Lower variable-pitch carriage frame + pneumatic pitch-conversion cylinder on left/right edges
  const pitchFrame = helpers.makeRoundedBox(0.32, 0.022, 0.22, 0.005, 2, sharedMaterials.structuralCharcoal);
  pitchFrame.position.set(0, -0.015, 0);
  zPlunger.add(pitchFrame);

  for (const sx of [-0.168, 0.168]) {
    // Miniature pneumatic pitch cylinder (KR20160001004A)
    const pCyl = helpers.makeCyl(0.012, 0.012, 0.11, 12, sharedMaterials.anodizedBlue);
    pCyl.rotation.x = Math.PI / 2;
    pCyl.position.set(sx, -0.015, -0.03);
    zPlunger.add(pCyl);

    const pRod = helpers.makeCyl(0.005, 0.005, 0.17, 10, sharedMaterials.polishedChrome);
    pRod.rotation.x = Math.PI / 2;
    pRod.position.set(sx, -0.015, 0.02);
    zPlunger.add(pRod);
  }

  // 4 Sliding Variable-Pitch Cross-Bars (fan out along Z dynamically in flight!)
  const pitchBars = [];
  for (let r = 0; r < 4; r++) {
    const bar = helpers.makeBox(0.30, 0.012, 0.018, sharedMaterials.machinedStainless);
    bar.position.set(0, -0.032, (r - 1.5) * 0.042);
    zPlunger.add(bar);
    pitchBars.push(bar);
  }

  // InstancedMesh for 32 (4x8) Stainless Z-Plunger Shafts + 32 Brass Compliance Bushings + 32 Carried BGA Chips!
  const ROWS = 4;
  const COLS = 8;
  const COUNT = ROWS * COLS;

  const shaftGeo = new THREE.CylinderGeometry(0.0042, 0.0032, 0.072, 8);
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.90, roughness: 0.16 });
  const bushGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.018, 10);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xcaa24b, metalness: 0.86, roughness: 0.25 });
  const chipGeo = new THREE.BoxGeometry(0.022, 0.0075, 0.024);
  const chipMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.24,
    roughness: 0.34,
  });
  disposables.materials.push(shaftMat, bushMat, chipMat);

  const shaftsInst = new THREE.InstancedMesh(shaftGeo, shaftMat, COUNT);
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, COUNT);
  const chipsInst = new THREE.InstancedMesh(chipGeo, chipMat, COUNT);
  shaftsInst.name = `${prefix}-32-plungers`;
  bushInst.name = `${prefix}-32-bushings`;
  chipsInst.name = `${prefix}-32-chips`;
  zPlunger.add(shaftsInst, bushInst, chipsInst);

  yzHead.add(zPlunger);

  // Head-Mounted Downward Vision Auto-Teaching Camera + Green Laser Pod
  const visionPod = buildHeadMountedVisionPod({
    side: isOutput ? -1 : 1,
    sharedMaterials,
    disposables,
    name: `${prefix}-vision-pod`,
  });
  yzHead.add(visionPod.group);

  /**
   * Updates the 4×8=32 gang plungers, live variable-pitch expansion, per-row independent Z-stroke,
   * and per-row selective-vacuum chip visibility & color!
   *
   * @param {object} opts
   * @param {number} opts.pitchFactor - 0 = tight JEDEC pitch (0.036m), 1 = wide Test Tray pitch (0.052m)
   * @param {number[]} opts.rowDrops - 4-element extra local Z-drop per row (0..0.045m for selective release)
   * @param {boolean[]} opts.rowHolding - 4-element boolean whether each row is vacuum-holding BGA chips
   * @param {number[]} opts.rowColors - 4-element hex colors for chips & SMC row LEDs
   * @param {boolean} opts.emo
   */
  function updateGang({ pitchFactor = 0.5, rowDrops, rowHolding, rowColors, emo = false }) {
    const pitchZ = THREE.MathUtils.lerp(0.036, 0.052, pitchFactor);
    const pitchX = THREE.MathUtils.lerp(0.032, 0.037, pitchFactor);

    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      const rz = (r - 1.5) * pitchZ;
      const rDrop = rowDrops ? rowDrops[r] : 0;
      const holding = rowHolding ? rowHolding[r] : false;
      const rHex = rowColors ? rowColors[r] : defaultRowColors[r];

      pitchBars[r].position.z = rz;

      // Update row-level SMC status LED
      const led = rowLedMeshes[r];
      if (led.material?.emissive) {
        if (emo) {
          led.material.emissive.setHex(0xef4444);
          led.material.emissiveIntensity = 1.4;
        } else {
          led.material.color.setHex(rHex);
          led.material.emissive.setHex(rHex);
          led.material.emissiveIntensity = holding ? 1.85 : 0.45;
        }
      }

      _tmpCol.setHex(rHex);
      if (!isOutput) {
        _tmpCol.setHex(0x38bdf8).lerp(_cSlate, 0.42);
      }

      for (let c = 0; c < COLS; c++) {
        const cx = (c - 3.5) * pitchX;

        // Brass bushing
        _dummy.position.set(cx, -0.042, rz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        bushInst.setMatrixAt(idx, _dummy.matrix);

        // Stainless Z-plunger shaft (strokes down individually for selective BIN release!)
        _dummy.position.set(cx, -0.072 - rDrop, rz);
        _dummy.updateMatrix();
        shaftsInst.setMatrixAt(idx, _dummy.matrix);

        // Vacuum-held BGA memory chip under each plunger tip
        if (holding) {
          _dummy.position.set(cx, -0.112 - rDrop, rz);
          _dummy.scale.set(1, 1, 1);
        } else {
          _dummy.position.set(cx, -0.04, rz);
          _dummy.scale.set(0.0001, 0.0001, 0.0001);
        }
        _dummy.updateMatrix();
        chipsInst.setMatrixAt(idx, _dummy.matrix);
        chipsInst.setColorAt(idx, _tmpCol);
        idx++;
      }
    }

    bushInst.instanceMatrix.needsUpdate = true;
    shaftsInst.instanceMatrix.needsUpdate = true;
    chipsInst.instanceMatrix.needsUpdate = true;
    if (chipsInst.instanceColor) chipsInst.instanceColor.needsUpdate = true;
  }

  return { yzHead, zPlunger, visionPod, updateGang };
}

/**
 * Builds an Overhead Cleanroom ESD Ionizer Bar mounted inside the front viewing window
 * (`Y = 1.66, Z = +0.86`, clear of all moving carriages at `Z <= 0.80`).
 */
export function buildEsdIonizerBar({
  xMin,
  xMax,
  y = 1.66,
  z = 0.865,
  sharedMaterials,
  disposables,
  name = 'esd-ionizer-bar',
}) {
  const { helpers } = sharedMaterials;
  const bar = new THREE.Group();
  bar.name = name;

  const span = xMax - xMin;
  const cx = (xMin + xMax) * 0.5;

  const body = helpers.makeRoundedBox(span, 0.028, 0.028, 0.006, 2, sharedMaterials.semesWhite);
  body.position.set(cx, y, z);
  bar.add(body);

  // SEMES cobalt-blue end caps
  for (const ex of [xMin + 0.015, xMax - 0.015]) {
    const cap = helpers.makeBox(0.032, 0.032, 0.032, sharedMaterials.semesBlue);
    cap.position.set(ex, y, z);
    bar.add(cap);
  }

  // Row of downward-pointing stainless HV emitter needles
  const needleCount = Math.max(4, Math.floor(span / 0.16));
  for (let i = 0; i < needleCount; i++) {
    const nx = xMin + 0.08 + (i / Math.max(1, needleCount - 1)) * (span - 0.16);
    const needle = helpers.makeCyl(0.0022, 0.0008, 0.018, 6, sharedMaterials.polishedChrome);
    needle.position.set(nx, y - 0.020, z);
    bar.add(needle);
  }

  // Green HV Ion-Balance status LED
  const hvLedMat = helpers.createLedMaterial(0x22c55e, 1.3);
  disposables.materials.push(hvLedMat);
  const hvLed = helpers.makeBox(0.042, 0.010, 0.008, hvLedMat, `${name}-hv-led`);
  hvLed.position.set(cx, y, z + 0.016);
  bar.add(hvLed);

  return bar;
}
