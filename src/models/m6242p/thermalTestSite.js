import * as THREE from 'three';
import {
  M6242P_TEST_TRAY_DIMS,
  build512PTestTray,
  createAirflowStream,
  buildBlowerImpeller,
  smoothstep,
  stageProgress,
  pingPongSmooth,
} from './geometryUtils.js';
import { getM6242PTiers, getTier, resolveUpgradeMaterials } from './upgradeKit.js';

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

  // 3 prominent high-contrast metallic 512P test trays (unified M6242P_TEST_TRAY_DIMS!)
  const soakTrays = [];
  const soakSlots = [1, 3, 5];
  for (let i = 0; i < soakSlots.length; i++) {
    const slot = soakSlots[i];
    const tray = build512PTestTray(sharedMaterials, {
      ...M6242P_TEST_TRAY_DIMS,
      cols: 32,
      rows: 16,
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

  // === OEM Rear Plenum Convection Assembly (Hidden when `thermal_sensor_atc === 'future'` Direct ATC) ===
  // Real Advantest M6242 (US5859540): Centrifugal circulation blowers sit INSIDE a rear/side thermal plenum
  // behind a perforated laminar baffle wall, driven via thermal-break shafts by EXTERNAL rear fan motors
  // mounted outside the -55..+125°C insulated wall (driving horizontal cross-flow across stacked tray tiers!).
  const soakConvectionGroup = new THREE.Group();
  soakConvectionGroup.name = 'Soak_Rear_Plenum_Convection';

  // Finned Copper/Stainless Thermal Heat-Exchanger Coil Bank inside rear/left plenum
  const coilMeshes = [];
  for (let i = 0; i < 6; i++) {
    const coilMat = helpers.createThermalCoilMaterial(85);
    ownedMaterials.push(coilMat);
    const tube = helpers.makeCyl(0.014, 0.014, 0.72, 12, coilMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(-1.69, 1.12 + i * 0.12, cz);
    soakConvectionGroup.add(tube);
    coilMeshes.push(tube);
  }
  for (let fz = -0.76; fz <= -0.14; fz += 0.085) {
    const fin = helpers.makeBox(0.065, 0.72, 0.006, sharedMaterials.brushedAluminum);
    fin.position.set(-1.69, 1.42, fz);
    soakConvectionGroup.add(fin);
  }

  // Perforated Stainless Laminar-Flow Baffle separating rear plenum from stacked 8-tier trays
  const soakBaffle = helpers.makeBox(0.84, 0.84, 0.014, sharedMaterials.machinedStainless);
  soakBaffle.position.set(cx, 1.44, -0.74);
  soakConvectionGroup.add(soakBaffle);
  for (let by = 1.10; by <= 1.78; by += 0.135) {
    const louver = helpers.makeBox(0.76, 0.022, 0.024, sharedMaterials.structuralCharcoal);
    louver.position.set(cx, by, -0.73);
    louver.rotation.x = 0.25;
    soakConvectionGroup.add(louver);
  }

  // Twin Rear-Plenum Centrifugal Circulation Blowers (Z = -0.82) + External Rear Drive Motors (Z = -0.97)
  const blowers = [];
  for (const bx of [cx - 0.21, cx + 0.21]) {
    const shroud = helpers.makeCyl(0.145, 0.145, 0.055, 20, sharedMaterials.structuralCharcoal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(bx, 1.46, -0.825);
    soakConvectionGroup.add(shroud);

    const imp = buildBlowerImpeller(sharedMaterials, 0.125, 7);
    imp.rotation.x = Math.PI / 2;
    imp.position.set(bx, 1.46, -0.805);
    soakConvectionGroup.add(imp);
    blowers.push(imp);

    // Thermal-break shaft penetrating rear insulated wall -> External Fan Drive Motor outside chamber!
    const tbShaft = helpers.makeCyl(0.014, 0.014, 0.16, 12, sharedMaterials.polishedChrome);
    tbShaft.rotation.x = Math.PI / 2;
    tbShaft.position.set(bx, 1.46, -0.90);
    const extMotor = helpers.makeCyl(0.068, 0.068, 0.13, 18, sharedMaterials.darkMatte);
    extMotor.rotation.x = Math.PI / 2;
    extMotor.position.set(bx, 1.46, -0.985);
    const motorCap = helpers.makeCyl(0.056, 0.062, 0.032, 16, sharedMaterials.advantestCrimson);
    motorCap.rotation.x = Math.PI / 2;
    motorCap.position.set(bx, 1.46, -1.06);
    soakConvectionGroup.add(tbShaft, extMotor, motorCap);
  }

  // Animated Forced-Convection Horizontal Cross-Flow Airflow Particles (-Z rear baffle -> +Z across 8 tray tiers!)
  const airflow = createAirflowStream({
    count: 42,
    bounds: {
      minX: -1.62,
      maxX: -0.92,
      minY: 1.04,
      maxY: 1.82,
      minZ: -0.72,
      maxZ: -0.06,
    },
    axis: 'z',
    direction: 1,
    initialHex: 0xf59e0b,
  });
  ownedMaterials.push(airflow.mat);
  soakConvectionGroup.add(airflow.mesh);
  group.add(soakConvectionGroup);

  // ---------------------------------------------------------------------------
  // 4-Tier Upgrade Hardware for Soak Chamber (`thermal_sensor_atc` & `dewpoint_n2_purge`)
  // ---------------------------------------------------------------------------
  const up = resolveUpgradeMaterials(sharedMaterials);

  // `thermal_sensor_atc === 'removed'`: Coarse red/orange thermal gradient warning bar
  const removedThermBarMat = helpers.createLedMaterial(0xf97316, 1.5);
  ownedMaterials.push(removedThermBarMat);
  const removedThermBar = helpers.makeBox(0.86, 0.028, 0.018, removedThermBarMat);
  removedThermBar.position.set(cx, 1.94, 0.028);
  removedThermBar.visible = false;
  group.add(removedThermBar);

  // `thermal_sensor_atc === 'available'`: IR Pyrometer Pod + Emerald Thermal Target Laser Dot
  const availIrGroup = new THREE.Group();
  availIrGroup.visible = false;
  const irPod = helpers.makeCyl(0.028, 0.022, 0.075, 14, up.availableEmerald);
  irPod.rotation.x = Math.PI / 2;
  irPod.position.set(cx, 1.84, -0.02);
  availIrGroup.add(irPod);
  const irLaserDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 12, 12),
    helpers.createLedMaterial(0x10b981, 2.2)
  );
  ownedMaterials.push(irLaserDot.material);
  irLaserDot.position.set(cx + 0.04, 1.50, cz + 0.04);
  availIrGroup.add(irLaserDot);
  group.add(availIrGroup);

  // `thermal_sensor_atc === 'future'`: Stacked Copper/Violet TEC Micro-Channel Cold-Plates
  // + Glowing Cyan 2-Phase Micro-Coolant Manifolds + Overhead NIR Laser Thermal-Boost Pods!
  const futureTecGroup = new THREE.Group();
  futureTecGroup.visible = false;
  for (let i = 0; i < 3; i++) {
    const ty = 1.18 + i * 0.22;
    const copperPlate = helpers.makeRoundedBox(0.64, 0.022, 0.42, 0.004, 2, up.tecCopper);
    copperPlate.position.set(cx + 0.04, ty, cz + 0.04);
    futureTecGroup.add(copperPlate);

    const peltierLayer = helpers.makeBox(0.58, 0.014, 0.36, up.piezoViolet);
    peltierLayer.position.set(cx + 0.04, ty + 0.016, cz + 0.04);
    futureTecGroup.add(peltierLayer);
  }
  // Glowing Cyan 2-Phase Micro-Coolant Manifolds
  const coolantPipeMat = helpers.createLedMaterial(0x22d3ee, 1.5);
  ownedMaterials.push(coolantPipeMat);
  for (const dz of [-0.62, -0.26]) {
    const mPipe = helpers.makePipe(
      [
        [-1.72, 1.05, dz],
        [-1.66, 1.44, dz],
        [-1.68, 1.86, dz],
      ],
      0.015,
      coolantPipeMat,
      14
    );
    futureTecGroup.add(mPipe);
  }
  // Upper Pre-Chilled Liquid Chiller Distribution Manifold (Layer A base + Layer B TEC conductive trim; NO NIR on EMC molded chips!)
  const chillerHeader = helpers.makeRoundedBox(0.68, 0.046, 0.44, 0.008, 2, up.availableEmerald);
  chillerHeader.position.set(cx + 0.04, 1.84, cz + 0.04);
  futureTecGroup.add(chillerHeader);
  group.add(futureTecGroup);

  // `dewpoint_n2_purge === 'available'`: Emerald-Cyan PID N2 Air Curtain Nozzle Bar on Soak Portal
  const availN2Bar = helpers.makeRoundedBox(0.84, 0.022, 0.024, 0.004, 2, up.availableGlow);
  availN2Bar.position.set(cx, 1.88, 0.012);
  availN2Bar.visible = false;
  group.add(availN2Bar);

  // `dewpoint_n2_purge === 'future'`: TDLAS Optical Posts + Shimmering Violet-Cyan Air-Lock Veil
  const futureTdlasGroup = new THREE.Group();
  futureTdlasGroup.visible = false;
  for (const sx of [-1.74, -0.86]) {
    const post = helpers.makeCyl(0.018, 0.018, 0.84, 12, up.piezoViolet);
    post.position.set(sx, 1.44, 0.022);
    futureTdlasGroup.add(post);
  }
  const soakVeilMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(soakVeilMat);
  const soakVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), soakVeilMat);
  soakVeil.position.set(cx, 1.445, 0.022);
  futureTdlasGroup.add(soakVeil);
  group.add(futureTdlasGroup);

  return {
    id: 'soak-chamber',
    object3D: group,
    update(dt, simState, elapsed) {
      const temp = simState?.temperature ?? 85;
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const tiers = getM6242PTiers(simState);
      const thermTier = getTier(tiers, 'thermal_sensor_atc');
      const dewTier = getTier(tiers, 'dewpoint_n2_purge');

      helpers.getThermalColor(temp, _tmpColor);
      const intensity = helpers.getThermalIntensity(temp);

      // Toggle `thermal_sensor_atc` & `dewpoint_n2_purge` 4-tier visuals
      const isFutureTherm = thermTier === 'future';
      backWall.visible = !isFutureTherm;
      leftWall.visible = !isFutureTherm;
      soakConvectionGroup.visible = !isFutureTherm;
      removedThermBar.visible = thermTier === 'removed';
      availIrGroup.visible = thermTier === 'available';
      futureTecGroup.visible = isFutureTherm;
      availN2Bar.visible = dewTier === 'available';
      futureTdlasGroup.visible = !emo && dewTier === 'future';

      if (thermTier === 'removed' && removedThermBar.material) {
        removedThermBar.material.emissiveIntensity = 0.8 + 0.9 * Math.abs(Math.sin(elapsed * 6));
      }
      if (dewTier === 'future' && soakVeil.material) {
        soakVeil.material.color.setHex(Math.sin(elapsed * 4.5) > 0 ? 0x22d3ee : 0xa855f7);
        soakVeil.material.opacity = 0.16 + 0.14 * Math.abs(Math.sin(elapsed * 5));
      }

      // Update thermal coils smoothly with temperature even when paused
      for (const cm of coilMeshes) {
        const m = cm.material;
        if (!m) continue;
        m.color.copy(_tmpColor);
        m.emissive.copy(_tmpColor);
        m.emissiveIntensity = emo ? 0.12 : (thermTier === 'removed' ? 0.2 : 0.35 + intensity * 1.15);
      }

      // Rear-plenum centrifugal blower impellers spin around local Y (which is world Z after rotation.x = PI/2)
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
      up.dispose();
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

  // Hi-Fix PCB Substrate matched cleanly to unified 512P Test Tray dims (`M6242P_TEST_TRAY_DIMS`)
  const hiFixBoard = helpers.makeRoundedBox(0.68, 0.032, 0.46, 0.006, 2, sharedMaterials.pcbDark);
  hiFixBoard.position.set(0, 0.975, cz);
  group.add(hiFixBoard);

  const hiFixTopFace = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), loadBoardMat);
  hiFixTopFace.rotation.x = -Math.PI / 2;
  hiFixTopFace.position.set(0, 0.992, cz);
  group.add(hiFixTopFace);

  // 4 Chrome Hard-Docking Guide Pins around Hi-Fix Socket Array
  for (const dx of [-0.29, 0.29]) {
    for (const dz of [-0.19, 0.19]) {
      const pin = helpers.makeCyl(0.014, 0.016, 0.14, 14, sharedMaterials.polishedChrome);
      pin.position.set(dx, 1.06, cz + dz);
      group.add(pin);

      const collar = helpers.makeCyl(0.024, 0.024, 0.02, 14, sharedMaterials.gold);
      collar.position.set(dx, 1.00, cz + dz);
      group.add(collar);
    }
  }

  // ---------------------------------------------------------------------------
  // Authentic ISC `iSC` Conductive Silicone Rubber Socket (512P Horizontal Matrix)
  // Layers: Hi-Fix ENIG PCB -> Translucent Smoky Silicone Elastomer -> 32×16 Vertical
  // Gold Ni/Au Conductive Columns -> Amber Polyimide (PI) Reinforcement Border ->
  // Chamfered CNC Metallic Socket Guide Frame + Hardened Alignment Bushings
  // ---------------------------------------------------------------------------
  const iscSocketGroup = new THREE.Group();
  iscSocketGroup.name = 'ISC_iSC_512P_Rubber_Socket';

  // 1. Translucent Smoky Silicone Elastomer Sheet (0.3-1.0mm scaled low-profile elastomer matrix)
  const smokySiliconeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f26,
    roughness: 0.42,
    metalness: 0.05,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  ownedMaterials.push(smokySiliconeMat);
  const siliconeSheet = helpers.makeRoundedBox(0.465, 0.015, 0.285, 0.003, 2, smokySiliconeMat);
  siliconeSheet.position.set(0, 1.003, cz);
  iscSocketGroup.add(siliconeSheet);

  // 2. Amber Polyimide (PI) Reinforcement Border locking fine pitch & preventing lateral bulge
  const polyimideAmberMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: new THREE.Color(0x78350f),
    emissiveIntensity: 0.22,
    roughness: 0.28,
    metalness: 0.14,
  });
  ownedMaterials.push(polyimideAmberMat);
  for (const dz of [-0.152, 0.152]) {
    const piLong = helpers.makeBox(0.505, 0.016, 0.020, polyimideAmberMat);
    piLong.position.set(0, 1.004, cz + dz);
    iscSocketGroup.add(piLong);
  }
  for (const dx of [-0.242, 0.242]) {
    const piShort = helpers.makeBox(0.020, 0.016, 0.284, polyimideAmberMat);
    piShort.position.set(dx, 1.004, cz);
    iscSocketGroup.add(piShort);
  }

  // 3. Chamfered CNC Metallic Socket Guide Perimeter Frame + Hardened Corner Alignment Bushings
  for (const dz of [-0.175, 0.175]) {
    const guideLong = helpers.makeRoundedBox(0.556, 0.026, 0.026, 0.005, 2, sharedMaterials.machinedStainless);
    guideLong.position.set(0, 1.012, cz + dz);
    iscSocketGroup.add(guideLong);
  }
  for (const dx of [-0.265, 0.265]) {
    const guideShort = helpers.makeRoundedBox(0.026, 0.026, 0.324, 0.005, 2, sharedMaterials.machinedStainless);
    guideShort.position.set(dx, 1.012, cz);
    iscSocketGroup.add(guideShort);
  }
  for (const bx of [-0.252, 0.252]) {
    for (const bz of [-0.162, 0.162]) {
      const bushing = helpers.makeCyl(0.009, 0.009, 0.030, 12, sharedMaterials.structuralCharcoal);
      bushing.position.set(bx, 1.015, cz + bz);
      iscSocketGroup.add(bushing);
    }
  }
  group.add(iscSocketGroup);

  // 4. 512P Vertically Magnetic-Aligned Ni/Au Conductive Particle Column Matrix (32×16 = 512 sites)
  const cols = 32;
  const rows = 16;
  const totalSites = cols * rows;
  const arrW = 0.44;
  const arrD = 0.26;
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

  // Active high-contrast metallic 512P Carrier Test Tray (unified M6242P_TEST_TRAY_DIMS — zero size morph!)
  const siteTray = build512PTestTray(sharedMaterials, {
    ...M6242P_TEST_TRAY_DIMS,
    cols: 32,
    rows: 16,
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

  // ---------------------------------------------------------------------------
  // 4-Tier Upgrade Hardware for Test Site Contact:
  //   - `pusher_press_loadcell === 'future'`: Animated 0.3s UV Cyan-Violet Laser Socket Self-Cleaning Sweep Bar!
  //   - `thermal_sensor_atc`: removed warning / available IR pyrometer + ATC / future TEC + 2-phase + NIR array
  //   - `dewpoint_n2_purge`: removed cryo frost warning / available PID N2 nozzles / future TDLAS air-lock veil
  // ---------------------------------------------------------------------------
  const up = resolveUpgradeMaterials(sharedMaterials);

  // 1. UV Cyan-Violet Laser Socket Self-Cleaning Sweep Bar (`pusher_press_loadcell === 'future'`)
  const uvCleanGroup = new THREE.Group();
  uvCleanGroup.visible = false;
  const uvSweepBar = helpers.makeRoundedBox(0.032, 0.022, 0.56, 0.004, 2, up.piezoViolet);
  uvSweepBar.position.set(0, 1.072, cz);
  uvCleanGroup.add(uvSweepBar);
  const uvBeamMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(uvBeamMat);
  const uvBeamPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.068), uvBeamMat);
  uvBeamPlane.rotation.y = Math.PI / 2;
  uvBeamPlane.position.set(0, 1.038, cz);
  uvCleanGroup.add(uvBeamPlane);
  group.add(uvCleanGroup);

  // 2. `thermal_sensor_atc` Test-Site Sub-Groups
  const removedSiteWarnMat = helpers.createLedMaterial(0xf97316, 1.6);
  ownedMaterials.push(removedSiteWarnMat);
  const removedSiteWarn = helpers.makeBox(1.24, 0.024, 0.016, removedSiteWarnMat);
  removedSiteWarn.position.set(0, 1.47, 0.022);
  removedSiteWarn.visible = false;
  group.add(removedSiteWarn);

  const availAtcGroup = new THREE.Group();
  availAtcGroup.visible = false;
  for (const sx of [-0.46, 0.46]) {
    const irHead = helpers.makeCyl(0.024, 0.018, 0.068, 12, up.availableEmerald);
    irHead.position.set(sx, 1.46, cz);
    availAtcGroup.add(irHead);
    const finManifold = helpers.makeRoundedBox(0.14, 0.08, 0.44, 0.006, 2, up.availableEmerald);
    finManifold.position.set(sx * 1.28, 1.18, cz);
    availAtcGroup.add(finManifold);
  }
  group.add(availAtcGroup);

  const futureSiteTecGroup = new THREE.Group();
  futureSiteTecGroup.visible = false;
  // Copper/Violet Multi-Stage TEC Cold-Plate Collar around 512P Hi-Fix Socket Bed
  const tecCollar = helpers.makeRoundedBox(1.06, 0.036, 0.72, 0.006, 2, up.tecCopper);
  tecCollar.position.set(0, 0.96, cz);
  futureSiteTecGroup.add(tecCollar);
  for (const sx of [-0.52, 0.52]) {
    const tecStack = helpers.makeRoundedBox(0.08, 0.09, 0.62, 0.006, 2, up.piezoViolet);
    tecStack.position.set(sx, 1.01, cz);
    futureSiteTecGroup.add(tecStack);
  }
  const siteCoolantMat = helpers.createLedMaterial(0x22d3ee, 1.6);
  ownedMaterials.push(siteCoolantMat);
  for (const dz of [-0.74, -0.16]) {
    const cPipe = helpers.makePipe(
      [
        [-0.64, 0.98, dz],
        [0.0, 0.96, dz],
        [0.64, 0.98, dz],
      ],
      0.013,
      siteCoolantMat,
      14
    );
    futureSiteTecGroup.add(cPipe);
  }
  // Overhead NIR Laser Thermal-Boost Emitter Array right over 512P Contact Bed
  for (const ex of [-0.28, 0.0, 0.28]) {
    const pod = helpers.makeCyl(0.024, 0.018, 0.044, 12, up.piezoViolet);
    pod.position.set(ex, 1.48, cz);
    futureSiteTecGroup.add(pod);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.038, 0.34, 10, 1, true), up.laserViolet);
    beam.position.set(ex, 1.30, cz);
    futureSiteTecGroup.add(beam);
  }
  group.add(futureSiteTecGroup);

  // 3. `dewpoint_n2_purge` Sub-Groups on Test Site
  const frostWarnMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(frostWarnMat);
  const removedFrostWarn = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 24), frostWarnMat);
  removedFrostWarn.rotation.x = -Math.PI / 2;
  removedFrostWarn.position.set(0, 1.028, cz);
  removedFrostWarn.visible = false;
  group.add(removedFrostWarn);

  const availSiteN2Bar = helpers.makeRoundedBox(1.30, 0.020, 0.022, 0.004, 2, up.availableGlow);
  availSiteN2Bar.position.set(0, 1.46, 0.016);
  availSiteN2Bar.visible = false;
  group.add(availSiteN2Bar);

  const futureSiteTdlasGroup = new THREE.Group();
  futureSiteTdlasGroup.visible = false;
  for (const sx of [-0.66, 0.66]) {
    const post = helpers.makeCyl(0.016, 0.016, 0.46, 12, up.piezoViolet);
    post.position.set(sx, 1.22, 0.018);
    futureSiteTdlasGroup.add(post);
  }
  const siteVeilMat = new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(siteVeilMat);
  const siteVeil = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.46), siteVeilMat);
  siteVeil.position.set(0, 1.22, 0.018);
  futureSiteTdlasGroup.add(siteVeil);
  group.add(futureSiteTdlasGroup);

  return {
    id: 'test-site-contact',
    object3D: group,
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const activeStage = simState?.activeStage ?? 0;
      const docked = simState?.docked ?? true;
      const emo = simState?.emoStop ?? false;
      const temp = simState?.temperature ?? 85;
      const tiers = getM6242PTiers(simState);
      const pusherTier = getTier(tiers, 'pusher_press_loadcell');
      const thermTier = getTier(tiers, 'thermal_sensor_atc');
      const dewTier = getTier(tiers, 'dewpoint_n2_purge');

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

      const pressDown = docked
        ? smoothstep(0.51, 0.56, phase) * (1 - smoothstep(0.66, 0.70, phase))
        : 0;
      siteTray.group.position.set(traySlideX, THREE.MathUtils.lerp(1.16, 1.036, pressDown), cz);
      siteTray.setThermalTint(_tmpColor, emo ? 0.1 : tInt);

      // 1. Animated 0.3s UV Cyan-Violet Laser Socket Self-Cleaning Sweep Bar between contacts!
      const showUvClean = !emo && pusherTier === 'future' && pressDown < 0.25;
      uvCleanGroup.visible = showUvClean;
      if (showUvClean) {
        const sweepX = Math.sin(elapsed * 9.5) * 0.36;
        uvSweepBar.position.x = sweepX;
        uvBeamPlane.position.x = sweepX;
        if (uvBeamPlane.material) {
          uvBeamPlane.material.color.setHex(Math.sin(elapsed * 18) > 0 ? 0x22d3ee : 0xa855f7);
          uvBeamPlane.material.opacity = 0.42 + 0.26 * Math.abs(Math.sin(elapsed * 16));
        }
      }

      // 2. `thermal_sensor_atc` Test-Site Tier Toggle
      rearBulkhead.visible = thermTier !== 'future';
      removedSiteWarn.visible = thermTier === 'removed';
      availAtcGroup.visible = thermTier === 'available';
      futureSiteTecGroup.visible = thermTier === 'future';

      // 3. `dewpoint_n2_purge` Test-Site Tier Toggle
      const showFrostWarn = dewTier === 'removed' && temp < 0;
      removedFrostWarn.visible = showFrostWarn;
      if (showFrostWarn && removedFrostWarn.material) {
        removedFrostWarn.material.color.setHex(Math.sin(elapsed * 5) > 0 ? 0xbae6fd : 0xef4444);
        removedFrostWarn.material.opacity = 0.28 + 0.25 * Math.abs(Math.sin(elapsed * 5));
      }
      availSiteN2Bar.visible = dewTier === 'available';
      futureSiteTdlasGroup.visible = !emo && dewTier === 'future';
      if (dewTier === 'future' && siteVeil.material) {
        siteVeil.material.color.setHex(Math.sin(elapsed * 4.8) > 0 ? 0x22d3ee : 0xa855f7);
        siteVeil.material.opacity = 0.14 + 0.12 * Math.abs(Math.sin(elapsed * 5.2));
      }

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
      up.dispose();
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
  const up = resolveUpgradeMaterials(sharedMaterials);
  const ownedMaterials = [];

  // Heavy fixed upper press bridge yoke (300..500 kgf twin-column reaction frame)
  const topYoke = helpers.makeRoundedBox(1.28, 0.095, 0.76, 0.014, 3, sharedMaterials.advantestTrimCharcoal);
  topYoke.position.set(0, 1.99, cz);
  group.add(topYoke);

  // Twin high-force servo/pneumatic cylinders mounted on top yoke with crimson collars (hidden on 'removed')
  const oemServoCylsGroup = new THREE.Group();
  for (const sx of [-0.34, 0.34]) {
    const cylHousing = helpers.makeCyl(0.115, 0.115, 0.22, 24, sharedMaterials.structuralCharcoal);
    cylHousing.position.set(sx, 1.84, cz);
    oemServoCylsGroup.add(cylHousing);

    const crimsonCollar = helpers.makeCyl(0.122, 0.122, 0.032, 24, sharedMaterials.advantestCrimson);
    crimsonCollar.position.set(sx, 1.91, cz);
    oemServoCylsGroup.add(crimsonCollar);

    const servoCap = helpers.makeCyl(0.088, 0.095, 0.06, 20, sharedMaterials.brushedAluminum);
    servoCap.position.set(sx, 2.025, cz);
    oemServoCylsGroup.add(servoCap);

    const piston = helpers.makeCyl(0.042, 0.042, 0.26, 18, sharedMaterials.polishedChrome);
    piston.position.set(sx, 1.71, cz);
    oemServoCylsGroup.add(piston);
  }
  group.add(oemServoCylsGroup);

  // `pusher_press_loadcell === 'removed'`: Plain Grey Pneumatic Press Cylinder + Red Uneven-Force Bar
  const removedPressGroup = new THREE.Group();
  removedPressGroup.visible = false;
  const plainCyl = helpers.makeCyl(0.135, 0.135, 0.26, 18, up.removedSteel);
  plainCyl.position.set(0, 1.84, cz);
  removedPressGroup.add(plainCyl);
  const plainRod = helpers.makeCyl(0.045, 0.045, 0.24, 14, up.removedSteel);
  plainRod.position.set(0, 1.70, cz);
  removedPressGroup.add(plainRod);
  group.add(removedPressGroup);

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

  // `pusher_press_loadcell === 'available'`: 4-Corner Glowing Emerald 10kHz Piezo Load-Cell Columns
  const availableLoadcellGroup = new THREE.Group();
  availableLoadcellGroup.visible = false;
  const lcLedMeshes = [];
  for (const dx of [-0.56, 0.56]) {
    for (const dz of [-0.30, 0.30]) {
      const lcMat = helpers.createLedMaterial(0x10b981, 1.7);
      ownedMaterials.push(lcMat);
      const lcCol = helpers.makeCyl(0.040, 0.040, 0.11, 16, lcMat);
      lcCol.position.set(dx, 1.84, cz + dz);
      availableLoadcellGroup.add(lcCol);
      lcLedMeshes.push(lcCol);
    }
  }
  group.add(availableLoadcellGroup);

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

  // `pusher_press_loadcell === 'removed'`: Red Uneven-Force Warning Pulse Bar on Platen
  const unevenForceMat = helpers.createLedMaterial(0xef4444, 1.7);
  ownedMaterials.push(unevenForceMat);
  const unevenForceBar = helpers.makeBox(1.14, 0.022, 0.022, unevenForceMat);
  unevenForceBar.position.set(0, 0.03, 0.342);
  unevenForceBar.visible = false;
  plungeGroup.add(unevenForceBar);

  // `pusher_press_loadcell === 'available'`: Synchronized Emerald Force-Balance Ring around 512P Press
  const balanceRingMat = helpers.createLedMaterial(0x10b981, 1.6);
  ownedMaterials.push(balanceRingMat);
  const availBalanceRing = new THREE.Group();
  availBalanceRing.visible = false;
  const brFront = helpers.makeBox(1.20, 0.020, 0.016, balanceRingMat);
  brFront.position.set(0, 0.03, 0.342);
  const brBack = helpers.makeBox(1.20, 0.020, 0.016, balanceRingMat);
  brBack.position.set(0, 0.03, -0.342);
  availBalanceRing.add(brFront, brBack);
  plungeGroup.add(availBalanceRing);

  // `pusher_press_loadcell === 'future'`: Multi-Zone Piezo Active Leveling Matrix (4×8=32 violet-gold stacks!)
  // + Glowing Cyan/Violet FBG Fiber-Optic Harnesses!
  const futurePiezoMatrixGroup = new THREE.Group();
  futurePiezoMatrixGroup.visible = false;
  const pzCols = 8;
  const pzRows = 4;
  const pzGeo = new THREE.CylinderGeometry(0.020, 0.022, 0.058, 10);
  const pzVioletInst = new THREE.InstancedMesh(pzGeo, up.piezoViolet, pzCols * pzRows);
  const pzGoldCapGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.014, 10);
  const pzGoldInst = new THREE.InstancedMesh(pzGoldCapGeo, sharedMaterials.gold, pzCols * pzRows);
  let pzIdx = 0;
  for (let r = 0; r < pzRows; r++) {
    for (let c = 0; c < pzCols; c++) {
      const px = -0.44 + c * 0.125;
      const pz = -0.21 + r * 0.14;
      _dummy.position.set(px, 0.082, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      pzVioletInst.setMatrixAt(pzIdx, _dummy.matrix);
      _dummy.position.set(px, 0.116, pz);
      _dummy.updateMatrix();
      pzGoldInst.setMatrixAt(pzIdx, _dummy.matrix);
      pzIdx++;
    }
  }
  pzVioletInst.instanceMatrix.needsUpdate = true;
  pzGoldInst.instanceMatrix.needsUpdate = true;
  futurePiezoMatrixGroup.add(pzVioletInst, pzGoldInst);

  // Glowing FBG Fiber-Optic Harnesses looping from platen up to yoke
  const fbgMat = helpers.createLedMaterial(0x22d3ee, 1.7);
  ownedMaterials.push(fbgMat);
  for (const sx of [-0.46, 0.46]) {
    const fbgLoop = helpers.makePipe(
      [
        [sx, 0.08, 0.24],
        [sx * 1.12, 0.22, 0.34],
        [sx * 0.92, 0.34, 0.18],
      ],
      0.011,
      fbgMat,
      14
    );
    futurePiezoMatrixGroup.add(fbgLoop);
  }
  plungeGroup.add(futurePiezoMatrixGroup);

  // Quick-lock crimson change-kit clamp levers on front edge of Match Plate
  for (const lx of [-0.42, 0.42]) {
    const latch = helpers.makeRoundedBox(0.14, 0.028, 0.036, 0.004, 2, sharedMaterials.advantestCrimson);
    latch.position.set(lx, -0.015, 0.34);
    plungeGroup.add(latch);
  }

  // Official Advantest `Match Plate` Change Kit slab matched to unified 512P Test Tray dims
  const matchPlate = helpers.makeRoundedBox(0.58, 0.032, 0.38, 0.006, 2, sharedMaterials.machinedStainless);
  matchPlate.position.y = -0.018;
  plungeGroup.add(matchPlate);

  // 512P Floating Pusher Block Matrix underneath Match Plate (16×32 InstancedMesh matched to 0.44×0.26 socket array!)
  const cols = 32;
  const rows = 16;
  const arrW = 0.44;
  const arrD = 0.26;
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
    update(dt, simState, elapsed) {
      const phase = simState?.cyclePhase ?? 0;
      const activeStage = simState?.activeStage ?? 0;
      const docked = simState?.docked ?? true;
      const tiers = getM6242PTiers(simState);
      const pressTier = getTier(tiers, 'pusher_press_loadcell');

      // Toggle `pusher_press_loadcell` 4-tier visuals
      oemServoCylsGroup.visible = pressTier !== 'removed';
      removedPressGroup.visible = pressTier === 'removed';
      unevenForceBar.visible = pressTier === 'removed';
      availableLoadcellGroup.visible = pressTier === 'available';
      availBalanceRing.visible = pressTier === 'available';
      futurePiezoMatrixGroup.visible = pressTier === 'future';

      if (pressTier === 'removed' && unevenForceBar.material) {
        unevenForceBar.material.emissiveIntensity = 0.8 + 1.1 * Math.abs(Math.sin((elapsed || 0) * 7.5));
      } else if (pressTier === 'available') {
        const pulse = 1.2 + 0.8 * currentStroke;
        for (const lc of lcLedMeshes) {
          if (lc.material) lc.material.emissiveIntensity = pulse;
        }
      }

      // Plunge down onto the 512P Test Tray during Contact/Test stages (activeStage 4 or 5)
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

      currentStroke = THREE.MathUtils.lerp(currentStroke, targetStroke, Math.min(1, dt * 10));
      plungeGroup.position.y = restY - currentStroke * 0.51;
    },
    dispose() {
      up.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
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
      ...M6242P_TEST_TRAY_DIMS,
      cols: 32,
      rows: 16,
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

  // === OEM Exit (Desoak) Rear Plenum Convection Assembly (Hidden in Future Direct-ATC Mode) ===
  const desoakConvectionGroup = new THREE.Group();
  desoakConvectionGroup.name = 'Desoak_Rear_Plenum_Convection';

  // Defrost Heat Exchanger Fin Bank on right inner wall
  for (let fz = -0.76; fz <= -0.14; fz += 0.085) {
    const fin = helpers.makeBox(0.055, 0.70, 0.006, sharedMaterials.brushedAluminum);
    fin.position.set(1.69, 1.42, fz);
    desoakConvectionGroup.add(fin);
  }

  // Perforated Stainless Recovery Baffle separating rear plenum from stacked 8-tier trays
  const desoakBaffle = helpers.makeBox(0.84, 0.84, 0.014, sharedMaterials.machinedStainless);
  desoakBaffle.position.set(cx, 1.44, -0.74);
  desoakConvectionGroup.add(desoakBaffle);
  for (let by = 1.10; by <= 1.78; by += 0.135) {
    const louver = helpers.makeBox(0.76, 0.022, 0.024, sharedMaterials.structuralCharcoal);
    louver.position.set(cx, by, -0.73);
    louver.rotation.x = 0.25;
    desoakConvectionGroup.add(louver);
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

  // Twin Rear-Plenum Recovery Centrifugal Blowers (Z = -0.82) + External Rear Drive Motors (Z = -0.97)
  const blowers = [];
  for (const bx of [cx - 0.21, cx + 0.21]) {
    const shroud = helpers.makeCyl(0.14, 0.14, 0.052, 20, sharedMaterials.structuralCharcoal);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(bx, 1.46, -0.825);
    desoakConvectionGroup.add(shroud);

    const imp = buildBlowerImpeller(sharedMaterials, 0.122, 7);
    imp.rotation.x = Math.PI / 2;
    imp.position.set(bx, 1.46, -0.805);
    desoakConvectionGroup.add(imp);
    blowers.push(imp);

    const tbShaft = helpers.makeCyl(0.014, 0.014, 0.16, 12, sharedMaterials.polishedChrome);
    tbShaft.rotation.x = Math.PI / 2;
    tbShaft.position.set(bx, 1.46, -0.90);
    const extMotor = helpers.makeCyl(0.064, 0.064, 0.125, 18, sharedMaterials.darkMatte);
    extMotor.rotation.x = Math.PI / 2;
    extMotor.position.set(bx, 1.46, -0.98);
    const motorCap = helpers.makeCyl(0.052, 0.058, 0.030, 16, sharedMaterials.advantestCrimson);
    motorCap.rotation.x = Math.PI / 2;
    motorCap.position.set(bx, 1.46, -1.055);
    desoakConvectionGroup.add(tbShaft, extMotor, motorCap);
  }

  // Recovery Dry-Air Horizontal Cross-Flow Particle Stream (-Z rear baffle -> +Z across 8 tray tiers!)
  const recoveryStream = createAirflowStream({
    count: 38,
    bounds: {
      minX: 0.92,
      maxX: 1.62,
      minY: 1.04,
      maxY: 1.80,
      minZ: -0.72,
      maxZ: -0.06,
    },
    axis: 'z',
    direction: 1,
    initialHex: 0x7dd3fc,
  });
  ownedMaterials.push(recoveryStream.mat);
  desoakConvectionGroup.add(recoveryStream.mesh);
  group.add(desoakConvectionGroup);

  // ---------------------------------------------------------------------------
  // 4-Tier Upgrade Hardware for Desoak Chamber (`thermal_sensor_atc` & `dewpoint_n2_purge`)
  // ---------------------------------------------------------------------------
  const up = resolveUpgradeMaterials(sharedMaterials);

  const removedDesoakThermMat = helpers.createLedMaterial(0xf97316, 1.5);
  ownedMaterials.push(removedDesoakThermMat);
  const removedDesoakThermBar = helpers.makeBox(0.86, 0.028, 0.018, removedDesoakThermMat);
  removedDesoakThermBar.position.set(cx, 1.94, 0.028);
  removedDesoakThermBar.visible = false;
  group.add(removedDesoakThermBar);

  const availDesoakIr = helpers.makeCyl(0.028, 0.022, 0.072, 14, up.availableEmerald);
  availDesoakIr.rotation.x = Math.PI / 2;
  availDesoakIr.position.set(cx, 1.84, -0.02);
  availDesoakIr.visible = false;
  group.add(availDesoakIr);

  const futureDesoakTecGroup = new THREE.Group();
  futureDesoakTecGroup.visible = false;
  for (let i = 0; i < 3; i++) {
    const ty = 1.18 + i * 0.22;
    const copperPlate = helpers.makeRoundedBox(0.64, 0.022, 0.42, 0.004, 2, up.tecCopper);
    copperPlate.position.set(cx - 0.04, ty, cz + 0.04);
    futureDesoakTecGroup.add(copperPlate);

    const peltierLayer = helpers.makeBox(0.58, 0.014, 0.36, up.piezoViolet);
    peltierLayer.position.set(cx - 0.04, ty + 0.016, cz + 0.04);
    futureDesoakTecGroup.add(peltierLayer);
  }
  const dCoolantMat = helpers.createLedMaterial(0x22d3ee, 1.5);
  ownedMaterials.push(dCoolantMat);
  for (const dz of [-0.62, -0.26]) {
    const mPipe = helpers.makePipe(
      [
        [1.72, 1.05, dz],
        [1.66, 1.44, dz],
        [1.68, 1.86, dz],
      ],
      0.015,
      dCoolantMat,
      14
    );
    futureDesoakTecGroup.add(mPipe);
  }
  group.add(futureDesoakTecGroup);

  // `dewpoint_n2_purge === 'removed'`: Frost/Condensation Warning Glow at Desoak Portal when temp < 0°C
  const desoakFrostMat = new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(desoakFrostMat);
  const desoakFrostWarn = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.84), desoakFrostMat);
  desoakFrostWarn.position.set(cx, 1.445, 0.022);
  desoakFrostWarn.visible = false;
  group.add(desoakFrostWarn);

  // `dewpoint_n2_purge === 'available'`: Glowing Emerald-Cyan PID N2 Curtain Nozzles
  const availDesoakN2Bar = helpers.makeRoundedBox(0.84, 0.024, 0.026, 0.004, 2, up.availableGlow);
  availDesoakN2Bar.position.set(cx, 1.86, 0.014);
  availDesoakN2Bar.visible = false;
  group.add(availDesoakN2Bar);

  // `dewpoint_n2_purge === 'future'`: TDLAS Moisture Spectrometer Posts + Shimmering Violet-Cyan Air-Lock Veil
  const futureDesoakTdlasGroup = new THREE.Group();
  futureDesoakTdlasGroup.visible = false;
  for (const sx of [0.86, 1.74]) {
    const post = helpers.makeCyl(0.018, 0.018, 0.84, 12, up.piezoViolet);
    post.position.set(sx, 1.44, 0.022);
    futureDesoakTdlasGroup.add(post);
  }
  const desoakVeilMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  ownedMaterials.push(desoakVeilMat);
  const desoakVeil = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), desoakVeilMat);
  desoakVeil.position.set(cx, 1.445, 0.022);
  futureDesoakTdlasGroup.add(desoakVeil);
  group.add(futureDesoakTdlasGroup);

  return {
    id: 'desoak-chamber',
    object3D: group,
    update(dt, simState, elapsed) {
      const temp = simState?.temperature ?? 85;
      const phase = simState?.cyclePhase ?? 0;
      const emo = simState?.emoStop ?? false;
      const tiers = getM6242PTiers(simState);
      const thermTier = getTier(tiers, 'thermal_sensor_atc');
      const dewTier = getTier(tiers, 'dewpoint_n2_purge');

      // Toggle Desoak 4-tier hardware
      const isFutureTherm = thermTier === 'future';
      backWall.visible = !isFutureTherm;
      rightWall.visible = !isFutureTherm;
      desoakConvectionGroup.visible = !isFutureTherm;
      removedDesoakThermBar.visible = thermTier === 'removed';
      availDesoakIr.visible = thermTier === 'available';
      futureDesoakTecGroup.visible = isFutureTherm;

      const showFrost = dewTier === 'removed' && temp < 0;
      desoakFrostWarn.visible = showFrost;
      if (showFrost && desoakFrostWarn.material) {
        desoakFrostWarn.material.color.setHex(Math.sin(elapsed * 5) > 0 ? 0xbae6fd : 0xef4444);
        desoakFrostWarn.material.opacity = 0.24 + 0.22 * Math.abs(Math.sin(elapsed * 5));
      }
      availDesoakN2Bar.visible = dewTier === 'available';
      futureDesoakTdlasGroup.visible = !emo && dewTier === 'future';
      if (dewTier === 'future' && desoakVeil.material) {
        desoakVeil.material.color.setHex(Math.sin(elapsed * 4.5 + 1) > 0 ? 0x22d3ee : 0xa855f7);
        desoakVeil.material.opacity = 0.16 + 0.14 * Math.abs(Math.sin(elapsed * 5.5));
      }

      // Desoak recovery color: blends thermal extremity 65% back toward clean ambient dry-air cyan/silver
      helpers.getThermalColor(temp, _tmpColor);
      _tmpColor.lerp(_ambientColor, 0.58);
      if (temp < 0) {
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
      up.dispose();
      for (const dtTray of desoakTrays) dtTray.tray.dispose();
      for (const m of ownedMaterials) m.dispose();
    },
  };
}
