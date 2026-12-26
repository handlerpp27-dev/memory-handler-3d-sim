import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  makeTube,
  buildDetailedBGAChip,
  buildJedecTray,
  buildLinearRail,
  buildHelicalSpring,
  buildSmcValveBank,
  buildArticulatedDragChain,
  buildAutoTeachCameraPod,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 2: 로딩부 (OEM 2×4 = 8-Plunger Variable-Pitch Gang Picker + Dual Vision Auto-Teaching + Test Tray Loading)
 * - Left: JEDEC Customer Tray (2×4 tight pitch)
 * - Center: Deck-Mounted Bottom-Up Telecentric Vision Station (dual blue/red coaxial dome LED + scan crosshair)
 * - Right: Bright Metallic 512P Test Tray Carrier (2×4 Floating PEEK Inserts + Animated Latch Openers)
 * - Overhead:
 *   * M6242P: Crimson Complex Arm + Replace Unit (SH4-913993) brass scissor linkage + gold optical scale + Ionizer Kit
 *   * STH-5800: Cobalt Linear-Motor Portal (exposed copper/dark magnet stator track) + pneumatic pitch cylinder & cam rails + Ionizer Bar
 *   * Both: 2×4 = 8 spring-compliance Z-plungers, 8-channel top SMC solenoid valve bank (orange override tabs),
 *     fanned alternating blue/black pneumatic hoses, articulated ribbed U-loop drag-chain, and head-mounted Downward Auto-Teach Camera + Green Laser!
 */
