import * as THREE from 'three';
import {
  build512PTestTray,
  createAirflowStream,
  buildBlowerImpeller,
  smoothstep,
  stageProgress,
  pingPongSmooth,
} from './geometryUtils.js';

/**
 * Builds the 4 rear-upper Thermal & High-Parallel 512P Contact Chamber subsystems:
 *  05. `soak-chamber`       (X:-1.82..-0.78, Y:0.88..2.02, Z:-0.92..+0.02)
 *  06. `test-site-contact`  (X:-0.74..+0.74, Y:0.90..1.54, Z:-0.92..+0.02)
 *  07. `pusher-match-kit`   (X:-0.66..+0.66, Y:1.56..2.06, Z:-0.84..-0.04)
 *  09. `desoak-chamber`     (X:+0.78..+1.82, Y:0.88..2.02, Z:-0.92..+0.02)
 */

const _tmpColor = new THREE.Color();
const _ambientColor = new THREE.Color(0xcbd5e1);
const _n2CyanColor = new THREE.Color(0x38bdf8);
const _dummy = new THREE.Object3D();

// =============================================================================
// 05. 8-TIER VERTICAL RACK SOAK THERMAL CHAMBER (-10~+100°C / -40~+125°C)
// =============================================================================
export function buildSoakChamber(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-soak-chamber';

  const ownedMaterials = [];

  // Bounds: X: -1.82..-0.78 (center -1.30, W=1.04), Y: 0.88..2.02 (center 1.45, H=1.14), Z: -0.92..+0.02 (center -0.45, D=0.94)
  const cx = -1.30;
  const cz = -0.45;

  // Double-walled insulated stainless thermal chamber shell (leaving front & inner viewing window open!)
  const floorWall = helpers.makeRoundedBox(1.02, 0.05, 0.92, 0.008, 2, sharedMaterials.chamberInsulation);
  floorWall.position.set(cx, 0.905, cz);
  group.add(floorWall);

  const ceilingWall = helpers.makeRoundedBox(1.02, 0.06, 0.92, 0.008, 2, sharedMaterials.chamberInsulation);
  ceilingWall.position.set(cx, 1.985, cz);
  group.add(ceilingWall);

  const backWall = helpers.makeBox(1.00, 1.06, 0.055, sharedMaterials.chamberInsulation);
  backWall.position.set(cx, 1.445, -0.89);
  group.add(backWall);

  const leftWall = helpers.makeBox(0.055, 1.06, 0.88, sharedMaterials.chamberInsulation);
  leftWall.position.set(-1.79, 1.445, cz);
  group.add(leftWall);

  // Inner stainless thermal divider wall with transfer slot toward Test Site
  const rightTop = helpers.makeBox(0.045, 0.42, 0.88, sharedMaterials.machinedStainless);
  rightTop.position.set(-0.805, 1.76, cz);
  group.add(rightTop);

  const rightBot = helpers.makeBox(0.045, 0.24, 0.88, sharedMaterials.machinedStainless);
  rightBot.position.set(-0.805, 1.04, cz);
  group.add(rightBot);

  // Front insulated door frame + crystal-clear thermal observation glass
  const frontTopBar = helpers.makeBox(1.00, 0.10, 0.045, sharedMaterials.advantestPanelSilver);
  frontTopBar.position.set(cx, 1.94, 0.0);
  group.add(frontTopBar);

  const frontBotBar = helpers.makeBox(1.00, 0.10, 0.045, sharedMaterials.advantestPanelSilver);
  frontBotBar.position.set(cx, 0.95, 0.0);
  group.add(frontBotBar);

  const frontGlass = helpers.makeBox(0.86, 0.86, 0.016, sharedMaterials.chamberWindow);
  frontGlass.position.set(cx, 1.445, 0.0);
  group.add(frontGlass);

  // 8-Tier Vertical Soak Elevator Rack (twin leadscrews + 8 stainless tray rails + 6 loaded 512P trays)
  const rackGroup = new THREE.Group();
  rackGroup.position.set(cx + 0.04, 1.41, cz + 0.04);
  group.add(rackGroup);

  for (const sx of [-0.31, 0.31]) {
    const rackPost = helpers.makeBox(0.022, 0.88, 0.032, sharedMaterials.machinedStainless);
    rackPost.position.set(sx, 0, -0.22);
    rackGroup.add(rackPost);

    const leadScrew = helpers.makeCyl(0.011, 0.011, 0.90, 12, sharedMaterials.polishedChrome);
    leadScrew.position.set(sx, 0, 0.20);
    rackGroup.add(leadScrew);

    // 8 tier L-brackets
    for (let t = 0; t < 8; t++) {
      const ty = -0.36 + t * 0.102;
      const bracket = helpers.makeBox(0.032, 0.010, 0.44, sharedMaterials.brushedAluminum);
      bracket.position.set(sx - Math.sign(sx) * 0.015, ty, 0);
      rackGroup.add(bracket);
    }
  }

  // 3 prominent high-contrast metallic 512P test trays stepping cleanly through the 8-tier thermal soak rack
  const soakTrays = [];
  const soakSlots = [1, 3, 5];
  for (let i = 0; i < soakSlots.length; i++) {
    const slot = soakSlots[i];
    const tray = build512PTestTray(sharedMaterials, {
      width: 0.58,
      depth: 0.38,
      height: 0.028,
      cols: 16,
      rows: 8,
      populated: true,
      showLatches: true,
      mode: 'thermal',
      name: `Soak_Tray_Slot_${slot + 1}`,
    });
    const baseY = -0.345 + slot * 0.102;
    tray.group.position.set(0, baseY, 0);
    rackGroup.add(tray.group);
    soakTrays.push({ tray, node: tray.group, baseY });
  }

  // Finned Copper/Stainless Thermal Heat-Exchanger Coil Bank on Left Inner Wall
  const coilMeshes = [];
  for (let i = 0; i < 6; i++) {
    const coilMat = helpers.createThermalCoilMaterial(85);
    ownedMaterials.push(coilMat);
    const tube = helpers.makeCyl(0.014, 0.014, 0.72, 12, coilMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-1.69, 1.12 + i * 0.12, cz);
    group.add(tube);
    coilMeshes.push(tube);
  }
  // Vertical aluminum radiator fins across thermal coils
  for (let fz = -0.76; fz <= -0.14; fz += 0.085) {
    const fin = helpers.makeBox(0.065, 0.72, 0.006, sharedMaterials.brushedAluminum);
    fin.position.set(-1.69, 1.42, fz);
    group.add(fin);
  }

  // Twin Overhead High-CFM Centrifugal Blower Impellers (Y = 1.91)
  const blowers = [];
  for (const bz of [-0.66, -0.24]) {
    const shroud = helpers.makeCyl(0.15, 0.15, 0.045, 20, sharedMaterials.structuralCharcoal);
    shroud.position.set(cx, 1.915, bz);
    group.add(shroud);

    const imp = buildBlowerImpeller(sharedMaterials, 0.13, 7);
    imp.position.set(cx, 1.90, bz);
    group.add(imp);
    blowers.push(imp);
  }

  // Animated Forced-Convection Thermal Airflow Particles
  const airflow = createAirflowStream({
    count: 42,
    bounds: {
      minX: -1.66,
      maxX: -0.90,
      minY: 0.98,
      maxY: 1.84,
      minZ: -0.78,
      maxZ: -0.10,
    },
    directionY: -1,
    initialHex: 0xf59e0b,
  });
  ownedMaterials.push(airflow.mat);
  group.add(airflow.mesh);

  return {
    id: 'soak-chamber',
    object3D: group,
    update(dt, simState, elapsed) {
      const temp = simState?.temperature ?? 85;
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;

      helpers.getThermalColor(temp, _tmpColor);
      const intensity = helpers.getThermalIntensity(temp);

      // Update thermal coils smoothly with temperature even when paused
      for (const cm of coilMeshes) {
        const m = cm.material;
        if (!m) continue;
        m.color.copy(_tmpColor);
        m.emissive.copy(_tmpColor);
        m.emissiveIntensity = emo ? 0.12 : 0.35 + intensity * 1.15;
      }

      // Blower impellers spin continuously unless EMO stopped
      const fanSpeed = emo ? 0 : (5.5 + intensity * 7.5);
      for (let i = 0; i < blowers.length; i++) {
        blowers[i].rotation.y += dt * fanSpeed * (i === 0 ? 1 : -1);
      }

      // 8-tier soak rack steps up smoothly during Stage 4 (0.33..0.45) & trays take on live thermal glow!
      const soakStep = smoothstep(0.32, 0.46, phase);
      const rackOsc = Math.sin(soakStep * Math.PI) * 0.11;
      for (let t = 0; t < soakTrays.length; t++) {
        soakTrays[t].node.position.y = soakTrays[t].baseY + rackOsc;
        soakTrays[t].tray.setThermalTint(_tmpColor, emo ? 0.1 : intensity);
      }

      // Update forced-convection airflow stream
      airflow.update(dt, elapsed, _tmpColor, intensity, !emo);
    },
    dispose() {
      for (const st of soakTrays) st.tray.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 06. 512P CONTACT CHAMBER & ADVANTEST HI-FIX SOCKET INTERFACE
// =============================================================================
export function buildTestSiteContact(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-test-site-contact';

  const ownedMaterials = [];
  const ownedTextures = [];

  // Bounds: X: -0.74..+0.74 (W=1.48), Y: 0.90..1.54 (H=0.64), Z: -0.92..+0.02 (D=0.94)
  const cz = -0.45;

  // Heavy insulated perimeter frame & bottom thermal docking plate
  const baseFlange = helpers.makeRoundedBox(1.44, 0.055, 0.90, 0.008, 2, sharedMaterials.machinedStainless);
  baseFlange.position.set(0, 0.93, cz);
  group.add(baseFlange);

  // Rear insulated thermal bulkhead wall
  const rearBulkhead = helpers.makeBox(1.44, 0.58, 0.055, sharedMaterials.chamberInsulation);
  rearBulkhead.position.set(0, 1.24, -0.89);
  group.add(rearBulkhead);

  // Side thermal baffles with wide horizontal pass-through slots for 512P test tray
  for (const sx of [-0.71, 0.71]) {
    const upperWall = helpers.makeBox(0.04, 0.24, 0.86, sharedMaterials.chamberInsulation);
    upperWall.position.set(sx, 1.40, cz);
    group.add(upperWall);

    const lowerWall = helpers.makeBox(0.04, 0.16, 0.86, sharedMaterials.chamberInsulation);
    lowerWall.position.set(sx, 1.03, cz);
    group.add(lowerWall);
  }

  // Front chamber thermal inspection window + status LED bezel
  const frontTopFrame = helpers.makeBox(1.44, 0.065, 0.04, sharedMaterials.advantestTrimCharcoal);
  frontTopFrame.position.set(0, 1.505, 0.0);
  group.add(frontTopFrame);

  const frontWindow = helpers.makeBox(1.36, 0.48, 0.016, sharedMaterials.chamberWindow);
  frontWindow.position.set(0, 1.22, 0.0);
  group.add(frontWindow);

  // Live Contact / Test Status LED Bar across front top of Contact Chamber
  const statusLedMat = helpers.createLedMaterial(0x22c55e, 1.2);
  ownedMaterials.push(statusLedMat);
  const statusLedBar = helpers.makeBox(0.92, 0.022, 0.016, statusLedMat);
  statusLedBar.position.set(0, 1.505, 0.022);
  group.add(statusLedBar);

  // ---------------------------------------------------------------------------
  // Advantest Hi-Fix 512P Load Board + Precision Socket Matrix (InstancedMesh)
  // ---------------------------------------------------------------------------
  const loadBoardTex = helpers.createLoadBoardTexture('ADVANTEST HI-FIX 512P');
  ownedTextures.push(loadBoardTex);
  const loadBoardMat = new THREE.MeshStandardMaterial({
    map: loadBoardTex,
    roughness: 0.34,
    metalness: 0.24,
  });
  ownedMaterials.push(loadBoardMat);

  // Hi-Fix PCB Substrate (seated on base flange at Y = 0.98)
  const hiFixBoard = helpers.makeRoundedBox(0.94, 0.032, 0.62, 0.006, 2, sharedMaterials.pcbDark);
  hiFixBoard.position.set(0, 0.975, cz);
  group.add(hiFixBoard);

  const hiFixTopFace = new THREE.Mesh(new THREE.PlaneGeometry(0.90, 0.58), loadBoardMat);
  hiFixTopFace.rotation.x = -Math.PI / 2;
  hiFixTopFace.position.set(0, 0.992, cz);
  group.add(hiFixTopFace);

  // 4 Chrome Hard-Docking Guide Pins around Hi-Fix Socket Array
  for (const dx of [-0.42, 0.42]) {
    for (const dz of [-0.26, 0.26]) {
      const pin = helpers.makeCyl(0.014, 0.016, 0.14, 14, sharedMaterials.polishedChrome);
      pin.position.set(dx, 1.06, cz + dz);
      group.add(pin);

      const collar = helpers.makeCyl(0.024, 0.024, 0.02, 14, sharedMaterials.gold);
      collar.position.set(dx, 1.00, cz + dz);
      group.add(collar);
    }
  }

  // 512P Precision Socket Matrix (16 rows × 32 cols = 512 sockets in 1 InstancedMesh!)
  const cols = 32;
  const rows = 16;
  const totalSites = cols * rows;
  const arrW = 0.72;
  const arrD = 0.44;
  const stepX = arrW / cols;
  const stepZ = arrD / rows;
  const startX = -arrW * 0.5 + stepX * 0.5;
  const startZ = -arrD * 0.5 + stepZ * 0.5;

  const socketGeo = new THREE.BoxGeometry(stepX * 0.78, 0.020, stepZ * 0.74);
  const socketMesh = new THREE.InstancedMesh(socketGeo, sharedMaterials.gold, totalSites);
  socketMesh.castShadow = false;
  socketMesh.receiveShadow = true;

  // Emissive Electrical Test Pulse Matrix (512 sites lighting up during Stage 6 Parallel Test!)
  const pulseGeo = new THREE.BoxGeometry(stepX * 0.62, 0.005, stepZ * 0.58);
  const pulseMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: new THREE.Color(0x22d3ee),
    emissiveIntensity: 0.0,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  ownedMaterials.push(pulseMat);
  const pulseMesh = new THREE.InstancedMesh(pulseGeo, pulseMat, totalSites);
  pulseMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(totalSites * 3), 3);

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = startX + c * stepX;
      const pz = cz + startZ + r * stepZ;
      _dummy.position.set(px, 1.005, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      socketMesh.setMatrixAt(idx, _dummy.matrix);

      _dummy.position.set(px, 1.022, pz);
      _dummy.updateMatrix();
      pulseMesh.setMatrixAt(idx, _dummy.matrix);

      // Predetermine realistic 512P wafer/package test BIN colors (95% pass green/cyan, 3% retest amber, 2% fail red)
      const h = (idx * 37 + 13) % 100;
      if (h < 2) _tmpColor.setHex(0xef4444);
      else if (h < 5) _tmpColor.setHex(0xf59e0b);
      else _tmpColor.setHex(0x22c55e);
      pulseMesh.setColorAt(idx, _tmpColor);
      idx++;
    }
  }
  socketMesh.instanceMatrix.needsUpdate = true;
  pulseMesh.instanceMatrix.needsUpdate = true;
  pulseMesh.instanceColor.needsUpdate = true;
  group.add(socketMesh);
  group.add(pulseMesh);

  // Active high-contrast metallic 512P Carrier Test Tray seated inside Contact Chamber
  const siteTray = build512PTestTray(sharedMaterials, {
    width: 0.78,
    depth: 0.50,
    height: 0.028,
    cols: 16,
    rows: 8,
    populated: true,
    showLatches: true,
    mode: 'thermal',
    name: 'TestSite_Active_512P_Tray',
  });
  siteTray.group.position.set(0, 1.15, cz);
  group.add(siteTray.group);

  // Subtle internal thermal ambient glow bar along rear ceiling
  const chamberGlowMat = helpers.createThermalCoilMaterial(85);
  ownedMaterials.push(chamberGlowMat);
  const chamberGlowBar = helpers.makeBox(1.24, 0.022, 0.032, chamberGlowMat);
  chamberGlowBar.position.set(0, 1.48, -0.84);
  group.add(chamberGlowBar);

  return {
    id: 'test-site-contact',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const activeStage = simState?.activeStage ?? 0;
      const docked = simState?.docked ?? true;
      const emo = simState?.emoStop ?? false;
      const temp = simState?.temperature ?? 85;

      // Thermal glow strip responds continuously to temperature
      helpers.getThermalColor(temp, _tmpColor);
      const tInt = helpers.getThermalIntensity(temp);
      const cgMat = chamberGlowBar.material;
      if (cgMat) {
        cgMat.color.copy(_tmpColor);
        cgMat.emissive.copy(_tmpColor);
        cgMat.emissiveIntensity = emo ? 0.15 : 0.35 + tInt * 0.9;
      }

      // Tray indexing (Stage 5 entry) & Contact Plunge (Stage 5..6)
      const indexIn = smoothstep(0.44, 0.51, phase);
      const indexOut = smoothstep(0.68, 0.75, phase);
      const traySlideX = -0.18 * (1 - indexIn) + 0.18 * indexOut;

      // Press engagement matches Pusher Match Kit plunge (when docked!)
      const pressDown = docked
        ? smoothstep(0.51, 0.56, phase) * (1 - smoothstep(0.66, 0.70, phase))
        : 0;
      siteTray.group.position.set(traySlideX, THREE.MathUtils.lerp(1.16, 1.036, pressDown), cz);
      siteTray.setThermalTint(_tmpColor, emo ? 0.1 : tInt);

      // 512P Electrical Test Signal Pulse during Stage 6 (`activeStage === 5`)
      const isTesting = !emo && docked && (activeStage === 5 || (phase >= 0.56 && phase <= 0.68));
      pulseMesh.visible = isTesting;
      const pMat = pulseMesh.material;
      if (pMat) {
        const wave = 0.8 + 0.9 * Math.abs(Math.sin(elapsed * 14));
        pMat.emissiveIntensity = isTesting ? wave : 0;
      }

      // Front status LED bar
      const sMat = statusLedBar.material;
      if (sMat) {
        if (emo) {
          sMat.emissive.setHex(0xef4444);
          sMat.emissiveIntensity = 0.5 + 0.8 * Math.sin(elapsed * 10);
        } else if (!docked) {
          sMat.emissive.setHex(0xf59e0b);
          sMat.emissiveIntensity = 0.9;
        } else if (isTesting) {
          sMat.emissive.setHex(0x22d3ee);
          sMat.emissiveIntensity = 1.4 + 0.6 * Math.sin(elapsed * 16);
        } else if (activeStage === 4) {
          sMat.emissive.setHex(0xf59e0b);
          sMat.emissiveIntensity = 1.25;
        } else {
          sMat.emissive.setHex(0x22c55e);
          sMat.emissiveIntensity = 0.7;
        }
      }
    },
    dispose() {
      siteTray.dispose();
      for (const tex of ownedTextures) tex.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}

// =============================================================================
// 07. TWIN-COLUMN PUSHER PRESS & MATCH PLATE CHANGE KIT
// =============================================================================
export function buildPusherMatchKit(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-pusher-match-kit';

  // Bounds: X: -0.66..+0.66, Y: 1.56..2.06, Z: -0.84..-0.04
  const cz = -0.44;

  // Heavy fixed upper press bridge yoke (300..500 kgf twin-column reaction frame)
  const topYoke = helpers.makeRoundedBox(1.28, 0.095, 0.76, 0.014, 3, sharedMaterials.advantestTrimCharcoal);
  topYoke.position.set(0, 1.99, cz);
  group.add(topYoke);

  // Twin high-force servo/pneumatic cylinders mounted on top yoke with crimson collars
  for (const sx of [-0.34, 0.34]) {
    const cylHousing = helpers.makeCyl(0.115, 0.115, 0.22, 24, sharedMaterials.structuralCharcoal);
    cylHousing.position.set(sx, 1.84, cz);
    group.add(cylHousing);

    const crimsonCollar = helpers.makeCyl(0.122, 0.122, 0.032, 24, sharedMaterials.advantestCrimson);
    crimsonCollar.position.set(sx, 1.91, cz);
    group.add(crimsonCollar);

    const servoCap = helpers.makeCyl(0.088, 0.095, 0.06, 20, sharedMaterials.brushedAluminum);
    servoCap.position.set(sx, 2.025, cz);
    group.add(servoCap);

    // Extending twin press piston rods
    const piston = helpers.makeCyl(0.042, 0.042, 0.26, 18, sharedMaterials.polishedChrome);
    piston.position.set(sx, 1.71, cz);
    group.add(piston);
  }

  // 4 Fixed Corner Chrome Linear Guide Shafts + Bronze Bushings
  for (const dx of [-0.56, 0.56]) {
    for (const dz of [-0.30, 0.30]) {
      const shaft = helpers.makeCyl(0.022, 0.022, 0.44, 16, sharedMaterials.polishedChrome);
      shaft.position.set(dx, 1.78, cz + dz);
      group.add(shaft);

      const bushing = helpers.makeCyl(0.034, 0.034, 0.048, 16, sharedMaterials.brass);
      bushing.position.set(dx, 1.92, cz + dz);
      group.add(bushing);
    }
  }

  // ---------------------------------------------------------------------------
  // Moving Plunge Assembly: Match Plate Change Kit + 512P Floating Pushers
  // ---------------------------------------------------------------------------
  const plungeGroup = new THREE.Group();
  plungeGroup.name = 'Pusher_MatchPlate_Plunge';
  const restY = 1.62;
  plungeGroup.position.set(0, restY, cz);
  group.add(plungeGroup);

  // Heavy machined aluminum press platen
  const platen = helpers.makeRoundedBox(1.18, 0.055, 0.66, 0.01, 2, sharedMaterials.brushedAluminum);
  platen.position.y = 0.03;
  plungeGroup.add(platen);

  // Quick-lock crimson change-kit clamp levers on front edge of Match Plate
  for (const lx of [-0.42, 0.42]) {
    const latch = helpers.makeRoundedBox(0.14, 0.028, 0.036, 0.004, 2, sharedMaterials.advantestCrimson);
    latch.position.set(lx, -0.015, 0.34);
    plungeGroup.add(latch);
  }

  // Official Advantest `Match Plate` Change Kit slab
  const matchPlate = helpers.makeRoundedBox(0.84, 0.032, 0.52, 0.006, 2, sharedMaterials.machinedStainless);
  matchPlate.position.y = -0.018;
  plungeGroup.add(matchPlate);

  // 512P Floating Pusher Block Matrix underneath Match Plate (16×32 InstancedMesh!)
  const cols = 32;
  const rows = 16;
  const arrW = 0.72;
  const arrD = 0.44;
  const stepX = arrW / cols;
  const stepZ = arrD / rows;
  const startX = -arrW * 0.5 + stepX * 0.5;
  const startZ = -arrD * 0.5 + stepZ * 0.5;

  const pusherGeo = new THREE.BoxGeometry(stepX * 0.66, 0.028, stepZ * 0.62);
  const pusherMesh = new THREE.InstancedMesh(pusherGeo, sharedMaterials.carrierInsert, cols * rows);
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      _dummy.position.set(startX + c * stepX, -0.048, startZ + r * stepZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      pusherMesh.setMatrixAt(idx++, _dummy.matrix);
    }
  }
  pusherMesh.instanceMatrix.needsUpdate = true;
  plungeGroup.add(pusherMesh);

  let currentStroke = 0;

  return {
    id: 'pusher-match-kit',
    object3D: group,
    update(dt, simState) {
      const phase = simState?.cyclePhase ?? 0;
      const activeStage = simState?.activeStage ?? 0;
      const docked = simState?.docked ?? true;

      // Plunge down onto the 512P Test Tray during Contact/Test stages (activeStage 4 or 5)
      // Automatically retract safely to upper home position if undocked (docking interlock!)
      let targetStroke = 0;
      if (docked) {
        if (activeStage === 4 || activeStage === 5) {
          const engage = smoothstep(0.49, 0.55, phase);
          const release = 1 - smoothstep(0.66, 0.71, phase);
          targetStroke = Math.max(0.15, engage * release);
          if (activeStage === 5) targetStroke = 1.0;
        } else {
          targetStroke = smoothstep(0.49, 0.55, phase) * (1 - smoothstep(0.66, 0.71, phase));
        }
      }

      // Smooth damped plunge (0 -> 0.51m downward stroke so Match Plate meets Test Tray at Y~1.05!)
      currentStroke = THREE.MathUtils.lerp(currentStroke, targetStroke, Math.min(1, dt * 10));
      plungeGroup.position.y = restY - currentStroke * 0.51;
    },
    dispose() {},
  };
}

// =============================================================================
// 09. 8-TIER DESOAK / DEFROST RECOVERY CHAMBER & N2 DRY-AIR CURTAIN
// =============================================================================
export function buildDesoakChamber(sharedMaterials) {
  const { helpers } = sharedMaterials;
  const group = new THREE.Group();
  group.name = 'm6242p-desoak-chamber';

  const ownedMaterials = [];

  // Bounds: X: +0.78..+1.82 (center +1.30, W=1.04), Y: 0.88..2.02, Z: -0.92..+0.02
  const cx = 1.30;
  const cz = -0.45;

  // Insulated recovery chamber shell
  const floorWall = helpers.makeRoundedBox(1.02, 0.05, 0.92, 0.008, 2, sharedMaterials.chamberInsulation);
  floorWall.position.set(cx, 0.905, cz);
  group.add(floorWall);

  const ceilingWall = helpers.makeRoundedBox(1.02, 0.06, 0.92, 0.008, 2, sharedMaterials.chamberInsulation);
  ceilingWall.position.set(cx, 1.985, cz);
  group.add(ceilingWall);

  const backWall = helpers.makeBox(1.00, 1.06, 0.055, sharedMaterials.chamberInsulation);
  backWall.position.set(cx, 1.445, -0.89);
  group.add(backWall);

  const rightWall = helpers.makeBox(0.055, 1.06, 0.88, sharedMaterials.chamberInsulation);
  rightWall.position.set(1.79, 1.445, cz);
  group.add(rightWall);

  // Inner baffle wall with tray pass-through slot from Test Site
  const leftTop = helpers.makeBox(0.045, 0.42, 0.88, sharedMaterials.machinedStainless);
  leftTop.position.set(0.805, 1.76, cz);
  group.add(leftTop);

  const leftBot = helpers.makeBox(0.045, 0.24, 0.88, sharedMaterials.machinedStainless);
  leftBot.position.set(0.805, 1.04, cz);
  group.add(leftBot);

  // Front thermal door frame + clear inspection window
  const frontTopBar = helpers.makeBox(1.00, 0.10, 0.045, sharedMaterials.advantestPanelSilver);
  frontTopBar.position.set(cx, 1.94, 0.0);
  group.add(frontTopBar);

  const frontBotBar = helpers.makeBox(1.00, 0.10, 0.045, sharedMaterials.advantestPanelSilver);
  frontBotBar.position.set(cx, 0.95, 0.0);
  group.add(frontBotBar);

  const frontGlass = helpers.makeBox(0.86, 0.86, 0.016, sharedMaterials.chamberWindow);
  frontGlass.position.set(cx, 1.445, 0.0);
  group.add(frontGlass);

  // 8-Tier Vertical Desoak Recovery Rack + 6 stepping 512P trays
  const rackGroup = new THREE.Group();
  rackGroup.position.set(cx - 0.04, 1.41, cz + 0.04);
  group.add(rackGroup);

  for (const sx of [-0.31, 0.31]) {
    const rackPost = helpers.makeBox(0.022, 0.88, 0.032, sharedMaterials.machinedStainless);
    rackPost.position.set(sx, 0, -0.22);
    rackGroup.add(rackPost);

    const screw = helpers.makeCyl(0.011, 0.011, 0.90, 12, sharedMaterials.polishedChrome);
    screw.position.set(sx, 0, 0.20);
    rackGroup.add(screw);

    for (let t = 0; t < 8; t++) {
      const ty = -0.36 + t * 0.102;
      const bracket = helpers.makeBox(0.032, 0.010, 0.44, sharedMaterials.brushedAluminum);
      bracket.position.set(sx - Math.sign(sx) * 0.015, ty, 0);
      rackGroup.add(bracket);
    }
  }

  const desoakTrays = [];
  const desoakSlots = [1, 3, 5];
  for (let i = 0; i < desoakSlots.length; i++) {
    const slot = desoakSlots[i];
    const tray = build512PTestTray(sharedMaterials, {
      width: 0.58,
      depth: 0.38,
      height: 0.028,
      cols: 16,
      rows: 8,
      populated: true,
      showLatches: true,
      mode: 'thermal',
      name: `Desoak_Tray_Slot_${slot + 1}`,
    });
    const baseY = -0.345 + slot * 0.102;
    tray.group.position.set(0, baseY, 0);
    rackGroup.add(tray.group);
    desoakTrays.push({ tray, node: tray.group, baseY });
  }

  // Defrost Heat Exchanger Fin Bank on right inner wall
  for (let fz = -0.76; fz <= -0.14; fz += 0.085) {
    const fin = helpers.makeBox(0.055, 0.70, 0.006, sharedMaterials.brushedAluminum);
    fin.position.set(1.69, 1.42, fz);
    group.add(fin);
  }

  // Dry N2 / CDA Air Curtain Manifold Bar & Brass Micro-Nozzles at Front Exit
  const n2Manifold = helpers.makeCyl(0.022, 0.022, 0.82, 16, sharedMaterials.pneumaticBlue);
  n2Manifold.rotation.z = Math.PI / 2;
  n2Manifold.position.set(cx, 1.86, -0.05);
  group.add(n2Manifold);

  for (let nx = 0.94; nx <= 1.66; nx += 0.09) {
    const nozzle = helpers.makeCyl(0.006, 0.008, 0.032, 10, sharedMaterials.brass);
    nozzle.position.set(nx, 1.835, -0.05);
    group.add(nozzle);
  }

  // Overhead recovery circulation fan impellers
  const blowers = [];
  for (const bz of [-0.66, -0.24]) {
    const shroud = helpers.makeCyl(0.14, 0.14, 0.042, 20, sharedMaterials.structuralCharcoal);
    shroud.position.set(cx, 1.915, bz);
    group.add(shroud);

    const imp = buildBlowerImpeller(sharedMaterials, 0.125, 7);
    imp.position.set(cx, 1.90, bz);
    group.add(imp);
    blowers.push(imp);
  }

  // Recovery Dry-Air Curtain Particle Stream (blends extreme temperature back toward safe neutral ambient!)
  const recoveryStream = createAirflowStream({
    count: 38,
    bounds: {
      minX: 0.90,
      maxX: 1.66,
      minY: 0.98,
      maxY: 1.82,
      minZ: -0.76,
      maxZ: -0.06,
    },
    directionY: 1,
    initialHex: 0x7dd3fc,
  });
  ownedMaterials.push(recoveryStream.mat);
  group.add(recoveryStream.mesh);

  return {
    id: 'desoak-chamber',
    object3D: group,
    update(dt, simState, elapsed) {
      const temp = simState?.temperature ?? 85;
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;

      // Desoak recovery color: blends thermal extremity 65% back toward clean ambient dry-air cyan/silver
      helpers.getThermalColor(temp, _tmpColor);
      _tmpColor.lerp(_ambientColor, 0.58);
      if (temp < 0) {
        // Emphasize crisp N2 defrost purge curtain during sub-zero cryo testing
        _tmpColor.lerp(_n2CyanColor, 0.35);
      }
      const intensity = helpers.getThermalIntensity(temp);

      const fanSpeed = emo ? 0 : (5.0 + intensity * 6.5);
      for (let i = 0; i < blowers.length; i++) {
        blowers[i].rotation.y += dt * fanSpeed * (i === 0 ? -1 : 1);
      }

      // 8-tier desoak rack steps down during Stage 7 (0.69..0.79) & trays recover toward neutral ambient tint
      const desoakStep = smoothstep(0.68, 0.80, phase);
      const rackOsc = -Math.sin(desoakStep * Math.PI) * 0.11;
      for (let t = 0; t < desoakTrays.length; t++) {
        desoakTrays[t].node.position.y = desoakTrays[t].baseY + rackOsc;
        desoakTrays[t].tray.setThermalTint(_tmpColor, emo ? 0.1 : 0.25 + intensity * 0.45);
      }

      recoveryStream.update(dt, elapsed, _tmpColor, 0.35 + intensity * 0.65, !emo);
    },
    dispose() {
      for (const dtTray of desoakTrays) dtTray.tray.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
