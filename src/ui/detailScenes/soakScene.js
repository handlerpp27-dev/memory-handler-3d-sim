import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  getThermalColor,
  getThermalIntensity,
  makeRoundedBox,
  makeBox,
  makeCyl,
  makeTube,
  buildDetailedBGAChip,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 3: SOAK부 (Thermal Conditioning Chamber & Convection Airflow)
 * - Cutaway insulated chamber with 6-tier Vertical Soak Elevator Rack
 * - Metallic Test Trays populated with BGA packages stepping vertically
 * - Rear Fin Heater Cartridge Bank + Cryogenic LN2 Evaporator Coils
 * - High-speed spinning Centrifugal Circulation Blower + Guide Baffles
 * - Dense 3D swirling convection airflow ribbons & directional particles reacting LIVE to simState.temperature!
 */
export function createSoakScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('DRAM-512P', 'SOAK');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.14 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.25, 0));

  // === 1. Insulated Chamber Cutaway Shell ===
  const chamberBase = makeRoundedBox(3.5, 0.16, 2.35, 0.025, 3, mats.chassisDark);
  chamberBase.position.set(0, 0.08, 0);
  root.add(chamberBase);

  // Back + Left + Top insulated cutaway walls (leaving front & right wide open for inspection)
  const wallGroup = new THREE.Group();
  const wallThick = 0.14;

  // Rear insulated wall
  const rearOuter = makeRoundedBox(3.46, 2.55, wallThick, 0.02, 2, mats.insulationWall);
  rearOuter.position.set(0, 1.4, -1.08);
  const rearLiner = makeBox(3.24, 2.36, 0.03, mats.stainless);
  rearLiner.position.set(0, 1.4, -0.99);

  // Left cutaway insulated wall
  const leftOuter = makeRoundedBox(wallThick, 2.55, 2.22, 0.02, 2, mats.insulationWall);
  leftOuter.position.set(-1.66, 1.4, 0.0);
  const leftLiner = makeBox(0.03, 2.36, 2.02, mats.stainless);
  leftLiner.position.set(-1.57, 1.4, 0.0);

  // Top insulated roof with brand trim
  const roofOuter = makeRoundedBox(3.5, 0.16, 2.32, 0.02, 2, mats.chassisLight);
  roofOuter.position.set(0, 2.74, 0.0);
  const roofBrand = makeBox(3.52, 0.055, 0.14, mats.brandAccent);
  roofBrand.position.set(0, 2.76, 1.12);

  wallGroup.add(rearOuter, rearLiner, leftOuter, leftLiner, roofOuter, roofBrand);
  const wallWrapper = wrapExplodable(wallGroup, -0.35, 0.25, -0.35);
  root.add(wallWrapper);

  // Front transparent thermal triple-pane window (explodes forward)
  const windowFrame = new THREE.Group();
  const glassPane = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 0.045), mats.glassChamber);
  glassPane.position.set(-0.42, 1.42, 1.06);
  const frameTop = makeBox(2.26, 0.07, 0.07, mats.chassisDark);
  frameTop.position.set(-0.42, 2.52, 1.06);
  const frameBot = frameTop.clone();
  frameBot.position.y = 0.32;
  const frameLeft = makeBox(0.07, 2.26, 0.07, mats.chassisDark);
  frameLeft.position.set(-1.52, 1.42, 1.06);
  const frameRight = frameLeft.clone();
  frameRight.position.x = 0.68;
  windowFrame.add(glassPane, frameTop, frameBot, frameLeft, frameRight);
  root.add(wrapExplodable(windowFrame, 0, 0, 0.72));

  // === 2. 6-Tier Vertical Soak Elevator Rack (Front-Left Zone X = -0.52) ===
  const rackX = -0.52;
  const rackGroup = new THREE.Group();

  // 4 Vertical Indexing Guide Rails & Chain Posts
  const postCoords = [
    [-0.86, -0.56],
    [0.86, -0.56],
    [-0.86, 0.56],
    [0.86, 0.56],
  ];
  for (const [px, pz] of postCoords) {
    const post = makeRoundedBox(0.065, 2.34, 0.065, 0.01, 2, mats.chrome);
    post.position.set(rackX + px, 1.35, pz);
    rackGroup.add(post);

    // STH-5800 patent details: US20220065920A1 guide-member integrated thermal lines + US11892500B2 rotary corrective fasteners!
    if (!isM62) {
      const thermalLine = makeCyl(0.018, 0.018, 2.18, 12, mats.copper);
      thermalLine.position.set(rackX + px + Math.sign(px) * 0.055, 1.35, pz);
      rackGroup.add(thermalLine);

      for (const jy of [0.68, 1.38, 2.04]) {
        const rotaryJoint = makeCyl(0.044, 0.044, 0.055, 14, mats.brass);
        rotaryJoint.rotation.x = Math.PI / 2;
        rotaryJoint.position.set(rackX + px, jy, pz + Math.sign(pz) * 0.045);
        rackGroup.add(rotaryJoint);
      }
    }
  }

  // 6 Metallic Test Trays loaded with BGA packages stepping vertically through thermal stabilization
  const tierCount = 6;
  const tierSpacing = 0.33;
  const baseTierY = 0.44;
  const trays = [];
  const trayThermalGlowMats = [];

  for (let t = 0; t < tierCount; t++) {
    const tray = new THREE.Group();

    // Bright anodized aluminum Test Tray frame
    const frameW = 1.62;
    const frameD = 1.04;
    const sideL = makeRoundedBox(0.08, 0.055, frameD, 0.008, 2, mats.brightAlum);
    sideL.position.x = -frameW / 2 + 0.04;
    const sideR = sideL.clone();
    sideR.position.x = frameW / 2 - 0.04;
    const sideF = makeRoundedBox(frameW, 0.055, 0.08, 0.008, 2, mats.brightAlum);
    sideF.position.z = frameD / 2 - 0.04;
    const sideB = sideF.clone();
    sideB.position.z = -frameD / 2 + 0.04;
    const stripe = makeBox(frameW * 0.92, 0.018, 0.025, mats.brandAccent);
    stripe.position.set(0, 0.028, frameD / 2 - 0.02);

    // PEEK insert bed
    const insertBed = makeBox(frameW - 0.16, 0.036, frameD - 0.16, mats.peekInsert);
    tray.add(sideL, sideR, sideF, sideB, stripe, insertBed);

    // Subtle per-tier thermal tint material so upper trays visually soak to target temp!
    const tierTintMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 0.25,
      metalness: 0.25,
      roughness: 0.35,
    });
    trayThermalGlowMats.push(tierTintMat);

    // 4×2 BGA memory packages per visible tier
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        const bx = -0.54 + c * 0.36;
        const bz = -0.22 + r * 0.44;
        const chip = buildDetailedBGAChip({
          width: 0.26,
          depth: 0.2,
          height: 0.036,
          mats,
          showBalls: false,
          chipTopMat,
        });
        chip.position.set(bx, 0.022, bz);
        tray.add(chip);

        // Thermal indicator micro-bar along each insert
        const tBar = makeBox(0.24, 0.008, 0.03, tierTintMat);
        tBar.position.set(bx, 0.024, bz + 0.13);
        tray.add(tBar);
      }
    }

    tray.position.set(rackX, baseTierY + t * tierSpacing, 0);
    rackGroup.add(tray);
    trays.push(tray);
  }

  root.add(wrapExplodable(rackGroup, -0.22, 0, 0.28));

  // === 3. Thermal Conditioning Plenum (Right Side X = +1.08): Heater + LN2 Coils + Centrifugal Blower ===
  const plenumX = 1.08;
  const plenumGroup = new THREE.Group();

  // Stainless partition wall with louvered air guide baffles directing laminar air across all 6 tiers!
  const baffleWall = new THREE.Group();
  const baffleFrameL = makeBox(0.06, 2.25, 0.08, mats.stainless);
  baffleFrameL.position.set(0.56, 1.38, -0.68);
  const baffleFrameR = baffleFrameL.clone();
  baffleFrameR.position.z = 0.68;
  baffleWall.add(baffleFrameL, baffleFrameR);

  for (let b = 0; b < 7; b++) {
    const vane = makeRoundedBox(0.22, 0.025, 1.32, 0.005, 2, mats.brightAlum);
    vane.position.set(0.56, 0.48 + b * 0.3, 0);
    vane.rotation.z = 0.26;
    baffleWall.add(vane);
  }
  plenumGroup.add(baffleWall);

  // Fin Heater Cartridge Bank (emissive hot orange-red when temp > 35°C)
  const heaterMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 0.75,
    metalness: 0.55,
    roughness: 0.3,
  });
  for (let h = 0; h < 5; h++) {
    const hz = -0.52 + h * 0.26;
    const rod = makeCyl(0.035, 0.035, 1.72, 14, heaterMat);
    rod.position.set(plenumX - 0.16, 1.4, hz);
    plenumGroup.add(rod);
    // Heat-exchange fins along each heater rod
    for (let f = 0; f < 9; f++) {
      const fin = makeCyl(0.072, 0.072, 0.015, 14, mats.copper);
      fin.position.set(plenumX - 0.16, 0.64 + f * 0.19, hz);
      plenumGroup.add(fin);
    }
  }

  // Cryogenic LN2 Evaporator Serpentine Coils (glowing icy cryo-blue when temp < 15°C)
  const cryoMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: new THREE.Color(0x0ea5e9),
    emissiveIntensity: 0.15,
    metalness: 0.6,
    roughness: 0.25,
  });
  const coilPts = [];
  for (let i = 0; i <= 14; i++) {
    const y = 0.52 + (i / 14) * 1.72;
    const z = i % 2 === 0 ? -0.56 : 0.56;
    coilPts.push(new THREE.Vector3(plenumX + 0.18, y, z));
  }
  const ln2Coil = makeTube(coilPts, 0.032, cryoMat, 64, 10);
  plenumGroup.add(ln2Coil);

  // STH-5800 extra LN2 cryogenic injection manifold + GN2 purge rail on roof
  if (!isM62) {
    const manifold = makeCyl(0.06, 0.06, 1.28, 16, mats.brightAlum);
    manifold.rotation.x = Math.PI / 2;
    manifold.position.set(plenumX + 0.26, 2.46, 0);
    const valve = makeCyl(0.08, 0.08, 0.12, 16, mats.brandAccent);
    valve.position.set(plenumX + 0.26, 2.58, 0.45);
    plenumGroup.add(manifold, valve);
  }

  // High-Speed Spinning Centrifugal Circulation Blower Fan (side plenum) + External Drive Motor & Thermal-Break Shaft!
  const blowerHousing = makeCyl(0.46, 0.46, 0.24, 28, mats.chassisDark);
  blowerHousing.rotation.z = Math.PI / 2;
  blowerHousing.position.set(plenumX + 0.44, 1.48, 0);
  plenumGroup.add(blowerHousing);

  // Cutaway Insulated Plenum Outer Wall (rear half + lower sill so spinning impeller stays visible!) + Thermal-Break Shaft + External Fan Drive Motor!
  const plenumOuterWall = makeRoundedBox(0.10, 2.38, 1.12, 0.015, 2, mats.chassisDark);
  plenumOuterWall.position.set(plenumX + 0.62, 1.42, -0.52);
  const thermalBreakShaft = makeCyl(0.055, 0.055, 0.34, 16, mats.chrome);
  thermalBreakShaft.rotation.z = Math.PI / 2;
  thermalBreakShaft.position.set(plenumX + 0.66, 1.48, 0);
  const extFanMotor = makeCyl(0.24, 0.24, 0.42, 22, mats.darkMatte);
  extFanMotor.rotation.z = Math.PI / 2;
  extFanMotor.position.set(plenumX + 0.96, 1.48, 0);
  const extMotorCap = makeCyl(0.21, 0.23, 0.09, 20, mats.brandAccent);
  extMotorCap.rotation.z = Math.PI / 2;
  extMotorCap.position.set(plenumX + 1.20, 1.48, 0);
  plenumGroup.add(plenumOuterWall, thermalBreakShaft, extFanMotor, extMotorCap);

  const impeller = new THREE.Group();
  impeller.position.set(plenumX + 0.34, 1.48, 0);
  const hub = makeCyl(0.11, 0.11, 0.16, 18, mats.brandAccent);
  hub.rotation.z = Math.PI / 2;
  impeller.add(hub);

  const bladeCount = 10;
  for (let i = 0; i < bladeCount; i++) {
    const a = (i / bladeCount) * Math.PI * 2;
    const blade = makeBox(0.15, 0.022, 0.3, mats.brightAlum);
    blade.position.set(0, Math.sin(a) * 0.24, Math.cos(a) * 0.24);
    blade.rotation.x = a + 0.32;
    impeller.add(blade);
  }
  plenumGroup.add(impeller);

  const plenumWrapper = wrapExplodable(plenumGroup, 0.62, 0.08, 0);
  root.add(plenumWrapper);

  // === 4-TIER THERMAL & DEWPOINT UPGRADE SUB-GROUPS (Pre-Built Once, Zero Per-Frame Alloc!) ===
  // [REMOVED: thermal_sensor_atc] Coarse flashing red/orange thermal gradient warning bars
  const thermalRemovedGroup = new THREE.Group();
  const gradBars = [];
  for (let i = 0; i < 4; i++) {
    const gBar = makeBox(1.7, 0.055, 0.04, i % 2 === 0 ? mats.removedWarn : mats.ledAmber);
    gBar.position.set(rackX, 0.6 + i * 0.56, 0.62);
    thermalRemovedGroup.add(gBar);
    gradBars.push(gBar);
  }
  thermalRemovedGroup.visible = false;
  root.add(thermalRemovedGroup);

  // [AVAILABLE: thermal_sensor_atc] IR Pyrometer Sensor Pods + Emerald Target Dots + Finned Local ATC Manifold
  const thermalAvailGroup = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const py = 0.65 + i * 0.68;
    const irPod = makeRoundedBox(0.16, 0.12, 0.16, 0.014, 2, mats.availEmerald);
    irPod.position.set(0.42, py, 0.62);
    const irBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.85, 8), mats.availGlow);
    irBeam.rotation.z = Math.PI / 2;
    irBeam.position.set(-0.04, py, 0.42);
    const irDot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.availGlow);
    irDot.position.set(-0.46, py, 0.42);
    thermalAvailGroup.add(irPod, irBeam, irDot);
  }
  const atcManifold = makeRoundedBox(0.24, 1.95, 0.24, 0.018, 2, mats.availEmerald);
  atcManifold.position.set(plenumX - 0.18, 1.4, 0.72);
  thermalAvailGroup.add(atcManifold);
  thermalAvailGroup.visible = false;
  root.add(thermalAvailGroup);

  // [FUTURE: thermal_sensor_atc] Per-DUT Multi-Stage Copper/Violet TEC + 2-Phase Micro-Channel Direct ATC + NIR Laser Beams!
  const thermalFutureGroup = new THREE.Group();
  const nirBeams = [];
  for (let t = 0; t < 5; t++) {
    const ty = baseTierY + 0.16 + t * tierSpacing;
    // Copper + Violet Stacked Peltier (TEC) Micro-Channel Cold-Plate directly above each tray!
    const tecCopper = makeRoundedBox(1.56, 0.032, 0.96, 0.008, 2, mats.copper);
    tecCopper.position.set(rackX, ty, 0);
    const tecViolet = makeRoundedBox(1.48, 0.036, 0.88, 0.008, 2, mats.futureViolet);
    tecViolet.position.set(rackX, ty + 0.034, 0);
    const microCh = makeBox(1.52, 0.016, 0.04, mats.futureCyan);
    microCh.position.set(rackX, ty + 0.056, 0.44);
    thermalFutureGroup.add(tecCopper, tecViolet, microCh);
  }
  // Glowing Cyan 2-Phase Micro-Coolant Vertical Manifolds flanking the rack
  for (const mx of [rackX - 0.94, rackX + 0.94]) {
    const pipe = makeCyl(0.05, 0.05, 2.24, 16, mats.futureCyan);
    pipe.position.set(mx, 1.38, 0.45);
    const collar = makeCyl(0.08, 0.08, 0.14, 16, mats.futureViolet);
    collar.position.set(mx, 2.46, 0.45);
    thermalFutureGroup.add(pipe, collar);
  }
  // Upper Pre-Chilled Liquid Chiller Distribution Manifold (Layer A base + Layer B conductive TEC trim; NO NIR on EMC molded chips!)
  const chillerHeader = makeRoundedBox(1.80, 0.14, 0.42, 0.018, 2, mats.availEmerald);
  chillerHeader.position.set(rackX, 2.56, 0);
  thermalFutureGroup.add(chillerHeader);
  thermalFutureGroup.visible = false;
  root.add(wrapExplodable(thermalFutureGroup, 0.15, 0.22, 0.25));

  // [REMOVED: dewpoint_n2_purge] Sub-zero Frost Condensation Warning Crystals & Alert Strip
  const frostWarnGroup = new THREE.Group();
  const frostMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 0.75,
    roughness: 0.22,
  });
  for (let i = 0; i < 8; i++) {
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), frostMat);
    crys.position.set(-1.28 + (i % 4) * 0.56, 0.55 + Math.floor(i / 4) * 1.15, 0.88);
    frostWarnGroup.add(crys);
  }
  frostWarnGroup.visible = false;
  root.add(frostWarnGroup);

  // [AVAILABLE: dewpoint_n2_purge] Glowing Emerald-Cyan PID N2 Dry-Air Curtain Nozzle Bar
  const dewAvailGroup = new THREE.Group();
  const n2Bar = makeRoundedBox(2.05, 0.08, 0.12, 0.012, 2, mats.availEmerald);
  n2Bar.position.set(rackX, 2.46, 0.94);
  const n2Veil = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 2.02), mats.availLaserSheet);
  n2Veil.position.set(rackX, 1.44, 0.94);
  dewAvailGroup.add(n2Bar, n2Veil);
  dewAvailGroup.visible = false;
  root.add(dewAvailGroup);

  // [FUTURE: dewpoint_n2_purge] TDLAS Laser Moisture Spectrometer Posts + Violet-Cyan Micro Air-Lock Laser Veil!
  const dewFutureGroup = new THREE.Group();
  for (const dx of [rackX - 1.02, rackX + 1.02]) {
    const post = makeRoundedBox(0.09, 2.2, 0.12, 0.012, 2, mats.futureViolet);
    post.position.set(dx, 1.38, 0.95);
    const lens = makeCyl(0.036, 0.036, 0.04, 14, mats.futureCyan);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(dx + (dx < rackX ? 0.05 : -0.05), 1.9, 0.95);
    dewFutureGroup.add(post, lens);
  }
  const tdlasBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.0, 10), mats.futureCyan);
  tdlasBeam.rotation.z = Math.PI / 2;
  tdlasBeam.position.set(rackX, 1.9, 0.95);
  const airLockVeil = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 2.04), mats.futureHoloViolet);
  airLockVeil.position.set(rackX, 1.4, 0.95);
  dewFutureGroup.add(tdlasBeam, airLockVeil);
  dewFutureGroup.visible = false;
  root.add(dewFutureGroup);

  // === 4. Dense 3D Swirling Convection Airflow Ribbons & Instanced Stream Particles ===
  const airflowGroup = new THREE.Group();
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });

  // 6 closed-loop convective streamline paths sweeping across every tray tier!
  const streamCurves = [];
  for (let i = 0; i < 6; i++) {
    const y = 0.56 + i * 0.32;
    const z = ((i % 3) - 1) * 0.34;
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0.74, y + 0.04, z),
        new THREE.Vector3(0.05, y + 0.07, z + 0.08),
        new THREE.Vector3(-0.98, y + 0.04, z),
        new THREE.Vector3(-1.38, y - 0.12, z * 0.6),
        new THREE.Vector3(-0.78, 0.28, z * 0.5),
        new THREE.Vector3(0.95, 0.42, z * 0.5),
        new THREE.Vector3(1.16, y, z * 0.7),
      ],
      true
    );
    streamCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.011, 6, true), ribbonMat);
    airflowGroup.add(tube);
  }

  // 144 instanced directional airflow streak chevrons flowing along the streamlines
  const particlesPerCurve = 24;
  const totalParticles = streamCurves.length * particlesPerCurve;
  const streakGeo = new THREE.ConeGeometry(0.026, 0.11, 6);
  streakGeo.rotateX(Math.PI / 2);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xfb923c,
    transparent: true,
    opacity: 0.9,
  });
  const streakInst = new THREE.InstancedMesh(streakGeo, streakMat, totalParticles);
  airflowGroup.add(streakInst);

  // Chamber interior thermal glow point light
  const thermalLight = new THREE.PointLight(0xf59e0b, 1.8, 5.2, 1.4);
  thermalLight.position.set(-0.2, 1.45, 0.2);
  airflowGroup.add(thermalLight);

  root.add(airflowGroup);

  const callouts = isM62
    ? [
        { label: '6단 수직 소크 엘리베이터 (-55~+125°C)', pos: new THREE.Vector3(rackX, 2.32, 0.58) },
        { label: '핀 히터 카트리지 (가열)', pos: new THREE.Vector3(plenumX - 0.16, 2.24, 0.52) },
        { label: 'LN2 극저온 증발 코일 (후면 인입)', pos: new THREE.Vector3(plenumX + 0.18, 0.72, 0.58) },
        { label: '원심 대류 블로어 팬', pos: new THREE.Vector3(plenumX + 0.46, 1.98, 0.12) },
        { label: '층류 에어 가이드 배플', pos: new THREE.Vector3(0.56, 1.62, 0.7) },
      ]
    : [
        { label: '6단 수직 소크 랙 · US11892500B2 회전보정 파스너', pos: new THREE.Vector3(rackX, 2.32, 0.58) },
        { label: '가이드 일체형 열제어 라인 (US20220065920A1)', pos: new THREE.Vector3(rackX - 0.92, 1.52, 0.58) },
        { label: '핀 히터 카트리지 (가열)', pos: new THREE.Vector3(plenumX - 0.16, 2.24, 0.52) },
        { label: 'LN2 극저온 증발 코일 (-60~+160°C)', pos: new THREE.Vector3(plenumX + 0.18, 0.72, 0.58) },
        { label: '원심 대류 블로어 팬', pos: new THREE.Vector3(plenumX + 0.46, 1.98, 0.12) },
      ];

  const dummy = new THREE.Object3D();
  const pPos = new THREE.Vector3();
  const pTan = new THREE.Vector3();
  const tmpColor = new THREE.Color();
  const upVec = new THREE.Vector3(0, 1, 0);

  let flowPhase = 0;
  let stepPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [2.75, 2.35, 4.15],
      target: [0.05, 1.38, 0.0],
    },
    update(dt, { playing, speed, explodeFactor, temperature, tiers = {} }) {
      const temp = typeof temperature === 'number' ? temperature : 85;
      const thermalTier = tiers.thermal_sensor_atc || 'baseline';
      const dewTier = tiers.dewpoint_n2_purge || 'baseline';
      const thermalColor = getThermalColor(temp, tmpColor);
      const intensity = getThermalIntensity(temp);

      // Apply Live 4-Tier 3D Hardware Visibility
      const isFutureAtc = thermalTier === 'future';
      thermalRemovedGroup.visible = thermalTier === 'removed';
      thermalAvailGroup.visible = thermalTier === 'available';
      thermalFutureGroup.visible = isFutureAtc;
      // In Future Direct-ATC mode, hide bulky convection wall & blower plenum to showcase Zero-Chamber Direct TEC/2-Phase ATC!
      wallWrapper.visible = !isFutureAtc;
      plenumWrapper.visible = !isFutureAtc;
      airflowGroup.visible = !isFutureAtc;

      frostWarnGroup.visible = dewTier === 'removed' && temp < 0;
      dewAvailGroup.visible = dewTier === 'available';
      dewFutureGroup.visible = dewTier === 'future';

      if (playing) {
        const s = Math.min(speed, 4);
        flowPhase = (flowPhase + dt * 0.42 * s) % 1;
        stepPhase = (stepPhase + dt * 0.18 * s) % 1;
        impeller.rotation.x -= dt * 11.5 * s;
      }

      if (isFutureAtc) {
        for (let i = 0; i < nirBeams.length; i++) {
          nirBeams[i].scale.x = 0.8 + 0.35 * Math.sin(flowPhase * Math.PI * 12 + i);
          nirBeams[i].scale.z = nirBeams[i].scale.x;
        }
      }
      if (frostWarnGroup.visible) {
        frostMat.emissiveIntensity = 0.45 + 0.55 * Math.abs(Math.sin(flowPhase * Math.PI * 8));
      }

      // Live thermal color sync across airflow ribbons, particles, coils & chamber light!
      ribbonMat.color.copy(thermalColor);
      ribbonMat.opacity = 0.22 + intensity * 0.28;
      streakMat.color.copy(thermalColor);
      thermalLight.color.copy(thermalColor);
      thermalLight.intensity = 1.0 + intensity * 2.2;

      const isHot = temp > 32;
      const isCold = temp < 12;
      heaterMat.emissiveIntensity = isHot ? 0.35 + ((temp - 32) / 128) * 2.1 : 0.04;
      cryoMat.emissiveIntensity = isCold ? 0.4 + ((12 - temp) / 72) * 2.1 : 0.05;

      // Vertical stepping of the 6 Test Trays inside the Soak Elevator Rack
      // Smooth index step up by 1 tier per cycle (wrapping smoothly from top back to bottom)
      const smoothStep = stepPhase < 0.72 ? 0 : (stepPhase - 0.72) / 0.28;
      const easedStep = smoothStep * smoothStep * (3 - 2 * smoothStep);

      for (let t = 0; t < tierCount; t++) {
        const logicalTier = (t + easedStep) % tierCount;
        trays[t].position.y = baseTierY + logicalTier * tierSpacing;
        // Upper tiers have reached full thermal equilibrium -> brighter thermal soak tint!
        const soakRatio = THREE.MathUtils.clamp(logicalTier / (tierCount - 1), 0.15, 1.0);
        trayThermalGlowMats[t].color.copy(thermalColor);
        trayThermalGlowMats[t].emissive.copy(thermalColor);
        trayThermalGlowMats[t].emissiveIntensity = soakRatio * (0.35 + intensity * 1.1);
      }

      // Update 144 convective airflow particles along streamlines
      let idx = 0;
      for (let c = 0; c < streamCurves.length; c++) {
        const curve = streamCurves[c];
        for (let p = 0; p < particlesPerCurve; p++) {
          const u = (flowPhase + p / particlesPerCurve + c * 0.09) % 1;
          curve.getPointAt(u, pPos);
          curve.getTangentAt(u, pTan);
          dummy.position.copy(pPos);
          dummy.lookAt(pPos.clone().add(pTan));
          dummy.scale.setScalar(0.85 + 0.3 * Math.sin((u * 6 + c) * Math.PI));
          dummy.updateMatrix();
          streakInst.setMatrixAt(idx++, dummy.matrix);
        }
      }
      streakInst.instanceMatrix.needsUpdate = true;

      applyExplodeFactor(root, explodeFactor);

      // Map phase to operating step highlight
      let stepIndex = 2;
      let statusLabel = '';
      const modeKo = isCold ? '극저온 LN2 냉각 대류' : isHot ? '고온 히터 가열 대류' : '상온 평형 순환';
      if (stepPhase < 0.22) {
        stepIndex = 0;
        statusLabel = `1. 테스트 트레이 반입 · ${modeKo}`;
      } else if (stepPhase < 0.56) {
        stepIndex = 1;
        statusLabel = `2. 6단 수직 랙 열평형 체류 (${temp > 0 ? '+' : ''}${Math.round(temp)}°C)`;
      } else if (stepPhase < 0.8) {
        stepIndex = 2;
        statusLabel = `3. 원심 블로어 강제 대류 순환 (${modeKo})`;
      } else {
        stepIndex = 3;
        statusLabel = '4. 수직 1단 인덱싱 & 컨택부 출고 대기';
      }

      return {
        stepIndex,
        statusLabel,
        telemetry: `설정 온도: ${temp > 0 ? '+' : ''}${Math.round(temp)}°C · ${isCold ? 'LN2 ACTIVE' : isHot ? 'HEATER ACTIVE' : 'AMBIENT'} · 균일도 ${isM62 ? '±1.5°C (-55°C 옵션)' : '±1.0~1.5°C [추정]'}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
