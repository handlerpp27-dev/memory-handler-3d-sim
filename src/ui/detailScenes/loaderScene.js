import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  buildJedecTray,
  buildLinearRail,
  buildOpticalScannerBridge,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 1: 스토커부 (OEM Timing-Belt Stocker + 4-Point Side Holding Pawls + Tray Transfer -> Dedicated Working Set Stage!)
 * Patent-accurate architecture (US7642795B2, US6522125B1, US8056700B2, KR101452095B1, KR101327454B1):
 *  - BOTH M6242P & STH-5800 use Timing Belt + Upper/Lower Toothed Pulleys + Twin Vertical LM Guides + Bottom Lift Plate
 *    + Animated 4-Point Side Tray-Retaining Claws/Pawls + Optical Stack-Height Sensor (NO unverified Ball-Screw!).
 *  - Explicitly demonstrates Stocker != P&P Pick Position:
 *      * LEFT (X = -1.24): Front Tray Stocker Magazine (20-tray JEDEC stack)
 *      * RIGHT (X = +1.18): Dedicated Working Set Stage (Window Stage 306 on M6242P / Load Plate 70 on STH-5800) with C-Tray Adjust clamps!
 *      * M6242P: Under-Deck Tray Transfer Fork (205) with Anti-Jump Overhead Cover Plate shuttling Stocker -> Window Stage 306!
 *      * STH-5800: Rail-Guided Overhead Tray Transfer Gripper (110/120) shuttling Stocker -> Load Plate 70 -> Empty Exit!
 *  - Preserves ALL 4-Tier Mechatronics 3D Upgrade Morphing (tray_optical_laser & traceability_rfid_2d).
 */
