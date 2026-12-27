import * as THREE from 'three';
import { getSTHTiers, getTier, resolveUpgradeMaterials } from './upgradeHelper.js';

/**
 * Builds the Docking, Utility & Control Subsystems of SEMES STH-5800:
 *  8.  `vertical-docking` (X: -0.64..+0.64, Y: 0.00..1.54, Z: -1.88..-0.06)
 *  12. `thermal-utility`  (X: -1.74..-0.68, Y: 0.08..0.86, Z: -0.88..+0.10)
 *  13. `control-hmi`      (Lower-right cabinet + EMO pod + Right HMI arm + Top Signal Tower)
 */

/**
 * 08. `vertical-docking` — True 90° Upright Vertical Head Docking System & Switchable ATE Test Head
 * Bounds: X: -0.68..+0.68, Y: 0.00..2.02, Z: -2.18..-0.86
 *
 * Stands the Teradyne Magnum VPM / Advantest T5833 / T5503 ATE Test Head 90° VERTICALLY UPRIGHT behind
 * the STH-5800 rear vertical test-site wall. Its front (+Z) vertical face carries the circular
 * TIU/DSA Vertical Docking Ring, Gold Pogo Tower, 4 Horizontal Guide Cones, and Cam Latches.
 * On `simState.docked === false`, cam latches unlock and the entire upright Vertical Plane
 * Manipulator glides smoothly rearward along -Z on twin chrome floor linear rails.
 */
