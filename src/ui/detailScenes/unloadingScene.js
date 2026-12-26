import * as THREE from 'three';
import {
  createDetailMaterials,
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
 * Zone 5: 언로딩부 (RIGHT DESOAK Exit Test Tray -> Selective Sorting P&P -> LEFT-to-CENTER Multi-BIN Stockers)
 * Matches actual machine layout 100%:
 *  - RIGHT (X = +1.50): DESOAK Chamber Exit Portal (with N2 Air-Curtain Arch) feeding the Desoaked Metallic 512P Test Tray
 *    populated with color-coded tested BGA packages: Emerald Green (BIN1 PASS), Amber (BIN2 RETEST), Crimson Red (BIN3 FAIL)
 *  - LEFT-to-CENTER: 3 Open-Front Multi-BIN Customer Tray Bays + Mini Elevators:
 *      * BIN1 PASS   @ X = -0.24 (closest to DESOAK exit Test Tray -> shortest travel for ~90%+ Pass yield!)
 *      * BIN2 RETEST @ X = -1.14
 *      * BIN3 FAIL   @ X = -2.04
 */
export function createUnloadingScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.48, 0));

  // Main machine bed
  const deck = makeRoundedBox(5.05, 0.14, 2.45, 0.025, 3, mats.chassisDark);
  deck.position.set(-0.08, 0.07, 0);
  root.add(deck);

  // BIN definitions (ordered right-to-left: PASS closest to DESOAK exit Test Tray!)
  const BIN_META = [
    { key: 'pass', label: 'BIN1 PASS', hex: 0x22c55e, mat: mats.binPass, ledMat: mats.ledGreen, bayX: -0.24 },
    { key: 'retest', label: 'BIN2 RETEST', hex: 0xf59e0b, mat: mats.binRetest, ledMat: mats.ledAmber, bayX: -1.14 },
    { key: 'fail', label: 'BIN3 FAIL', hex: 0xef4444, mat: mats.binFail, ledMat: mats.ledRed, bayX: -2.04 },
  ];

  // === 1. RIGHT (X = +1.50): DESOAK Exit Portal (N2 Air-Curtain Arch) + Desoaked Test Tray + Latch Opener ===
  const srcX = 1.5;
  const trayY = 0.62;

  // DESOAK Chamber Exit Portal / N2 Air-Curtain Arch directly behind the unloading Test Tray!
  const desoakPortal = new THREE.Group();
  const portalZ = -0.96;

  // Insulated chamber exit arch legs + upper thermal hood (clears overhead gantry beam at Y=2.28 cleanly)
  const archLeft = makeRoundedBox(0.14, 1.44, 0.36, 0.016, 2, mats.insulationWall);
  archLeft.position.set(srcX - 0.78, 0.86, portalZ);
  const archRight = archLeft.clone();
  archRight.position.x = srcX + 0.78;
  const archLintel = makeRoundedBox(1.72, 0.24, 0.42, 0.018, 2, mats.chassisLight);
  archLintel.position.set(srcX, 1.62, portalZ);
  const archBrandStripe = makeBox(1.74, 0.055, 0.04, mats.brandAccent);
  archBrandStripe.position.set(srcX, 1.68, portalZ + 0.2);

  // Inner stainless N2 air-knife nozzle bar under lintel
  const airKnife = makeRoundedBox(1.42, 0.065, 0.14, 0.01, 2, mats.stainless);
  airKnife.position.set(srcX, 1.47, portalZ + 0.12);
  const n2Pipe = makeCyl(0.032, 0.032, 1.56, 14, mats.pneumaticBlue);
  n2Pipe.rotation.z = Math.PI / 2;
  n2Pipe.position.set(srcX, 1.78, portalZ + 0.06);

  // Translucent cool-neutral N2 Air-Curtain shimmer sheet + animated flow bars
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

  // Exit conveyor guide rails bridging from DESOAK portal forward under the Desoaked Test Tray
  for (const rx of [-0.66, 0.66]) {
    const exitRail = makeRoundedBox(0.065, 0.055, 1.08, 0.008, 2, mats.brightAlum);
    exitRail.position.set(srcX + rx, trayY - 0.065, -0.58);
    desoakPortal.add(exitRail);
  }

  // Glowing cyan directional exit arrow strip on deck exiting DESOAK (+Z toward front)
  const exitLedMat = mats.ledCyan.clone();
  for (let i = 0; i < 3; i++) {
    const led = makeBox(0.24, 0.015, 0.045, exitLedMat);
    led.position.set(srcX, 0.15, -0.94 + i * 0.14);
    desoakPortal.add(led);
  }

  desoakPortal.add(archLeft, archRight, archLintel, archBrandStripe, airKnife, n2Pipe, curtainSheet);
  root.add(wrapExplodable(desoakPortal, 0.35, 0.08, -0.38));

  // Latch Opener under Test Tray (RIGHT side)
  const openerGroup = new THREE.Group();
  const openerBase = makeRoundedBox(1.36, 0.12, 1.48, 0.015, 2, mats.chassisDark);
  openerBase.position.set(srcX, 0.22, 0);
  const openerPins = new THREE.Group();
  const openerPlate = makeRoundedBox(1.16, 0.05, 1.3, 0.01, 2, mats.brass);
  openerPlate.position.set(srcX, 0.32, 0);
  openerPins.add(openerPlate);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const pin = makeCyl(0.016, 0.016, 0.22, 10, mats.chrome);
      pin.position.set(srcX - 0.36 + c * 0.36, 0.44, -0.38 + r * 0.38);
      openerPins.add(pin);
    }
  }
  openerGroup.add(openerBase, openerPins);
  root.add(wrapExplodable(openerGroup, 0.35, -0.32, 0.15));

  // Desoaked Metallic 512P Test Tray Carrier (RIGHT side)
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

  // 3×3 Tested BGA Chips with BIN Grades (6 PASS, 2 RETEST, 1 FAIL)
  const chipSchedule = [
    { col: 0, row: 0, binIdx: 0 }, // PASS
    { col: 1, row: 0, binIdx: 0 }, // PASS
    { col: 2, row: 0, binIdx: 1 }, // RETEST
    { col: 0, row: 1, binIdx: 0 }, // PASS
    { col: 1, row: 1, binIdx: 2 }, // FAIL
    { col: 2, row: 1, binIdx: 0 }, // PASS
    { col: 0, row: 2, binIdx: 0 }, // PASS
    { col: 1, row: 2, binIdx: 1 }, // RETEST
    { col: 2, row: 2, binIdx: 0 }, // PASS
  ];

  const sourceChips = [];
  const latches = [];
  for (const item of chipSchedule) {
    const cx = srcX - 0.36 + item.col * 0.36;
    const cz = -0.38 + item.row * 0.38;
    const bin = BIN_META[item.binIdx];

    const chip = buildDetailedBGAChip({
      width: 0.25,
      depth: 0.2,
      height: 0.044,
      mats,
      showBalls: false,
      binMat: bin.mat,
    });
    chip.position.set(cx, trayY + 0.026, cz);
    srcTrayGroup.add(chip);
    sourceChips.push({ mesh: chip, pos: new THREE.Vector3(cx, trayY + 0.026, cz), binIdx: item.binIdx });

    // Micro-latch bar alongside each insert
    const lPivot = new THREE.Group();
    lPivot.position.set(cx - 0.14, trayY + 0.045, cz);
    const lClip = makeRoundedBox(0.06, 0.02, 0.12, 0.004, 2, mats.chrome);
    lClip.position.set(0.025, 0.015, 0);
    lPivot.add(lClip);
    srcTrayGroup.add(lPivot);
    latches.push(lPivot);
  }
  root.add(wrapExplodable(srcTrayGroup, 0.35, 0.14, 0.15));

  // === 2. LEFT-to-CENTER (3 Side-by-Side Open-Front Multi-BIN Customer Tray Bays + Mini Elevators) ===
  const binBays = [];
  const binGroup = new THREE.Group();

  for (let b = 0; b < BIN_META.length; b++) {
    const meta = BIN_META[b];
    const bay = new THREE.Group();
    bay.position.set(meta.bayX, 0, 0);

    // Open-front C-frame BIN stocker bay so stacked customer trays & sorted BIN chips are 100% visible!
    const sideWallL = makeRoundedBox(0.055, 0.62, 1.32, 0.01, 2, mats.chassisMid);
    sideWallL.position.set(-0.375, 0.44, 0);
    const sideWallR = sideWallL.clone();
    sideWallR.position.x = 0.375;
    const rearWall = makeRoundedBox(0.8, 0.62, 0.055, 0.01, 2, mats.chassisDark);
    rearWall.position.set(0, 0.44, -0.64);
    const baseDeck = makeRoundedBox(0.8, 0.06, 1.34, 0.01, 2, mats.chassisDark);
    baseDeck.position.set(0, 0.15, 0);

    // Glowing BIN status LED strip mounted on front base lip
    const ledMat = meta.ledMat.clone();
    const ledBar = makeRoundedBox(0.72, 0.065, 0.065, 0.012, 2, ledMat);
    ledBar.position.set(0, 0.2, 0.66);

    // Vertical guide post behind mini BIN elevator
    const guidePost = makeCyl(0.024, 0.024, 0.76, 12, mats.chrome);
    guidePost.position.set(0, 0.5, -0.58);

    // Rising/lowering mini BIN elevator platform carrying a 3-tray customer stack + top receiving tray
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

    // Pre-build 6 placed chip slots inside this BIN's top tray (1st slot pre-seeded + rest revealed live!)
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

  // === 3. Overhead High-Speed Sorting Picker Head (Spanning RIGHT DESOAK Exit -> LEFT BIN Bays) ===
  const gantryGroup = new THREE.Group();
  for (const gx of [-2.46, 2.34]) {
    const col = makeRoundedBox(0.14, 2.34, 0.18, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.24, -0.82);
    gantryGroup.add(col);
  }
  const xBeam = makeRoundedBox(4.96, 0.2, 0.24, 0.02, 2, isM62 ? mats.chassisLight : mats.brushedAlum);
  xBeam.position.set(-0.06, 2.32, -0.8);
  const beamAccent = makeBox(4.88, 0.045, 0.25, mats.brandAccent);
  beamAccent.position.set(-0.06, 2.38, -0.8);
  const xRail = buildLinearRail({ length: 4.72, width: 0.075, height: 0.05, mats });
  xRail.position.set(-0.06, 2.2, -0.7);
  xRail.rotation.x = Math.PI / 2;
  gantryGroup.add(xBeam, beamAccent, xRail);

  // Sorting X-Carriage + Y-Arm
  const sortCarriage = new THREE.Group();
  const cBlock = makeRoundedBox(0.46, 0.3, 0.3, 0.018, 2, mats.chassisDark);
  cBlock.position.set(0, 2.28, -0.66);
  const yRailArm = makeRoundedBox(0.22, 0.14, 1.56, 0.016, 2, isM62 ? mats.brandAccent : mats.brightAlum);
  yRailArm.position.set(0, 2.24, 0.0);
  sortCarriage.add(cBlock, yRailArm);

  // Moving Y-Z Sorting Nozzle Head
  const sortHead = new THREE.Group();
  const headBody = makeRoundedBox(0.32, 0.34, 0.32, 0.018, 2, mats.brushedAlum);
  headBody.position.y = 1.98;
  const nozzleShaft = makeCyl(0.036, 0.03, 0.56, 16, mats.stainless);
  nozzleShaft.position.y = 1.58;
  const suctionCup = makeCyl(0.024, 0.052, 0.08, 16, mats.vacuumTip);
  suctionCup.position.y = 1.28;

  // Dynamic Nozzle Status LED Ring + Beacon (changes color live: Green / Amber / Red!)
  const statusLedMat = mats.ledCyan.clone();
  const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 12, 24), statusLedMat);
  nozzleRing.rotation.x = Math.PI / 2;
  nozzleRing.position.y = 1.7;
  const headBeacon = makeRoundedBox(0.34, 0.065, 0.34, 0.01, 2, statusLedMat);
  headBeacon.position.y = 2.12;

  // Blue vacuum supply hose
  const vacHose = makeTube(
    [
      [0, 2.14, 0],
      [0.14, 2.38, -0.1],
      [0.22, 2.34, -0.45],
    ],
    0.018,
    mats.pneumaticBlue,
    18,
    8
  );

  // Carried chip on the nozzle tip (top cap dynamically tints to active BIN grade)
  const carriedChipGroup = new THREE.Group();
  carriedChipGroup.position.y = 1.198;
  const carriedBody = buildDetailedBGAChip({
    width: 0.25,
    depth: 0.2,
    height: 0.044,
    mats,
    showBalls: true,
    ballCols: 4,
    ballRows: 3,
  });
  const carriedCapMat = mats.binPass.clone();
  const carriedCap = makeRoundedBox(0.2, 0.014, 0.15, 0.004, 2, carriedCapMat);
  carriedCap.position.y = 0.05;
  carriedChipGroup.add(carriedBody, carriedCap);
  carriedChipGroup.visible = false;

  sortHead.add(headBody, nozzleShaft, suctionCup, nozzleRing, headBeacon, vacHose, carriedChipGroup);
  sortCarriage.add(sortHead);
  gantryGroup.add(sortCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.56, -0.22));

  const callouts = [
    { label: 'DESOAK 출구 (N2 에어커튼)', pos: new THREE.Vector3(srcX, 1.88, portalZ + 0.1) },
    { label: '디소크 완료 테스트 트레이', pos: new THREE.Vector3(srcX, 0.86, 0.72) },
    { label: '래치 오프너', pos: new THREE.Vector3(srcX, 0.28, 0.72) },
    { label: isM62 ? '복합 암 소팅 헤드 (BIN LED)' : '리니어 소팅 피커 (BIN LED)', pos: new THREE.Vector3(0.45, 2.48, 0.1) },
    { label: 'BIN1 PASS (양품 · 최단 동선)', pos: new THREE.Vector3(BIN_META[0].bayX, 0.96, 0.68) },
    { label: 'BIN2 RETEST (재검)', pos: new THREE.Vector3(BIN_META[1].bayX, 0.96, 0.68) },
    { label: 'BIN3 FAIL (불량)', pos: new THREE.Vector3(BIN_META[2].bayX, 0.96, 0.68) },
  ];

  // Sequence of 6 sorting transfers per visual loop: PASS -> PASS -> RETEST -> PASS -> FAIL -> PASS
  const sortOrder = [0, 1, 2, 3, 4, 5];
  let loopProgress = 0;
  let curtainPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [-0.45, 2.55, 4.75],
      target: [-0.18, 1.02, 0.0],
    },
    update(dt, { playing, speed, explodeFactor }) {
      if (playing) {
        const s = Math.min(speed, 4);
        loopProgress = (loopProgress + dt * 0.58 * s) % sortOrder.length;
        curtainPhase = (curtainPhase + dt * 1.4 * s) % 1;
      }

      // Animate cool N2 air-curtain shimmer flowing downward at DESOAK exit portal
      curtainMat.opacity = 0.18 + Math.sin(curtainPhase * Math.PI * 2) * 0.06;
      for (let i = 0; i < curtainStreaks.length; i++) {
        const f = (curtainPhase + i * 0.17) % 1;
        curtainStreaks[i].position.y = 1.38 - f * 0.78;
      }

      const activeJobIdx = Math.floor(loopProgress);
      const t = loopProgress - activeJobIdx;
      const chipRecord = sourceChips[sortOrder[activeJobIdx]];
      const binIdx = chipRecord.binIdx;
      const binMeta = BIN_META[binIdx];

      // Determine target pocket in that BIN bay
      let binSlotIdx = 0;
      for (let j = 0; j < activeJobIdx; j++) {
        if (sourceChips[sortOrder[j]].binIdx === binIdx) binSlotIdx++;
      }
      const targetBay = binBays[binIdx];
      const targetLocal = targetBay.placedChips[(binSlotIdx + 1) % targetBay.placedChips.length].position;
      const destX = binMeta.bayX + targetLocal.x;
      const destZ = targetLocal.z;

      let curX = chipRecord.pos.x;
      let curZ = chipRecord.pos.z;
      let dropAmt = 0;
      let carrying = false;
      let latchOpen = 0;
      let stepIndex = 1;
      let statusLabel = '';

      if (t < 0.18) {
        const p = smoothstep(0.0, 0.18, t);
        curX = chipRecord.pos.x;
        curZ = chipRecord.pos.z;
        dropAmt = p * 0.54;
        latchOpen = smoothstep(0.0, 0.12, t);
        stepIndex = 0;
        statusLabel = `1. 우측 DESOAK 출구 래치 개방 · ${binMeta.label} 선별 접근`;
      } else if (t < 0.34) {
        const up = smoothstep(0.18, 0.34, t);
        curX = chipRecord.pos.x;
        curZ = chipRecord.pos.z;
        dropAmt = (1 - up) * 0.54;
        carrying = true;
        latchOpen = 1 - smoothstep(0.22, 0.34, t);
        stepIndex = 1;
        statusLabel = `2. ${binMeta.label} 패키지 진공 흡착`;
      } else if (t < 0.66) {
        const move = smoothstep(0.34, 0.66, t);
        curX = THREE.MathUtils.lerp(chipRecord.pos.x, destX, move);
        curZ = THREE.MathUtils.lerp(chipRecord.pos.z, destZ, move);
        dropAmt = 0;
        carrying = true;
        stepIndex = 2;
        statusLabel = `3. ${binMeta.label} 전용 베이로 고속 분류 이송`;
      } else if (t < 0.84) {
        const down = smoothstep(0.66, 0.82, t);
        curX = destX;
        curZ = destZ;
        dropAmt = down * 0.52;
        carrying = t < 0.8;
        stepIndex = 2;
        statusLabel = `3. ${binMeta.label} 고객 트레이 포켓 안착`;
      } else {
        const up = smoothstep(0.84, 1.0, t);
        curX = destX;
        curZ = destZ;
        dropAmt = (1 - up) * 0.52;
        carrying = false;
        stepIndex = 3;
        statusLabel = '4. BIN 카운트 갱신 & 스태커 인덱싱';
      }

      sortCarriage.position.x = curX;
      sortHead.position.z = curZ;
      sortHead.position.y = -dropAmt;

      openerPins.position.y = latchOpen * 0.13;
      for (const lp of latches) {
        lp.rotation.z = latchOpen * 0.65;
      }

      carriedChipGroup.visible = carrying;
      if (carrying) {
        carriedCapMat.color.setHex(binMeta.hex);
        carriedCapMat.emissive.setHex(binMeta.hex);
        statusLedMat.color.setHex(binMeta.hex);
        statusLedMat.emissive.setHex(binMeta.hex);
        statusLedMat.emissiveIntensity = 1.9;
      } else {
        statusLedMat.color.setHex(0x38bdf8);
        statusLedMat.emissive.setHex(0x38bdf8);
        statusLedMat.emissiveIntensity = 0.65;
      }

      const counts = [0, 0, 0];
      for (let i = 0; i < sourceChips.length; i++) {
        const jobIdx = sortOrder.indexOf(i);
        if (jobIdx === -1) {
          sourceChips[i].mesh.visible = true;
        } else if (jobIdx < activeJobIdx) {
          sourceChips[i].mesh.visible = false;
          counts[sourceChips[i].binIdx]++;
        } else if (jobIdx === activeJobIdx) {
          sourceChips[i].mesh.visible = t < 0.18;
          if (t >= 0.8) counts[sourceChips[i].binIdx]++;
        } else {
          sourceChips[i].mesh.visible = true;
        }
      }

      for (let b = 0; b < binBays.length; b++) {
        const bay = binBays[b];
        const filled = counts[b];
        for (let s = 0; s < bay.placedChips.length; s++) {
          bay.placedChips[s].visible = s < filled + 1;
        }
        const justDropped = b === binIdx && t >= 0.78 && t <= 0.96;
        bay.elevator.position.y = bay.baseY - filled * 0.015 + (justDropped ? -0.025 : 0);
        bay.ledMat.emissiveIntensity = justDropped ? 2.4 : 0.95;
      }

      applyExplodeFactor(root, explodeFactor);

      return {
        stepIndex,
        statusLabel,
        telemetry: `우측 DESOAK 출구 → PASS: ${counts[0]} · RETEST: ${counts[1]} · FAIL: ${counts[2]}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
