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
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 2: 로딩부 (Multi-Nozzle Variable-Pitch P&P + Vision Alignment + Test Tray Loading + Latch Opener)
 * - Left: JEDEC Customer Tray (tight pitch)
 * - Center: Preciser / Telecentric Vision Camera + Coaxial Ring LED + Scan Crosshair
 * - Right: Bright Metallic 512P Test Tray Carrier + Floating PEEK Inserts + Animated Latch Openers
 * - Above: Advantest Complex Arm dual-head vs SEMES Linear Servo Gantry with 4 Variable-Pitch Nozzles
 */
export function createLoadingScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('LPDDR5X', 'FBGA-315');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.16 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.4, 0));

  // Rigid machine deck plate
  const deck = makeRoundedBox(4.75, 0.14, 1.9, 0.025, 3, mats.chassisDark);
  deck.position.set(0, 0.07, 0);
  root.add(deck);

  // === STATION 1 (LEFT, X = -1.62): JEDEC Customer Tray (Tight Pitch) ===
  const jedecX = -1.62;
  const jedecStage = new THREE.Group();
  const jedecPedestal = makeRoundedBox(1.26, 0.18, 1.38, 0.016, 2, mats.chassisMid);
  jedecPedestal.position.set(jedecX, 0.23, 0);
  jedecStage.add(jedecPedestal);

  // Build JEDEC tray rotated so its 4 tight pockets run along Z (matching our 4 nozzles!)
  const jedecTray = buildJedecTray({
    width: 0.92,
    depth: 1.2,
    thickness: 0.055,
    cols: 2,
    rows: 4,
    populated: true,
    mats,
    chipTopMat,
    showChipBalls: false,
  });
  jedecTray.position.set(jedecX, 0.32, 0);
  jedecStage.add(jedecTray);
  root.add(wrapExplodable(jedecStage, -0.42, 0, 0.22));

  // The tight JEDEC Z-spacing vs wider Test Tray Z-spacing!
  const tightPitchZ = 0.265;
  const widePitchZ = 0.37;
  const nozzleCount = 4;

  // === STATION 2 (CENTER, X = 0): Vision Alignment / Auto-Teach Station ===
  const visionGroup = new THREE.Group();
  const visionHousing = makeRoundedBox(0.86, 0.34, 1.32, 0.02, 2, mats.chassisDark);
  visionHousing.position.set(0, 0.31, 0);
  visionGroup.add(visionHousing);

  // Upward-looking Telecentric Camera Lens barrel in center
  const camBarrel = makeCyl(0.18, 0.22, 0.26, 24, mats.stainless);
  camBarrel.position.set(0, 0.54, 0);
  const camLens = makeCyl(0.14, 0.14, 0.04, 24, mats.glassClear);
  camLens.position.set(0, 0.68, 0);
  visionGroup.add(camBarrel, camLens);

  // Coaxial Ring LED
  const ringLedMat = mats.ledCyan.clone();
  const ringLed = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 12, 36), ringLedMat);
  ringLed.rotation.x = Math.PI / 2;
  ringLed.position.set(0, 0.68, 0);
  visionGroup.add(ringLed);

  // Optical glass scan window
  const scanWindow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.02, 1.18), mats.glassClear);
  scanWindow.position.set(0, 0.72, 0);
  visionGroup.add(scanWindow);

  // Animated cyan Laser Crosshair + FOV Scan Beam
  const scanMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const scanCrossX = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.018), scanMat);
  scanCrossX.rotation.x = -Math.PI / 2;
  scanCrossX.position.set(0, 0.745, 0);
  const scanCrossZ = new THREE.Mesh(new THREE.PlaneGeometry(0.018, 1.06), scanMat);
  scanCrossZ.rotation.x = -Math.PI / 2;
  scanCrossZ.position.set(0, 0.745, 0);

  const scanConeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanCone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.58, 24, 1, true), scanConeMat);
  scanCone.position.set(0, 1.02, 0);

  visionGroup.add(scanCrossX, scanCrossZ, scanCone);
  root.add(wrapExplodable(visionGroup, 0, -0.15, 0.35));

  // === STATION 3 (RIGHT, X = +1.62): Metallic 512P Test Tray + PEEK Inserts + Animated Latch Opener ===
  const testTrayX = 1.62;

  // Lower Latch Opener Actuator Plate (rises from below to open latches!)
  const openerGroup = new THREE.Group();
  const openerBase = makeRoundedBox(1.16, 0.09, 1.56, 0.014, 2, mats.chassisDark);
  openerBase.position.set(testTrayX, 0.22, 0);
  openerGroup.add(openerBase);

  const openerPinPlate = new THREE.Group();
  const pinBar = makeRoundedBox(0.95, 0.05, 1.46, 0.01, 2, mats.brass);
  pinBar.position.set(testTrayX, 0.3, 0);
  openerPinPlate.add(pinBar);

  for (let i = 0; i < nozzleCount; i++) {
    const pz = (i - 1.5) * widePitchZ;
    for (const side of [-0.21, 0.21]) {
      const pin = makeCyl(0.018, 0.018, 0.24, 12, mats.chrome);
      pin.position.set(testTrayX + side, 0.42, pz);
      openerPinPlate.add(pin);
    }
  }
  openerGroup.add(openerPinPlate);
  root.add(wrapExplodable(openerGroup, 0.38, -0.32, 0.18));

  // Metallic 512P Test Tray Carrier Frame sitting above opener
  const testTrayGroup = new THREE.Group();
  const trayY = 0.56;

  // Bright anodized aluminum perimeter frame
  const fL = makeRoundedBox(0.1, 0.085, 1.66, 0.012, 2, mats.brightAlum);
  fL.position.set(testTrayX - 0.52, trayY, 0);
  const fR = fL.clone();
  fR.position.x = testTrayX + 0.52;
  const fF = makeRoundedBox(1.14, 0.085, 0.1, 0.012, 2, mats.brightAlum);
  fF.position.set(testTrayX, trayY, 0.78);
  const fB = fF.clone();
  fB.position.z = -0.78;
  const brandStripe = makeBox(1.06, 0.025, 0.032, mats.brandAccent);
  brandStripe.position.set(testTrayX, trayY + 0.044, 0.79);
  testTrayGroup.add(fL, fR, fF, fB, brandStripe);

  // 4 Floating PEEK Inserts + Animated Dual Latches + Seated Target Chips
  const latchPairs = [];
  const seatedChips = [];

  for (let i = 0; i < nozzleCount; i++) {
    const pz = (i - 1.5) * widePitchZ;
    const insertBlock = makeRoundedBox(0.84, 0.07, 0.3, 0.01, 2, mats.peekInsert);
    insertBlock.position.set(testTrayX, trayY, pz);
    testTrayGroup.add(insertBlock);

    // Pocket recess frame
    const pocketRim = makeRoundedBox(0.42, 0.03, 0.24, 0.006, 2, mats.peekHighlight);
    pocketRim.position.set(testTrayX, trayY + 0.04, pz);
    testTrayGroup.add(pocketRim);

    // Left & right pivoting stainless retention latches
    const leftPivot = new THREE.Group();
    leftPivot.position.set(testTrayX - 0.24, trayY + 0.055, pz);
    const lArm = makeRoundedBox(0.11, 0.026, 0.14, 0.005, 2, mats.chrome);
    lArm.position.set(0.045, 0.022, 0);
    leftPivot.add(lArm);
    testTrayGroup.add(leftPivot);

    const rightPivot = new THREE.Group();
    rightPivot.position.set(testTrayX + 0.24, trayY + 0.055, pz);
    const rArm = makeRoundedBox(0.11, 0.026, 0.14, 0.005, 2, mats.chrome);
    rArm.position.set(-0.045, 0.022, 0);
    rightPivot.add(rArm);
    testTrayGroup.add(rightPivot);

    latchPairs.push({ leftPivot, rightPivot });

    // Chip that appears seated once placed
    const seated = buildDetailedBGAChip({
      width: 0.28,
      depth: 0.21,
      height: 0.045,
      mats,
      showBalls: true,
      ballCols: 4,
      ballRows: 3,
      chipTopMat,
    });
    seated.position.set(testTrayX, trayY + 0.04, pz);
    seated.visible = false;
    testTrayGroup.add(seated);
    seatedChips.push(seated);
  }
  root.add(wrapExplodable(testTrayGroup, 0.38, 0.14, 0.18));

  // === 4. Overhead Gantry / Complex Arm Bridge + Multi-Nozzle Variable-Pitch Head ===
  const gantryGroup = new THREE.Group();

  // Rear support columns + horizontal beam
  for (const gx of [-2.18, 2.18]) {
    const col = makeRoundedBox(0.14, 2.35, 0.18, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.25, -0.78);
    gantryGroup.add(col);
  }

  const mainBeam = makeRoundedBox(4.56, 0.22, 0.26, 0.02, 2, isM62 ? mats.chassisLight : mats.brushedAlum);
  mainBeam.position.set(0, 2.36, -0.74);
  const beamStripe = makeBox(4.46, 0.045, 0.27, mats.brandAccent);
  beamStripe.position.set(0, 2.42, -0.74);
  const mainRail = buildLinearRail({ length: 4.3, width: 0.08, height: 0.05, mats });
  mainRail.position.set(0, 2.24, -0.64);
  mainRail.rotation.x = Math.PI / 2;
  gantryGroup.add(mainBeam, beamStripe, mainRail);

  // Moving X-carriage + articulated Complex Arm (M6242P) or Linear Y-Bridge (STH-5800)
  const pickerCarriage = new THREE.Group();
  const carriageBlock = makeRoundedBox(0.54, 0.34, 0.34, 0.02, 2, mats.chassisDark);
  carriageBlock.position.set(0, 2.32, -0.58);
  pickerCarriage.add(carriageBlock);

  if (isM62) {
    // Advantest Dual Complex Arm linkage styling (crimson-accented cantilevered arm)
    const armBeam = makeRoundedBox(0.28, 0.14, 0.85, 0.02, 2, mats.brandAccent);
    armBeam.position.set(0, 2.28, -0.18);
    const pivotDrum = makeCyl(0.12, 0.12, 0.22, 20, mats.stainless);
    pivotDrum.position.set(0, 2.26, -0.45);
    pickerCarriage.add(armBeam, pivotDrum);
  } else {
    // SEMES High-Speed Linear Servo Gantry twin arm + linear coil track
    const armL = makeRoundedBox(0.1, 0.14, 0.94, 0.015, 2, mats.brightAlum);
    armL.position.set(-0.15, 2.3, -0.16);
    const armR = armL.clone();
    armR.position.x = 0.15;
    const servoTrim = makeBox(0.36, 0.04, 0.86, mats.brandAccent);
    servoTrim.position.set(0, 2.38, -0.16);
    pickerCarriage.add(armL, armR, servoTrim);
  }

  // Z-Axis Variable-Pitch Head Assembly
  const zHead = new THREE.Group();
  const headSpine = makeRoundedBox(0.32, 0.16, 1.48, 0.018, 2, mats.brushedAlum);
  headSpine.position.set(0, 1.98, 0);
  // Lead-screw rod running along Z inside the head for variable pitch expansion
  const pitchLeadScrew = makeCyl(0.022, 0.022, 1.42, 14, mats.chrome);
  pitchLeadScrew.rotation.x = Math.PI / 2;
  pitchLeadScrew.position.set(0, 1.88, 0);
  zHead.add(headSpine, pitchLeadScrew);

  // Scissor links connecting adjacent nozzles visually (animate width with pitch!)
  const scissorLinks = [];
  for (let i = 0; i < nozzleCount - 1; i++) {
    const linkA = makeBox(0.016, 0.024, 0.34, mats.brass);
    const linkB = makeBox(0.016, 0.024, 0.34, mats.brass);
    zHead.add(linkA, linkB);
    scissorLinks.push({ linkA, linkB });
  }

  // 4 Variable-Pitch Vacuum Nozzles + Vacuum Hoses + Carried BGA Chips (with visible gold solder balls!)
  const nozzles = [];
  const vacuumLedMat = mats.ledCyan.clone();

  for (let i = 0; i < nozzleCount; i++) {
    const nGroup = new THREE.Group();

    // Linear slider block on Z-head
    const slider = makeRoundedBox(0.18, 0.14, 0.12, 0.012, 2, mats.chassisDark);
    slider.position.y = 1.86;
    nGroup.add(slider);

    // Stainless nozzle barrel + spring
    const barrel = makeCyl(0.032, 0.028, 0.42, 16, mats.stainless);
    barrel.position.y = 1.58;
    nGroup.add(barrel);

    // Vacuum ON/OFF glowing status ring
    const vacRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 10, 20), vacuumLedMat);
    vacRing.rotation.x = Math.PI / 2;
    vacRing.position.y = 1.72;
    nGroup.add(vacRing);

    // Blue rubber suction cup tip
    const cup = makeCyl(0.022, 0.048, 0.075, 16, mats.vacuumTip);
    cup.position.y = 1.35;
    nGroup.add(cup);

    // Blue pneumatic vacuum hose arcing neatly from top of nozzle back to manifold
    const hose = makeTube(
      [
        [0, 1.93, 0],
        [-0.08, 2.18, 0],
        [-0.22, 2.25, -0.04],
        [-0.18, 2.08, -0.1],
      ],
      0.015,
      mats.pneumaticBlue,
      16,
      8
    );
    nGroup.add(hose);

    // Carried BGA memory package with VISIBLE GOLD SOLDER BALLS underneath!
    const carriedChip = buildDetailedBGAChip({
      width: 0.28,
      depth: 0.21,
      height: 0.045,
      mats,
      showBalls: true,
      ballCols: 5,
      ballRows: 4,
      chipTopMat,
    });
    carriedChip.position.set(0, 1.268, 0);
    carriedChip.visible = false;
    nGroup.add(carriedChip);

    zHead.add(nGroup);
    nozzles.push({ group: nGroup, chip: carriedChip });
  }

  pickerCarriage.add(zHead);
  gantryGroup.add(pickerCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.58, -0.18));

  const callouts = [
    { label: 'JEDEC 고객 트레이 (좁은 피치)', pos: new THREE.Vector3(jedecX, 0.52, 0.55) },
    { label: isM62 ? '복합 암 · 가변 피치 노즐' : '리니어 갠트리 · 가변 피치 노즐', pos: new THREE.Vector3(-0.35, 2.38, 0.15) },
    { label: '비전 카메라 · 동축 링 LED', pos: new THREE.Vector3(0, 0.96, 0.42) },
    { label: '512P 테스트 트레이 (넓은 피치)', pos: new THREE.Vector3(testTrayX, 0.78, 0.72) },
    { label: '래치 오프너 액추에이터', pos: new THREE.Vector3(testTrayX, 0.28, 0.76) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [0.35, 2.65, 5.15],
      target: [0.0, 1.18, 0.0],
    },
    update(dt, { playing, speed, explodeFactor }) {
      if (playing) {
        localPhase = (localPhase + dt * 0.13 * Math.min(speed, 4)) % 1;
      }

      // 5-phase Pick & Place + Variable-Pitch Expansion + Vision Scan + Latch Open + Place:
      // 0.00 - 0.18: Descend over JEDEC Tray (tight pitch), turn on vacuum, pick 4 BGA chips
      // 0.18 - 0.44: Lift & move to Center Vision Station while expanding nozzle pitch (tight -> wide) + Vision Scan!
      // 0.44 - 0.60: Move to Test Tray while Latch Opener lifts and opens latches
      // 0.60 - 0.78: Descend softly into Test Tray inserts, release chips, close latches
      // 0.78 - 1.00: Lift & return to JEDEC Tray while contracting pitch (wide -> tight)

      let headX = jedecX;
      let headDrop = 0; // 0 = high transit, 1 = descended
      let pitchT = 0; // 0 = tight JEDEC pitch, 1 = wide Test Tray pitch
      let carrying = false;
      let visionActive = false;
      let latchOpenT = 0;
      let chipsSeated = false;
      let stepIndex = 0;
      let statusLabel = '1. JEDEC 트레이 다중 진공 흡착';

      if (localPhase < 0.18) {
        headX = jedecX;
        const down = smoothstep(0.0, 0.07, localPhase);
        const up = smoothstep(0.11, 0.18, localPhase);
        headDrop = down * (1 - up);
        carrying = localPhase >= 0.09;
        pitchT = 0;
        stepIndex = 0;
        statusLabel = '1. JEDEC 트레이 다중 진공 흡착 (좁은 피치)';
      } else if (localPhase < 0.44) {
        const moveToVis = smoothstep(0.18, 0.3, localPhase);
        headX = THREE.MathUtils.lerp(jedecX, 0, moveToVis);
        headDrop = 0.08 * smoothstep(0.28, 0.34, localPhase) * (1 - smoothstep(0.4, 0.44, localPhase));
        pitchT = smoothstep(0.2, 0.4, localPhase); // Pitch expands cleanly in mid-air!
        carrying = true;
        visionActive = localPhase >= 0.27 && localPhase <= 0.42;
        stepIndex = 1;
        statusLabel = '2. 가변 피치 확장 & 비전 카메라 솔더볼 정렬';
      } else if (localPhase < 0.6) {
        const moveToTray = smoothstep(0.44, 0.58, localPhase);
        headX = THREE.MathUtils.lerp(0, testTrayX, moveToTray);
        pitchT = 1;
        carrying = true;
        latchOpenT = smoothstep(0.48, 0.58, localPhase);
        stepIndex = 2;
        statusLabel = '3. 래치 오프너 상승 · 테스트 트레이 인서트 개방';
      } else if (localPhase < 0.78) {
        headX = testTrayX;
        pitchT = 1;
        const down = smoothstep(0.6, 0.67, localPhase);
        const up = smoothstep(0.71, 0.78, localPhase);
        headDrop = down * (1 - up);
        carrying = localPhase < 0.69;
        chipsSeated = localPhase >= 0.69;
        latchOpenT = 1 - smoothstep(0.71, 0.78, localPhase);
        stepIndex = 3;
        statusLabel = '4. 인서트 소프트랜딩 안착 & 래치 잠금';
      } else {
        const ret = smoothstep(0.78, 0.96, localPhase);
        headX = THREE.MathUtils.lerp(testTrayX, jedecX, ret);
        pitchT = 1 - smoothstep(0.8, 0.95, localPhase);
        chipsSeated = localPhase < 0.94;
        stepIndex = 3;
        statusLabel = '5. 피치 복귀 & 다음 사이클 준비';
      }

      pickerCarriage.position.x = headX;
      // Compute Z-head vertical stroke (aligns carried chip right down to JEDEC y=0.36 or Test Tray y=0.60)
      const targetDrop = headX < 0 ? 0.88 : 0.64;
      zHead.position.y = -headDrop * targetDrop;

      // Update variable pitch spacing across all 4 nozzles + scissor linkage
      const curPitch = THREE.MathUtils.lerp(tightPitchZ, widePitchZ, pitchT);
      for (let i = 0; i < nozzleCount; i++) {
        const nz = (i - 1.5) * curPitch;
        nozzles[i].group.position.z = nz;
        nozzles[i].chip.visible = carrying;
      }

      for (let i = 0; i < scissorLinks.length; i++) {
        const zA = (i - 1.5) * curPitch;
        const zB = (i + 1 - 1.5) * curPitch;
        const midZ = (zA + zB) * 0.5;
        const angle = THREE.MathUtils.lerp(0.68, 0.28, pitchT);
        scissorLinks[i].linkA.position.set(0.11, 1.9, midZ);
        scissorLinks[i].linkA.rotation.x = angle;
        scissorLinks[i].linkB.position.set(0.11, 1.9, midZ);
        scissorLinks[i].linkB.rotation.x = -angle;
      }

      // Vacuum LED ring glow
      vacuumLedMat.emissiveIntensity = carrying ? 1.85 : 0.18;
      vacuumLedMat.color.setHex(carrying ? 0x38bdf8 : 0x334155);

      // JEDEC tray front row chips toggle as picked
      const jedecChips = jedecTray.userData.chips;
      for (let i = 0; i < jedecChips.length; i++) {
        // Right column of JEDEC tray gets picked during carrying/seated phases
        if (i % 2 === 1) {
          jedecChips[i].visible = !carrying && !chipsSeated;
        }
      }

      // Seated chips inside Test Tray
      for (const sc of seatedChips) sc.visible = chipsSeated;

      // Vision Coaxial Ring LED & animated scan crosshair
      ringLedMat.emissiveIntensity = visionActive ? 2.4 : 0.45;
      scanMat.opacity = visionActive ? 0.92 : 0.14;
      scanConeMat.opacity = visionActive ? 0.24 : 0.04;
      if (visionActive) {
        const sweep = Math.sin(localPhase * Math.PI * 36) * 0.32;
        scanCrossX.position.z = sweep;
        scanCrossZ.position.x = Math.cos(localPhase * Math.PI * 28) * 0.16;
      } else {
        scanCrossX.position.z = 0;
        scanCrossZ.position.x = 0;
      }

      // Latch Opener pins rise & swing latches open!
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
        telemetry: `피치: ${pitchMm} mm · 진공: ${carrying ? 'ON' : 'OFF'} · 래치: ${latchOpenT > 0.2 ? 'OPEN' : 'LOCK'}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