export function buildVerticalDockingModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-vertical-docking';

  // --- 1. Stationary Heavy Floor Linear-Rail Docking Track (Z: -2.18..-0.98, Y: 0.00..0.09) ---
  const floorBed = helpers.makeRoundedBox(
    1.36, 0.06, 1.20, 0.012, 2, sharedMaterials.structuralCharcoal, 'vertical-dock-floor-bed'
  );
  floorBed.position.set(0, 0.03, -1.58);
  group.add(floorBed);

  // Twin gleaming chrome horizontal docking floor rails guiding axial +/-Z docking travel
  for (const rx of [-0.52, 0.52]) {
    const rail = helpers.makeBox(0.048, 0.036, 1.14, sharedMaterials.polishedChrome, `dock-floor-rail-${rx}`);
    rail.position.set(rx, 0.078, -1.58);
    group.add(rail);

    const railTrim = helpers.makeBox(0.018, 0.014, 1.16, sharedMaterials.safetyYellow);
    railTrim.position.set(rx + (rx < 0 ? -0.09 : 0.09), 0.064, -1.58);
    group.add(railTrim);
  }

  // Stationary rear floor umbilical power/cooling junction box
  const floorJunction = helpers.makeRoundedBox(0.76, 0.34, 0.24, 0.014, 2, sharedMaterials.semesSilver);
  floorJunction.position.set(0, 0.22, -2.06);
  group.add(floorJunction);

  // --- 2. Moving Vertical Plane Manipulator + 90° Upright ATE Test Head (glides along -Z when undocked) ---
  const dockingCarriage = new THREE.Group();
  dockingCarriage.name = 'vertical-docking-upright-carriage';

  // Manipulator rolling sled riding the twin chrome floor rails
  const sledBase = helpers.makeRoundedBox(1.26, 0.11, 0.72, 0.014, 2, sharedMaterials.structuralCharcoal);
  sledBase.position.set(0, 0.145, -1.42);
  dockingCarriage.add(sledBase);

  for (const [bx, bz] of [[-0.52, -1.16], [0.52, -1.16], [-0.52, -1.68], [0.52, -1.68]]) {
    const runner = helpers.makeRoundedBox(0.085, 0.055, 0.14, 0.008, 2, sharedMaterials.anodizedBlue);
    runner.position.set(bx, 0.095, bz);
    dockingCarriage.add(runner);
  }

  // Twin Tall Vertical Plane Manipulator Columns (Y: 0.20..2.00) + Elevation Leadscrews + Trunnion Hubs
  for (const cx of [-0.56, 0.56]) {
    const col = helpers.makeCyl(0.052, 0.058, 1.78, 18, sharedMaterials.machinedStainless, `vmanip-col-${cx}`);
    col.position.set(cx, 1.09, -1.46);
    dockingCarriage.add(col);

    const leadScrew = helpers.makeCyl(0.018, 0.018, 1.70, 12, sharedMaterials.polishedChrome);
    leadScrew.position.set(cx, 1.08, -1.35);
    dockingCarriage.add(leadScrew);

    // Top motorized elevation drive housing
    const topDrive = helpers.makeRoundedBox(0.14, 0.11, 0.22, 0.012, 2, sharedMaterials.anodizedBlue);
    topDrive.position.set(cx, 1.98, -1.44);
    dockingCarriage.add(topDrive);

    // Trunnion pivot yoke & counterweight arm suspending the upright ATE Test Head at Y = 1.38
    const trunnionYoke = helpers.makeRoundedBox(0.13, 0.28, 0.34, 0.014, 2, sharedMaterials.semesBlue);
    trunnionYoke.position.set(cx, 1.38, -1.38);
    dockingCarriage.add(trunnionYoke);

    const pivotHub = helpers.makeCyl(0.075, 0.075, 0.14, 20, sharedMaterials.brushedAluminum);
    pivotHub.rotation.z = Math.PI / 2;
    pivotHub.position.set(cx + (cx < 0 ? 0.055 : -0.055), 1.38, -1.26);
    dockingCarriage.add(pivotHub);
  }

  // Upper manipulator tie-bridge spanning the twin vertical columns
  const topBridge = helpers.makeRoundedBox(1.24, 0.085, 0.16, 0.012, 2, sharedMaterials.semesWhite);
  topBridge.position.set(0, 1.98, -1.46);
  dockingCarriage.add(topBridge);

  // Curved Thick Black ATE Umbilical Power & Liquid-Cooling Cable Bundles (rear of test head -> lower sled)
  for (const ux of [-0.22, 0.0, 0.22]) {
    const cable = helpers.makePipe(
      [
        [ux, 1.18, -1.49],
        [ux * 1.08, 0.88, -1.78],
        [ux * 1.06, 0.44, -1.82],
        [ux, 0.22, -1.62],
      ],
      0.034,
      sharedMaterials.cableBlack,
      20,
      `ate-vertical-umbilical-${ux}`
    );
    dockingCarriage.add(cable);
  }

  // --- 90° UPRIGHT VERTICAL ATE TEST HEAD (0.96m W × 1.18m H × 0.46m D, centered at Y = 1.38, Z = -1.24) ---
  // Uses explicit modelLine (`T5833 / T5503` for Advantest, `MAGNUM VPM` for Teradyne) with safe fallback
  const makeSthTesterTex = (brand, modelLine) => {
    if (typeof helpers.createTesterBrandTexture === 'function' && helpers.createTesterBrandTexture.length >= 2) {
      return helpers.createTesterBrandTexture(brand, modelLine);
    }
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const isAdv = brand !== 'teradyne';
    ctx.fillStyle = isAdv ? '#1f2735' : '#223342';
    ctx.fillRect(0, 0, 512, 160);
    ctx.fillStyle = isAdv ? '#C8102E' : '#0085AD';
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 146, 512, 14);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, 22, 492, 118);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 40px "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(isAdv ? 'ADVANTEST' : 'TERADYNE', 24, 66);
    ctx.fillStyle = isAdv ? '#C8102E' : '#00A9CE';
    ctx.fillRect(326, 40, 164, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 17px "Consolas", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(modelLine, 408, 61);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 16px "Consolas", monospace';
    ctx.fillText(
      isAdv ? 'VERTICAL HEAD DOCKING · MEMORY ATE' : 'VERTICAL PLANE MANIPULATOR · ATE',
      24,
      114
    );
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  const advTex = makeSthTesterTex('advantest', 'T5833 / T5503');
  const terTex = makeSthTesterTex('teradyne', 'MAGNUM VPM');
  const louverTex = helpers.createLouverTexture('#2a394a');
  disposables.textures.push(advTex, terTex, louverTex);

  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x252d3a,
    metalness: 0.36,
    roughness: 0.40,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xc8102e,
    metalness: 0.28,
    roughness: 0.26,
  });
  const faceplateMat = new THREE.MeshStandardMaterial({
    map: advTex,
    roughness: 0.30,
    metalness: 0.18,
  });
  const ventMat = new THREE.MeshStandardMaterial({
    map: louverTex,
    roughness: 0.45,
    metalness: 0.35,
  });
  disposables.materials.push(housingMat, accentMat, faceplateMat, ventMat);

  // Main tall upright vertical ATE Test Head slab (0.96W x 1.18H x 0.46D)
  const headChassis = helpers.makeRoundedBox(
    0.96, 1.18, 0.46, 0.036, 3, housingMat, 'ate-vertical-test-head-chassis'
  );
  headChassis.position.set(0, 1.38, -1.24);
  dockingCarriage.add(headChassis);

  // Prominent Brand-Colored Vertical Trim Strips (Left/Right tall vertical rails + Top crown bezel)
  const accentTop = helpers.makeBox(0.98, 0.055, 0.48, accentMat, 'ate-accent-top');
  accentTop.position.set(0, 1.94, -1.24);
  dockingCarriage.add(accentTop);

  const accentBot = helpers.makeBox(0.98, 0.045, 0.48, accentMat, 'ate-accent-bot');
  accentBot.position.set(0, 0.815, -1.24);
  dockingCarriage.add(accentBot);

  const accentLeft = helpers.makeBox(0.024, 1.14, 0.065, accentMat, 'ate-accent-left');
  accentLeft.position.set(-0.484, 1.38, -1.04);
  dockingCarriage.add(accentLeft);

  const accentRight = helpers.makeBox(0.024, 1.14, 0.065, accentMat, 'ate-accent-right');
  accentRight.position.set(0.484, 1.38, -1.04);
  dockingCarriage.add(accentRight);

  // Rear & Side Brand Nameplates (switches unmistakably between TERADYNE MAGNUM VPM and ADVANTEST T5833 / T5503)
  const plateRear = new THREE.Mesh(new THREE.PlaneGeometry(0.80, 0.25), faceplateMat);
  plateRear.name = 'ate-brand-plate-rear';
  plateRear.rotation.y = Math.PI;
  plateRear.position.set(0, 1.66, -1.474);
  dockingCarriage.add(plateRear);

  const plateLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.13), faceplateMat);
  plateLeft.name = 'ate-brand-plate-left';
  plateLeft.rotation.y = -Math.PI / 2;
  plateLeft.position.set(-0.484, 1.72, -1.24);
  dockingCarriage.add(plateLeft);

  const plateRight = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.13), faceplateMat);
  plateRight.name = 'ate-brand-plate-right';
  plateRight.rotation.y = Math.PI / 2;
  plateRight.position.set(0.484, 1.72, -1.24);
  dockingCarriage.add(plateRight);

  // Rear vertical cooling louver vents & twin exhaust fans
  const rearVent = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.34), ventMat);
  rearVent.rotation.y = Math.PI;
  rearVent.position.set(0, 1.32, -1.473);
  dockingCarriage.add(rearVent);

  for (const fx of [-0.24, 0.24]) {
    const fan = helpers.makeCyl(0.11, 0.11, 0.02, 18, sharedMaterials.darkMatte);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(fx, 0.98, -1.474);
    dockingCarriage.add(fan);
  }

  // --- FRONT VERTICAL FACE (+Z side, Z = -1.01..-0.86): TIU/DSA Vertical Docking Ring + Gold Pogo Tower ---
  // Circular Machined Stainless TIU / DSA Vertical Adapter Ring facing +Z
  const tiuRing = helpers.makeCyl(0.39, 0.42, 0.075, 32, sharedMaterials.machinedStainless, 'vertical-tiu-dsa-ring');
  tiuRing.rotation.x = Math.PI / 2;
  tiuRing.position.set(0, 1.38, -0.975);
  dockingCarriage.add(tiuRing);

  // Brand-colored inner DSA bezel ring
  const dsaBezel = helpers.makeCyl(0.34, 0.35, 0.03, 28, accentMat, 'vertical-dsa-bezel');
  dsaBezel.rotation.x = Math.PI / 2;
  dsaBezel.position.set(0, 1.38, -0.935);
  dockingCarriage.add(dsaBezel);

  // Vertical Gold Pogo Tower / High-Density 512P Contact Interface Block facing forward (+Z)
  const pogoBlock = helpers.makeRoundedBox(0.56, 0.38, 0.065, 0.01, 2, sharedMaterials.gold, 'vertical-gold-pogo-tower');
  pogoBlock.position.set(0, 1.38, -0.91);
  dockingCarriage.add(pogoBlock);

  // Sub-grid of visible vertical pogo contact banks on the +Z front contact face
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bank = helpers.makeBox(0.11, 0.068, 0.016, sharedMaterials.brass);
      bank.position.set((col - 1.5) * 0.128, 1.38 + (row - 1.5) * 0.084, -0.875);
      dockingCarriage.add(bank);
    }
  }

  // 4 Horizontal Tapered Hard-Docking Guide Cones projecting forward (+Z) into STH-5800 rear bulkhead
  for (const [gx, gy] of [[-0.38, 1.04], [0.38, 1.04], [-0.38, 1.72], [0.38, 1.72]]) {
    const cone = helpers.makeCyl(0.012, 0.028, 0.10, 14, sharedMaterials.polishedChrome);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(gx, gy, -0.94);
    dockingCarriage.add(cone);
  }

  // 4 Rotating Brass Vertical-Plane Docking Cam Latches (swing open on undock)
  const camLatches = [];
  for (const [lx, ly] of [[-0.45, 1.18], [0.45, 1.18], [-0.45, 1.58], [0.45, 1.58]]) {
    const latch = helpers.makeRoundedBox(0.045, 0.095, 0.09, 0.008, 2, sharedMaterials.brass);
    latch.position.set(lx, ly, -0.98);
    dockingCarriage.add(latch);
    camLatches.push({ mesh: latch, side: lx < 0 ? -1 : 1 });
  }

  // Vertical Docking Interlock LED Strips on left & right front vertical bezel edges
  const dockLedMeshes = [];
  for (const lx of [-0.46, 0.46]) {
    const ledMat = helpers.createLedMaterial(0x22c55e, 1.4);
    disposables.materials.push(ledMat);
    const led = helpers.makeBox(0.022, 0.56, 0.022, ledMat, `vertical-docking-led-${lx}`);
    led.position.set(lx, 1.38, -1.005);
    dockingCarriage.add(led);
    dockLedMeshes.push(led);
  }

  group.add(dockingCarriage);

  // --- `traceability_rfid_2d` Vertical Auto-Docking Upgrade Hardware ---
  const upDock = resolveUpgradeMaterials(sharedMaterials, disposables);

  // `available`: 4 Glowing Emerald Auto-Docking Beacons on vertical head corners
  const dockAvailBeacons = new THREE.Group();
  dockAvailBeacons.visible = false;
  for (const [bx, by] of [[-0.45, 0.90], [0.45, 0.90], [-0.45, 1.86], [0.45, 1.86]]) {
    const b = helpers.makeCyl(0.026, 0.026, 0.055, 14, upDock.availableGlow);
    b.rotation.x = Math.PI / 2;
    b.position.set(bx, by, -0.99);
    dockAvailBeacons.add(b);
  }
  dockingCarriage.add(dockAvailBeacons);

  // `future`: 4-Point Vertical Laser Interferometer Zero-Drift Auto-Docking
  // (4 crisp violet-cyan laser alignment beams + 4 micron-lock reticle rings locking the upright head to the rear 90° wall!)
  const dockFutureInterf = new THREE.Group();
  dockFutureInterf.name = 'vertical-docking-4pt-laser-interferometer';
  dockFutureInterf.visible = false;
  const interfRings = [];
  for (const [ix, iy] of [[-0.44, 0.94], [0.44, 0.94], [-0.44, 1.82], [0.44, 1.82]]) {
    const emitter = helpers.makeCyl(0.022, 0.026, 0.045, 14, upDock.piezoViolet);
    emitter.rotation.x = Math.PI / 2;
    emitter.position.set(ix, iy, -1.00);
    dockFutureInterf.add(emitter);

    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 10), upDock.laserCyan);
    beam.rotation.x = Math.PI / 2;
    beam.position.set(ix, iy, -0.89);
    dockFutureInterf.add(beam);

    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.036, 0.048, 24), upDock.laserViolet);
    reticle.position.set(ix, iy, -0.86);
    dockFutureInterf.add(reticle);
    interfRings.push(reticle);
  }
  dockingCarriage.add(dockFutureInterf);

  const accentMeshes = [accentTop, accentBot, accentLeft, accentRight, dsaBezel];
  const plateMeshes = [plateRear, plateLeft, plateRight];
  let currentBrand = null;
  let dockFactor = 1.0;
  let dockTime = 0;

  function update(dt, simState) {
    dockTime += dt;
    const docked = simState?.docked ?? true;
    const testerType = simState?.testerType === 'teradyne' ? 'teradyne' : 'advantest';
    const emo = Boolean(simState?.emoStop);
    const traceTier = getTier(simState, 'traceability_rfid_2d');

    dockAvailBeacons.visible = traceTier === 'available';
    dockFutureInterf.visible = traceTier === 'future' && !emo;
    if (dockFutureInterf.visible) {
      for (let i = 0; i < interfRings.length; i++) {
        interfRings[i].rotation.z = dockTime * (i % 2 === 0 ? 2.2 : -2.2);
      }
    }

    // Smooth horizontal axial docking/undocking along -Z floor rails (works even while paused!)
    const targetDock = docked ? 1.0 : 0.0;
    dockFactor = THREE.MathUtils.lerp(dockFactor, targetDock, Math.min(1, dt * 4.5));
    if (Math.abs(dockFactor - targetDock) < 0.002) dockFactor = targetDock;

    const u = 1.0 - dockFactor;
    const smoothU = u * u * (3 - 2 * u);

    // Retract upright vertical test head rearward along -Z (-0.50m) to cleanly expose vertical Gold Pogo/TIU face
    dockingCarriage.position.set(0, 0, -0.50 * smoothU);

    // Swing brass cam latches open when undocked
    for (const c of camLatches) {
      c.mesh.rotation.y = c.side * smoothU * 0.95;
    }

    // Dynamically switch Teradyne Magnum VPM vs Advantest T5833 / T5503 upright vertical head styling
    if (testerType !== currentBrand) {
      currentBrand = testerType;
      const isTer = testerType === 'teradyne';
      if (headChassis.material) {
        headChassis.material.color.setHex(isTer ? 0x233748 : 0x252d3a);
      }
      for (const m of accentMeshes) {
        if (m.material) m.material.color.setHex(isTer ? 0x0097c4 : 0xc8102e);
      }
      const nextTex = isTer ? terTex : advTex;
      for (const p of plateMeshes) {
        if (p.material) {
          p.material.map = nextTex;
          p.material.needsUpdate = true;
        }
      }
    }

    // Update Vertical Docking Interlock LEDs
    for (const led of dockLedMeshes) {
      if (!led.material?.emissive) continue;
      if (emo) {
        led.material.emissive.setHex(0xef4444);
        led.material.emissiveIntensity = 1.5;
      } else if (dockFactor > 0.94) {
        led.material.emissive.setHex(0x22c55e);
        led.material.emissiveIntensity = 1.45;
      } else {
        led.material.emissive.setHex(0xf59e0b);
        led.material.emissiveIntensity = 1.25;
      }
    }
  }

  return { group, update };
}