export function createLoaderScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('DDR5-6400', 'BGA-96');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.16 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.45, 0));

  const stockerX = -1.24;
  const stageX = 1.18;
  const pickLevelY = 1.94;

  // === 1. Main Structural Chassis (Left Stocker Bay + Right Working Deck Frame) ===
  const frameGroup = new THREE.Group();
  const basePlate = makeRoundedBox(4.35, 0.14, 2.02, 0.02, 3, mats.chassisDark);
  basePlate.position.set(0, 0.07, 0);
  frameGroup.add(basePlate);

  // Stocker structural columns (Left Bay)
  for (const [cx, cz] of [
    [-2.08, -0.86],
    [-0.4, -0.86],
    [-2.08, 0.84],
    [-0.4, 0.84],
  ]) {
    const col = makeRoundedBox(0.1, 2.38, 0.1, 0.014, 2, mats.brushedAlum);
    col.position.set(cx, 1.3, cz);
    frameGroup.add(col);
  }
  const stockerFascia = makeRoundedBox(1.82, 0.13, 0.12, 0.016, 2, mats.brandAccent);
  stockerFascia.position.set(stockerX, 2.52, 0.84);
  const rearWall = makeRoundedBox(1.76, 2.32, 0.06, 0.014, 2, mats.chassisLight);
  rearWall.position.set(stockerX, 1.28, -0.9);
  frameGroup.add(stockerFascia, rearWall);

  // Right-side Working Deck Chassis (Supporting Dedicated Window Stage 306 / Load Plate 70!)
  for (const [cx, cz] of [
    [0.36, -0.84],
    [2.02, -0.84],
    [0.36, 0.84],
    [2.02, 0.84],
  ]) {
    const col = makeRoundedBox(0.1, 1.82, 0.1, 0.014, 2, mats.chassisDark);
    col.position.set(cx, 1.02, cz);
    frameGroup.add(col);
  }
  // Upper working deck plate with open window cutout around Working Set Stage
  const deckFront = makeRoundedBox(1.88, 0.08, 0.44, 0.012, 2, mats.chassisMid);
  deckFront.position.set(stageX, pickLevelY - 0.06, 0.68);
  const deckBack = deckFront.clone();
  deckBack.position.z = -0.68;
  const deckStripe = makeBox(1.88, 0.04, 0.04, mats.brandAccent);
  deckStripe.position.set(stageX, pickLevelY - 0.04, 0.9);
  frameGroup.add(deckFront, deckBack, deckStripe);

  // Translucent front safety bezel on Stocker Bay
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.72, 0.03), mats.glassClear);
  frontGlass.position.set(stockerX, 1.04, 0.88);
  root.add(wrapExplodable(frontGlass, -0.15, 0, 0.65));

  root.add(wrapExplodable(frameGroup, 0, 0, -0.22));

  // === 2. OEM Timing-Belt Elevator Drive + Twin Vertical LM Guides (BOTH M6242P & STH-5800!) ===
  const driveGroup = new THREE.Group();
  const mast = makeRoundedBox(0.2, 2.18, 0.1, 0.014, 2, mats.brushedAlum);
  mast.position.set(stockerX, 1.24, -0.74);
  driveGroup.add(mast);

  // Twin vertical chrome LM guide rails flanking the belt mast
  for (const lx of [-0.28, 0.28]) {
    const lmRail = makeRoundedBox(0.045, 2.16, 0.045, 0.008, 2, mats.chrome);
    lmRail.position.set(stockerX + lx, 1.24, -0.7);
    driveGroup.add(lmRail);
  }

  // Upper & lower toothed timing-belt pulleys + drive motor
  const pulleys = [];
  for (const py of [0.32, 2.2]) {
    const pulley = makeCyl(0.085, 0.085, 0.09, 20, mats.brandAccent);
    pulley.rotation.x = Math.PI / 2;
    pulley.position.set(stockerX, py, -0.64);
    driveGroup.add(pulley);
    pulleys.push(pulley);
  }
  const beltMotor = makeRoundedBox(0.24, 0.22, 0.24, 0.02, 2, mats.chassisDark);
  beltMotor.position.set(stockerX + 0.24, 0.32, -0.76);
  // Twin vertical toothed timing belt strands
  const beltL = makeBox(0.052, 1.88, 0.018, mats.rubberBlack);
  beltL.position.set(stockerX - 0.068, 1.26, -0.64);
  const beltR = beltL.clone();
  beltR.position.x = stockerX + 0.068;
  driveGroup.add(beltMotor, beltL, beltR);
  root.add(wrapExplodable(driveGroup, -0.25, 0, -0.45));

  // === 3. Bottom Lift Plate (204) + 20-Tray Ribbed Black JEDEC Stack ===
  const bayLift = new THREE.Group();
  const liftPlate = makeRoundedBox(1.42, 0.065, 0.94, 0.012, 2, mats.stainless);
  liftPlate.position.set(stockerX, 0, 0.02);
  const liftBracket = makeRoundedBox(0.68, 0.12, 0.68, 0.014, 2, mats.brandAccent);
  liftBracket.position.set(stockerX, -0.02, -0.44);
  bayLift.add(liftPlate, liftBracket);

  const trayPitchY = 0.072;
  const stackCount = 18;
  const lowerTrayGeo = new THREE.BoxGeometry(1.32, 0.052, 0.78);
  const lowerRibGeo = new THREE.BoxGeometry(1.35, 0.014, 0.8);
  const lowerCount = stackCount - 2;
  const stackInst = new THREE.InstancedMesh(lowerTrayGeo, mats.jedecTray, lowerCount);
  const ribInst = new THREE.InstancedMesh(lowerRibGeo, mats.chassisDark, lowerCount);
  const stackDummy = new THREE.Object3D();
  for (let i = 0; i < lowerCount; i++) {
    stackDummy.position.set(stockerX, 0.062 + i * trayPitchY, 0.02);
    stackDummy.updateMatrix();
    stackInst.setMatrixAt(i, stackDummy.matrix);
    stackDummy.position.set(stockerX, 0.042 + i * trayPitchY, 0.02);
    stackDummy.updateMatrix();
    ribInst.setMatrixAt(i, stackDummy.matrix);
  }
  stackInst.instanceMatrix.needsUpdate = true;
  ribInst.instanceMatrix.needsUpdate = true;
  bayLift.add(stackInst, ribInst);

  for (let i = lowerCount; i < stackCount; i++) {
    const tray = buildJedecTray({
      width: 1.32,
      depth: 0.78,
      thickness: 0.056,
      cols: 4,
      rows: 2,
      populated: true,
      mats,
      chipTopMat,
    });
    tray.position.set(stockerX, 0.036 + i * trayPitchY, 0.02);
    bayLift.add(tray);
  }
  bayLift.position.y = 0.42;
  root.add(wrapExplodable(bayLift, -0.38, -0.08, 0.18));

  // === 4. Animated 4-Point Side Tray-Retaining Claws / Pawls (US6070731A / KR101327454B1) ===
  const pawlGroup = new THREE.Group();
  const pawls = [];
  const pawlY = 1.66;
  for (const [sideX, sideZ] of [
    [-0.72, -0.26],
    [-0.72, 0.3],
    [0.72, -0.26],
    [0.72, 0.3],
  ]) {
    const dir = Math.sign(sideX);
    const pPivot = new THREE.Group();
    pPivot.position.set(stockerX + sideX, pawlY, sideZ);
    const housing = makeRoundedBox(0.11, 0.11, 0.14, 0.012, 2, mats.chassisDark);
    const hook = makeRoundedBox(0.15, 0.032, 0.09, 0.006, 2, mats.brass);
    hook.position.set(-dir * 0.085, -0.02, 0);
    const cyl = makeCyl(0.02, 0.02, 0.12, 10, mats.pneumaticBlue);
    cyl.rotation.z = Math.PI / 2;
    cyl.position.set(dir * 0.08, 0, 0);
    pPivot.add(housing, hook, cyl);
    pPivot.userData = { baseX: stockerX + sideX, dir };
    pawlGroup.add(pPivot);
    pawls.push(pPivot);
  }
  root.add(wrapExplodable(pawlGroup, -0.32, 0.18, 0.25));

  // === 5. Optical Stack-Height / Tilt Laser Sensor at Stocker Top ===
  const sensorGroup = new THREE.Group();
  const emitter = makeRoundedBox(0.11, 0.12, 0.11, 0.014, 2, mats.chassisDark);
  emitter.position.set(stockerX - 0.78, 1.84, 0.02);
  const receiver = emitter.clone();
  receiver.position.x = stockerX + 0.78;
  const emitterLed = makeCyl(0.022, 0.022, 0.03, 12, mats.ledRed);
  emitterLed.rotation.z = Math.PI / 2;
  emitterLed.position.set(stockerX - 0.72, 1.84, 0.02);

  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff2a3c, transparent: true, opacity: 0.86 });
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.44, 10), laserMat);
  laserBeam.rotation.z = Math.PI / 2;
  laserBeam.position.set(stockerX, 1.84, 0.02);

  const sensorBeaconMat = mats.ledGreen.clone();
  const sensorBeacon = makeCyl(0.028, 0.028, 0.05, 14, sensorBeaconMat);
  sensorBeacon.position.set(stockerX + 0.78, 1.93, 0.02);
  sensorGroup.add(emitter, receiver, emitterLed, laserBeam, sensorBeacon);
  root.add(wrapExplodable(sensorGroup, -0.25, 0.45, 0.22));

  // === 6. Dedicated Working Set Plate Stage (RIGHT, X = +1.18: Window Stage 306 / Load Plate 70 + C-Tray Adjust!) ===
  const stageGroup = new THREE.Group();

  // Local Short-Stroke Set-Plate Lift Table inside the Working Window
  const windowLift = new THREE.Group();
  const setPlateBed = makeRoundedBox(1.44, 0.06, 0.9, 0.012, 2, mats.brightAlum);
  setPlateBed.position.set(stageX, pickLevelY - 0.055, 0.02);
  const liftStem = makeCyl(0.055, 0.055, 0.62, 16, mats.chrome);
  liftStem.position.set(stageX, pickLevelY - 0.39, 0.02);
  const liftBase = makeRoundedBox(0.46, 0.14, 0.46, 0.016, 2, mats.chassisDark);
  liftBase.position.set(stageX, pickLevelY - 0.72, 0.02);
  windowLift.add(setPlateBed, liftStem, liftBase);
  stageGroup.add(windowLift);

  // 4-Corner Pneumatic C-Tray Adjust Clamps locking tray flush at the P&P Pick Window!
  const clampJaws = [];
  for (const cd of [
    { x: -0.71, z: -0.43, dx: -1, dz: -1 },
    { x: 0.71, z: -0.43, dx: 1, dz: -1 },
    { x: -0.71, z: 0.43, dx: -1, dz: 1 },
    { x: 0.71, z: 0.43, dx: 1, dz: 1 },
  ]) {
    const jaw = new THREE.Group();
    const block = makeRoundedBox(0.13, 0.095, 0.13, 0.012, 2, mats.pneumaticBlue);
    const pad = makeBox(0.042, 0.085, 0.14, mats.chrome);
    pad.position.set(-cd.dx * 0.055, 0, 0);
    const piston = makeCyl(0.02, 0.02, 0.13, 12, mats.stainless);
    piston.rotation.z = Math.PI / 2;
    piston.position.set(cd.dx * 0.1, 0, 0);
    jaw.add(block, pad, piston);
    jaw.userData = { baseX: stageX + cd.x, baseZ: 0.02 + cd.z, dx: cd.dx, dz: cd.dz };
    jaw.position.set(stageX + cd.x, pickLevelY + 0.04, 0.02 + cd.z);
    stageGroup.add(jaw);
    clampJaws.push(jaw);
  }

  // Subtle translucent P&P Pick Zone Overhead Indicator Frame above Working Set Plate
  const ppZoneWire = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.42, 0.18, 0.88)),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.5 })
  );
  ppZoneWire.position.set(stageX, pickLevelY + 0.24, 0.02);
  stageGroup.add(ppZoneWire);

  // Empty C-Tray Exit Chute Guide Rails leading right/rearward out of the Set Plate (toward Empty/Unload path!)
  for (const ez of [-0.36, 0.4]) {
    const exitGuide = makeRoundedBox(0.68, 0.04, 0.045, 0.008, 2, mats.stainless);
    exitGuide.position.set(stageX + 1.05, pickLevelY - 0.04, ez);
    stageGroup.add(exitGuide);
  }
  root.add(wrapExplodable(stageGroup, 0.32, 0.18, 0.22));

  // === 7. Architectural Tray Transfer Mechanism (M6242P Under-Deck Fork 205 w/ Cover Plate vs STH-5800 Overhead Rail Gripper 110) ===
  const transferAssembly = new THREE.Group();
  const transferCarriage = new THREE.Group();

  if (isM62) {
    // Advantest M6242P (US7642795B2 & US6522125B1): Under-Deck Tray Transfer Arm (205) + Anti-Jump Overhead Cover Plate!
    const underRail = buildLinearRail({ length: 3.1, width: 0.08, height: 0.055, mats });
    underRail.position.set(-0.03, pickLevelY - 0.26, -0.52);
    transferAssembly.add(underRail);

    const forkBase = makeRoundedBox(0.46, 0.09, 0.94, 0.012, 2, mats.chassisDark);
    forkBase.position.set(0, pickLevelY - 0.19, -0.14);
    const forkTineL = makeRoundedBox(1.36, 0.032, 0.09, 0.006, 2, mats.stainless);
    forkTineL.position.set(0, pickLevelY - 0.135, -0.32);
    const forkTineR = forkTineL.clone();
    forkTineR.position.z = 0.36;
    // Signature US6522125B1 Anti-Jump Cover Plate preventing ICs from bouncing out during fast horizontal transfer!
    const coverArm = makeRoundedBox(0.1, 0.24, 0.1, 0.01, 2, mats.brandAccent);
    coverArm.position.set(0, pickLevelY - 0.02, -0.44);
    const antiJumpCover = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.022, 0.8), mats.glassClear);
    antiJumpCover.position.set(0, pickLevelY + 0.095, 0.02);
    const coverTrim = makeBox(1.36, 0.028, 0.045, mats.brandAccent);
    coverTrim.position.set(0, pickLevelY + 0.095, 0.42);
    transferCarriage.add(forkBase, forkTineL, forkTineR, coverArm, antiJumpCover, coverTrim);
  } else {
    // SEMES STH-5800 (KR101452095B1): Rail-Guided Overhead 1st/2nd Tray Transfer Gripper (110/120)
    for (const rz of [-0.54, 0.58]) {
      const topRail = buildLinearRail({ length: 3.35, width: 0.075, height: 0.055, mats });
      topRail.position.set(-0.02, pickLevelY + 0.34, rz);
      transferAssembly.add(topRail);
    }
    const bridge = makeRoundedBox(0.32, 0.08, 1.24, 0.014, 2, mats.brightAlum);
    bridge.position.y = pickLevelY + 0.43;
    const stripe = makeBox(0.34, 0.032, 1.18, mats.brandAccent);
    stripe.position.y = pickLevelY + 0.48;
    const gripL = makeRoundedBox(0.08, 0.28, 0.88, 0.01, 2, mats.brass);
    gripL.position.set(-0.68, pickLevelY + 0.24, 0.02);
    const gripR = gripL.clone();
    gripR.position.x = 0.68;
    const cross = makeRoundedBox(1.44, 0.055, 0.14, 0.01, 2, mats.brushedAlum);
    cross.position.set(0, pickLevelY + 0.4, 0.02);
    transferCarriage.add(bridge, stripe, gripL, gripR, cross);
  }

  transferAssembly.add(transferCarriage);
  root.add(wrapExplodable(transferAssembly, 0, isM62 ? -0.28 : 0.62, 0.08));

  // Active Single JEDEC C-Tray shuttling Stocker (-1.24) -> Working Set Plate (+1.18) -> Empty Exit!
  const activeTray = buildJedecTray({
    width: 1.32,
    depth: 0.78,
    thickness: 0.056,
    cols: 4,
    rows: 2,
    populated: true,
    mats,
    chipTopMat,
    showChipBalls: true,
  });
  activeTray.position.set(stockerX, pickLevelY - 0.1, 0.02);
  root.add(wrapExplodable(activeTray, 0, 0.34, 0.36));

  // === 8. 4-TIER OPTICAL SCANNER & RFID TRACEABILITY SUB-GROUPS (Preserved from #162!) ===
  const limitSwitchGroup = new THREE.Group();
  const swBlock = makeRoundedBox(0.24, 0.16, 0.22, 0.012, 2, mats.removedGrey);
  swBlock.position.set(stockerX - 0.78, 1.84, 0.02);
  const swArm = makeBox(0.18, 0.03, 0.04, mats.chrome);
  swArm.position.set(stockerX - 0.64, 1.84, 0.02);
  const swRed = makeCyl(0.038, 0.038, 0.05, 12, mats.removedWarn);
  swRed.position.set(stockerX - 0.78, 1.95, 0.02);
  limitSwitchGroup.add(swBlock, swArm, swRed);
  limitSwitchGroup.visible = false;
  root.add(limitSwitchGroup);

  const opticalArch = buildOpticalScannerBridge({ span: 1.72, height: 0.58, scanDepth: 0.78, mats });
  opticalArch.group.position.set(stageX, pickLevelY + 0.04, 0.02);
  root.add(wrapExplodable(opticalArch.group, 0.15, 0.58, 0.22));

  const rfidAvailGroup = new THREE.Group();
  for (const bx of [stockerX, stageX]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.02, 8, 32, Math.PI), mats.availGlow);
    arch.position.set(bx, pickLevelY + 0.02, 0.48);
    rfidAvailGroup.add(arch);
  }
  rfidAvailGroup.visible = false;
  root.add(rfidAvailGroup);

  const rfidFutureGroup = new THREE.Group();
  const twinRings = [];
  for (const bx of [stockerX, stageX]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.52, 32), mats.futureCyan);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(bx, pickLevelY + 0.22, 0.02);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.5, 0.45, 20, 1, true), mats.futureHoloViolet);
    beam.position.set(bx, pickLevelY + 0.44, 0.02);
    rfidFutureGroup.add(ring, beam);
    twinRings.push(ring);
  }
  rfidFutureGroup.visible = false;
  root.add(rfidFutureGroup);

  const callouts = [
    { label: '타이밍벨트 · 트윈 LM 리프트', pos: new THREE.Vector3(stockerX, 1.15, -0.78) },
    { label: '4점 측면 트레이 홀딩 클로 (단장 분리)', pos: new THREE.Vector3(stockerX - 0.72, pawlY + 0.12, 0.35) },
    { label: '20단 JEDEC 스택 · 광학 높이 센서', pos: new THREE.Vector3(stockerX, 1.32, 0.48) },
    {
      label: isM62 ? '언더덱 트레이 트랜스퍼 (205 · 비산방지 커버)' : '레일 가이드 트레이 트랜스퍼 (110/120)',
      pos: new THREE.Vector3(-0.02, isM62 ? pickLevelY + 0.16 : pickLevelY + 0.52, 0.08),
    },
    {
      label: isM62 ? '로더 윈도우 셋 스테이지 (306 · P&P 픽업)' : '전용 로드 플레이트 (70 · P&P 픽업)',
      pos: new THREE.Vector3(stageX, pickLevelY + 0.36, 0.02),
    },
    { label: 'C-Tray Adjust 클램프', pos: new THREE.Vector3(stageX + 0.72, pickLevelY + 0.08, 0.48) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [0.65, 2.72, 4.75],
      target: [-0.05, 1.38, 0.0],
    },
    update(dt, { playing, speed, explodeFactor, tiers = {} }) {
      const optTier = tiers.tray_optical_laser || 'baseline';
      const rfidTier = tiers.traceability_rfid_2d || 'baseline';

      sensorGroup.visible = optTier !== 'removed';
      limitSwitchGroup.visible = optTier === 'removed';
      opticalArch.update(optTier, localPhase * 2);

      rfidAvailGroup.visible = rfidTier === 'available';
      rfidFutureGroup.visible = rfidTier === 'future';
      if (rfidFutureGroup.visible) {
        for (const r of twinRings) r.rotation.z = localPhase * Math.PI * 6;
      }

      if (playing) {
        localPhase = (localPhase + dt * 0.13 * Math.min(speed, 4)) % 1;
      }

      // Authentic 4-Step Stocker -> Tray Transfer -> Dedicated Working Set Stage Sequence:
      // 0.00 - 0.24: Belt elevator lifts 1 pitch, optical sensor scans, 4-point side pawls isolate top C-tray
      // 0.24 - 0.52: Tray Transfer shuttles single isolated C-tray from Stocker (-1.24) -> Working Set Plate (+1.18)
      // 0.52 - 0.76: Window Lift raises flush, C-Tray Adjust clamps lock, P&P picks all BGA chips on Set Plate!
      // 0.76 - 1.00: C-Tray Adjust releases, emptied C-tray slides out to Empty/Unload path, Transfer returns to Stocker!

      const liftStroke = smoothstep(0.0, 0.22, localPhase) - smoothstep(0.84, 0.98, localPhase);
      bayLift.position.y = 0.42 + liftStroke * trayPitchY * 1.4;
      for (const p of pulleys) {
        if (playing) p.rotation.z -= dt * 3.4 * Math.min(speed, 4);
      }

      // 4-Point Side Holding Pawls swing inward to support/isolate single top C-tray
      const pawlEngage = smoothstep(0.1, 0.22, localPhase) * (1 - smoothstep(0.32, 0.42, localPhase));
      for (const pw of pawls) {
        pw.position.x = pw.userData.baseX - pw.userData.dir * pawlEngage * 0.08;
      }

      // Tray Transfer horizontal travel: Stocker (-1.24) -> Working Set Stage (+1.18) -> Return to Stocker (-1.24)
      const moveToStage = smoothstep(0.24, 0.5, localPhase);
      const returnToStocker = smoothstep(0.8, 0.98, localPhase);
      const transferX = THREE.MathUtils.lerp(stockerX, stageX, moveToStage * (1 - returnToStocker));
      transferCarriage.position.x = transferX;

      // Local Window Lift & C-Tray Adjust Clamps at Dedicated Working Set Stage (+1.18)
      const setLift = smoothstep(0.5, 0.58, localPhase) * (1 - smoothstep(0.75, 0.82, localPhase));
      windowLift.position.y = setLift * 0.055;

      const clampClose = smoothstep(0.54, 0.62, localPhase) * (1 - smoothstep(0.74, 0.8, localPhase));
      for (const jaw of clampJaws) {
        const gap = 0.11 * (1 - clampClose);
        jaw.position.x = jaw.userData.baseX + jaw.userData.dx * gap;
        jaw.position.z = jaw.userData.baseZ + jaw.userData.dz * gap;
      }

      // Active C-Tray rides cleanly from Stocker -> Set Stage (picked by P&P!) -> Empty Exit Chute!
      if (localPhase < 0.24) {
        activeTray.position.set(stockerX, 1.78 + liftStroke * 0.08, 0.02);
        for (const chip of activeTray.userData.chips) chip.visible = true;
      } else if (localPhase < 0.52) {
        const t = smoothstep(0.24, 0.5, localPhase);
        activeTray.position.set(THREE.MathUtils.lerp(stockerX, stageX, t), pickLevelY - 0.08, 0.02);
        for (const chip of activeTray.userData.chips) chip.visible = true;
      } else if (localPhase < 0.78) {
        activeTray.position.set(stageX, pickLevelY - 0.08 + setLift * 0.085, 0.02);
        // Chips progressively picked on the Working Set Plate (NOT atop the Stocker!)
        const pickT = smoothstep(0.6, 0.74, localPhase);
        const total = activeTray.userData.chips.length;
        for (let i = 0; i < total; i++) {
          activeTray.userData.chips[i].visible = pickT < (i + 0.5) / total;
        }
      } else {
        const outT = smoothstep(0.78, 0.96, localPhase);
        activeTray.position.set(THREE.MathUtils.lerp(stageX, stageX + 0.95, outT), pickLevelY - 0.04, 0.02);
        for (const chip of activeTray.userData.chips) chip.visible = false;
      }

      // Optical sensor reaction
      const trayInBeam = localPhase > 0.08 && localPhase < 0.3;
      laserMat.opacity = trayInBeam ? 0.32 : 0.85 + Math.sin(localPhase * Math.PI * 16) * 0.12;
      sensorBeaconMat.color.setHex(trayInBeam ? 0x22c55e : 0xf59e0b);
      sensorBeaconMat.emissive.setHex(trayInBeam ? 0x22c55e : 0xf59e0b);

      let stepIndex = 0;
      let statusLabel = '';
      if (localPhase < 0.24) {
        stepIndex = 0;
        statusLabel = '1. 타이밍벨트 승강 · 4점 측면 홀딩 클로 단장 분리';
      } else if (localPhase < 0.52) {
        stepIndex = 1;
        statusLabel = isM62
          ? '2. 언더덱 트랜스퍼(205) · 스토커→윈도우 스테이지(306) 이송'
          : '2. 제1 트랜스퍼(110) · 스토커→전용 로드 플레이트(70) 이송';
      } else if (localPhase < 0.78) {
        stepIndex = 2;
        statusLabel = '3. C-Tray Adjust 클램프 고정 · 전용 작업 스테이지 P&P 픽업';
      } else {
        stepIndex = 3;
        statusLabel = '4. 빈 고객 트레이 공트레이/언로드 측 배출 & 트랜스퍼 복귀';
      }

      applyExplodeFactor(root, explodeFactor);

      return {
        stepIndex,
        statusLabel,
        telemetry: isM62
          ? '9스토커(SH4-913705) · 타이밍벨트 · 윈도우 스테이지(306)'
          : '7스토커[추정] · 타이밍벨트 · 로드 플레이트(70) 3-트랜스퍼',
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
