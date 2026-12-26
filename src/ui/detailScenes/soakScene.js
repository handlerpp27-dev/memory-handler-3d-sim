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
  root.add(wrapExplodable(wallGroup, -0.35, 0.25, -0.35));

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

  // High-Speed Spinning Centrifugal Circulation Blower Fan (upper-right plenum)
  const blowerHousing = makeCyl(0.46, 0.46, 0.24, 28, mats.chassisDark);
  blowerHousing.rotation.z = Math.PI / 2;
  blowerHousing.position.set(plenumX + 0.44, 1.48, 0);
  plenumGroup.add(blowerHousing);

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

  root.add(wrapExplodable(plenumGroup, 0.62, 0.08, 0));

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

  const callouts = [
    { label: '6단 수직 소크 엘리베이터', pos: new THREE.Vector3(rackX, 2.32, 0.58) },
    { label: '핀 히터 카트리지 (가열)', pos: new THREE.Vector3(plenumX - 0.16, 2.24, 0.52) },
    { label: 'LN2 극저온 증발 코일', pos: new THREE.Vector3(plenumX + 0.18, 0.72, 0.58) },
    { label: '원심 대류 블로어 팬', pos: new THREE.Vector3(plenumX + 0.46, 1.98, 0.12) },
    { label: '층류 에어 가이드 배플', pos: new THREE.Vector3(0.56, 1.62, 0.7) },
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
    update(dt, { playing, speed, explodeFactor, temperature }) {
      const temp = typeof temperature === 'number' ? temperature : 85;
      const thermalColor = getThermalColor(temp, tmpColor);
      const intensity = getThermalIntensity(temp);

      if (playing) {
        const s = Math.min(speed, 4);
        flowPhase = (flowPhase + dt * 0.42 * s) % 1;
        stepPhase = (stepPhase + dt * 0.18 * s) % 1;
        impeller.rotation.x -= dt * 11.5 * s;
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
        telemetry: `설정 온도: ${temp > 0 ? '+' : ''}${Math.round(temp)}°C · ${isCold ? 'LN2 ACTIVE' : isHot ? 'HEATER ACTIVE' : 'AMBIENT'} · 균일도 ±${isM62 ? '1.5' : '1.0'}°C`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