export function createLoadingScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('LPDDR5X', 'FBGA-315');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.16 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.48, 0));

  // Rigid machine deck plate
  const deck = makeRoundedBox(4.9, 0.14, 1.98, 0.025, 3, mats.chassisDark);
  deck.position.set(0, 0.07, 0);
  root.add(deck);

  // Tight JEDEC vs Wide Test Tray pitch (both X and Z expand!)
  const tightPitchX = 0.35;
  const widePitchX = 0.43;
  const tightPitchZ = 0.265;
  const widePitchZ = 0.365;
  const cols = 2;
  const rows = 4;

  // === STATION 1 (LEFT, X = -1.66): JEDEC Customer Tray (2×4 Tight Pitch) ===
  const jedecX = -1.66;
  const jedecStage = new THREE.Group();
  const jedecPedestal = makeRoundedBox(1.26, 0.18, 1.4, 0.016, 2, mats.chassisMid);
  jedecPedestal.position.set(jedecX, 0.23, 0);
  jedecStage.add(jedecPedestal);

  const jedecTray = buildJedecTray({
    width: 0.92,
    depth: 1.22,
    thickness: 0.055,
    cols,
    rows,
    populated: true,
    mats,
    chipTopMat,
    showChipBalls: false,
  });
  jedecTray.position.set(jedecX, 0.32, 0);
  jedecStage.add(jedecTray);
  root.add(wrapExplodable(jedecStage, -0.42, 0, 0.22));

  // === STATION 2 (CENTER, X = 0): Deck-Mounted Bottom-Up Telecentric Vision Alignment Station ===
  const visionGroup = new THREE.Group();
  const visionHousing = makeRoundedBox(0.92, 0.36, 1.38, 0.02, 2, mats.chassisDark);
  visionHousing.position.set(0, 0.32, 0);
  visionGroup.add(visionHousing);

  // Optical cooling louvers on front face of vision housing
  for (let i = 0; i < 4; i++) {
    const slot = makeBox(0.56, 0.022, 0.03, mats.darkMatte);
    slot.position.set(0, 0.22 + i * 0.055, 0.69);
    visionGroup.add(slot);
  }

  // Dual upward-looking Telecentric Camera Lens barrels (matching 2 columns of gang head!)
  const ringLedMat = mats.ledCyan.clone();
  const redRingMat = mats.ledRed.clone();
  redRingMat.emissiveIntensity = 0.75;

  for (const lx of [-0.18, 0.18]) {
    const camBarrel = makeCyl(0.13, 0.16, 0.26, 20, mats.stainless);
    camBarrel.position.set(lx, 0.54, 0);
    const camLens = makeCyl(0.1, 0.1, 0.036, 20, mats.glassClear);
    camLens.position.set(lx, 0.68, 0);
    visionGroup.add(camBarrel, camLens);
  }

  // Dual Coaxial Blue + Red Dome Ring LEDs
  const ringBlue = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 12, 36), ringLedMat);
  ringBlue.rotation.x = Math.PI / 2;
  ringBlue.position.set(0, 0.685, 0);
  const ringRed = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 32), redRingMat);
  ringRed.rotation.x = Math.PI / 2;
  ringRed.position.set(0, 0.665, 0);
  visionGroup.add(ringBlue, ringRed);

  // Recessed AR Optical Glass Window
  const scanWindow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.02, 1.24), mats.glassClear);
  scanWindow.position.set(0, 0.72, 0);
  visionGroup.add(scanWindow);

  // Animated Cyan Laser Crosshair + Upward Optical FOV Projection Frustum
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const scanCrossX = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.018), scanMat);
  scanCrossX.rotation.x = -Math.PI / 2;
  scanCrossX.position.set(0, 0.745, 0);
  const scanCrossZ = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 1.12), scanMat);
  scanCrossZ.rotation.x = -Math.PI / 2;
  scanCrossZ.position.set(0, 0.745, 0);

  const scanConeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCone = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.24, 0.62, 24, 1, true), scanConeMat);
  scanCone.position.set(0, 1.04, 0);
  visionGroup.add(scanCrossX, scanCrossZ, scanCone);
  root.add(wrapExplodable(visionGroup, 0, -0.15, 0.35));

  // === STATION 3 (RIGHT, X = +1.64): Metallic 512P Test Tray (2×4 PEEK Inserts + Animated Latch Opener) ===
  const testTrayX = 1.64;

  const openerGroup = new THREE.Group();
  const openerBase = makeRoundedBox(1.24, 0.09, 1.62, 0.014, 2, mats.chassisDark);
  openerBase.position.set(testTrayX, 0.22, 0);
  openerGroup.add(openerBase);

  const openerPinPlate = new THREE.Group();
  const pinBar = makeRoundedBox(1.06, 0.05, 1.48, 0.01, 2, mats.brass);
  pinBar.position.set(testTrayX, 0.3, 0);
  openerPinPlate.add(pinBar);

  for (let r = 0; r < rows; r++) {
    const pz = (r - 1.5) * widePitchZ;
    for (let c = 0; c < cols; c++) {
      const px = testTrayX + (c - 0.5) * widePitchX;
      for (const side of [-0.15, 0.15]) {
        const pin = makeCyl(0.014, 0.014, 0.24, 10, mats.chrome);
        pin.position.set(px + side, 0.42, pz);
        openerPinPlate.add(pin);
      }
    }
  }
  openerGroup.add(openerPinPlate);
  root.add(wrapExplodable(openerGroup, 0.38, -0.32, 0.18));

  const testTrayGroup = new THREE.Group();
  const trayY = 0.56;

  // Bright anodized aluminum 512P carrier frame
  const fL = makeRoundedBox(0.1, 0.085, 1.72, 0.012, 2, mats.brightAlum);
  fL.position.set(testTrayX - 0.58, trayY, 0);
  const fR = fL.clone();
  fR.position.x = testTrayX + 0.58;
  const fF = makeRoundedBox(1.26, 0.085, 0.1, 0.012, 2, mats.brightAlum);
  fF.position.set(testTrayX, trayY, 0.81);
  const fB = fF.clone();
  fB.position.z = -0.81;
  const brandStripe = makeBox(1.16, 0.025, 0.032, mats.brandAccent);
  brandStripe.position.set(testTrayX, trayY + 0.044, 0.82);

  // Corner gold fiducial alignment target for Head-Mounted Auto-Teach Green Laser!
  const fiducialRing = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.044, 18), mats.gold);
  fiducialRing.rotation.x = -Math.PI / 2;
  fiducialRing.position.set(testTrayX + 0.42, trayY + 0.046, 0.64);
  testTrayGroup.add(fL, fR, fF, fB, brandStripe, fiducialRing);

  const latchPairs = [];
  const seatedChips = [];

  for (let r = 0; r < rows; r++) {
    const pz = (r - 1.5) * widePitchZ;
    for (let c = 0; c < cols; c++) {
      const px = testTrayX + (c - 0.5) * widePitchX;

      const insertBlock = makeRoundedBox(0.38, 0.068, 0.29, 0.008, 2, mats.peekInsert);
      insertBlock.position.set(px, trayY, pz);
      testTrayGroup.add(insertBlock);

      const leftPivot = new THREE.Group();
      leftPivot.position.set(px - 0.16, trayY + 0.052, pz);
      const lArm = makeRoundedBox(0.075, 0.022, 0.12, 0.004, 2, mats.chrome);
      lArm.position.set(0.03, 0.018, 0);
      leftPivot.add(lArm);
      testTrayGroup.add(leftPivot);

      const rightPivot = new THREE.Group();
      rightPivot.position.set(px + 0.16, trayY + 0.052, pz);
      const rArm = makeRoundedBox(0.075, 0.022, 0.12, 0.004, 2, mats.chrome);
      rArm.position.set(-0.03, 0.018, 0);
      rightPivot.add(rArm);
      testTrayGroup.add(rightPivot);

      latchPairs.push({ leftPivot, rightPivot });

      const seated = buildDetailedBGAChip({
        width: 0.24,
        depth: 0.19,
        height: 0.042,
        mats,
        showBalls: true,
        ballCols: 4,
        ballRows: 3,
        chipTopMat,
      });
      seated.position.set(px, trayY + 0.038, pz);
      seated.visible = false;
      testTrayGroup.add(seated);
      seatedChips.push(seated);
    }
  }
  root.add(wrapExplodable(testTrayGroup, 0.38, 0.14, 0.18));

  // === 4. Overhead OEM Portal Gantry + Linear-Motor Stator / Replace Unit + Drag-Chain + Ionizer Bar ===
  const gantryGroup = new THREE.Group();

  for (const gx of [-2.26, 2.26]) {
    const col = makeRoundedBox(0.16, 2.52, 0.22, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.32, -0.8);
    gantryGroup.add(col);
  }

  const mainBeam = makeRoundedBox(4.72, 0.26, 0.28, 0.02, 2, isM62 ? mats.chassisLight : mats.brushedAlum);
  mainBeam.position.set(0, 2.46, -0.78);
  const beamStripe = makeBox(4.62, 0.048, 0.29, mats.brandAccent);
  beamStripe.position.set(0, 2.55, -0.78);

  // Twin Chrome LM Guide Rails + Gold Optical Linear Scale Strip!
  const railTop = buildLinearRail({ length: 4.44, width: 0.065, height: 0.045, mats });
  railTop.position.set(0, 2.52, -0.65);
  railTop.rotation.x = Math.PI / 2;
  const railBot = buildLinearRail({ length: 4.44, width: 0.065, height: 0.045, mats });
  railBot.position.set(0, 2.34, -0.65);
  railBot.rotation.x = Math.PI / 2;
  const goldScale = makeBox(4.36, 0.022, 0.012, mats.gold);
  goldScale.position.set(0, 2.43, -0.635);
  gantryGroup.add(mainBeam, beamStripe, railTop, railBot, goldScale);

  // Machine-Specific Drive Hardware along Main Beam!
  if (isM62) {
    // Advantest M6242P: Servo Motor + Brake Housing + Ball-Screw Shaft
    const servo = makeRoundedBox(0.32, 0.2, 0.2, 0.02, 2, mats.chassisDark);
    servo.position.set(-2.46, 2.46, -0.78);
    const brake = makeCyl(0.085, 0.085, 0.14, 16, mats.darkMatte);
    brake.rotation.z = Math.PI / 2;
    brake.position.set(-2.22, 2.46, -0.78);
    gantryGroup.add(servo, brake);
  } else {
    // SEMES STH-5800: Exposed Alternating Copper/Dark Linear-Motor Magnet Stator Track!
    const poleCount = 26;
    const poleGeo = new THREE.BoxGeometry(0.11, 0.075, 0.028);
    const copperInst = new THREE.InstancedMesh(poleGeo, mats.copper, poleCount);
    const pDummy = new THREE.Object3D();
    for (let i = 0; i < poleCount; i++) {
      pDummy.position.set(-2.05 + i * 0.164, 2.43, -0.632);
      pDummy.updateMatrix();
      copperInst.setMatrixAt(i, pDummy.matrix);
    }
    copperInst.instanceMatrix.needsUpdate = true;
    gantryGroup.add(copperInst);
  }

  // Overhead ESD Ionizer Bar (SH4-913885 on M6242P / SEMES Ionizer Bar on STH-5800)
  const ionizerBar = makeRoundedBox(4.1, 0.065, 0.075, 0.012, 2, mats.chassisLight);
  ionizerBar.position.set(0, 2.38, 0.82);
  const ionLed = makeBox(0.24, 0.025, 0.08, mats.ledGreen);
  ionLed.position.set(-1.75, 2.38, 0.82);
  gantryGroup.add(ionizerBar, ionLed);
  for (let i = 0; i < 12; i++) {
    const pin = makeCyl(0.008, 0.003, 0.04, 8, mats.chrome);
    pin.position.set(-1.65 + i * 0.3, 2.33, 0.82);
    gantryGroup.add(pin);
  }

  // Articulated Ribbed U-Loop Cable Drag-Chain riding on top of mainBeam!
  const dragChain = buildArticulatedDragChain({
    xMin: -2.2,
    xMax: 2.2,
    yBottom: 2.62,
    yTop: 2.86,
    z: -0.78,
    width: 0.14,
    linkCount: 30,
    mats,
  });
  gantryGroup.add(dragChain.mesh);

  // Moving X-Carriage + Y-Arm + 2×4 (8-Plunger) Gang Picker Head
  const pickerCarriage = new THREE.Group();
  const carriageBlock = makeRoundedBox(0.62, 0.36, 0.34, 0.02, 2, mats.chassisDark);
  carriageBlock.position.set(0, 2.44, -0.58);
  pickerCarriage.add(carriageBlock);

  if (isM62) {
    const armBeam = makeRoundedBox(0.46, 0.14, 0.9, 0.02, 2, mats.brandAccent);
    armBeam.position.set(0, 2.4, -0.18);
    const pivotDrum = makeCyl(0.13, 0.13, 0.22, 20, mats.stainless);
    pivotDrum.position.set(0, 2.38, -0.46);
    pickerCarriage.add(armBeam, pivotDrum);
  } else {
    const armL = makeRoundedBox(0.11, 0.14, 0.96, 0.015, 2, mats.brightAlum);
    armL.position.set(-0.22, 2.42, -0.16);
    const armR = armL.clone();
    armR.position.x = 0.22;
    const servoTrim = makeBox(0.54, 0.042, 0.88, mats.brandAccent);
    servoTrim.position.set(0, 2.5, -0.16);
    pickerCarriage.add(armL, armR, servoTrim);
  }

  // Z-Axis 2×4 (8-Plunger) Variable-Pitch Gang Head
  const zHead = new THREE.Group();
  const headSpine = makeRoundedBox(0.68, 0.14, 1.54, 0.018, 2, mats.brushedAlum);
  headSpine.position.set(0, 2.02, 0);
  zHead.add(headSpine);

  // Top-Mounted 8-Channel SMC Solenoid Valve Bank (silver manifold, black coils, orange override tabs, cyan LEDs!)
  const smcBank = buildSmcValveBank({ channels: 8, length: 1.38, axis: 'z', mats, initialLedHex: 0x38bdf8 });
  smcBank.group.position.set(0, 2.13, 0);
  zHead.add(smcBank.group);

  // Machine-specific variable-pitch actuator:
  // M6242P: Brass Replace Unit (N Pitch) scissor linkage | STH-5800: Pneumatic pitch cylinder + slotted chrome cam rails
  const scissorLinks = [];
  if (isM62) {
    for (let r = 0; r < rows - 1; r++) {
      const linkA = makeBox(0.018, 0.024, 0.34, mats.brass);
      const linkB = makeBox(0.018, 0.024, 0.34, mats.brass);
      zHead.add(linkA, linkB);
      scissorLinks.push({ linkA, linkB });
    }
  } else {
    // KR20160001004A Pneumatic pitch cylinder & twin slotted cam rails
    const pitchCyl = makeCyl(0.042, 0.042, 0.42, 16, mats.pneumaticBlue);
    pitchCyl.rotation.x = Math.PI / 2;
    pitchCyl.position.set(0.28, 2.13, -0.45);
    const camRailL = makeCyl(0.018, 0.018, 1.46, 12, mats.chrome);
    camRailL.rotation.x = Math.PI / 2;
    camRailL.position.set(-0.26, 1.92, 0);
    const camRailR = camRailL.clone();
    camRailR.position.x = 0.26;
    zHead.add(pitchCyl, camRailL, camRailR);
  }

  // Head-Mounted Downward Vision Auto-Teaching CMOS Camera + Coaxial Ring LED + Green Laser Pod!
  const autoTeachPod = buildAutoTeachCameraPod({ mats, laserLength: 1.18 });
  autoTeachPod.group.position.set(0.38, 1.94, 0.64);
  zHead.add(autoTeachPod.group);

  // 2×4 = 8 Spring-Compliance Z-Plungers + Alternating Blue/Black Pneumatic Tubing + Carried BGA Chips (Gold Balls!)
  const nozzles = [];
  const vacuumLedMat = mats.ledCyan.clone();

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const nGroup = new THREE.Group();

      const slider = makeRoundedBox(0.14, 0.12, 0.11, 0.01, 2, mats.chassisDark);
      slider.position.y = 1.9;
      const bushing = makeCyl(0.042, 0.042, 0.06, 14, mats.brass);
      bushing.position.y = 1.81;
      const barrel = makeCyl(0.026, 0.022, 0.46, 14, mats.chrome);
      barrel.position.y = 1.59;
      // Visible helical compliance spring coil around Z-plunger shaft!
      const coil = buildHelicalSpring({
        radius: 0.036,
        height: 0.22,
        turns: 5,
        wireRadius: 0.006,
        material: mats.stainless,
        axis: 'y',
      });
      coil.position.y = 1.66;

      const vacRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 18), vacuumLedMat);
      vacRing.rotation.x = Math.PI / 2;
      vacRing.position.y = 1.5;

      const cup = makeCyl(0.018, 0.042, 0.068, 14, mats.vacuumTip);
      cup.position.y = 1.35;

      // Fanned alternating blue & black pneumatic hose curving up to the SMC valve manifold!
      const sideSign = c === 0 ? -1 : 1;
      const hoseMat = idx % 2 === 0 ? mats.pneumaticBlue : mats.rubberBlack;
      const hose = makeTube(
        [
          [0, 1.95, 0],
          [sideSign * 0.08, 2.24, 0],
          [sideSign * 0.02, 2.3, -0.02],
          [-sideSign * 0.08, 2.15, -0.02],
        ],
        0.012,
        hoseMat,
        14,
        8
      );

      const carriedChip = buildDetailedBGAChip({
        width: 0.24,
        depth: 0.19,
        height: 0.042,
        mats,
        showBalls: true,
        ballCols: 4,
        ballRows: 3,
        chipTopMat,
      });
      carriedChip.position.set(0, 1.27, 0);
      carriedChip.visible = false;

      nGroup.add(slider, bushing, barrel, coil, vacRing, cup, hose, carriedChip);
      zHead.add(nGroup);
      nozzles.push({ group: nGroup, chip: carriedChip, row: r, col: c });
    }
  }

  pickerCarriage.add(zHead);
  gantryGroup.add(pickerCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.58, -0.18));

  const callouts = [
    { label: 'JEDEC 고객 트레이 (2×4 좁은 피치)', pos: new THREE.Vector3(jedecX, 0.52, 0.58) },
    { label: isM62 ? '8-노즐 복합 암 · SMC 밸브뱅크' : '8-노즐 리니어 갠트리 · SMC 밸브뱅크', pos: new THREE.Vector3(-0.32, 2.62, 0.05) },
    { label: '하부 텔레센트릭 비전 · 동축 링 LED', pos: new THREE.Vector3(0, 0.96, 0.45) },
    { label: '헤드 탑재 오토티칭 카메라 · 그린 레이저', pos: new THREE.Vector3(1.1, 2.02, 0.72) },
    { label: '512P 테스트 트레이 (2×4 넓은 피치)', pos: new THREE.Vector3(testTrayX, 0.8, 0.78) },
    { label: '래치 오프너 액추에이터', pos: new THREE.Vector3(testTrayX, 0.28, 0.78) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [0.35, 2.72, 5.25],
      target: [0.0, 1.22, 0.0],
    },
    update(dt, { playing, speed, explodeFactor }) {
      if (playing) {
        localPhase = (localPhase + dt * 0.13 * Math.min(speed, 4)) % 1;
      }

      let headX = jedecX;
      let headDrop = 0;
      let pitchT = 0;
      let carrying = false;
      let visionActive = false;
      let autoTeachActive = false;
      let latchOpenT = 0;
      let chipsSeated = false;
      let stepIndex = 0;
      let statusLabel = '1. JEDEC 트레이 8-노즐 동시 진공 흡착';

      if (localPhase < 0.18) {
        headX = jedecX;
        const down = smoothstep(0.0, 0.07, localPhase);
        const up = smoothstep(0.11, 0.18, localPhase);
        headDrop = down * (1 - up);
        carrying = localPhase >= 0.09;
        pitchT = 0;
        stepIndex = 0;
        statusLabel = '1. JEDEC 트레이 2×4 동시 진공 흡착 (좁은 피치)';
      } else if (localPhase < 0.44) {
        const moveToVis = smoothstep(0.18, 0.3, localPhase);
        headX = THREE.MathUtils.lerp(jedecX, 0, moveToVis);
        headDrop = 0.08 * smoothstep(0.28, 0.34, localPhase) * (1 - smoothstep(0.4, 0.44, localPhase));
        pitchT = smoothstep(0.2, 0.4, localPhase);
        carrying = true;
        visionActive = localPhase >= 0.27 && localPhase <= 0.42;
        stepIndex = 1;
        statusLabel = '2. 가변 피치 확장 & 하부 비전 솔더볼 정렬';
      } else if (localPhase < 0.6) {
        const moveToTray = smoothstep(0.44, 0.58, localPhase);
        headX = THREE.MathUtils.lerp(0, testTrayX, moveToTray);
        pitchT = 1;
        carrying = true;
        autoTeachActive = localPhase >= 0.5;
        latchOpenT = smoothstep(0.48, 0.58, localPhase);
        stepIndex = 2;
        statusLabel = '3. 헤드 오토티칭 레이저 확인 & 래치 오프너 개방';
      } else if (localPhase < 0.78) {
        headX = testTrayX;
        pitchT = 1;
        const down = smoothstep(0.6, 0.67, localPhase);
        const up = smoothstep(0.71, 0.78, localPhase);
        headDrop = down * (1 - up);
        carrying = localPhase < 0.69;
        chipsSeated = localPhase >= 0.69;
        autoTeachActive = localPhase < 0.68;
        latchOpenT = 1 - smoothstep(0.71, 0.78, localPhase);
        stepIndex = 3;
        statusLabel = '4. 8개 인서트 동시 소프트랜딩 안착 & 래치 잠금';
      } else {
        const ret = smoothstep(0.78, 0.96, localPhase);
        headX = THREE.MathUtils.lerp(testTrayX, jedecX, ret);
        pitchT = 1 - smoothstep(0.8, 0.95, localPhase);
        chipsSeated = localPhase < 0.94;
        stepIndex = 3;
        statusLabel = '5. 가변 피치 수축 복귀 & 다음 사이클 준비';
      }

      pickerCarriage.position.x = headX;
      dragChain.update(headX);

      const targetDrop = headX < 0 ? 0.88 : 0.64;
      zHead.position.y = -headDrop * targetDrop;

      // Expand/contract both X and Z pitch smoothly across all 8 plungers!
      const curPitchX = THREE.MathUtils.lerp(tightPitchX, widePitchX, pitchT);
      const curPitchZ = THREE.MathUtils.lerp(tightPitchZ, widePitchZ, pitchT);
      for (const n of nozzles) {
        n.group.position.x = (n.col - 0.5) * curPitchX;
        n.group.position.z = (n.row - 1.5) * curPitchZ;
        n.chip.visible = carrying;
      }

      // Update Advantest brass Replace Unit scissor links
      for (let r = 0; r < scissorLinks.length; r++) {
        const zA = (r - 1.5) * curPitchZ;
        const zB = (r + 1 - 1.5) * curPitchZ;
        const midZ = (zA + zB) * 0.5;
        const angle = THREE.MathUtils.lerp(0.68, 0.28, pitchT);
        scissorLinks[r].linkA.position.set(0.32, 1.94, midZ);
        scissorLinks[r].linkA.rotation.x = angle;
        scissorLinks[r].linkB.position.set(0.32, 1.94, midZ);
        scissorLinks[r].linkB.rotation.x = -angle;
      }

      // Vacuum LEDs on plungers + 8-channel SMC valve bank
      vacuumLedMat.emissiveIntensity = carrying ? 1.85 : 0.18;
      vacuumLedMat.color.setHex(carrying ? 0x38bdf8 : 0x334155);
      for (const lm of smcBank.ledMats) {
        lm.emissiveIntensity = carrying ? 1.7 : 0.2;
        lm.color.setHex(carrying ? 0x00e5ff : 0x334155);
        lm.emissive.setHex(carrying ? 0x00e5ff : 0x1e293b);
      }

      // Head-mounted Downward Auto-Teach Green Laser intensifies over Station 3 fiducial!
      autoTeachPod.ringMat.emissiveIntensity = autoTeachActive ? 2.2 : 0.55;
      autoTeachPod.laserMat.opacity = autoTeachActive ? 0.88 : 0.22;
      autoTeachPod.dotMat.opacity = autoTeachActive ? 0.95 : 0.25;

      // All 8 JEDEC chips picked together
      for (const c of jedecTray.userData.chips) {
        c.visible = !carrying && !chipsSeated;
      }
      for (const sc of seatedChips) sc.visible = chipsSeated;

      // Bottom-Up Vision Coaxial Ring LED + Crosshair
      ringLedMat.emissiveIntensity = visionActive ? 2.4 : 0.55;
      redRingMat.emissiveIntensity = visionActive ? 1.8 : 0.45;
      scanMat.opacity = visionActive ? 0.92 : 0.16;
      scanConeMat.opacity = visionActive ? 0.26 : 0.05;
      if (visionActive) {
        scanCrossX.position.z = Math.sin(localPhase * Math.PI * 36) * 0.34;
        scanCrossZ.position.x = Math.cos(localPhase * Math.PI * 28) * 0.18;
      } else {
        scanCrossX.position.z = 0;
        scanCrossZ.position.x = 0;
      }

      openerPinPlate.position.y = latchOpenT * 0.14;
      for (const lp of latchPairs) {
        lp.leftPivot.rotation.z = latchOpenT * 0.72;
        lp.rightPivot.rotation.z = -latchOpenT * 0.72;
      }

      applyExplodeFactor(root, explodeFactor);

      const pitchMm = THREE.MathUtils.lerp(18.0, 26.5, pitchT).toFixed(1);
      return {
        stepIndex,
        statusLabel,
        telemetry: `8-노즐 갱 헤드 · 피치 ${pitchMm}mm · SMC진공: ${carrying ? 'ON(8ch)' : 'OFF'} · 오토티칭: ${autoTeachActive ? 'SCAN' : 'READY'}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
