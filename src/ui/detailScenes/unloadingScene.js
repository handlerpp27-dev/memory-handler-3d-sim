import * as THREE from 'three';
import {
  createDetailMaterials,
  makeEmissiveMat,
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
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 5: 언로딩부 (RIGHT DESOAK Exit Test Tray -> 2×3 Selective-Vacuum Gang Sorting Head -> LEFT-to-CENTER Multi-BIN Stockers)
 * Upgraded to OEM-grade multi-nozzle selective-vacuum gang sorting hardware:
 *  - RIGHT (X = +1.56): DESOAK Exit Portal (N2 Air-Curtain Arch) + Desoaked 512P Test Tray + Animated Latch Opener
 *  - CENTER-RIGHT (X = +0.58): Unloader Buffer Shuttle Plate + Deck-Mounted Bottom-Up Presence Vision Window (flashes FOV!)
 *  - LEFT-to-CENTER: 3 Open-Front Multi-BIN Customer Tray Bays + Mini Elevators:
 *      * BIN1 PASS   @ X = -0.24 (closest to DESOAK exit Test Tray -> shortest travel for ~90%+ Pass yield!)
 *      * BIN2 RETEST @ X = -1.14
 *      * BIN3 FAIL   @ X = -2.04
 *  - OVERHEAD: 2×3 (6-Plunger) Selective-Vacuum Gang Sorting Head with top-mounted 6-ch SMC Solenoid Valve Bank
 *    (per-channel BIN-colored LEDs: Green/Amber/Red), helical springs, fanned blue/black hoses, articulated U-loop drag-chain,
 *    and INDEPENDENT Z-plunger drops per BIN grade!
 */
export function createUnloadingScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.55, 0));

  // Main machine bed
  const deck = makeRoundedBox(5.2, 0.14, 2.48, 0.025, 3, mats.chassisDark);
  deck.position.set(-0.04, 0.07, 0);
  root.add(deck);

  // BIN definitions (ordered right-to-left: PASS closest to DESOAK exit Test Tray!)
  const BIN_META = [
    { key: 'pass', label: 'BIN1 PASS', hex: 0x22c55e, mat: mats.binPass, ledMat: mats.ledGreen, bayX: -0.24 },
    { key: 'retest', label: 'BIN2 RETEST', hex: 0xf59e0b, mat: mats.binRetest, ledMat: mats.ledAmber, bayX: -1.14 },
    { key: 'fail', label: 'BIN3 FAIL', hex: 0xef4444, mat: mats.binFail, ledMat: mats.ledRed, bayX: -2.04 },
  ];

  // === 1. RIGHT (X = +1.58): DESOAK Exit Portal (N2 Air-Curtain Arch) + Desoaked Test Tray + Latch Opener ===
  const srcX = 1.58;
  const trayY = 0.62;

  const desoakPortal = new THREE.Group();
  const portalZ = -0.98;

  const archLeft = makeRoundedBox(0.14, 1.44, 0.36, 0.016, 2, mats.insulationWall);
  archLeft.position.set(srcX - 0.78, 0.86, portalZ);
  const archRight = archLeft.clone();
  archRight.position.x = srcX + 0.78;
  const archLintel = makeRoundedBox(1.72, 0.24, 0.42, 0.018, 2, mats.chassisLight);
  archLintel.position.set(srcX, 1.62, portalZ);
  const archBrandStripe = makeBox(1.74, 0.055, 0.04, mats.brandAccent);
  archBrandStripe.position.set(srcX, 1.68, portalZ + 0.2);

  const airKnife = makeRoundedBox(1.42, 0.065, 0.14, 0.01, 2, mats.stainless);
  airKnife.position.set(srcX, 1.47, portalZ + 0.12);
  const n2Pipe = makeCyl(0.032, 0.032, 1.56, 14, mats.pneumaticBlue);
  n2Pipe.rotation.z = Math.PI / 2;
  n2Pipe.position.set(srcX, 1.78, portalZ + 0.06);

  const curtainMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const curtainSheet = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.96), curtainMat);
  curtainSheet.position.set(srcX, 0.98, portalZ + 0.14);

  const curtainStreakMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const curtainStreaks = [];
  for (let i = 0; i < 6; i++) {
    const sx = srcX - 0.56 + i * 0.224;
    const streak = new THREE.Mesh(new THREE.PlaneGeometry(0.032, 0.24), curtainStreakMat);
    streak.position.set(sx, 1.0, portalZ + 0.155);
    desoakPortal.add(streak);
    curtainStreaks.push(streak);
  }

  for (const rx of [-0.66, 0.66]) {
    const exitRail = makeRoundedBox(0.065, 0.055, 1.08, 0.008, 2, mats.brightAlum);
    exitRail.position.set(srcX + rx, trayY - 0.065, -0.58);
    desoakPortal.add(exitRail);
  }

  const exitLedMat = mats.ledCyan.clone();
  for (let i = 0; i < 3; i++) {
    const led = makeBox(0.24, 0.015, 0.045, exitLedMat);
    led.position.set(srcX, 0.15, -0.94 + i * 0.14);
    desoakPortal.add(led);
  }

  desoakPortal.add(archLeft, archRight, archLintel, archBrandStripe, airKnife, n2Pipe, curtainSheet);
  root.add(wrapExplodable(desoakPortal, 0.35, 0.08, -0.38));

  // Latch Opener under Desoaked Test Tray
  const openerGroup = new THREE.Group();
  const openerBase = makeRoundedBox(1.36, 0.12, 1.48, 0.015, 2, mats.chassisDark);
  openerBase.position.set(srcX, 0.22, 0);
  const openerPins = new THREE.Group();
  const openerPlate = makeRoundedBox(1.16, 0.05, 1.3, 0.01, 2, mats.brass);
  openerPlate.position.set(srcX, 0.32, 0);
  openerPins.add(openerPlate);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 2; c++) {
      const pin = makeCyl(0.016, 0.016, 0.22, 10, mats.chrome);
      pin.position.set(srcX + (c - 0.5) * 0.36, 0.44, (r - 1) * 0.36);
      openerPins.add(pin);
    }
  }
  openerGroup.add(openerBase, openerPins);
  root.add(wrapExplodable(openerGroup, 0.35, -0.32, 0.15));

  // Desoaked Metallic 512P Test Tray Carrier (2×3 macro batch matching our 6-plunger gang head!)
  const srcTrayGroup = new THREE.Group();
  const tfL = makeRoundedBox(0.1, 0.08, 1.56, 0.012, 2, mats.brightAlum);
  tfL.position.set(srcX - 0.66, trayY, 0);
  const tfR = tfL.clone();
  tfR.position.x = srcX + 0.66;
  const tfF = makeRoundedBox(1.42, 0.08, 0.1, 0.012, 2, mats.brightAlum);
  tfF.position.set(srcX, trayY, 0.73);
  const tfB = tfF.clone();
  tfB.position.z = -0.73;
  const tfStripe = makeBox(1.3, 0.025, 0.032, mats.brandAccent);
  tfStripe.position.set(srcX, trayY + 0.042, 0.74);
  const peekDeck = makeBox(1.22, 0.055, 1.36, mats.peekInsert);
  peekDeck.position.set(srcX, trayY - 0.005, 0);
  srcTrayGroup.add(tfL, tfR, tfF, tfB, tfStripe, peekDeck);

  // 2×3 = 6 Mixed-BIN BGA Chips picked simultaneously by the 6-plunger gang head!
  // 3× BIN1 PASS (Green), 2× BIN2 RETEST (Amber), 1× BIN3 FAIL (Red)
  const gangLayout = [
    { col: 0, row: 0, binIdx: 0 }, // PASS
    { col: 1, row: 0, binIdx: 0 }, // PASS
    { col: 0, row: 1, binIdx: 1 }, // RETEST
    { col: 1, row: 1, binIdx: 0 }, // PASS
    { col: 0, row: 2, binIdx: 2 }, // FAIL
    { col: 1, row: 2, binIdx: 1 }, // RETEST
  ];
  const gangPitchX = 0.34;
  const gangPitchZ = 0.36;

  const sourceChips = [];
  const latches = [];
  for (const item of gangLayout) {
    const cx = srcX + (item.col - 0.5) * gangPitchX;
    const cz = (item.row - 1) * gangPitchZ;
    const bin = BIN_META[item.binIdx];

    const chip = buildDetailedBGAChip({
      width: 0.24,
      depth: 0.19,
      height: 0.044,
      mats,
      showBalls: false,
      binMat: bin.mat,
    });
    chip.position.set(cx, trayY + 0.026, cz);
    srcTrayGroup.add(chip);
    sourceChips.push({ mesh: chip, binIdx: item.binIdx });

    const lPivot = new THREE.Group();
    lPivot.position.set(cx - 0.14, trayY + 0.045, cz);
    const lClip = makeRoundedBox(0.06, 0.02, 0.12, 0.004, 2, mats.chrome);
    lClip.position.set(0.025, 0.015, 0);
    lPivot.add(lClip);
    srcTrayGroup.add(lPivot);
    latches.push(lPivot);
  }
  root.add(wrapExplodable(srcTrayGroup, 0.35, 0.14, 0.15));

  // === 2. CENTER-RIGHT (X = +0.56): Unloader Buffer Shuttle + Bottom-Up Presence Vision Window ===
  const bufVisX = 0.56;
  const bufVisGroup = new THREE.Group();

  // Deck-mounted Bottom-Up Presence Vision Sensor Box (rear half Z = -0.25)
  const visBox = makeRoundedBox(0.62, 0.34, 0.72, 0.016, 2, mats.chassisDark);
  visBox.position.set(bufVisX, 0.31, -0.26);
  const visLens = makeCyl(0.11, 0.13, 0.16, 18, mats.stainless);
  visLens.position.set(bufVisX, 0.48, -0.26);
  const visRingMat = mats.ledCyan.clone();
  const visRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 28), visRingMat);
  visRing.rotation.x = Math.PI / 2;
  visRing.position.set(bufVisX, 0.52, -0.26);
  const visGlass = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.6), mats.glassClear);
  visGlass.position.set(bufVisX, 0.54, -0.26);
  const visConeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const visCone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.62, 20, 1, true), visConeMat);
  visCone.position.set(bufVisX, 0.85, -0.26);
  bufVisGroup.add(visBox, visLens, visRing, visGlass, visCone);

  // Machined Unloader Buffer Shuttle Staging Nest (front half Z = +0.46)
  const bufRail = buildLinearRail({ length: 0.58, width: 0.06, height: 0.04, mats });
  bufRail.position.set(bufVisX, 0.16, 0.46);
  const bufShuttle = makeRoundedBox(0.52, 0.08, 0.56, 0.012, 2, mats.brightAlum);
  bufShuttle.position.set(bufVisX, 0.25, 0.46);
  const bufPad = makeBox(0.42, 0.02, 0.44, mats.peekInsert);
  bufPad.position.set(bufVisX, 0.3, 0.46);
  const bufLed = makeBox(0.14, 0.018, 0.025, mats.ledGreen);
  bufLed.position.set(bufVisX, 0.26, 0.745);
  bufVisGroup.add(bufRail, bufShuttle, bufPad, bufLed);

  root.add(wrapExplodable(bufVisGroup, 0.08, -0.18, 0.32));

  // === 3. LEFT-to-CENTER (3 Side-by-Side Open-Front Multi-BIN Customer Tray Bays + Mini Elevators) ===
  const binBays = [];
  const binGroup = new THREE.Group();

  for (let b = 0; b < BIN_META.length; b++) {
    const meta = BIN_META[b];
    const bay = new THREE.Group();
    bay.position.set(meta.bayX, 0, 0);

    const sideWallL = makeRoundedBox(0.055, 0.62, 1.32, 0.01, 2, mats.chassisMid);
    sideWallL.position.set(-0.375, 0.44, 0);
    const sideWallR = sideWallL.clone();
    sideWallR.position.x = 0.375;
    const rearWall = makeRoundedBox(0.8, 0.62, 0.055, 0.01, 2, mats.chassisDark);
    rearWall.position.set(0, 0.44, -0.64);
    const baseDeck = makeRoundedBox(0.8, 0.06, 1.34, 0.01, 2, mats.chassisDark);
    baseDeck.position.set(0, 0.15, 0);

    const ledMat = meta.ledMat.clone();
    const ledBar = makeRoundedBox(0.72, 0.065, 0.065, 0.012, 2, ledMat);
    ledBar.position.set(0, 0.2, 0.66);

    const guidePost = makeCyl(0.024, 0.024, 0.76, 12, mats.chrome);
    guidePost.position.set(0, 0.5, -0.58);

    const elevator = new THREE.Group();
    const plat = makeRoundedBox(0.7, 0.045, 1.18, 0.008, 2, mats.stainless);
    plat.position.y = 0.32;
    elevator.add(plat);

    for (let st = 0; st < 2; st++) {
      const lowerTray = buildJedecTray({
        width: 0.68,
        depth: 1.12,
        thickness: 0.05,
        cols: 2,
        rows: 3,
        populated: false,
        mats,
      });
      lowerTray.position.y = 0.36 + st * 0.065;
      elevator.add(lowerTray);
    }

    const topBinTray = buildJedecTray({
      width: 0.68,
      depth: 1.12,
      thickness: 0.054,
      cols: 2,
      rows: 3,
      populated: false,
      mats,
    });
    topBinTray.position.y = 0.5;
    elevator.add(topBinTray);

    const placedChips = [];
    for (let s = 0; s < topBinTray.userData.pocketPositions.length; s++) {
      const pp = topBinTray.userData.pocketPositions[s];
      const pChip = buildDetailedBGAChip({
        width: 0.22,
        depth: 0.2,
        height: 0.046,
        mats,
        showBalls: false,
        binMat: meta.mat,
      });
      pChip.position.set(pp.x, 0.532, pp.z);
      pChip.visible = s === 0;
      elevator.add(pChip);
      placedChips.push(pChip);
    }

    bay.add(sideWallL, sideWallR, rearWall, baseDeck, ledBar, guidePost, elevator);
    binGroup.add(wrapExplodable(bay, -0.16 * (b + 1), -0.05, 0.22));
    binBays.push({ meta, elevator, placedChips, ledMat, baseY: 0.16 });
  }
  root.add(binGroup);

  // === 4. Overhead OEM Portal + 2×3 (6-Plunger) Selective-Vacuum Gang Sorting Head + SMC Bank + Drag-Chain ===
  const gantryGroup = new THREE.Group();
  for (const gx of [-2.48, 2.42]) {
    const col = makeRoundedBox(0.16, 2.48, 0.22, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.3, -0.82);
    gantryGroup.add(col);
  }
  const xBeam = makeRoundedBox(5.06, 0.24, 0.26, 0.02, 2, isM62 ? mats.chassisLight : mats.brushedAlum);
  xBeam.position.set(-0.03, 2.42, -0.8);
  const beamAccent = makeBox(4.98, 0.045, 0.27, mats.brandAccent);
  beamAccent.position.set(-0.03, 2.5, -0.8);
  const xRail = buildLinearRail({ length: 4.82, width: 0.075, height: 0.05, mats });
  xRail.position.set(-0.03, 2.3, -0.68);
  xRail.rotation.x = Math.PI / 2;
  const goldScale = makeBox(4.74, 0.022, 0.012, mats.gold);
  goldScale.position.set(-0.03, 2.4, -0.665);
  gantryGroup.add(xBeam, beamAccent, xRail, goldScale);

  // STH-5800 linear-motor copper magnet track along sorting gantry
  if (!isM62) {
    const poleCount = 26;
    const poleGeo = new THREE.BoxGeometry(0.11, 0.07, 0.025);
    const copperInst = new THREE.InstancedMesh(poleGeo, mats.copper, poleCount);
    const pDummy = new THREE.Object3D();
    for (let i = 0; i < poleCount; i++) {
      pDummy.position.set(-2.15 + i * 0.17, 2.4, -0.662);
      pDummy.updateMatrix();
      copperInst.setMatrixAt(i, pDummy.matrix);
    }
    copperInst.instanceMatrix.needsUpdate = true;
    gantryGroup.add(copperInst);
  }

  // Articulated Ribbed U-Loop Cable Drag-Chain along sorting gantry!
  const dragChain = buildArticulatedDragChain({
    xMin: -2.4,
    xMax: 2.35,
    yBottom: 2.58,
    yTop: 2.82,
    z: -0.8,
    width: 0.14,
    linkCount: 30,
    mats,
  });
  gantryGroup.add(dragChain.mesh);

  // Sorting X-Carriage + Y-Arm + Wide 2×3 Gang Sorting Head
  const sortCarriage = new THREE.Group();
  const cBlock = makeRoundedBox(0.58, 0.34, 0.32, 0.018, 2, mats.chassisDark);
  cBlock.position.set(0, 2.4, -0.66);
  const yRailArm = makeRoundedBox(0.42, 0.14, 1.46, 0.016, 2, isM62 ? mats.brandAccent : mats.brightAlum);
  yRailArm.position.set(0, 2.34, -0.04);
  sortCarriage.add(cBlock, yRailArm);

  const gangHead = new THREE.Group();
  const headPlate = makeRoundedBox(0.68, 0.14, 1.18, 0.018, 2, mats.brushedAlum);
  headPlate.position.y = 2.02;
  gangHead.add(headPlate);

  // Top-mounted 6-Channel SMC Solenoid Valve Bank with independent BIN-colored LED per channel!
  const smcBank = buildSmcValveBank({ channels: 6, length: 1.06, axis: 'z', mats, initialLedHex: 0x38bdf8 });
  smcBank.group.position.set(0, 2.13, 0);
  gangHead.add(smcBank.group);

  // 6 Independent Z-Plungers (each strokes down independently when dropping its BIN grade!)
  const plungers = [];
  for (let i = 0; i < gangLayout.length; i++) {
    const item = gangLayout[i];
    const bin = BIN_META[item.binIdx];
    const px = (item.col - 0.5) * gangPitchX;
    const pz = (item.row - 1) * gangPitchZ;

    // Static guide collar on head plate + pneumatic tube
    const collar = makeCyl(0.042, 0.042, 0.08, 14, mats.brass);
    collar.position.set(px, 1.94, pz);
    gangHead.add(collar);

    const sideSign = item.col === 0 ? -1 : 1;
    const hoseMat = i % 2 === 0 ? mats.pneumaticBlue : mats.rubberBlack;
    const hose = makeTube(
      [
        [px, 2.04, pz],
        [px + sideSign * 0.09, 2.26, pz],
        [sideSign * 0.06, 2.28, pz * 0.82],
        [-sideSign * 0.04, 2.15, pz * 0.82],
      ],
      0.012,
      hoseMat,
      14,
      8
    );
    gangHead.add(hose);

    // Independently stroked Z-plunger assembly!
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);

    const shaft = makeCyl(0.026, 0.022, 0.56, 14, mats.chrome);
    shaft.position.y = 1.62;
    const spring = buildHelicalSpring({
      radius: 0.036,
      height: 0.22,
      turns: 5,
      wireRadius: 0.006,
      material: mats.stainless,
      axis: 'y',
    });
    spring.position.y = 1.72;
    const suctionCup = makeCyl(0.018, 0.042, 0.072, 14, mats.vacuumTip);
    suctionCup.position.y = 1.32;

    const ringMat = makeEmissiveMat(bin.hex, 0.3);
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 10, 18), ringMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 1.5;

    const carriedChip = buildDetailedBGAChip({
      width: 0.24,
      depth: 0.19,
      height: 0.044,
      mats,
      showBalls: true,
      ballCols: 4,
      ballRows: 3,
      binMat: bin.mat,
    });
    carriedChip.position.y = 1.24;
    carriedChip.visible = false;

    pGroup.add(shaft, spring, suctionCup, ledRing, carriedChip);
    gangHead.add(pGroup);

    plungers.push({
      group: pGroup,
      chip: carriedChip,
      ringMat,
      smcLedMat: smcBank.ledMats[i],
      binIdx: item.binIdx,
      binMeta: bin,
    });
  }

  sortCarriage.add(gangHead);
  gantryGroup.add(sortCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.56, -0.22));

  const callouts = [
    { label: 'DESOAK 출구 (N2 에어커튼)', pos: new THREE.Vector3(srcX, 1.88, portalZ + 0.1) },
    { label: '디소크 테스트 트레이', pos: new THREE.Vector3(srcX, 0.86, 0.72) },
    { label: '버퍼 · 하부 비전', pos: new THREE.Vector3(bufVisX, 1.24, -0.1) },
    { label: isM62 ? '6-노즐 선택 진공 복합 암 · SMC 밸브' : '6-노즐 선택 진공 소터 · SMC 밸브', pos: new THREE.Vector3(0.45, 2.74, 0.05) },
    { label: 'BIN1 PASS (3개 드롭)', pos: new THREE.Vector3(BIN_META[0].bayX, 0.96, 0.68) },
    { label: 'BIN2 RETEST (2개)', pos: new THREE.Vector3(BIN_META[1].bayX, 1.18, 0.68) },
    { label: 'BIN3 FAIL (1개)', pos: new THREE.Vector3(BIN_META[2].bayX, 0.96, 0.68) },
  ];

  let localPhase = 0;
  let curtainPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [-0.45, 2.68, 5.15],
      target: [-0.14, 1.08, 0.0],
    },
    update(dt, { playing, speed, explodeFactor }) {
      if (playing) {
        const s = Math.min(speed, 4);
        localPhase = (localPhase + dt * 0.11 * s) % 1;
        curtainPhase = (curtainPhase + dt * 1.4 * s) % 1;
      }

      // Animate cool N2 air-curtain shimmer flowing downward at DESOAK exit portal
      curtainMat.opacity = 0.18 + Math.sin(curtainPhase * Math.PI * 2) * 0.06;
      for (let i = 0; i < curtainStreaks.length; i++) {
        const f = (curtainPhase + i * 0.17) % 1;
        curtainStreaks[i].position.y = 1.38 - f * 0.78;
      }

      // Full 6-Plunger Selective-Vacuum Sorting Choreography:
      // 0.00 - 0.18: All 6 plungers drop together at RIGHT DESOAK Test Tray -> vacuum-pick all 6 mixed-BIN chips!
      // 0.18 - 0.32: Transit across Bottom-Up Presence Vision + Buffer (FOV cone flashes!) -> arrive at BIN1 PASS
      // 0.32 - 0.48: Selective Drop @ BIN1 PASS (-0.24): ONLY 3 Green PASS plungers drop & release!
      // 0.48 - 0.66: Move to BIN2 RETEST (-1.14) -> ONLY 2 Amber RETEST plungers drop & release!
      // 0.66 - 0.84: Move to BIN3 FAIL (-2.04) -> ONLY 1 Red FAIL plunger drops & releases!
      // 0.84 - 1.00: High-speed return to RIGHT DESOAK Test Tray!

      let curX = srcX;
      let latchOpen = 0;
      let visionFlash = false;
      const plungerDrops = [0, 0, 0]; // per BIN index (0=PASS, 1=RETEST, 2=FAIL)
      const binReleased = [false, false, false];
      let pickedFromSource = false;
      let stepIndex = 0;
      let statusLabel = '';

      if (localPhase < 0.18) {
        curX = srcX;
        const down = smoothstep(0.0, 0.07, localPhase);
        const up = smoothstep(0.11, 0.18, localPhase);
        const gangDrop = down * (1 - up) * 0.56;
        plungerDrops[0] = gangDrop;
        plungerDrops[1] = gangDrop;
        plungerDrops[2] = gangDrop;
        latchOpen = smoothstep(0.0, 0.06, localPhase) * (1 - smoothstep(0.12, 0.18, localPhase));
        pickedFromSource = localPhase >= 0.09;
        stepIndex = localPhase < 0.09 ? 0 : 1;
        statusLabel =
          localPhase < 0.09
            ? '1. 우측 DESOAK 출구 래치 개방 · 6-노즐 동시 접근'
            : '2. 혼합 BIN 6개 패키지 동시 진공 흡착 (PASS 3 · RT 2 · FAIL 1)';
      } else if (localPhase < 0.32) {
        const move = smoothstep(0.18, 0.32, localPhase);
        curX = THREE.MathUtils.lerp(srcX, BIN_META[0].bayX, move);
        pickedFromSource = true;
        visionFlash = curX > 0.15 && curX < 1.02;
        stepIndex = 1;
        statusLabel = visionFlash
          ? '2. 하부 존재 비전 스캔 통과 · BIN별 노즐 매핑 확인'
          : '3. BIN1 PASS 최단 동선 고속 이송';
      } else if (localPhase < 0.48) {
        curX = BIN_META[0].bayX;
        pickedFromSource = true;
        const down = smoothstep(0.32, 0.38, localPhase);
        const up = smoothstep(0.42, 0.48, localPhase);
        plungerDrops[0] = down * (1 - up) * 0.52; // ONLY PASS plungers drop!
        binReleased[0] = localPhase >= 0.4;
        stepIndex = 2;
        statusLabel = '3. 선택 진공 해제 — BIN1 PASS 3개 노즐만 독립 하강 적재';
      } else if (localPhase < 0.66) {
        const move = smoothstep(0.48, 0.55, localPhase);
        curX = THREE.MathUtils.lerp(BIN_META[0].bayX, BIN_META[1].bayX, move);
        pickedFromSource = true;
        binReleased[0] = true;
        const down = smoothstep(0.55, 0.6, localPhase);
        const up = smoothstep(0.62, 0.66, localPhase);
        plungerDrops[1] = down * (1 - up) * 0.52; // ONLY RETEST plungers drop!
        binReleased[1] = localPhase >= 0.61;
        stepIndex = 2;
        statusLabel = '3. 선택 진공 해제 — BIN2 RETEST 2개 노즐만 독립 하강 적재';
      } else if (localPhase < 0.84) {
        const move = smoothstep(0.66, 0.73, localPhase);
        curX = THREE.MathUtils.lerp(BIN_META[1].bayX, BIN_META[2].bayX, move);
        pickedFromSource = true;
        binReleased[0] = true;
        binReleased[1] = true;
        const down = smoothstep(0.73, 0.78, localPhase);
        const up = smoothstep(0.8, 0.84, localPhase);
        plungerDrops[2] = down * (1 - up) * 0.52; // ONLY FAIL plunger drops!
        binReleased[2] = localPhase >= 0.79;
        stepIndex = 2;
        statusLabel = '3. 선택 진공 해제 — BIN3 FAIL 1개 노즐만 독립 하강 격리';
      } else {
        const ret = smoothstep(0.84, 0.98, localPhase);
        curX = THREE.MathUtils.lerp(BIN_META[2].bayX, srcX, ret);
        pickedFromSource = localPhase < 0.96;
        binReleased[0] = true;
        binReleased[1] = true;
        binReleased[2] = true;
        stepIndex = 3;
        statusLabel = '4. BIN 스태커 인덱싱 & 6-노즐 헤드 우측 고속 복귀';
      }

      sortCarriage.position.x = curX;
      dragChain.update(curX);

      // Buffer shuttle subtle reciprocating slide
      bufShuttle.position.x = bufVisX + Math.sin(localPhase * Math.PI * 4) * 0.08;
      bufPad.position.x = bufShuttle.position.x;

      // Bottom-Up Presence Vision flashes bright cyan as gang head flies over it!
      visRingMat.emissiveIntensity = visionFlash ? 2.5 : 0.65;
      visConeMat.opacity = visionFlash ? 0.34 : 0.08;

      // Latch Opener & latches animate on pick
      openerPins.position.y = latchOpen * 0.13;
      for (const lp of latches) lp.rotation.z = latchOpen * 0.65;

      // Update each of the 6 independent plungers, carried chips, and per-channel BIN SMC valve LEDs!
      for (const p of plungers) {
        const held = pickedFromSource && !binReleased[p.binIdx];
        p.group.position.y = -plungerDrops[p.binIdx];
        p.chip.visible = held;

        if (held) {
          p.ringMat.color.setHex(p.binMeta.hex);
          p.ringMat.emissive.setHex(p.binMeta.hex);
          p.ringMat.emissiveIntensity = 1.9;
          p.smcLedMat.color.setHex(p.binMeta.hex);
          p.smcLedMat.emissive.setHex(p.binMeta.hex);
          p.smcLedMat.emissiveIntensity = 2.0;
        } else {
          p.ringMat.color.setHex(0x334155);
          p.ringMat.emissive.setHex(0x0f172a);
          p.ringMat.emissiveIntensity = 0.2;
          p.smcLedMat.color.setHex(0x334155);
          p.smcLedMat.emissive.setHex(0x0f172a);
          p.smcLedMat.emissiveIntensity = 0.15;
        }
      }

      // Source chips visible until picked
      for (const sc of sourceChips) {
        sc.mesh.visible = !pickedFromSource;
      }

      // Reveal sorted BIN chips in each bay as that BIN grade is selectively released!
      const batchCounts = [binReleased[0] ? 3 : 0, binReleased[1] ? 2 : 0, binReleased[2] ? 1 : 0];
      for (let b = 0; b < binBays.length; b++) {
        const bay = binBays[b];
        const filled = batchCounts[b];
        for (let s = 0; s < bay.placedChips.length; s++) {
          bay.placedChips[s].visible = s < filled + 1;
        }
        const activeDrop = plungerDrops[b] > 0.15 && curX < 0.1;
        bay.elevator.position.y = bay.baseY - filled * 0.014 + (activeDrop ? -0.028 : 0);
        bay.ledMat.emissiveIntensity = activeDrop ? 2.5 : 0.95;
      }

      applyExplodeFactor(root, explodeFactor);

      return {
        stepIndex,
        statusLabel,
        telemetry: `6-노즐 선택 진공 · PASS ${batchCounts[0]}/3 · RT ${batchCounts[1]}/2 · FAIL ${batchCounts[2]}/1`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
