import * as THREE from 'three';
import { resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Reusable OEM-grade SEMES STH-5800 / STH-5600 Mechatronics Builders
 * with full 4-tier (`removed` | `baseline` | `available` | `future`) live 3D hardware switching:
 *  - `gantry_drive`: Matte belt-stepper (removed) / Iron-core linear motor (baseline) /
 *                    Glowing emerald coreless linear motor (available) /
 *                    Violet-cyan 6-DOF MagLev Planar Stator Tile Deck + hovering carrier plasma (future)
 *  - `nozzle_z_pitch`: Grey pneumatic cylinders locked pitch (removed) / OEM pneumatic pitch (baseline) /
 *                      Emerald VCM soft-landing coils (available) / Violet-titanium piezo nozzle rings (future)
 *  - `vacuum_valve_sensor`: Bulky shared grey switch + red alert (removed) / Twin 16-ch SMC banks (baseline) /
 *                           Emerald MEMS flow strips (available) / Slim 0.4ms nozzle-tip piezo collars (future)
 *  - `vision_autoteach`: Blank cover plate (removed) / CMOS + green laser (baseline) /
 *                        Emerald 200fps strobe (available) / Violet-cyan AI volumetric laser (future)
 */

const _dummy = new THREE.Object3D();
const _tmpCol = new THREE.Color();
const _cSlate = new THREE.Color(0x1e293b);

/**
 * Builds twin box-section linear-motor portal gantry beams with 4-tier drive hardware:
 *  - `removed`: matte belt-stepper drive block + amber warning LED
 *  - `baseline`: OEM iron-core copper/ferrite linear-motor magnet stator track
 *  - `available`: glowing emerald coreless linear-motor strips + illuminated 0.1µm optical scale
 *  - `future`: hides mechanical overhead rails & reveals a 6-DOF violet-cyan MagLev Planar Stator Tile Deck!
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
  const up = resolveUpgradeMaterials(sharedMaterials, disposables);
  const g = new THREE.Group();
  g.name = `${prefix}-portal-frame`;

  const span = xMax - xMin;
  const centerX = (xMin + xMax) * 0.5;

  // --- Mechanical Portal Sub-Group (visible on removed / baseline / available; streamlined/hidden on future MagLev!) ---
  const mechPortal = new THREE.Group();
  mechPortal.name = `${prefix}-mech-portal`;

  for (const sx of [xMin + 0.02, xMax - 0.02]) {
    for (const sz of [zRear - 0.02, zFront + 0.02]) {
      const post = helpers.makeRoundedBox(0.048, 0.24, 0.058, 0.008, 2, sharedMaterials.structuralCharcoal);
      post.position.set(sx, yBeam - 0.03, sz);
      mechPortal.add(post);

      const gusset = helpers.makeBox(0.068, 0.085, 0.038, sharedMaterials.semesSilver);
      gusset.position.set(sx + (sx < centerX ? 0.035 : -0.035), yBeam - 0.075, sz);
      mechPortal.add(gusset);
    }
    const tie = helpers.makeBox(0.042, 0.062, zFront - zRear + 0.06, sharedMaterials.structuralCharcoal);
    tie.position.set(sx, yBeam + 0.01, (zFront + zRear) * 0.5);
    mechPortal.add(tie);
  }

  const magnetCountPerBeam = 18;
  const magGeo = new THREE.BoxGeometry(((span - 0.14) / magnetCountPerBeam) * 0.76, 0.028, 0.012);
  const magMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.78, roughness: 0.28 });
  disposables.materials.push(magMat);
  const magnetInst = new THREE.InstancedMesh(magGeo, magMat, magnetCountPerBeam * 2);
  magnetInst.name = `${prefix}-linear-motor-magnets`;
  const cCopper = new THREE.Color(0xc2713a);
  const cFerrite = new THREE.Color(0x1f2937);

  let mIdx = 0;
  for (const [bIdx, bz] of [zRear, zFront].entries()) {
    const innerSign = bIdx === 0 ? 1 : -1;

    const core = helpers.makeRoundedBox(span, 0.086, 0.064, 0.010, 2, sharedMaterials.semesSilver);
    core.position.set(centerX, yBeam, bz);
    mechPortal.add(core);

    const fascia = helpers.makeBox(span - 0.02, 0.044, 0.010, sharedMaterials.anodizedBlue);
    fascia.position.set(centerX, yBeam, bz - innerSign * 0.034);
    mechPortal.add(fascia);

    const topTrim = helpers.makeBox(span - 0.02, 0.014, 0.068, sharedMaterials.semesBlue);
    topTrim.position.set(centerX, yBeam + 0.046, bz);
    mechPortal.add(topTrim);

    const railLow = helpers.makeBox(span - 0.06, 0.016, 0.018, sharedMaterials.polishedChrome);
    railLow.position.set(centerX, yBeam - 0.046, bz);
    mechPortal.add(railLow);

    const railInner = helpers.makeBox(span - 0.06, 0.014, 0.014, sharedMaterials.polishedChrome);
    railInner.position.set(centerX, yBeam + 0.026, bz + innerSign * 0.032);
    mechPortal.add(railInner);

    const scaleTape = helpers.makeBox(span - 0.10, 0.010, 0.004, sharedMaterials.gold);
    scaleTape.position.set(centerX, yBeam - 0.024, bz - innerSign * 0.034);
    mechPortal.add(scaleTape);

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
  mechPortal.add(magnetInst);

  // --- Tier `removed`: Simple Matte Belt-Stepper Drive Block + Amber Warning Beacon ---
  const removedGroup = new THREE.Group();
  removedGroup.name = `${prefix}-drive-removed`;
  removedGroup.visible = false;

  const stepperBlock = helpers.makeRoundedBox(0.14, 0.12, 0.12, 0.008, 2, up.removedSteel);
  stepperBlock.position.set(xMin + 0.10, yBeam + 0.05, zRear);
  removedGroup.add(stepperBlock);

  const beltStrip = helpers.makeBox(span - 0.16, 0.024, 0.014, sharedMaterials.cableBlack);
  beltStrip.position.set(centerX, yBeam + 0.01, zFront + 0.038);
  removedGroup.add(beltStrip);

  const warnLedMat = helpers.createLedMaterial(0xf59e0b, 1.5);
  disposables.materials.push(warnLedMat);
  const warnBeacon = helpers.makeCyl(0.022, 0.022, 0.045, 14, warnLedMat, `${prefix}-drive-warn-led`);
  warnBeacon.position.set(xMin + 0.10, yBeam + 0.135, zRear);
  removedGroup.add(warnBeacon);
  mechPortal.add(removedGroup);

  // --- Tier `available` (TRL 9): Glowing Emerald Coreless Linear-Motor Strips + 0.1µm Scale Glow ---
  const availGroup = new THREE.Group();
  availGroup.name = `${prefix}-drive-available`;
  availGroup.visible = false;
  for (const [bIdx, bz] of [zRear, zFront].entries()) {
    const innerSign = bIdx === 0 ? 1 : -1;
    const emStator = helpers.makeBox(span - 0.10, 0.032, 0.016, up.availableEmerald);
    emStator.position.set(centerX, yBeam - 0.004, bz + innerSign * 0.036);
    availGroup.add(emStator);

    const emScale = helpers.makeBox(span - 0.08, 0.014, 0.012, up.availableGlow);
    emScale.position.set(centerX, yBeam - 0.026, bz - innerSign * 0.039);
    availGroup.add(emScale);

    const emCrown = helpers.makeBox(span - 0.04, 0.016, 0.020, up.availableGlow);
    emCrown.position.set(centerX, yBeam + 0.056, bz);
    availGroup.add(emCrown);
  }
  mechPortal.add(availGroup);
  g.add(mechPortal);

  // --- Tier `future`: Illuminated Violet-Cyan 6-DOF MagLev Planar Stator Tile Deck ---
  const maglevGroup = new THREE.Group();
  maglevGroup.name = `${prefix}-drive-future-maglev`;
  maglevGroup.visible = false;

  // Sleek carbon-titanium overhead planar stator slab suspending the hovering contactless 6-DOF carrier
  const statorSlab = helpers.makeRoundedBox(span, 0.042, zFront - zRear + 0.14, 0.012, 2, up.maglevDeck);
  statorSlab.position.set(centerX, yBeam + 0.03, (zFront + zRear) * 0.5);
  maglevGroup.add(statorSlab);

  // Illuminated violet electromagnetic coil tile matrix on underside of stator slab (InstancedMesh!)
  const tileCols = 10;
  const tileRows = 4;
  const tileW = (span - 0.10) / tileCols * 0.84;
  const tileD = (zFront - zRear + 0.06) / tileRows * 0.82;
  const tileGeo = new THREE.BoxGeometry(tileW, 0.010, tileD);
  const tileInst = new THREE.InstancedMesh(tileGeo, up.maglevCoil, tileCols * tileRows);
  tileInst.name = `${prefix}-maglev-coils`;
  let tIdx = 0;
  for (let r = 0; r < tileRows; r++) {
    for (let c = 0; c < tileCols; c++) {
      const tx = xMin + 0.05 + ((c + 0.5) / tileCols) * (span - 0.10);
      const tz = zRear - 0.03 + ((r + 0.5) / tileRows) * (zFront - zRear + 0.06);
      _dummy.position.set(tx, yBeam + 0.004, tz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      tileInst.setMatrixAt(tIdx++, _dummy.matrix);
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  maglevGroup.add(tileInst);

  // Glowing cyan electromagnetic containment rails along front & rear edges of MagLev deck
  for (const ez of [zRear - 0.065, zFront + 0.065]) {
    const edgeGlow = helpers.makeBox(span, 0.016, 0.016, up.laserCyan);
    edgeGlow.position.set(centerX, yBeam + 0.03, ez);
    maglevGroup.add(edgeGlow);
  }

  // Lower deck-level violet-cyan planar MagLev guidance strip across the handling floor (Y = 1.185, Z = +0.51)
  const lowerFieldGrid = new THREE.Mesh(
    new THREE.PlaneGeometry(span - 0.06, 0.44, 12, 4),
    up.hologramGrid
  );
  lowerFieldGrid.rotation.x = -Math.PI / 2;
  lowerFieldGrid.position.set(centerX, 1.185, 0.54);
  maglevGroup.add(lowerFieldGrid);

  g.add(maglevGroup);

  function setDriveTier(tier, time = 0) {
    const isFuture = tier === 'future';
    mechPortal.visible = !isFuture;
    maglevGroup.visible = isFuture;
    magnetInst.visible = tier === 'baseline';
    removedGroup.visible = tier === 'removed';
    availGroup.visible = tier === 'available';

    if (tier === 'removed' && warnBeacon.material?.emissive) {
      warnBeacon.material.emissiveIntensity = 0.8 + 0.9 * Math.abs(Math.sin(time * 6));
    }
  }

  return { group: g, setDriveTier };
}

/**
 * Builds twin parallel articulated ribbed U-loop cable drag-chains (`InstancedMesh`).
 */
export function buildArticulatedDragChain({
  anchorX,
  direction = 1,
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

  for (const tz of [zA, zB]) {
    const trough = helpers.makeBox(troughW, 0.018, 0.042, sharedMaterials.darkMatte);
    trough.position.set(troughCX, yBase - 0.012, tz);
    g.add(trough);
  }

  const LINKS_PER_CHAIN = 24;
  const TOTAL_LINKS = LINKS_PER_CHAIN * 2;
  const linkGeo = new THREE.BoxGeometry(0.026, 0.022, 0.034);
  const linkMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, metalness: 0.20, roughness: 0.62 });
  disposables.materials.push(linkMat);
  const linksInst = new THREE.InstancedMesh(linkGeo, linkMat, TOTAL_LINKS);
  linksInst.name = `${name}-links-inst`;
  g.add(linksInst);

  const zOffsets = [zA, zB];
  const bendRadius = 0.028;

  function update(carriageX) {
    const span = Math.max(0.18, direction * (carriageX - anchorX));
    const loopEnd = anchorX + direction * (span * 0.55 + 0.14);
    const clampedBendX = THREE.MathUtils.clamp(loopEnd, troughMinX + 0.06, troughMaxX - 0.06);

    let idx = 0;
    for (let c = 0; c < 2; c++) {
      const lz = zOffsets[c];
      for (let i = 0; i < LINKS_PER_CHAIN; i++) {
        let lx, ly, rotZ = 0;
        if (i < 9) {
          const t = i / 8;
          lx = THREE.MathUtils.lerp(anchorX, clampedBendX, t);
          ly = yBase + 0.008;
        } else if (i < 15) {
          const t = (i - 9) / 5;
          const ang = -Math.PI * 0.5 + t * Math.PI;
          lx = clampedBendX + direction * Math.cos(ang) * bendRadius;
          ly = yBase + 0.008 + bendRadius + Math.sin(ang) * bendRadius;
          rotZ = direction * (ang + Math.PI * 0.5);
        } else {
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
 * Head-Mounted Downward Vision Auto-Teaching CMOS Camera + Coaxial Ring LED + Green/Violet Laser Pod.
 * Supports 4-tier `vision_autoteach` (`removed` hides camera/laser -> blank dark plate).
 */
export function buildHeadMountedVisionPod({
  side = 1,
  isOutput = false,
  sharedMaterials,
  disposables,
  name = 'head-vision-pod',
}) {
  const { helpers } = sharedMaterials;
  const pod = new THREE.Group();
  pod.name = name;
  pod.position.set(side * 0.195, -0.015, 0.072);

  // Active optics sub-group (hidden on `vision_autoteach === 'removed'`)
  const activeOptics = new THREE.Group();
  activeOptics.name = `${name}-optics`;

  const bracket = helpers.makeBox(0.052, 0.022, 0.044, sharedMaterials.brushedAluminum);
  bracket.position.set(-side * 0.022, 0.024, -0.018);
  activeOptics.add(bracket);

  const camBody = helpers.makeRoundedBox(0.052, 0.058, 0.052, 0.006, 2, sharedMaterials.darkMatte);
  activeOptics.add(camBody);

  const camStripe = helpers.makeBox(0.055, 0.012, 0.055, sharedMaterials.semesBlue);
  camStripe.position.set(0, 0.018, 0);
  activeOptics.add(camStripe);

  // Tiny dim green Ready LED dot on front face (OEM quiet standby indicator during normal production)
  const readyDotMat = helpers.createLedMaterial(0x22c55e, 0.45);
  disposables.materials.push(readyDotMat);
  const readyDot = helpers.makeBox(0.008, 0.005, 0.004, readyDotMat, `${name}-ready-led`);
  readyDot.position.set(side * 0.012, 0.004, 0.027);
  activeOptics.add(readyDot);

  const lensUpper = helpers.makeCyl(0.014, 0.016, 0.028, 16, sharedMaterials.brushedAluminum);
  lensUpper.position.set(0, -0.040, 0);
  activeOptics.add(lensUpper);

  const lensLower = helpers.makeCyl(0.011, 0.013, 0.024, 16, sharedMaterials.polishedChrome);
  lensLower.position.set(0, -0.062, 0);
  activeOptics.add(lensLower);

  const ringMat = helpers.createLedMaterial(0x10b981, 1.45);
  disposables.materials.push(ringMat);
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 10, 22), ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.set(0, -0.072, 0);
  ringMesh.name = `${name}-ring-led`;
  activeOptics.add(ringMesh);

  const laserBox = helpers.makeRoundedBox(0.026, 0.044, 0.032, 0.004, 2, sharedMaterials.structuralCharcoal);
  laserBox.position.set(side * 0.036, -0.008, 0);
  activeOptics.add(laserBox);

  const laserEmitMat = helpers.createLedMaterial(0x22c55e, 1.8);
  disposables.materials.push(laserEmitMat);
  const laserEmit = helpers.makeCyl(0.006, 0.006, 0.008, 10, laserEmitMat, `${name}-laser-aperture`);
  laserEmit.position.set(side * 0.036, -0.032, 0);
  activeOptics.add(laserEmit);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(beamMat);
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.42, 8), beamMat);
  laserBeam.position.set(side * 0.036, -0.24, 0);
  laserBeam.name = `${name}-laser-beam`;
  activeOptics.add(laserBeam);

  const dotMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(dotMat);
  const laserDot = new THREE.Mesh(new THREE.RingGeometry(0.005, 0.016, 16), dotMat);
  laserDot.rotation.x = -Math.PI / 2;
  laserDot.position.set(side * 0.036, -0.445, 0);
  laserDot.name = `${name}-laser-dot`;
  activeOptics.add(laserDot);
  pod.add(activeOptics);

  // Blank cover plate shown only when `vision_autoteach === 'removed'` (on input side)
  const blankCover = helpers.makeBox(0.022, 0.044, 0.044, sharedMaterials.darkMatte);
  blankCover.position.set(-side * 0.018, 0, -0.012);
  blankCover.visible = false;
  pod.add(blankCover);

  if (isOutput) {
    pod.visible = false;
  }

  function update(dt, { active, autoTeaching, emo, worldHeadY, targetDeckY = 1.155, visionTier = 'baseline' }) {
    const isRemoved = visionTier === 'removed';
    const isBaseline = visionTier === 'baseline';
    const isFuture = visionTier === 'future';
    const isAvail = visionTier === 'available';

    // OEM Unloader (`output-picker`) has NO vision camera in `baseline` normal production (or `removed`):
    // completely hide the entire pod unless `simState.autoTeaching === true` (COK setup) or upgraded (`available`/`future`).
    if (isOutput) {
      const showOutputPod = !isRemoved && (isAvail || isFuture || autoTeaching);
      pod.visible = showOutputPod;
      if (!showOutputPod) return;
      activeOptics.visible = true;
      blankCover.visible = false;
    } else {
      pod.visible = true;
      activeOptics.visible = !isRemoved;
      blankCover.visible = isRemoved;
      if (isRemoved) return;
    }

    const heightSpan = Math.max(0.08, worldHeadY - 0.045 - targetDeckY);
    laserBeam.scale.y = heightSpan / 0.42;
    laserBeam.position.y = -0.035 - heightSpan * 0.5;
    laserDot.position.y = -0.035 - heightSpan + 0.004;

    // Authentic OEM `baseline`: compact COK setup camera stays QUIET/STANDBY during normal cyclic production
    // and ONLY illuminates its laser/ring when `simState.autoTeaching === true`!
    // `available` (200fps CoaXPress OTF) and `future` (AI 3D) run active inline scanning.
    const showLaser = !emo && (isBaseline ? autoTeaching : (autoTeaching || active || isFuture || isAvail));
    laserBeam.visible = showLaser;
    laserDot.visible = showLaser;

    if (readyDot.material?.emissive) {
      readyDot.material.emissive.setHex(emo ? 0xef4444 : 0x22c55e);
      readyDot.material.emissiveIntensity = emo ? 1.1 : showLaser ? 1.6 : 0.42;
    }

    const beamHex = isFuture ? 0xa855f7 : isAvail ? 0x10b981 : 0x22c55e;
    if (ringMesh.material?.emissive) {
      if (emo) {
        ringMesh.material.emissive.setHex(0xef4444);
        ringMesh.material.emissiveIntensity = 0.5;
      } else if (isBaseline && !autoTeaching) {
        ringMesh.material.color.setHex(0x1e293b);
        ringMesh.material.emissive.setHex(0x10b981);
        ringMesh.material.emissiveIntensity = 0.04;
      } else {
        const ringHex = isFuture ? 0xa855f7 : 0x10b981;
        ringMesh.material.color.setHex(ringHex);
        ringMesh.material.emissive.setHex(ringHex);
        ringMesh.material.emissiveIntensity = (autoTeaching || isFuture) ? 2.4 : 1.9;
      }
    }
    if (laserEmit.material?.emissive) {
      laserEmit.material.emissive.setHex(emo ? 0xef4444 : beamHex);
      laserEmit.material.emissiveIntensity = showLaser ? 2.1 : 0.06;
    }
    if (laserBeam.material) {
      laserBeam.material.color.setHex(beamHex);
      laserBeam.material.opacity = (autoTeaching || isFuture) ? 0.78 : 0.58;
    }
    if (laserDot.material) {
      laserDot.material.color.setHex(isFuture ? 0x22d3ee : 0x4ade80);
      laserDot.material.opacity = (autoTeaching || isFuture) ? 0.95 : 0.68;
    }
  }

  return { group: pod, update };
}

/**
 * Wide Flat `4×8 = 32` Precision Z-Plunger Gang Picker Head with live 4-tier hardware switching for:
 *  - `gantry_drive` (`future` -> MagLev hovering shuttle wings + cyan-violet plasma underglow!)
 *  - `nozzle_z_pitch` (`removed` grey pneumatic cylinders, `available` emerald VCM coils, `future` violet-titanium piezo + tip rings)
 *  - `vacuum_valve_sensor` (`removed` bulky shared grey switch + red LED, `available` emerald MEMS strips, `future` 0.4ms nozzle-tip piezo collars)
 */
export function buildMultiPicker32Head({
  isOutput = false,
  sharedMaterials,
  disposables,
  prefix = 'picker32',
}) {
  const { helpers } = sharedMaterials;
  const up = resolveUpgradeMaterials(sharedMaterials, disposables);
  const yzHead = new THREE.Group();
  yzHead.name = `${prefix}-yz-head`;

  // --- 1. Wide Flat Low-CG Machined Gang Chassis ---
  const chassis = helpers.makeRoundedBox(0.34, 0.092, 0.21, 0.010, 2, sharedMaterials.brushedAluminum);
  yzHead.add(chassis);

  const frontTrim = helpers.makeBox(0.344, 0.030, 0.012, sharedMaterials.semesBlue);
  frontTrim.position.set(0, 0.016, 0.104);
  yzHead.add(frontTrim);

  // --- 2. Nozzle Z-Actuator Variants (`nozzle_z_pitch`: removed / baseline / available / future) ---
  const zActBaseline = new THREE.Group();
  for (const sx of [-0.145, 0.145]) {
    const zMotor = helpers.makeRoundedBox(0.048, 0.115, 0.052, 0.008, 2, sharedMaterials.anodizedBlue);
    zMotor.position.set(sx, 0.072, -0.055);
    zActBaseline.add(zMotor);
    const enc = helpers.makeCyl(0.016, 0.018, 0.022, 12, sharedMaterials.darkMatte);
    enc.position.set(sx, 0.140, -0.055);
    zActBaseline.add(enc);
  }
  yzHead.add(zActBaseline);

  // `nozzle_z_pitch === 'removed'`: chunky grey pneumatic Z cylinders
  const zActRemoved = new THREE.Group();
  zActRemoved.visible = false;
  for (const sx of [-0.135, 0.135]) {
    const pneuCyl = helpers.makeCyl(0.036, 0.036, 0.14, 14, up.removedSteel);
    pneuCyl.position.set(sx, 0.088, -0.04);
    zActRemoved.add(pneuCyl);
  }
  yzHead.add(zActRemoved);

  // `nozzle_z_pitch === 'available'`: emerald anodized VCM soft-landing coils + force-balance LEDs
  const zActAvail = new THREE.Group();
  zActAvail.visible = false;
  for (const sx of [-0.145, 0.145]) {
    const vcm = helpers.makeCyl(0.030, 0.030, 0.125, 16, up.availableEmerald);
    vcm.position.set(sx, 0.078, -0.055);
    zActAvail.add(vcm);
    const ledRing = helpers.makeCyl(0.032, 0.032, 0.014, 16, up.availableGlow);
    ledRing.position.set(sx, 0.138, -0.055);
    zActAvail.add(ledRing);
  }
  const vcmBalanceBar = helpers.makeBox(0.30, 0.012, 0.014, up.availableGlow);
  vcmBalanceBar.position.set(0, 0.044, 0.106);
  zActAvail.add(vcmBalanceBar);
  yzHead.add(zActAvail);

  // `nozzle_z_pitch === 'future'`: sleek violet-titanium µN smart piezo/VCM actuator deck
  const zActFuture = new THREE.Group();
  zActFuture.visible = false;
  const piezoDeck = helpers.makeRoundedBox(0.355, 0.044, 0.225, 0.008, 2, up.piezoViolet);
  piezoDeck.position.set(0, 0.048, 0);
  zActFuture.add(piezoDeck);
  const piezoCyanBar = helpers.makeBox(0.34, 0.012, 0.014, up.laserCyan);
  piezoCyanBar.position.set(0, 0.048, 0.114);
  zActFuture.add(piezoCyanBar);
  yzHead.add(zActFuture);

  // --- 3. MagLev Hovering Carrier Wings & Levitation Plasma (`gantry_drive === 'future'`) ---
  const maglevHeadGroup = new THREE.Group();
  maglevHeadGroup.name = `${prefix}-maglev-carrier`;
  maglevHeadGroup.visible = false;

  const hoverWing = helpers.makeRoundedBox(0.42, 0.032, 0.28, 0.010, 2, up.maglevDeck);
  hoverWing.position.set(0, 0.088, 0);
  maglevHeadGroup.add(hoverWing);

  const hoverRim = helpers.makeBox(0.43, 0.012, 0.29, up.maglevCoil);
  hoverRim.position.set(0, 0.095, 0);
  maglevHeadGroup.add(hoverRim);

  // Glowing cyan-violet levitation plasma field pad above & below MagLev wing
  const plasmaTop = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.24), up.maglevPlasma);
  plasmaTop.rotation.x = -Math.PI / 2;
  plasmaTop.position.set(0, 0.116, 0);
  maglevHeadGroup.add(plasmaTop);

  const plasmaRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 28), up.laserViolet);
  plasmaRing.rotation.x = -Math.PI / 2;
  plasmaRing.position.set(0, 0.125, 0);
  maglevHeadGroup.add(plasmaRing);
  yzHead.add(maglevHeadGroup);

  // --- 4. Twin Stacked 16-Channel SMC Valve Banks & Pneumatic Bundles (`vacuum_valve_sensor`) ---
  const smcBaselineGroup = new THREE.Group();
  smcBaselineGroup.name = `${prefix}-smc-valve-banks`;
  smcBaselineGroup.position.set(0, 0.068, 0.015);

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
    smcBaselineGroup.add(manifold);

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
  smcBaselineGroup.add(coilsInst, tabsInst);

  // Fanned Curved Ø4mm Blue & Black Pneumatic Tubing Bundles (hidden in `future` wireless/piezo mode)
  const tubesGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const tx = (i - 2.5) * 0.044;
    const isBlue = i % 2 === 0;
    const tube = helpers.makePipe(
      [
        [tx, 0.028, (isBlue ? 0.028 : -0.028)],
        [tx * 1.05, 0.108, -0.055],
        [tx * 0.72, 0.128, -0.155],
        [tx * 0.45, 0.058, -0.235],
      ],
      0.0046,
      isBlue ? sharedMaterials.pneumaticBlue : sharedMaterials.cableBlack,
      14
    );
    tubesGroup.add(tube);
  }
  smcBaselineGroup.add(tubesGroup);
  yzHead.add(smcBaselineGroup);

  // `vacuum_valve_sensor === 'available'`: Glowing Emerald MEMS Digital Pressure/Flow LED Strips on SMC manifolds
  const memsAvailGroup = new THREE.Group();
  memsAvailGroup.visible = false;
  for (const bz of [-0.036, 0.036]) {
    const memsStrip = helpers.makeBox(0.28, 0.012, 0.012, up.availableGlow);
    memsStrip.position.set(0, 0.112, 0.015 + bz);
    memsAvailGroup.add(memsStrip);
  }
  yzHead.add(memsAvailGroup);

  // `vacuum_valve_sensor === 'removed'`: Single bulky grey shared pressure switch + Red Alert LED
  const valveRemovedGroup = new THREE.Group();
  valveRemovedGroup.visible = false;
  const bulkySwitch = helpers.makeRoundedBox(0.11, 0.075, 0.09, 0.006, 2, up.removedSteel);
  bulkySwitch.position.set(0, 0.088, 0.01);
  valveRemovedGroup.add(bulkySwitch);
  const redAlert = helpers.makeBox(0.06, 0.018, 0.018, up.removedWarning);
  redAlert.position.set(0, 0.105, 0.058);
  valveRemovedGroup.add(redAlert);
  yzHead.add(valveRemovedGroup);

  // 4 Row-Level Glowing SMC Status LED Bars on front face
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

  // --- 5. Z-Plunger Block + Pneumatic Pitch Cylinder + 32 Plungers + Future Tip Rings/Micro-Valves ---
  const zPlunger = new THREE.Group();
  zPlunger.name = `${prefix}-z-plunger`;
  zPlunger.position.set(0, -0.065, 0);

  for (const [rx, rz] of [[-0.14, -0.06], [0.14, -0.06], [-0.14, 0.06], [0.14, 0.06]]) {
    const rod = helpers.makeCyl(0.0075, 0.0075, 0.40, 10, sharedMaterials.polishedChrome);
    rod.position.set(rx, 0.17, rz);
    zPlunger.add(rod);
  }

  const pitchFrame = helpers.makeRoundedBox(0.32, 0.022, 0.22, 0.005, 2, sharedMaterials.structuralCharcoal);
  pitchFrame.position.set(0, -0.015, 0);
  zPlunger.add(pitchFrame);

  for (const sx of [-0.168, 0.168]) {
    const pCyl = helpers.makeCyl(0.012, 0.012, 0.11, 12, sharedMaterials.anodizedBlue);
    pCyl.rotation.x = Math.PI / 2;
    pCyl.position.set(sx, -0.015, -0.03);
    zPlunger.add(pCyl);

    const pRod = helpers.makeCyl(0.005, 0.005, 0.17, 10, sharedMaterials.polishedChrome);
    pRod.rotation.x = Math.PI / 2;
    pRod.position.set(sx, -0.015, 0.02);
    zPlunger.add(pRod);
  }

  const pitchBars = [];
  for (let r = 0; r < 4; r++) {
    const bar = helpers.makeBox(0.30, 0.012, 0.018, sharedMaterials.machinedStainless);
    bar.position.set(0, -0.032, (r - 1.5) * 0.042);
    zPlunger.add(bar);
    pitchBars.push(bar);
  }

  const ROWS = 4;
  const COLS = 8;
  const COUNT = ROWS * COLS;

  const shaftGeo = new THREE.CylinderGeometry(0.0042, 0.0032, 0.072, 8);
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.90, roughness: 0.16 });
  const bushGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.018, 10);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0xcaa24b, metalness: 0.86, roughness: 0.25 });
  const chipGeo = new THREE.BoxGeometry(0.022, 0.0075, 0.024);
  const chipMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.24, roughness: 0.34 });
  disposables.materials.push(shaftMat, bushMat, chipMat);

  const shaftsInst = new THREE.InstancedMesh(shaftGeo, shaftMat, COUNT);
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, COUNT);
  const chipsInst = new THREE.InstancedMesh(chipGeo, chipMat, COUNT);

  // Future Nozzle-Tip Cyan-Violet Piezo Micro-Rings / 0.4ms Micro-Valve Collars (InstancedMesh, 1 draw call!)
  const tipRingGeo = new THREE.CylinderGeometry(0.0088, 0.0088, 0.013, 10);
  const tipRingMat = helpers.createLedMaterial(0xa855f7, 1.85);
  disposables.materials.push(tipRingMat);
  const tipRingsInst = new THREE.InstancedMesh(tipRingGeo, tipRingMat, COUNT);
  tipRingsInst.name = `${prefix}-future-piezo-tip-rings`;
  tipRingsInst.visible = false;

  shaftsInst.name = `${prefix}-32-plungers`;
  bushInst.name = `${prefix}-32-bushings`;
  chipsInst.name = `${prefix}-32-chips`;
  zPlunger.add(shaftsInst, bushInst, chipsInst, tipRingsInst);

  yzHead.add(zPlunger);

  const visionPod = buildHeadMountedVisionPod({
    side: isOutput ? -1 : 1,
    isOutput,
    sharedMaterials,
    disposables,
    name: `${prefix}-vision-pod`,
  });
  yzHead.add(visionPod.group);

  function setHeadTiers({ driveTier = 'baseline', nozzleTier = 'baseline', valveTier = 'baseline', carrying = false, time = 0 }) {
    const isMaglev = driveTier === 'future';
    maglevHeadGroup.visible = isMaglev;
    if (isMaglev) {
      plasmaRing.rotation.z = time * 3.0;
    }

    zActRemoved.visible = nozzleTier === 'removed';
    zActBaseline.visible = nozzleTier === 'baseline' && !isMaglev;
    zActAvail.visible = nozzleTier === 'available';
    zActFuture.visible = nozzleTier === 'future';

    // Vacuum valve banks: hide in `removed` (grey switch) & `future` (slim nozzle-tip piezo micro-valves!)
    const showSmc = valveTier === 'baseline' || valveTier === 'available';
    smcBaselineGroup.visible = showSmc;
    tubesGroup.visible = showSmc && !isMaglev;
    memsAvailGroup.visible = valveTier === 'available';
    valveRemovedGroup.visible = valveTier === 'removed';

    // Nozzle-tip glowing cyan-violet piezo rings/micro-valves when EITHER nozzle OR valve is `future`
    const showTipRings = nozzleTier === 'future' || valveTier === 'future';
    tipRingsInst.visible = showTipRings;
    if (showTipRings && tipRingsInst.material?.emissive) {
      const hex = carrying ? 0x22d3ee : 0xa855f7;
      tipRingsInst.material.color.setHex(hex);
      tipRingsInst.material.emissive.setHex(hex);
      tipRingsInst.material.emissiveIntensity = carrying ? 2.3 : 1.25;
    }
  }

  function updateGang({ pitchFactor = 0.5, rowDrops, rowHolding, rowColors, emo = false, lockPitch = false }) {
    const effPitch = lockPitch ? 0.5 : pitchFactor;
    const pitchZ = THREE.MathUtils.lerp(0.036, 0.052, effPitch);
    const pitchX = THREE.MathUtils.lerp(0.032, 0.037, effPitch);
    const updateRings = tipRingsInst.visible;

    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      const rz = (r - 1.5) * pitchZ;
      const rDrop = rowDrops ? rowDrops[r] : 0;
      const holding = rowHolding ? rowHolding[r] : false;
      const rHex = rowColors ? rowColors[r] : defaultRowColors[r];

      pitchBars[r].position.z = rz;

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

        _dummy.position.set(cx, -0.042, rz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        bushInst.setMatrixAt(idx, _dummy.matrix);

        _dummy.position.set(cx, -0.072 - rDrop, rz);
        _dummy.updateMatrix();
        shaftsInst.setMatrixAt(idx, _dummy.matrix);

        if (updateRings) {
          _dummy.position.set(cx, -0.098 - rDrop, rz);
          _dummy.updateMatrix();
          tipRingsInst.setMatrixAt(idx, _dummy.matrix);
        }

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
    if (updateRings) tipRingsInst.instanceMatrix.needsUpdate = true;
    if (chipsInst.instanceColor) chipsInst.instanceColor.needsUpdate = true;
  }

  return { yzHead, zPlunger, visionPod, updateGang, setHeadTiers };
}