/**
 * 12. `thermal-utility` — Lower-Left Cryogenic LN2 / Heater / CDA / Vacuum Utility Cabinet
 * Bounds: X: -1.74..-0.68, Y: 0.08..0.86, Z: -0.88..+0.10
 */
export function buildThermalUtilityModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-thermal-utility';

  // Cabinet structural base & frame
  const base = helpers.makeRoundedBox(1.02, 0.04, 0.94, 0.008, 2, sharedMaterials.structuralCharcoal);
  base.position.set(-1.21, 0.11, -0.39);
  group.add(base);

  const midShelf = helpers.makeBox(0.98, 0.022, 0.88, sharedMaterials.semesSilver);
  midShelf.position.set(-1.21, 0.47, -0.39);
  group.add(midShelf);

  // Rear vertical utility mounting backplane
  const backplane = helpers.makeBox(0.98, 0.72, 0.024, sharedMaterials.structuralCharcoal);
  backplane.position.set(-1.21, 0.48, -0.84);
  group.add(backplane);

  // --- Vacuum-Insulated LN2 Cryogenic Supply Tank & Solenoid Valve Manifold ---
  const ln2Tank = helpers.makeCyl(0.115, 0.115, 0.56, 20, sharedMaterials.ln2Insulated, 'ln2-cryo-vessel');
  ln2Tank.position.set(-1.54, 0.44, -0.58);
  group.add(ln2Tank);

  const ln2Cap = helpers.makeCyl(0.122, 0.122, 0.04, 20, sharedMaterials.machinedStainless);
  ln2Cap.position.set(-1.54, 0.72, -0.58);
  group.add(ln2Cap);

  // Insulated stainless cryogenic transfer pipes routing upward to Soak Chamber
  const ln2Pipe = helpers.makePipe(
    [
      [-1.54, 0.73, -0.58],
      [-1.54, 0.82, -0.68],
      [-1.40, 0.83, -0.74],
      [-1.24, 0.83, -0.74],
    ],
    0.018,
    sharedMaterials.ln2Insulated,
    18,
    'ln2-supply-pipe'
  );
  group.add(ln2Pipe);

  // Copper Heat-Exchanger Condenser Coils
  for (let i = 0; i < 4; i++) {
    const cuPipe = helpers.makePipe(
      [
        [-1.34, 0.22 + i * 0.06, -0.68],
        [-1.12, 0.22 + i * 0.06, -0.68],
        [-1.08, 0.25 + i * 0.06, -0.52],
        [-1.34, 0.25 + i * 0.06, -0.52],
      ],
      0.012,
      sharedMaterials.copper,
      16
    );
    group.add(cuPipe);
  }

  // --- Solenoid Valve Bank & 4-Tier `vacuum_valve_sensor` / `dewpoint_n2_purge` Utility Hardware ---
  const upUtil = resolveUpgradeMaterials(sharedMaterials, disposables);
  const valveBankGroup = new THREE.Group();
  const valveBlock = helpers.makeRoundedBox(0.38, 0.09, 0.12, 0.008, 2, sharedMaterials.anodizedBlue, 'solenoid-manifold');
  valveBlock.position.set(-1.02, 0.55, -0.22);
  valveBankGroup.add(valveBlock);

  for (let i = 0; i < 5; i++) {
    const coil = helpers.makeBox(0.045, 0.065, 0.055, sharedMaterials.darkMatte);
    coil.position.set(-1.16 + i * 0.07, 0.62, -0.22);
    valveBankGroup.add(coil);
  }

  for (let i = 0; i < 3; i++) {
    const tube = helpers.makePipe(
      [
        [-1.15 + i * 0.08, 0.64, -0.20],
        [-1.15 + i * 0.08, 0.78, -0.14],
        [-0.95 + i * 0.05, 0.82, -0.02],
      ],
      0.008,
      sharedMaterials.pneumaticBlue,
      14
    );
    valveBankGroup.add(tube);
  }
  group.add(valveBankGroup);

  // `vacuum_valve_sensor === 'removed'`: Bulky grey shared pressure switch + red LED
  const utilValveRemoved = new THREE.Group();
  utilValveRemoved.visible = false;
  const greyBox = helpers.makeRoundedBox(0.24, 0.13, 0.14, 0.008, 2, upUtil.removedSteel);
  greyBox.position.set(-1.02, 0.57, -0.22);
  utilValveRemoved.add(greyBox);
  const greyWarn = helpers.makeBox(0.14, 0.026, 0.02, upUtil.removedWarning);
  greyWarn.position.set(-1.02, 0.59, -0.14);
  utilValveRemoved.add(greyWarn);
  group.add(utilValveRemoved);

  // `vacuum_valve_sensor === 'available'`: Glowing emerald MEMS digital flow bar on utility manifold
  const utilMemsAvail = helpers.makeBox(0.36, 0.020, 0.016, upUtil.availableGlow);
  utilMemsAvail.position.set(-1.02, 0.55, -0.15);
  utilMemsAvail.visible = false;
  group.add(utilMemsAvail);

  // `vacuum_valve_sensor === 'future'`: Sleek violet-cyan piezo micro-vacuum controller pod
  const utilPiezoFuture = helpers.makeRoundedBox(0.34, 0.075, 0.10, 0.008, 2, upUtil.piezoViolet);
  utilPiezoFuture.position.set(-1.02, 0.56, -0.22);
  utilPiezoFuture.visible = false;
  group.add(utilPiezoFuture);

  // --- 3 Detailed Analog Pressure Gauges (LN2, CDA, VAC) ---
  const gaugeGroup = new THREE.Group();
  const gaugeSpecs = [
    { x: -1.50, label: 'LN2', angle: -0.45 },
    { x: -1.24, label: 'CDA', angle: 0.15 },
    { x: -0.98, label: 'VAC', angle: -0.95 },
  ];
  for (const g of gaugeSpecs) {
    const bezel = helpers.makeCyl(0.052, 0.052, 0.028, 18, sharedMaterials.machinedStainless);
    bezel.rotation.x = Math.PI / 2;
    bezel.position.set(g.x, 0.72, 0.02);
    gaugeGroup.add(bezel);

    const gTex = helpers.createPressureGaugeTexture(g.label, g.angle);
    disposables.textures.push(gTex);
    const gMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.25, metalness: 0.1 });
    disposables.materials.push(gMat);
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.044, 20), gMat);
    dial.position.set(g.x, 0.72, 0.036);
    gaugeGroup.add(dial);
  }
  group.add(gaugeGroup);

  // `dewpoint_n2_purge === 'available'` / `'future'`: PID Dew-Point / TDLAS Optical Monitor Box
  const utilDewAvail = helpers.makeBox(0.46, 0.030, 0.024, upUtil.availableGlow);
  utilDewAvail.position.set(-1.24, 0.80, 0.025);
  utilDewAvail.visible = false;
  group.add(utilDewAvail);

  const utilTdlasFuture = helpers.makeRoundedBox(0.48, 0.085, 0.06, 0.008, 2, upUtil.piezoViolet);
  utilTdlasFuture.position.set(-1.24, 0.76, 0.01);
  utilTdlasFuture.visible = false;
  group.add(utilTdlasFuture);

  // Cryo-Active & Heater-Active Thermal Utility LEDs
  const cryoLedMat = helpers.createLedMaterial(0x0ea5e9, 0.3);
  const heatLedMat = helpers.createLedMaterial(0xf59e0b, 1.2);
  disposables.materials.push(cryoLedMat, heatLedMat);

  const cryoLed = helpers.makeBox(0.16, 0.022, 0.018, cryoLedMat, 'utility-cryo-led');
  cryoLed.position.set(-1.46, 0.56, 0.02);
  group.add(cryoLed);

  const heatLed = helpers.makeBox(0.16, 0.022, 0.018, heatLedMat, 'utility-heat-led');
  heatLed.position.set(-1.12, 0.56, 0.02);
  group.add(heatLed);

  function update(dt, simState) {
    const temp = simState?.temperature ?? 85;
    const emo = Boolean(simState?.emoStop);
    const valveTier = getTier(simState, 'vacuum_valve_sensor');
    const dewTier = getTier(simState, 'dewpoint_n2_purge');

    valveBankGroup.visible = valveTier === 'baseline' || valveTier === 'available';
    utilValveRemoved.visible = valveTier === 'removed';
    utilMemsAvail.visible = valveTier === 'available';
    utilPiezoFuture.visible = valveTier === 'future';

    gaugeGroup.visible = dewTier !== 'removed';
    utilDewAvail.visible = dewTier === 'available';
    utilTdlasFuture.visible = dewTier === 'future';

    const isCryo = temp < 15;
    const isHeat = temp > 45;

    if (cryoLed.material?.emissive) {
      cryoLed.material.emissive.setHex((emo || (dewTier === 'removed' && temp < 0)) ? 0xef4444 : 0x0ea5e9);
      cryoLed.material.emissiveIntensity = (dewTier === 'removed' && temp < 0) ? 1.85 : emo ? 0.3 : isCryo ? 1.65 : 0.18;
    }
    if (heatLed.material?.emissive) {
      heatLed.material.emissive.setHex(emo ? 0xef4444 : 0xf97316);
      heatLed.material.emissiveIntensity = emo ? 0.3 : isHeat ? 1.65 : 0.18;
    }
  }

  return { group, update };
}

