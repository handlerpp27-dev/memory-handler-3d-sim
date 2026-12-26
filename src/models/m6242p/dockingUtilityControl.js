import * as THREE from 'three';
import { buildBlowerImpeller } from './geometryUtils.js';

/**
 * Builds the 3 lower, rear-docking, utility, and control/HMI/safety subsystems:
 *  08. `tester-docking`        (Cavity X:-0.74..+0.74, Y:0.12..0.86, Z:-0.92..-0.02
 *                               + Rear Manipulator X:-0.86..+0.86, Y:0.00..1.84, Z:-1.92..-0.96)
 *  12. `thermal-utility-unit`  (X:-1.82..-0.82, Y:0.10..0.84, Z:-0.92..+0.02)
 *  13. `control-hmi-safety`    (PLC X:+0.82..+1.82, Y:0.10..0.84, Z:-0.92..+0.02
 *                               + 21" HMI Swing Arm X:+1.90..+2.38, Y:1.10..1.80, Z:+0.52..+0.98
 *                               + 4-Tier Signal Tower X:+1.74, Y:2.15..2.62, Z:+0.80)
 */

// =============================================================================
// 08. ADVANTEST T5503HS TEST HEAD & REAR HEAVY ARTICULATED MANIPULATOR
// =============================================================================
export function buildTesterDocking(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-tester-docking';

  const ownedMaterials = [];
  const ownedTextures = [];

  // ---------------------------------------------------------------------------
  // A. Rear Heavy Articulated Manipulator Pedestal (Z: -1.92..-0.96, Y: 0.00..1.84)
  // ---------------------------------------------------------------------------
  const manipBase = new THREE.Group();
  manipBase.name = 'T5503HS_Manipulator_Base';
  group.add(manipBase);

  // Rugged H-frame rolling base on floor jacks/casters (Y: 0.00..0.14)
  const rearBeam = helpers.makeRoundedBox(1.54, 0.10, 0.22, 0.014, 2, sharedMaterials.advantestTrimCharcoal);
  rearBeam.position.set(0, 0.09, -1.76);
  manipBase.add(rearBeam);

  for (const sx of [-0.72, 0.72]) {
    const outrigger = helpers.makeRoundedBox(0.18, 0.10, 0.86, 0.014, 2, sharedMaterials.advantestTrimCharcoal);
    outrigger.position.set(sx, 0.09, -1.42);
    manipBase.add(outrigger);

    // Heavy floor leveling jacks & industrial casters resting on Y=0
    for (const cz of [-1.80, -1.06]) {
      const caster = helpers.makeCyl(0.042, 0.042, 0.04, 14, sharedMaterials.darkMatte);
      caster.position.set(sx, 0.022, cz);
      manipBase.add(caster);
    }

    // Twin massive vertical manipulator columns (Y: 0.14..1.80)
    const column = helpers.makeRoundedBox(0.16, 1.66, 0.18, 0.014, 2, sharedMaterials.advantestPanelSilver);
    column.position.set(sx, 0.96, -1.66);
    manipBase.add(column);

    // Dark charcoal recessed rail track on front of each column
    const track = helpers.makeBox(0.06, 1.54, 0.028, sharedMaterials.structuralCharcoal);
    track.position.set(sx, 0.96, -1.565);
    manipBase.add(track);

    // Vertical precision chrome guide rail & ball-screw
    const guideRod = helpers.makeCyl(0.016, 0.016, 1.54, 12, sharedMaterials.polishedChrome);
    guideRod.position.set(sx, 0.96, -1.55);
    manipBase.add(guideRod);

    // Crimson top cap accent on manipulator columns
    const cap = helpers.makeRoundedBox(0.18, 0.055, 0.20, 0.008, 2, sharedMaterials.advantestCrimson);
    cap.position.set(sx, 1.81, -1.66);
    manipBase.add(cap);
  }

  // Upper manipulator bridge cross-beam & counterweight housing
  const topCross = helpers.makeRoundedBox(1.62, 0.13, 0.22, 0.014, 2, sharedMaterials.advantestTrimCharcoal);
  topCross.position.set(0, 1.72, -1.66);
  manipBase.add(topCross);

  // Rear ATE Mainframe Junction / Chiller Umbilical Box
  const juncBox = helpers.makeRoundedBox(0.92, 0.62, 0.26, 0.016, 2, sharedMaterials.structuralCharcoal);
  juncBox.position.set(0, 0.44, -1.78);
  manipBase.add(juncBox);

  const juncStripe = helpers.makeBox(0.924, 0.04, 0.02, sharedMaterials.advantestCrimson);
  juncStripe.position.set(0, 0.70, -1.912);
  manipBase.add(juncStripe);

  // ---------------------------------------------------------------------------
  // B. Articulated Docking Carriage + Advantest T5503HS Memory Test Head
  //    Moves smoothly down (-0.14m Y) & rearward (-0.34m Z) when undocked!
  // ---------------------------------------------------------------------------
  const headAssembly = new THREE.Group();
  headAssembly.name = 'T5503HS_Docking_Head';
  group.add(headAssembly);

  // Articulated twin swing-arm yoke linking manipulator columns to Test Head
  for (const sx of [-0.66, 0.66]) {
    const slider = helpers.makeRoundedBox(0.18, 0.28, 0.22, 0.012, 2, sharedMaterials.advantestTrimCharcoal);
    slider.position.set(sx, 0.56, -1.56);
    headAssembly.add(slider);

    const armBeam = helpers.makeRoundedBox(0.11, 0.16, 1.02, 0.012, 2, sharedMaterials.brushedAluminum);
    armBeam.position.set(sx, 0.52, -1.04);
    headAssembly.add(armBeam);

    // Pivot knuckle joint with brass collar
    const knuckle = helpers.makeCyl(0.068, 0.068, 0.15, 18, sharedMaterials.advantestTrimCharcoal);
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(sx, 0.52, -0.54);
    headAssembly.add(knuckle);

    const brassRing = helpers.makeCyl(0.048, 0.048, 0.165, 16, sharedMaterials.brass);
    brassRing.rotation.z = Math.PI / 2;
    brassRing.position.set(sx, 0.52, -0.54);
    headAssembly.add(brassRing);
  }

  // Advantest T5503HS / T5503HS2 Test Head Body inside lower docking cavity (Y: 0.18..0.82, Z: -0.90..-0.06)
  const headBody = helpers.makeRoundedBox(1.16, 0.54, 0.82, 0.024, 3, sharedMaterials.structuralCharcoal);
  headBody.position.set(0, 0.50, -0.47);
  headAssembly.add(headBody);

  // Signature Advantest Crimson Burgundy trim rails around T5503HS Test Head
  const trimFront = helpers.makeBox(1.17, 0.046, 0.018, sharedMaterials.advantestCrimson);
  trimFront.position.set(0, 0.72, -0.058);
  headAssembly.add(trimFront);

  const trimBack = helpers.makeBox(1.17, 0.046, 0.018, sharedMaterials.advantestCrimson);
  trimBack.position.set(0, 0.72, -0.882);
  headAssembly.add(trimBack);

  for (const sx of [-0.585, 0.585]) {
    const trimSide = helpers.makeBox(0.018, 0.046, 0.83, sharedMaterials.advantestCrimson);
    trimSide.position.set(sx, 0.72, -0.47);
    headAssembly.add(trimSide);
  }

  // Brand Nameplate on Rear & Front of Test Head (Advantest T5503HS2 / Teradyne switchable)
  const advTex = helpers.createTesterBrandTexture('advantest');
  const terTex = helpers.createTesterBrandTexture('teradyne');
  ownedTextures.push(advTex, terTex);

  const brandMatRear = new THREE.MeshStandardMaterial({
    map: advTex,
    roughness: 0.32,
    metalness: 0.20,
  });
  const brandMatFront = new THREE.MeshStandardMaterial({
    map: advTex,
    roughness: 0.32,
    metalness: 0.20,
  });
  ownedMaterials.push(brandMatRear, brandMatFront);

  const rearBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.26), brandMatRear);
  rearBadge.position.set(0, 0.52, -0.884);
  rearBadge.rotation.y = Math.PI;
  headAssembly.add(rearBadge);

  const frontBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.26), brandMatFront);
  frontBadge.position.set(0, 0.52, -0.056);
  headAssembly.add(frontBadge);

  // Upper Hi-Fix Docking Interface Ring + 4 Hard-Docking Guide Pins + Cam-Lock Clamps
  const dockRing = helpers.makeRoundedBox(0.98, 0.072, 0.66, 0.01, 2, sharedMaterials.machinedStainless);
  dockRing.position.set(0, 0.805, -0.47);
  headAssembly.add(dockRing);

  const pogoPad = helpers.makeBox(0.76, 0.022, 0.48, sharedMaterials.gold);
  pogoPad.position.set(0, 0.846, -0.47);
  headAssembly.add(pogoPad);

  const camLocks = [];
  for (const dx of [-0.44, 0.44]) {
    for (const dz of [-0.28, 0.28]) {
      const dockPin = helpers.makeCyl(0.016, 0.018, 0.08, 14, sharedMaterials.polishedChrome);
      dockPin.position.set(dx, 0.865, -0.47 + dz);
      headAssembly.add(dockPin);

      const cam = helpers.makeRoundedBox(0.055, 0.036, 0.055, 0.005, 2, sharedMaterials.brass);
      cam.position.set(dx, 0.81, -0.47 + dz * 1.15);
      headAssembly.add(cam);
      camLocks.push(cam);
    }
  }

  // Side Cooling Fans on T5503HS Test Head
  const headFans = [];
  for (const sx of [-0.59, 0.59]) {
    const fanRim = helpers.makeCyl(0.11, 0.11, 0.025, 18, sharedMaterials.darkMatte);
    fanRim.rotation.z = Math.PI / 2;
    fanRim.position.set(sx, 0.46, -0.47);
    headAssembly.add(fanRim);

    const imp = buildBlowerImpeller(sharedMaterials, 0.095, 6);
    imp.rotation.z = Math.PI / 2;
    imp.position.set(sx + Math.sign(sx) * 0.006, 0.46, -0.47);
    headAssembly.add(imp);
    headFans.push(imp);
  }

  // Docking Status LED indicator bar on rear of test head
  const dockLedMat = helpers.createLedMaterial(0x22c55e, 1.3);
  ownedMaterials.push(dockLedMat);
  const dockLed = helpers.makeBox(0.32, 0.022, 0.016, dockLedMat);
  dockLed.position.set(0, 0.32, -0.886);
  headAssembly.add(dockLed);

  // 6 Thick Curved Coaxial Test Umbilical Cables + 2 Chilled Coolant Hoses
  for (let i = 0; i < 6; i++) {
    const cx = -0.35 + i * 0.14;
    const sag = 0.18 + (i % 2) * 0.07;
    const cable = helpers.makePipe(
      [
        [cx, 0.46, -0.88],
        [cx * 1.05, 0.30 - sag * 0.35, -1.24],
        [cx * 0.95, 0.28, -1.54],
        [cx * 0.85, 0.48, -1.68],
      ],
      0.022,
      sharedMaterials.cableBlack,
      20
    );
    headAssembly.add(cable);
  }
  for (const sx of [-0.46, 0.46]) {
    const coolant = helpers.makePipe(
      [
        [sx, 0.42, -0.88],
        [sx * 1.04, 0.22, -1.28],
        [sx * 0.92, 0.34, -1.68],
      ],
      0.015,
      sharedMaterials.pneumaticBlue,
      18
    );
    headAssembly.add(coolant);
  }

  let dockBlend = 1.0; // 1 = fully docked, 0 = service undocked
  let lastTesterType = 'advantest';

  return {
    id: 'tester-docking',
    object3D: group,
    update(dt, simState, elapsed) {
      const docked = simState?.docked ?? true;
      const emo = simState?.emoStop ?? false;
      const testerType = simState?.testerType || 'advantest';

      // Dynamically swap ATE nameplate if user toggles testerType
      if (testerType !== lastTesterType) {
        lastTesterType = testerType;
        const targetTex = testerType === 'teradyne' ? terTex : advTex;
        if (rearBadge.material) {
          rearBadge.material.map = targetTex;
          rearBadge.material.needsUpdate = true;
        }
        if (frontBadge.material) {
          frontBadge.material.map = targetTex;
          frontBadge.material.needsUpdate = true;
        }
      }

      // Smooth docking / undocking vertical + axial motion (responsive even when paused!)
      const targetDock = docked ? 1.0 : 0.0;
      dockBlend = THREE.MathUtils.lerp(dockBlend, targetDock, Math.min(1, dt * 4.5));
      if (Math.abs(dockBlend - targetDock) < 0.001) dockBlend = targetDock;

      // Phase 1: drop vertically (-0.13m), Phase 2: retract rearward (-0.34m)
      const undock = 1.0 - dockBlend;
      const dropPhase = Math.min(1, undock * 2.2);
      const slidePhase = Math.max(0, (undock - 0.35) / 0.65);

      headAssembly.position.set(0, -dropPhase * 0.13, -slidePhase * 0.34);

      // Cam-lock clamps rotate open when undocked
      for (const cam of camLocks) {
        cam.rotation.y = undock * (Math.PI * 0.45);
      }

      // Cooling fans spin continuously unless EMO stopped
      if (!emo) {
        for (const f of headFans) {
          f.rotation.x += dt * 7.5;
        }
      }

      const dMat = dockLed.material;
      if (dMat) {
        if (emo) {
          dMat.emissive.setHex(0xef4444);
          dMat.emissiveIntensity = 0.5 + 0.8 * Math.sin(elapsed * 9);
        } else if (dockBlend > 0.96) {
          dMat.emissive.setHex(0x22c55e);
          dMat.emissiveIntensity = 1.3;
        } else {
          dMat.emissive.setHex(0xf59e0b);
          dMat.emissiveIntensity = 0.8 + 0.6 * Math.sin(elapsed * 6);
        }
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 12. THERMAL HEAT EXCHANGER, LN2 PIPING, CDA GAUGES & VACUUM UTILITY UNIT
// =============================================================================
export function buildThermalUtilityUnit(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-thermal-utility-unit';

  const ownedMaterials = [];
  const ownedTextures = [];

  // Bounds: X: -1.82..-0.82 (center -1.32), Y: 0.10..0.84, Z: -0.92..+0.02 (center -0.45)
  const cx = -1.32;
  const cz = -0.45;

  // Skid base tray & structural steel utility rack frame
  const skidBase = helpers.makeRoundedBox(0.96, 0.04, 0.88, 0.008, 2, sharedMaterials.structuralCharcoal);
  skidBase.position.set(cx, 0.12, cz);
  group.add(skidBase);

  for (const dx of [-0.45, 0.45]) {
    for (const dz of [-0.40, 0.40]) {
      const post = helpers.makeBox(0.028, 0.68, 0.028, sharedMaterials.advantestTrimCharcoal);
      post.position.set(cx + dx, 0.48, cz + dz);
      group.add(post);
    }
  }

  // 1. Finned Copper/Aluminum Heat Exchanger Radiator Block + Exhaust Fan
  const hxHousing = helpers.makeRoundedBox(0.46, 0.44, 0.42, 0.012, 2, sharedMaterials.machinedStainless);
  hxHousing.position.set(-1.52, 0.42, -0.62);
  group.add(hxHousing);

  for (let i = 0; i < 9; i++) {
    const fin = helpers.makeBox(0.42, 0.012, 0.36, sharedMaterials.copper);
    fin.position.set(-1.52, 0.24 + i * 0.044, -0.62);
    group.add(fin);
  }

  const hxFan = buildBlowerImpeller(sharedMaterials, 0.13, 7);
  hxFan.rotation.x = Math.PI / 2;
  hxFan.position.set(-1.52, 0.42, -0.40);
  group.add(hxFan);

  // 2. Insulated LN2 Cryogenic Supply Cylinder, Manifold & Brass Solenoid Valves
  const ln2Tank = helpers.makeCyl(0.11, 0.11, 0.56, 20, sharedMaterials.ln2Insulated);
  ln2Tank.position.set(-1.04, 0.44, -0.64);
  group.add(ln2Tank);

  // Frost indicator rings around LN2 piping (glow icy cyan-white when temp < 0°C!)
  const frostMeshes = [];
  for (const fy of [0.30, 0.56]) {
    const frostMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.0,
      roughness: 0.4,
      metalness: 0.1,
    });
    ownedMaterials.push(frostMat);
    const ring = helpers.makeCyl(0.116, 0.116, 0.038, 20, frostMat);
    ring.position.set(-1.04, fy, -0.64);
    group.add(ring);
    frostMeshes.push(ring);
  }

  // Insulated LN2 riser pipe going up toward Soak Chamber
  const ln2Pipe = helpers.makePipe(
    [
      [-1.04, 0.70, -0.64],
      [-1.04, 0.78, -0.52],
      [-1.22, 0.81, -0.48],
    ],
    0.022,
    sharedMaterials.ln2Insulated,
    16
  );
  group.add(ln2Pipe);

  // Brass cryogenic proportional valve block
  const valveBlock = helpers.makeRoundedBox(0.18, 0.10, 0.14, 0.008, 2, sharedMaterials.brass);
  valveBlock.position.set(-1.04, 0.72, -0.34);
  group.add(valveBlock);

  // 3. CDA Pneumatic FRL Unit & Dual Analog Pressure Gauges (`createPressureGaugeTexture`)
  const frlBack = helpers.makeRoundedBox(0.44, 0.32, 0.04, 0.006, 2, sharedMaterials.advantestPanelSilver);
  frlBack.position.set(-1.18, 0.48, -0.08);
  group.add(frlBack);

  const gaugeSpecs = [
    { x: -1.29, label: 'CDA', angle: -0.35 },
    { x: -1.07, label: 'N2', angle: -0.65 },
  ];
  for (const g of gaugeSpecs) {
    const tex = helpers.createPressureGaugeTexture(g.label, g.angle);
    ownedTextures.push(tex);
    const gMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.1 });
    ownedMaterials.push(gMat);

    const bezel = helpers.makeCyl(0.056, 0.056, 0.032, 20, sharedMaterials.polishedChrome);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(g.x, 0.54, -0.04);
    group.add(bezel);

    const face = new THREE.Mesh(new THREE.CircleGeometry(0.048, 20), gMat);
    face.position.set(g.x, 0.54, -0.022);
    group.add(face);

    // Clear polycarbonate FRL filter bowl underneath each gauge
    const bowl = helpers.makeCyl(0.032, 0.028, 0.12, 16, sharedMaterials.frostedAcrylic);
    bowl.position.set(g.x, 0.36, -0.05);
    group.add(bowl);
  }

  // 4. Multi-Channel Vacuum Ejector Manifold & Blue Pneumatic Distribution Hoses
  const vacManifold = helpers.makeRoundedBox(0.32, 0.14, 0.18, 0.008, 2, sharedMaterials.anodizedBlue);
  vacManifold.position.set(-1.56, 0.26, -0.14);
  group.add(vacManifold);

  for (let i = 0; i < 4; i++) {
    const hx = -1.66 + i * 0.065;
    const hose = helpers.makePipe(
      [
        [hx, 0.33, -0.14],
        [hx, 0.54, -0.18],
        [hx + 0.06, 0.72, -0.10],
      ],
      0.009,
      sharedMaterials.pneumaticBlue,
      14
    );
    group.add(hose);
  }

  return {
    id: 'thermal-utility-unit',
    object3D: group,
    update(dt, simState, elapsed) {
      const temp = simState?.temperature ?? 85;
      const emo = simState?.emoStop ?? false;
      const intensity = helpers.getThermalIntensity(temp);

      if (!emo) {
        hxFan.rotation.z += dt * (4.5 + intensity * 6.5);
      }

      // Activate cryo LN2 frost glow whenever temperature drops below 0°C
      const cryoStrength = temp < 0 ? THREE.MathUtils.clamp(-temp / 55, 0.15, 1.0) : 0;
      for (const fm of frostMeshes) {
        const mat = fm.material;
        if (!mat) continue;
        mat.emissiveIntensity = cryoStrength * (0.8 + 0.3 * Math.sin(elapsed * 3.0));
      }
    },
    dispose() {
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 13. MAIN PLC CABINET, LARGE 21" ARTICULATED HMI SWING ARM, EMO & SIGNAL TOWER
// =============================================================================
export function buildControlHmiSafety(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-control-hmi-safety';

  const ownedMaterials = [];
  const ownedTextures = [];

  // ---------------------------------------------------------------------------
  // A. Lower-Right Main PLC & Servo Electrical Cabinet (X:+0.82..+1.82, Y:0.10..0.84, Z:-0.92..+0.02)
  // ---------------------------------------------------------------------------
  const plcCab = helpers.makeRoundedBox(0.94, 0.70, 0.86, 0.012, 2, sharedMaterials.advantestPanelSilver);
  plcCab.position.set(1.32, 0.47, -0.45);
  group.add(plcCab);

  // Louvered side ventilation panel
  const louverTex = helpers.createLouverTexture('#c4ccd6');
  ownedTextures.push(louverTex);
  const louverMat = new THREE.MeshStandardMaterial({ map: louverTex, roughness: 0.4, metalness: 0.24 });
  ownedMaterials.push(louverMat);

  const sideVent = new THREE.Mesh(new THREE.PlaneGeometry(0.60, 0.44), louverMat);
  sideVent.rotation.y = Math.PI / 2;
  sideVent.position.set(1.794, 0.46, -0.45);
  group.add(sideVent);

  // Front-facing PLC servo drive bank rack (visible in cutaway!)
  const rackFace = helpers.makeBox(0.84, 0.56, 0.04, sharedMaterials.structuralCharcoal);
  rackFace.position.set(1.32, 0.47, -0.01);
  group.add(rackFace);

  const servoLedMeshes = [];
  for (let i = 0; i < 6; i++) {
    const sx = 0.98 + i * 0.135;
    const drive = helpers.makeRoundedBox(0.11, 0.36, 0.06, 0.006, 2, sharedMaterials.darkMatte);
    drive.position.set(sx, 0.50, -0.005);
    group.add(drive);

    const sLedMat = helpers.createLedMaterial(0x22c55e, 1.1);
    ownedMaterials.push(sLedMat);
    const sLed = helpers.makeBox(0.036, 0.012, 0.01, sLedMat);
    sLed.position.set(sx, 0.64, 0.026);
    group.add(sLed);
    servoLedMeshes.push(sLed);
  }

  // Main rotary red/yellow power disconnect breaker switch on cabinet front
  const breakerBack = helpers.makeBox(0.08, 0.08, 0.02, sharedMaterials.safetyYellow);
  breakerBack.position.set(1.66, 0.24, 0.018);
  group.add(breakerBack);

  const breakerKnob = helpers.makeBox(0.06, 0.018, 0.028, sharedMaterials.emoRed);
  breakerKnob.rotation.z = 0.6;
  breakerKnob.position.set(1.66, 0.24, 0.032);
  group.add(breakerKnob);

  // ---------------------------------------------------------------------------
  // B. Large 21" Articulated Swing-Arm HMI Console (X:+1.90..+2.38, Y:1.10..1.80, Z:+0.52..+0.98)
  // ---------------------------------------------------------------------------
  const hmiMount = helpers.makeRoundedBox(0.06, 0.18, 0.14, 0.008, 2, sharedMaterials.advantestTrimCharcoal);
  hmiMount.position.set(1.91, 1.46, 0.72);
  group.add(hmiMount);

  // Articulated swing-arm linkage tubes + elbow joint
  const armTube1 = helpers.makeCyl(0.024, 0.024, 0.24, 14, sharedMaterials.advantestTrimCharcoal);
  armTube1.rotation.z = Math.PI / 2;
  armTube1.position.set(2.03, 1.46, 0.72);
  group.add(armTube1);

  const elbowJoint = helpers.makeCyl(0.036, 0.036, 0.11, 16, sharedMaterials.brushedAluminum);
  elbowJoint.position.set(2.14, 1.46, 0.72);
  group.add(elbowJoint);

  // Angled 21" Widescreen HMI Head (oriented cleanly toward operator at front-right)
  const hmiHead = new THREE.Group();
  hmiHead.position.set(2.19, 1.50, 0.76);
  hmiHead.rotation.y = -0.26;
  group.add(hmiHead);

  // Monitor outer sleek dark charcoal bezel + crimson bottom accent bar
  const monBezel = helpers.makeRoundedBox(0.46, 0.34, 0.055, 0.014, 3, sharedMaterials.advantestTrimCharcoal);
  hmiHead.add(monBezel);

  const monAccent = helpers.makeBox(0.44, 0.018, 0.058, sharedMaterials.advantestCrimson);
  monAccent.position.set(0, -0.152, 0.002);
  hmiHead.add(monAccent);

  // Live dynamic Advantest M6242P CanvasTexture HMI display
  const hmiController = helpers.createHmiScreenController({
    machineId: 'm6242p',
    title: 'ADVANTEST M6242P HMI',
    headerColor: '#A6192E',
    accentColor: '#f43f5e',
    parallelismLabel: '512P [16×32]',
  });
  const screenMat = new THREE.MeshStandardMaterial({
    map: hmiController.texture,
    emissiveMap: hmiController.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.62,
    roughness: 0.18,
    metalness: 0.05,
  });
  ownedMaterials.push(screenMat);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.415, 0.285), screenMat);
  screenMesh.position.set(0, 0.008, 0.029);
  hmiHead.add(screenMesh);

  // Ergonomic tilted keyboard & trackball tray beneath HMI display
  const kbTray = helpers.makeRoundedBox(0.44, 0.032, 0.18, 0.008, 2, sharedMaterials.advantestPanelSilver);
  kbTray.position.set(0, -0.22, 0.075);
  kbTray.rotation.x = 0.22;
  hmiHead.add(kbTray);

  const kbPad = helpers.makeBox(0.30, 0.012, 0.11, sharedMaterials.darkMatte);
  kbPad.position.set(-0.04, -0.20, 0.078);
  kbPad.rotation.x = 0.22;
  hmiHead.add(kbPad);

  // Physical Start (Green), Stop (Amber), Reset (Blue) operator pushbuttons on right of tray
  const btnColors = [0x22c55e, 0xf59e0b, 0x38bdf8];
  for (let i = 0; i < 3; i++) {
    const bMat = helpers.createLedMaterial(btnColors[i], 0.9);
    ownedMaterials.push(bMat);
    const btn = helpers.makeCyl(0.011, 0.011, 0.014, 14, bMat);
    btn.position.set(0.155, -0.195 + (i - 1) * 0.006, 0.045 + i * 0.034);
    hmiHead.add(btn);
  }

  // Prominent Red Mushroom EMO Button on Yellow Safety Guard (HMI Console bottom-right)
  const emoCollar = helpers.makeRoundedBox(0.088, 0.088, 0.036, 0.008, 2, sharedMaterials.safetyYellow);
  emoCollar.position.set(0.165, -0.30, 0.04);
  hmiHead.add(emoCollar);

  const emoStem = helpers.makeCyl(0.016, 0.016, 0.024, 14, sharedMaterials.darkMatte);
  emoStem.rotation.x = Math.PI / 2;
  emoStem.position.set(0.165, -0.30, 0.062);
  hmiHead.add(emoStem);

  const emoHead = helpers.makeCyl(0.030, 0.026, 0.022, 20, sharedMaterials.emoRed);
  emoHead.rotation.x = Math.PI / 2;
  emoHead.position.set(0.165, -0.30, 0.082);
  hmiHead.add(emoHead);

  // Secondary Front-Right Chassis Panel EMO Switch (X = +1.83, Y = 1.07, Z = +0.98)
  const frontEmoGuard = helpers.makeRoundedBox(0.082, 0.082, 0.024, 0.008, 2, sharedMaterials.safetyYellow);
  frontEmoGuard.position.set(1.83, 1.075, 0.982);
  group.add(frontEmoGuard);

  const frontEmoCap = helpers.makeCyl(0.027, 0.024, 0.024, 20, sharedMaterials.emoRed);
  frontEmoCap.rotation.x = Math.PI / 2;
  frontEmoCap.position.set(1.83, 1.075, 1.004);
  group.add(frontEmoCap);

  // ---------------------------------------------------------------------------
  // C. 4-Tier Industrial Signal Tower (X: +1.74, Y: 2.15..2.62, Z: +0.80)
  // ---------------------------------------------------------------------------
  const towerX = 1.74;
  const towerZ = 0.80;

  const towerFlange = helpers.makeCyl(0.052, 0.062, 0.028, 18, sharedMaterials.advantestTrimCharcoal);
  towerFlange.position.set(towerX, 2.164, towerZ);
  group.add(towerFlange);

  const towerMast = helpers.makeCyl(0.015, 0.015, 0.16, 14, sharedMaterials.polishedChrome);
  towerMast.position.set(towerX, 2.245, towerZ);
  group.add(towerMast);

  const towerBaseRing = helpers.makeCyl(0.044, 0.042, 0.032, 20, sharedMaterials.advantestTrimCharcoal);
  towerBaseRing.position.set(towerX, 2.33, towerZ);
  group.add(towerBaseRing);

  // 4 stacked LED cylinders from bottom to top: Blue, Green, Amber, Red
  const tierDefs = [
    { key: 'blue', y: 2.38, hex: 0x38bdf8 },
    { key: 'green', y: 2.445, hex: 0x22c55e },
    { key: 'amber', y: 2.51, hex: 0xf59e0b },
    { key: 'red', y: 2.575, hex: 0xef4444 },
  ];
  const towerTiers = {};
  for (const td of tierDefs) {
    const mat = new THREE.MeshStandardMaterial({
      color: td.hex,
      emissive: new THREE.Color(td.hex),
      emissiveIntensity: 0.1,
      roughness: 0.22,
      metalness: 0.1,
    });
    ownedMaterials.push(mat);
    const cyl = helpers.makeCyl(0.042, 0.042, 0.060, 22, mat);
    cyl.position.set(towerX, td.y, towerZ);
    group.add(cyl);
    towerTiers[td.key] = { mesh: cyl, hex: td.hex };
  }

  const towerCap = helpers.makeCyl(0.040, 0.044, 0.022, 20, sharedMaterials.advantestTrimCharcoal);
  towerCap.position.set(towerX, 2.616, towerZ);
  group.add(towerCap);

  let hmiRefreshTimer = 0;

  return {
    id: 'control-hmi-safety',
    object3D: group,
    update(dt, simState, elapsed) {
      const playing = simState?.playing ?? true;
      const emo = simState?.emoStop ?? false;
      const docked = simState?.docked ?? true;
      const autoTeach = simState?.autoTeaching ?? false;

      // Refresh live HMI canvas display ~5 Hz for crisp telemetry without CPU overhead
      hmiRefreshTimer += dt;
      if (hmiRefreshTimer >= 0.2) {
        hmiRefreshTimer = 0;
        hmiController.redraw(simState);
      }

      // Update 4-tier Signal Tower LEDs (always responsive even when paused!)
      const setTier = (key, intensity) => {
        const tier = towerTiers[key];
        const m = tier?.mesh?.material;
        if (!m) return;
        m.emissive.setHex(tier.hex);
        m.emissiveIntensity = intensity;
      };

      if (emo) {
        const blink = Math.sin(elapsed * 10) > 0 ? 2.4 : 0.18;
        setTier('red', blink);
        setTier('amber', 0.06);
        setTier('green', 0.05);
        setTier('blue', 0.05);
      } else if (!docked) {
        setTier('red', 0.06);
        setTier('amber', 1.4 + 0.5 * Math.sin(elapsed * 5));
        setTier('green', 0.06);
        setTier('blue', 0.15);
      } else if (autoTeach) {
        setTier('red', 0.05);
        setTier('amber', 0.25);
        setTier('green', 0.6);
        setTier('blue', 1.7 + 0.6 * Math.sin(elapsed * 9));
      } else if (playing) {
        setTier('red', 0.05);
        setTier('amber', 0.08);
        setTier('green', 1.85);
        setTier('blue', 0.25);
      } else {
        // Paused / Idle
        setTier('red', 0.05);
        setTier('amber', 1.35);
        setTier('green', 0.15);
        setTier('blue', 0.10);
      }

      // PLC Servo Drive rack LEDs
      for (let i = 0; i < servoLedMeshes.length; i++) {
        const mat = servoLedMeshes[i].material;
        if (!mat) continue;
        if (emo) {
          mat.emissive.setHex(0xef4444);
          mat.emissiveIntensity = 1.2;
        } else {
          mat.emissive.setHex(playing ? 0x22c55e : 0xf59e0b);
          mat.emissiveIntensity = playing ? 0.9 + 0.35 * Math.sin(elapsed * 6 + i) : 0.6;
        }
      }
    },
    dispose() {
      hmiController.dispose();
      for (const t of ownedTextures) t.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
