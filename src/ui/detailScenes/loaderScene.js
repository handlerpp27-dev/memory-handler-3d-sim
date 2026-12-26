import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  buildJedecTray,
  buildBallScrew,
  buildLinearRail,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 1: 로더부 (Loader & Stocker Elevator + C-Tray Adjust + Optical Sensor + Top Transfer Shuttle)
 * - Advantest M6242P: Twin-bay ST1/ST2 precision ball-screw elevator + crimson trim
 * - SEMES STH-5800: Twin-bay STK1/STK2 toothed timing-belt elevator + cobalt-blue trim
 */
export function createLoaderScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('DDR5-6400', 'BGA-96');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.14 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.15, 0));

  // === 1. Twin-Bay Stocker Frame (Explodable rear/side guards) ===
  const frameGroup = new THREE.Group();
  const basePlate = makeRoundedBox(3.7, 0.14, 1.95, 0.02, 3, mats.chassisDark);
  basePlate.position.set(0, 0.07, 0);
  frameGroup.add(basePlate);

  // Corner structural columns
  const colPositions = [
    [-1.72, -0.82],
    [1.72, -0.82],
    [-1.72, 0.82],
    [1.72, 0.82],
    [0.0, -0.82],
  ];
  for (const [cx, cz] of colPositions) {
    const col = makeRoundedBox(0.11, 2.55, 0.11, 0.015, 2, mats.brushedAlum);
    col.position.set(cx, 1.38, cz);
    frameGroup.add(col);
  }

  // Brand top fascia bar
  const fascia = makeRoundedBox(3.68, 0.14, 0.12, 0.018, 2, mats.brandAccent);
  fascia.position.set(0, 2.66, 0.82);
  frameGroup.add(fascia);

  const rearPanel = makeRoundedBox(3.56, 2.42, 0.06, 0.014, 2, mats.chassisLight);
  rearPanel.position.set(0, 1.35, -0.86);
  frameGroup.add(rearPanel);

  // Bay divider guide wall
  const divider = makeBox(0.05, 2.1, 1.36, mats.chassisMid);
  divider.position.set(0, 1.18, 0.0);
  frameGroup.add(divider);

  // Translucent front safety bezel
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(3.38, 1.72, 0.03), mats.glassClear);
  frontGlass.position.set(0, 1.05, 0.86);
  const explodableGlass = wrapExplodable(frontGlass, 0, 0, 0.65);
  root.add(explodableGlass);

  root.add(wrapExplodable(frameGroup, 0, 0, -0.25));

  // === 2. Elevator Drive Mechanism (Bay 1 Left: Input Stack, Bay 2 Right: Empty Return Stack) ===
  const bay1X = -0.86;
  const bay2X = 0.86;
  const driveGroup = new THREE.Group();
  let leftNut = null;
  let rightNut = null;
  const pulleys = [];

  if (isM62) {
    // Advantest M6242P: Precision Dual Ball-Screw Elevators (ST1 / ST2)
    const bs1 = buildBallScrew({ length: 2.15, radius: 0.038, mats });
    bs1.group.position.set(bay1X, 1.24, -0.68);
    driveGroup.add(bs1.group);
    leftNut = bs1.nut;

    const bs2 = buildBallScrew({ length: 2.15, radius: 0.038, mats });
    bs2.group.position.set(bay2X, 1.24, -0.68);
    driveGroup.add(bs2.group);
    rightNut = bs2.nut;

    // Servo motors at top of ball screws
    for (const bx of [bay1X, bay2X]) {
      const motor = makeRoundedBox(0.24, 0.28, 0.24, 0.025, 2, mats.chassisDark);
      motor.position.set(bx, 2.52, -0.68);
      const collar = makeCyl(0.075, 0.075, 0.08, 18, mats.brandAccent);
      collar.position.set(bx, 2.34, -0.68);
      driveGroup.add(motor, collar);
    }
  } else {
    // SEMES STH-5800: Precision Toothed Timing-Belt Elevators (STK1 / STK2)
    for (const bx of [bay1X, bay2X]) {
      const mast = makeRoundedBox(0.18, 2.24, 0.1, 0.015, 2, mats.brushedAlum);
      mast.position.set(bx, 1.26, -0.7);
      driveGroup.add(mast);

      // Upper & lower toothed pulleys
      for (const py of [0.32, 2.26]) {
        const pulley = makeCyl(0.085, 0.085, 0.09, 20, mats.brandAccent);
        pulley.rotation.x = Math.PI / 2;
        pulley.position.set(bx, py, -0.61);
        driveGroup.add(pulley);
        pulleys.push(pulley);
      }

      // Vertical timing belt loops
      const beltFront = makeBox(0.055, 1.94, 0.018, mats.rubberBlack);
      beltFront.position.set(bx - 0.068, 1.29, -0.61);
      const beltBack = beltFront.clone();
      beltBack.position.x = bx + 0.068;
      driveGroup.add(beltFront, beltBack);
    }
  }

  root.add(wrapExplodable(driveGroup, 0, 0, -0.42));

  // === 3. Bay 1 Lift Fork + 20-Tray Ribbed JEDEC Customer Stack ===
  const bay1Lift = new THREE.Group();
  const fork1Plate = makeRoundedBox(1.42, 0.065, 0.94, 0.012, 2, mats.stainless);
  fork1Plate.position.set(bay1X, 0, 0.02);
  const fork1Arm = makeRoundedBox(0.32, 0.12, 0.65, 0.014, 2, mats.brandAccent);
  fork1Arm.position.set(bay1X, -0.02, -0.44);
  bay1Lift.add(fork1Plate, fork1Arm);

  // Build 18 stacked JEDEC trays (16 lightweight ribbed stack trays via InstancedMesh + 2 full-detail populated top trays = 20-tray stack with active tray!)
  const trayPitchY = 0.072;
  const stackCount = 18;
  const lowerTrayGeo = new THREE.BoxGeometry(1.32, 0.052, 0.78);
  const lowerRibGeo = new THREE.BoxGeometry(1.35, 0.014, 0.80);
  const lowerCount = stackCount - 2;
  const bay1Inst = new THREE.InstancedMesh(lowerTrayGeo, mats.jedecTray, lowerCount);
  const bay1RibInst = new THREE.InstancedMesh(lowerRibGeo, mats.chassisDark, lowerCount);
  const stackDummy = new THREE.Object3D();
  for (let i = 0; i < lowerCount; i++) {
    stackDummy.position.set(bay1X, 0.062 + i * trayPitchY, 0.02);
    stackDummy.updateMatrix();
    bay1Inst.setMatrixAt(i, stackDummy.matrix);
    stackDummy.position.set(bay1X, 0.042 + i * trayPitchY, 0.02);
    stackDummy.updateMatrix();
    bay1RibInst.setMatrixAt(i, stackDummy.matrix);
  }
  bay1Inst.instanceMatrix.needsUpdate = true;
  bay1RibInst.instanceMatrix.needsUpdate = true;
  bay1Lift.add(bay1Inst, bay1RibInst);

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
    tray.position.set(bay1X, 0.036 + i * trayPitchY, 0.02);
    bay1Lift.add(tray);
  }
  bay1Lift.position.y = 0.56;
  root.add(wrapExplodable(bay1Lift, -0.38, -0.08, 0.18));

  // === 4. Bay 2 Lift Fork + Empty Return JEDEC Tray Stack ===
  const bay2Lift = new THREE.Group();
  const fork2Plate = makeRoundedBox(1.42, 0.065, 0.94, 0.012, 2, mats.stainless);
  fork2Plate.position.set(bay2X, 0, 0.02);
  const fork2Arm = makeRoundedBox(0.32, 0.12, 0.65, 0.014, 2, mats.chassisMid);
  fork2Arm.position.set(bay2X, -0.02, -0.44);
  bay2Lift.add(fork2Plate, fork2Arm);

  const bay2Inst = new THREE.InstancedMesh(lowerTrayGeo, mats.jedecTray, 7);
  for (let i = 0; i < 7; i++) {
    stackDummy.position.set(bay2X, 0.062 + i * trayPitchY, 0.02);
    stackDummy.updateMatrix();
    bay2Inst.setMatrixAt(i, stackDummy.matrix);
  }
  bay2Inst.instanceMatrix.needsUpdate = true;
  bay2Lift.add(bay2Inst);

  const topEmptyTray = buildJedecTray({
    width: 1.32,
    depth: 0.78,
    thickness: 0.056,
    cols: 4,
    rows: 2,
    populated: false,
    mats,
  });
  topEmptyTray.position.set(bay2X, 0.036 + 7 * trayPitchY, 0.02);
  bay2Lift.add(topEmptyTray);
  bay2Lift.position.y = 1.15;
  root.add(wrapExplodable(bay2Lift, 0.38, -0.08, 0.18));

  // === 5. C-Tray Adjust / Pneumatic Corner Alignment Clamps (at Top Pick Window) ===
  const pickLevelY = 2.02;
  const clampAssembly = new THREE.Group();
  const clampDeck = makeRoundedBox(1.62, 0.055, 1.06, 0.012, 2, mats.chassisDark);
  clampDeck.position.set(bay1X, pickLevelY - 0.045, 0.02);
  clampAssembly.add(clampDeck);

  // 4 animated corner pneumatic alignment jaws
  const clampJaws = [];
  const cornerDefs = [
    { x: -0.71, z: -0.43, dx: -1, dz: -1 },
    { x: 0.71, z: -0.43, dx: 1, dz: -1 },
    { x: -0.71, z: 0.43, dx: -1, dz: 1 },
    { x: 0.71, z: 0.43, dx: 1, dz: 1 },
  ];
  for (const cd of cornerDefs) {
    const jaw = new THREE.Group();
    const block = makeRoundedBox(0.14, 0.1, 0.14, 0.014, 2, mats.pneumaticBlue);
    const pad = makeBox(0.045, 0.09, 0.15, mats.chrome);
    pad.position.set(-cd.dx * 0.06, 0, 0);
    const piston = makeCyl(0.022, 0.022, 0.14, 12, mats.stainless);
    piston.rotation.z = Math.PI / 2;
    piston.position.set(cd.dx * 0.11, 0, 0);
    jaw.add(block, pad, piston);
    jaw.userData = { baseX: bay1X + cd.x, baseZ: 0.02 + cd.z, dx: cd.dx, dz: cd.dz };
    jaw.position.set(bay1X + cd.x, pickLevelY + 0.04, 0.02 + cd.z);
    clampAssembly.add(jaw);
    clampJaws.push(jaw);
  }
  root.add(wrapExplodable(clampAssembly, -0.25, 0.45, 0.3));

  // === 6. Optical Tray-Presence Laser Sensors (Red Laser Beam) ===
  const sensorGroup = new THREE.Group();
  const emitter = makeRoundedBox(0.11, 0.13, 0.12, 0.014, 2, mats.chassisDark);
  emitter.position.set(bay1X - 0.79, pickLevelY + 0.08, 0.02);
  const receiver = emitter.clone();
  receiver.position.x = bay1X + 0.79;
  const emitterLed = makeCyl(0.024, 0.024, 0.03, 12, mats.ledRed);
  emitterLed.rotation.z = Math.PI / 2;
  emitterLed.position.set(bay1X - 0.73, pickLevelY + 0.08, 0.02);

  const laserMat = new THREE.MeshBasicMaterial({
    color: 0xff2a3c,
    transparent: true,
    opacity: 0.88,
  });
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.46, 10), laserMat);
  laserBeam.rotation.z = Math.PI / 2;
  laserBeam.position.set(bay1X, pickLevelY + 0.08, 0.02);

  // Sensor status indicator beacon
  const sensorBeaconMat = mats.ledGreen.clone();
  const sensorBeacon = makeCyl(0.03, 0.03, 0.05, 14, sensorBeaconMat);
  sensorBeacon.position.set(bay1X + 0.79, pickLevelY + 0.17, 0.02);

  sensorGroup.add(emitter, receiver, emitterLed, laserBeam, sensorBeacon);
  root.add(wrapExplodable(sensorGroup, -0.1, 0.55, 0.25));

  // === 7. Top Tray Transfer Shuttle (Twin Rails + Sliding Carriage + Active JEDEC Tray) ===
  const shuttleAssembly = new THREE.Group();
  for (const rz of [-0.52, 0.56]) {
    const rail = buildLinearRail({ length: 3.45, width: 0.075, height: 0.06, mats });
    rail.position.set(0, pickLevelY + 0.24, rz);
    shuttleAssembly.add(rail);
  }

  const shuttleCarriage = new THREE.Group();
  const bridge = makeRoundedBox(0.32, 0.08, 1.24, 0.014, 2, mats.brightAlum);
  bridge.position.y = pickLevelY + 0.34;
  const accentStrip = makeBox(0.34, 0.03, 1.18, mats.brandAccent);
  accentStrip.position.y = pickLevelY + 0.38;
  // Twin side gripper arms reaching down to grip the top tray
  const leftGrip = makeRoundedBox(0.08, 0.24, 0.92, 0.01, 2, mats.brass);
  leftGrip.position.set(-0.68, pickLevelY + 0.19, 0.02);
  const rightGrip = leftGrip.clone();
  rightGrip.position.x = 0.68;
  const crossBar = makeRoundedBox(1.44, 0.06, 0.14, 0.01, 2, mats.brushedAlum);
  crossBar.position.set(0, pickLevelY + 0.33, 0.02);

  shuttleCarriage.add(bridge, accentStrip, leftGrip, rightGrip, crossBar);

  // Active top JEDEC tray transferred from Bay 1 -> Pick Window -> Bay 2 Empty Drop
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
  activeTray.position.set(bay1X, pickLevelY + 0.005, 0.02);
  root.add(wrapExplodable(activeTray, 0, 0.42, 0.38));

  shuttleAssembly.add(shuttleCarriage);
  root.add(wrapExplodable(shuttleAssembly, 0, 0.68, 0.1));

  // 3D callout anchors (local coordinates)
  const callouts = [
    { label: isM62 ? '볼스크류 Z축 엘리베이터' : '타이밍벨트 엘리베이터', pos: new THREE.Vector3(bay1X, 1.15, -0.72) },
    { label: '20단 JEDEC 트레이 스택', pos: new THREE.Vector3(bay1X, 1.22, 0.45) },
    { label: 'C-Tray Adjust 클램프', pos: new THREE.Vector3(bay1X - 0.72, pickLevelY + 0.08, 0.48) },
    { label: '광학 트레이 감지 레이저', pos: new THREE.Vector3(bay1X + 0.79, pickLevelY + 0.24, 0.02) },
    { label: '상부 트레이 이송 셔틀', pos: new THREE.Vector3(0.05, pickLevelY + 0.46, 0.02) },
    { label: '공트레이 회수 스태커', pos: new THREE.Vector3(bay2X, 1.35, 0.45) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [3.2, 2.75, 4.15],
      target: [0.0, 1.45, 0.0],
    },
    update(dt, { playing, speed, explodeFactor }) {
      if (playing) {
        localPhase = (localPhase + dt * 0.14 * Math.min(speed, 4)) % 1;
      }

      // 4-step mechanical cycle:
      // 0.00-0.25: Bay1 elevator rises 1 pitch, optical laser breaks
      // 0.25-0.48: C-Tray Adjust clamps close tight on active top tray
      // 0.48-0.78: Shuttle grips and slides emptied tray to Bay 2 Empty Stacker
      // 0.78-1.00: Tray drops onto Bay 2 stack, shuttle returns to Bay 1
      let stepIndex = 0;
      let statusLabel = '1. 20단 JEDEC 스택 Z축 승강';

      // Elevator index oscillation
      const liftProgress = smoothstep(0.0, 0.24, localPhase) - smoothstep(0.84, 0.98, localPhase);
      const liftY = 0.56 + liftProgress * trayPitchY * 1.4;
      bay1Lift.position.y = liftY;

      const bay2Drop = smoothstep(0.76, 0.94, localPhase);
      bay2Lift.position.y = 1.15 - bay2Drop * trayPitchY * 0.9;

      if (leftNut) leftNut.position.y = -0.65 + (liftY - 0.56) * 2.2;
      if (rightNut) rightNut.position.y = -0.05 - bay2Drop * 0.12;
      for (const p of pulleys) {
        if (playing) p.rotation.z -= dt * 3.5 * Math.min(speed, 4);
      }

      // C-Tray Adjust corner clamps
      const clampClose = smoothstep(0.22, 0.34, localPhase) * (1 - smoothstep(0.46, 0.54, localPhase));
      for (const jaw of clampJaws) {
        const openGap = 0.11 * (1 - clampClose);
        jaw.position.x = jaw.userData.baseX + jaw.userData.dx * openGap;
        jaw.position.z = jaw.userData.baseZ + jaw.userData.dz * openGap;
      }

      // Active tray & transfer shuttle motion
      const slideToBay2 = smoothstep(0.5, 0.76, localPhase);
      const shuttleReturn = smoothstep(0.82, 0.98, localPhase);
      const shuttleX = THREE.MathUtils.lerp(bay1X, bay2X, slideToBay2 * (1 - shuttleReturn));
      shuttleCarriage.position.x = shuttleX;

      // Active tray rides with shuttle then drops onto Bay 2, resetting cleanly at cycle start
      if (localPhase < 0.48) {
        activeTray.position.set(bay1X, pickLevelY + (liftProgress - 1) * 0.04, 0.02);
        // Chips visible before being picked
        for (const chip of activeTray.userData.chips) {
          chip.visible = localPhase < 0.38;
        }
      } else if (localPhase < 0.78) {
        const t = smoothstep(0.5, 0.76, localPhase);
        activeTray.position.set(THREE.MathUtils.lerp(bay1X, bay2X, t), pickLevelY + 0.06, 0.02);
        for (const chip of activeTray.userData.chips) chip.visible = false;
      } else {
        const dropT = smoothstep(0.78, 0.92, localPhase);
        activeTray.position.set(bay2X, THREE.MathUtils.lerp(pickLevelY + 0.06, 1.76, dropT), 0.02);
        for (const chip of activeTray.userData.chips) chip.visible = false;
      }

      // Optical laser beam reaction (pulsing & interrupting when tray passes)
      const trayInBeam = localPhase > 0.14 && localPhase < 0.54;
      laserMat.opacity = trayInBeam ? 0.32 : 0.85 + Math.sin(localPhase * Math.PI * 16) * 0.12;
      sensorBeaconMat.color.setHex(trayInBeam ? 0x22c55e : 0xf59e0b);
      sensorBeaconMat.emissive.setHex(trayInBeam ? 0x22c55e : 0xf59e0b);

      if (localPhase < 0.25) {
        stepIndex = 0;
        statusLabel = '1. 광학 센서 스캔 · 엘리베이터 1단 승강';
      } else if (localPhase < 0.48) {
        stepIndex = 2;
        statusLabel = '2. C-Tray Adjust 직각 밀착 & 픽업 대기';
      } else if (localPhase < 0.78) {
        stepIndex = 3;
        statusLabel = '3. 상부 리니어 셔틀 · 공트레이 우측 이송';
      } else {
        stepIndex = 1;
        statusLabel = '4. 공트레이 적재 & 셔틀 원점 복귀';
      }

      applyExplodeFactor(root, explodeFactor);

      return {
        stepIndex,
        statusLabel,
        telemetry: isM62 ? 'ST1/ST2 볼스크류 · 20단 스택' : 'STK1/STK2 벨트 리프트 · 20단 스택',
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