/**
 * 13. `control-hmi` — Lower-Right Control Cabinet + Front EMO Pod + Right Articulated HMI Arm + Top Signal Tower
 */
export function buildControlHmiModule(sharedMaterials, disposables) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'sth5800-control-hmi';

  // --- Volume 1: Lower-Right Electrical Control Cabinet (X: +0.68..+1.74, Y: 0.08..0.86, Z: -0.88..+0.10) ---
  const cabBody = helpers.makeRoundedBox(1.00, 0.74, 0.90, 0.014, 2, sharedMaterials.semesSilver, 'control-cabinet');
  cabBody.position.set(1.21, 0.47, -0.39);
  group.add(cabBody);

  // Vented Louver Door Panels on front & right of control cabinet
  const louverTex = helpers.createLouverTexture('#cfd7e2');
  disposables.textures.push(louverTex);
  const louverMat = new THREE.MeshStandardMaterial({
    map: louverTex,
    roughness: 0.38,
    metalness: 0.28,
  });
  disposables.materials.push(louverMat);

  const frontLouver = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.54), louverMat);
  frontLouver.position.set(1.21, 0.47, 0.065);
  group.add(frontLouver);

  // Internal Multi-Axis Servo Amp Rack visible on top/side edge
  for (let i = 0; i < 6; i++) {
    const amp = helpers.makeBox(0.08, 0.24, 0.16, sharedMaterials.structuralCharcoal);
    amp.position.set(0.84 + i * 0.12, 0.68, -0.22);
    group.add(amp);

    const ampTrim = helpers.makeBox(0.06, 0.018, 0.012, sharedMaterials.anodizedBlue);
    ampTrim.position.set(0.84 + i * 0.12, 0.77, -0.135);
    group.add(ampTrim);
  }

  // --- Volume 2: Front-Right Operator Switch Bar & Red EMO Mushroom Switch (X: +1.08..+1.72, Y: 1.04..1.18, Z: +0.94..+1.03) ---
  const switchPod = helpers.makeRoundedBox(
    0.58, 0.12, 0.07, 0.012, 2, sharedMaterials.structuralCharcoal, 'operator-switch-bar'
  );
  switchPod.position.set(1.38, 1.08, 0.965);
  group.add(switchPod);

  // Protective Yellow EMO Collar + Red Mushroom Emergency Stop Button
  const emoCollar = helpers.makeCyl(0.036, 0.04, 0.026, 18, sharedMaterials.safetyYellow, 'emo-collar');
  emoCollar.rotation.x = Math.PI / 2;
  emoCollar.position.set(1.56, 1.08, 1.005);
  group.add(emoCollar);

  const emoButtonMat = sharedMaterials.clone('emoRed');
  disposables.materials.push(emoButtonMat);
  const emoButton = helpers.makeCyl(0.028, 0.022, 0.032, 18, emoButtonMat, 'emo-mushroom-button');
  emoButton.rotation.x = Math.PI / 2;
  emoButton.position.set(1.56, 1.08, 1.028);
  group.add(emoButton);

  // Illuminated Start (Green), Stop (Amber), Reset (Blue) Pushbuttons
  const btnConfigs = [
    { x: 1.18, color: 0x22c55e, name: 'btn-start' },
    { x: 1.28, color: 0xf59e0b, name: 'btn-stop' },
    { x: 1.38, color: 0x38bdf8, name: 'btn-reset' },
  ];
  for (const b of btnConfigs) {
    const bMat = helpers.createLedMaterial(b.color, 0.9);
    disposables.materials.push(bMat);
    const btn = helpers.makeCyl(0.017, 0.017, 0.018, 14, bMat, b.name);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(b.x, 1.08, 1.005);
    group.add(btn);
  }

  // --- Volume 3: Right-Side Articulated 19" HMI Touchscreen Monitor Arm (X: +1.80..+2.32, Y: 1.28..1.66, Z: +0.86..+1.12) ---
  const armMount = helpers.makeRoundedBox(0.05, 0.14, 0.10, 0.008, 2, sharedMaterials.structuralCharcoal);
  armMount.position.set(1.815, 1.48, 0.86);
  group.add(armMount);

  const armSegment = helpers.makeCyl(0.022, 0.022, 0.24, 14, sharedMaterials.brushedAluminum);
  armSegment.rotation.z = Math.PI / 2;
  armSegment.position.set(1.94, 1.48, 0.89);
  armSegment.rotation.y = -0.25;
  group.add(armSegment);

  const pivotJoint = helpers.makeCyl(0.032, 0.032, 0.08, 14, sharedMaterials.anodizedBlue);
  pivotJoint.position.set(2.06, 1.48, 0.93);
  group.add(pivotJoint);

  // HMI Monitor Assembly (angled 25° toward operator)
  const monitorGroup = new THREE.Group();
  monitorGroup.name = 'sth5800-hmi-monitor';
  monitorGroup.position.set(2.10, 1.47, 0.99);
  monitorGroup.rotation.y = -0.44; // ~25 deg toward front operator

  const bezel = helpers.makeRoundedBox(0.46, 0.34, 0.036, 0.012, 2, sharedMaterials.structuralCharcoal);
  monitorGroup.add(bezel);

  // Signature SEMES Blue outer bezel trim
  const bezelAccent = helpers.makeBox(0.47, 0.022, 0.04, sharedMaterials.semesBlue);
  bezelAccent.position.set(0, 0.165, 0);
  monitorGroup.add(bezelAccent);

  // Live Canvas HMI Screen Controller
  const hmiController = helpers.createHmiScreenController({
    machineId: 'sth5800',
    title: 'SEMES STH-5800 HMI',
    headerColor: '#0B4DA2',
    accentColor: '#38bdf8',
    parallelismLabel: '512P [16×32]',
  });
  disposables.controllers.push(hmiController);

  const screenMat = new THREE.MeshStandardMaterial({
    map: hmiController.texture,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: hmiController.texture,
    emissiveIntensity: 0.72,
    roughness: 0.16,
    metalness: 0.05,
  });
  disposables.materials.push(screenMat);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.29), screenMat);
  screenMesh.name = 'sth5800-hmi-screen';
  screenMesh.position.set(0, -0.005, 0.02);
  monitorGroup.add(screenMesh);

  // Futuristic HMI upgrade perimeter glow bezel (`traceability_rfid_2d` / overall upgrade halo)
  const hmiHaloMat = helpers.createLedMaterial(0x8b5cf6, 1.5);
  disposables.materials.push(hmiHaloMat);
  const hmiHaloFrame = helpers.makeBox(0.48, 0.36, 0.012, hmiHaloMat, 'sth5800-hmi-upgrade-halo');
  hmiHaloFrame.position.set(0, 0, -0.015);
  hmiHaloFrame.visible = false;
  monitorGroup.add(hmiHaloFrame);

  group.add(monitorGroup);

  // --- Volume 4: Top 4-Tier Industrial Signal Tower (X: +1.56, Y: 2.20..2.65, Z: +0.76) ---
  const towerBase = helpers.makeCyl(0.052, 0.058, 0.036, 18, sharedMaterials.structuralCharcoal);
  towerBase.position.set(1.56, 2.218, 0.76);
  group.add(towerBase);

  const towerMast = helpers.makeCyl(0.016, 0.018, 0.14, 14, sharedMaterials.brushedAluminum);
  towerMast.position.set(1.56, 2.29, 0.76);
  group.add(towerMast);

  const tierSpecs = [
    { key: 'blue',  y: 2.385, hex: 0x38bdf8 },
    { key: 'green', y: 2.455, hex: 0x22c55e },
    { key: 'amber', y: 2.525, hex: 0xf59e0b },
    { key: 'red',   y: 2.595, hex: 0xef4444 },
  ];
  const towerMeshes = {};
  for (const t of tierSpecs) {
    const tMat = helpers.createLedMaterial(t.hex, 0.18);
    disposables.materials.push(tMat);
    const tier = helpers.makeCyl(0.042, 0.042, 0.064, 20, tMat, `signal-tower-${t.key}`);
    tier.position.set(1.56, t.y, 0.76);
    group.add(tier);
    towerMeshes[t.key] = { mesh: tier, hex: t.hex };
  }

  const towerCap = helpers.makeCyl(0.044, 0.044, 0.022, 20, sharedMaterials.semesWhite);
  towerCap.position.set(1.56, 2.638, 0.76);
  group.add(towerCap);

  let animTime = 0;
  let hmiRefreshTimer = 0;

  function update(dt, simState) {
    animTime += dt;
    hmiRefreshTimer += dt;

    const emo = Boolean(simState?.emoStop);
    const playing = simState?.playing ?? true;
    const docked = simState?.docked ?? true;
    const autoTeaching = Boolean(simState?.autoTeaching);

    // Update HMI upgrade perimeter glow halo (`future` violet-cyan / `available` emerald)
    const tiers = getSTHTiers(simState);
    let futN = 0;
    let avaN = 0;
    for (const v of Object.values(tiers)) {
      if (v === 'future') futN++;
      else if (v === 'available') avaN++;
    }
    const showFutHalo = tiers.traceability_rfid_2d === 'future' || futN >= 3;
    const showAvaHalo = !showFutHalo && (tiers.traceability_rfid_2d === 'available' || avaN >= 3);
    hmiHaloFrame.visible = showFutHalo || showAvaHalo;
    if (hmiHaloFrame.visible && hmiHaloFrame.material?.emissive) {
      const hHex = showFutHalo ? 0xa855f7 : 0x10b981;
      hmiHaloFrame.material.color.setHex(hHex);
      hmiHaloFrame.material.emissive.setHex(hHex);
      hmiHaloFrame.material.emissiveIntensity = 1.2 + 0.45 * Math.sin(animTime * 4.0);
    }

    // Depress & pulse Red EMO mushroom switch when triggered
    const targetEmoZ = emo ? 1.016 : 1.028;
    emoButton.position.z = THREE.MathUtils.lerp(emoButton.position.z, targetEmoZ, Math.min(1, dt * 14));
    if (emoButton.material?.emissive) {
      emoButton.material.emissive.setHex(emo ? 0xff1e1e : 0x4a0808);
      emoButton.material.emissiveIntensity = emo ? 1.1 + 0.9 * Math.abs(Math.sin(animTime * 10)) : 0.25;
    }

    // Drive 4-tier Signal Tower LEDs
    const setTier = (key, activeIntensity) => {
      const m = towerMeshes[key].mesh.material;
      if (!m || !m.emissive) return;
      m.emissive.setHex(towerMeshes[key].hex);
      m.emissiveIntensity = activeIntensity;
    };

    if (emo) {
      const strobe = Math.sin(animTime * 16) > 0 ? 2.2 : 0.15;
      setTier('red', strobe);
      setTier('amber', 0.1);
      setTier('green', 0.08);
      setTier('blue', 0.08);
    } else if (autoTeaching) {
      setTier('red', 0.08);
      setTier('amber', 0.12);
      setTier('green', 0.35);
      setTier('blue', 1.3 + 0.8 * Math.sin(animTime * 12));
    } else if (!docked) {
      setTier('red', 0.08);
      setTier('amber', 1.35);
      setTier('green', 0.08);
      setTier('blue', 1.15);
    } else if (!playing) {
      setTier('red', 0.08);
      setTier('amber', 1.45);
      setTier('green', 0.12);
      setTier('blue', 0.12);
    } else {
      setTier('red', 0.08);
      setTier('amber', 0.10);
      setTier('green', 1.65);
      setTier('blue', 0.25);
    }

    // Redraw live HMI screen canvas at ~5 Hz for crisp telemetry with minimal overhead
    if (hmiRefreshTimer >= 0.2) {
      hmiRefreshTimer = 0;
      hmiController.redraw(simState);
    }
  }

  return { group, update };
}