/**
 * Overhead Cleanroom ESD Ionizer Bar with optional glowing emerald-cyan discharge aura
 * when `preciser_align === 'available'`.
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

  for (const ex of [xMin + 0.015, xMax - 0.015]) {
    const cap = helpers.makeBox(0.032, 0.032, 0.032, sharedMaterials.semesBlue);
    cap.position.set(ex, y, z);
    bar.add(cap);
  }

  const needleCount = Math.max(4, Math.floor(span / 0.16));
  for (let i = 0; i < needleCount; i++) {
    const nx = xMin + 0.08 + (i / Math.max(1, needleCount - 1)) * (span - 0.16);
    const needle = helpers.makeCyl(0.0022, 0.0008, 0.018, 6, sharedMaterials.polishedChrome);
    needle.position.set(nx, y - 0.020, z);
    bar.add(needle);
  }

  const hvLedMat = helpers.createLedMaterial(0x22c55e, 1.3);
  disposables.materials.push(hvLedMat);
  const hvLed = helpers.makeBox(0.042, 0.010, 0.008, hvLedMat, `${name}-hv-led`);
  hvLed.position.set(cx, y, z + 0.016);
  bar.add(hvLed);

  // Active emerald-cyan ionized air discharge curtain (visible on `preciser_align === 'available'`)
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  disposables.materials.push(auraMat);
  const auraPlane = new THREE.Mesh(new THREE.PlaneGeometry(span - 0.08, 0.26), auraMat);
  auraPlane.position.set(cx, y - 0.15, z);
  auraPlane.visible = false;
  bar.add(auraPlane);

  function setAuraVisible(active) {
    auraPlane.visible = Boolean(active);
  }

  return { group: bar, setAuraVisible };
}
