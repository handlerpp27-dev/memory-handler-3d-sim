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
  buildMagLevDeck,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 5: 언로딩부 (RIGHT DESOAK Exit Test Tray -> 2×3 Selective-Vacuum Gang Sorting Head -> LEFT-to-CENTER Multi-BIN Stockers)
 * Live 4-Tier Mechatronics Hardware Morphing (removed / baseline / available / future):
 *  - gantry_drive: belt-stepper vs OEM vs emerald linear motor vs violet-cyan 6-DOF MagLev hovering 3BIN auto-routing shuttle!
 *  - nozzle_z_pitch: chunky grey pneumatic sleeves vs OEM vs emerald VCM coils vs violet µN piezo nozzles!
 *  - vacuum_valve_sensor: single grey shared switch vs OEM SMC bank vs emerald MEMS bar vs glowing 0.4ms nozzle-tip piezo collars!
 *  - vision_autoteach: OEM baseline & removed have NO inline vision (UL Buffer Shuttle + compact optical fiber/vacuum check bracket only);
 *      available reveals emerald 200fps CoaXPress OTF inspection window; future reveals violet-cyan AI 3D defect verification scan!
 *  - traceability_rfid_2d: hidden tags vs emerald FRAM RFID wave arches vs violet-cyan laser digital-twin tracking beams!
 */
export function createUnloadingScene({ machineId = 'm6242p', tiers: initialTiers = {} } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.58, 0));

  const deck = makeRoundedBox(5.24, 0.14, 2.52, 0.025, 3, mats.chassisDark);
  deck.position.set(-0.04, 0.07, 0);
  root.add(deck);

  // [FUTURE: gantry_drive] Illuminated Violet-Cyan 6-DOF MagLev Planar Stator Deck across unloading plane!
  const magLevDeck = buildMagLevDeck({ width: 5.06, depth: 2.34, y: 0.155, mats });
  magLevDeck.visible = false;
  root.add(magLevDeck);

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

  // Desoaked Metallic 512P Test Tray Carrier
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

  const gangLayout = [
    { col: 0, row: 0, binIdx: 0 },
    { col: 1, row: 0, binIdx: 0 },
    { col: 0, row: 1, binIdx: 1 },
    { col: 1, row: 1, binIdx: 0 },
    { col: 0, row: 2, binIdx: 2 },
    { col: 1, row: 2, binIdx: 1 },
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

  // === 2. CENTER-RIGHT (X = +0.56): Authentic OEM Unloader Buffer Shuttle + Compact Optical Fiber/Vacuum-Check Bracket ===
  // (Bottom-up inline inspection vision optics are COMPLETELY HIDDEN in OEM baseline/removed and revealed ONLY on upgrade!)
  const bufVisX = 0.56;
  const bufVisGroup = new THREE.Group();

  // Authentic OEM Unloader Buffer Shuttle (UL Buffer)
  const bufRail = buildLinearRail({ length: 0.62, width: 0.06, height: 0.04, mats });
  bufRail.position.set(bufVisX, 0.16, 0.42);
  const bufShuttle = makeRoundedBox(0.54, 0.085, 0.58, 0.012, 2, mats.brightAlum);
  bufShuttle.position.set(bufVisX, 0.255, 0.42);
  const bufPad = makeBox(0.44, 0.022, 0.46, mats.peekInsert);
  bufPad.position.set(bufVisX, 0.305, 0.42);
  const bufLed = makeBox(0.14, 0.018, 0.025, mats.ledGreen);
  bufLed.position.set(bufVisX, 0.265, 0.715);
  bufVisGroup.add(bufRail, bufShuttle, bufPad, bufLed);

  // Authentic OEM Compact Optical Fiber / Vacuum-Check Sensor Bracket (NO vision camera, NO glowing blue FOV cone!)
  const fiberSensorGroup = new THREE.Group();
  const fBase = makeRoundedBox(0.52, 0.12, 0.42, 0.012, 2, mats.chassisDark);
  fBase.position.set(bufVisX, 0.2, -0.26);
  const fBracketL = makeRoundedBox(0.045, 0.24, 0.06, 0.006, 2, mats.stainless);
  fBracketL.position.set(bufVisX - 0.18, 0.36, -0.26);
  const fBracketR = fBracketL.clone();
  fBracketR.position.x = bufVisX + 0.18;
  const fCrossBar = makeRoundedBox(0.42, 0.036, 0.048, 0.006, 2, mats.chassisMid);
  fCrossBar.position.set(bufVisX, 0.44, -0.26);
  // Compact twin optical fiber amplifier + vacuum-check manifold block
  const fAmpBody = makeRoundedBox(0.16, 0.09, 0.18, 0.008, 2, mats.darkMatte);
  fAmpBody.position.set(bufVisX, 0.305, -0.26);
  const fHeadL = makeCyl(0.014, 0.014, 0.065, 10, mats.brass);
  fHeadL.position.set(bufVisX - 0.14, 0.47, -0.26);
  const fHeadR = makeCyl(0.014, 0.014, 0.065, 10, mats.brass);
  fHeadR.position.set(bufVisX + 0.14, 0.47, -0.26);
  const fCheckLedMat = mats.ledGreen.clone();
  fCheckLedMat.emissiveIntensity = 0.65;
  const fCheckLed = makeBox(0.08, 0.018, 0.022, fCheckLedMat);
  fCheckLed.position.set(bufVisX, 0.32, -0.165);
  const fFiberTube = makeTube(
    [
      [bufVisX - 0.14, 0.44, -0.26],
      [bufVisX - 0.08, 0.36, -0.29],
      [bufVisX - 0.03, 0.31, -0.27],
    ],
    0.007,
    mats.rubberBlack,
    10,
    6
  );
  const fFiberTubeR = makeTube(
    [
      [bufVisX + 0.14, 0.44, -0.26],
      [bufVisX + 0.08, 0.36, -0.29],
      [bufVisX + 0.03, 0.31, -0.27],
    ],
    0.007,
    mats.rubberBlack,
    10,
    6
  );
  fiberSensorGroup.add(
    fBase,
    fBracketL,
    fBracketR,
    fCrossBar,
    fAmpBody,
    fHeadL,
    fHeadR,
    fCheckLed,
    fFiberTube,
    fFiberTubeR
  );
  bufVisGroup.add(fiberSensorGroup);

  // [UPGRADE ONLY: vision_autoteach = 'available' | 'future'] Bottom-Up Inline Inspection Vision Optics
  const visOpticsGroup = new THREE.Group();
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
    color: 0x34d399,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const visCone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.62, 20, 1, true), visConeMat);
  visCone.position.set(bufVisX, 0.85, -0.26);

  // [AVAILABLE: vision_autoteach] Emerald 200fps CoaXPress OTF Trim Frame & High-Speed Strobe Bars
  const visAvailExtras = new THREE.Group();
  const avTrimF = makeBox(0.6, 0.03, 0.036, mats.availEmerald);
  avTrimF.position.set(bufVisX, 0.505, 0.08);
  const avTrimB = avTrimF.clone();
  avTrimB.position.z = -0.6;
  const avStrobeL = makeBox(0.032, 0.028, 0.56, mats.availGlow);
  avStrobeL.position.set(bufVisX - 0.27, 0.555, -0.26);
  const avStrobeR = avStrobeL.clone();
  avStrobeR.position.x = bufVisX + 0.27;
  visAvailExtras.add(avTrimF, avTrimB, avStrobeL, avStrobeR);
  visAvailExtras.visible = false;

  // [FUTURE: vision_autoteach] Unloader BGA Witness-Mark (접촉흔) Closed-Loop Vision Gate
  // + Animated Glowing Cyan-Violet Feedback Arc back to Right Test/Exit Portal (512P Piezo Press & Selective Laser Cleaner)!
  const visFutureExtras = new THREE.Group();
  const ftFrame = makeRoundedBox(0.68, 0.045, 0.78, 0.01, 2, mats.futureViolet);
  ftFrame.position.set(bufVisX, 0.505, -0.26);
  // Dual angled telecentric darkfield witness-mark illuminator bars
  const ftDarkL = makeBox(0.036, 0.032, 0.62, mats.futureCyan);
  ftDarkL.position.set(bufVisX - 0.3, 0.555, -0.26);
  const ftDarkR = ftDarkL.clone();
  ftDarkR.position.x = bufVisX + 0.3;
  const ftHoloRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 10, 32), mats.futureCyan);
  ftHoloRing.rotation.x = Math.PI / 2;
  ftHoloRing.position.set(bufVisX, 0.66, -0.26);
  const ftScanPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.64), mats.futureHoloViolet);
  ftScanPlane.rotation.x = -Math.PI / 2;
  ftScanPlane.position.set(bufVisX, 0.82, -0.26);

  // Closed-Loop Feedback Arc (Witness-Mark Vision Gate -> Right Test/Exit Portal: 512P piezo leveling & selective UV laser!)
  const feedbackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(bufVisX, 0.72, -0.26),
    new THREE.Vector3(bufVisX + 0.34, 1.56, -0.48),
    new THREE.Vector3(srcX - 0.24, 1.88, -0.74),
    new THREE.Vector3(srcX, 1.54, portalZ + 0.16),
  ]);
  const feedbackOuterMat = new THREE.MeshBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const feedbackInnerMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const feedbackArcOuter = new THREE.Mesh(new THREE.TubeGeometry(feedbackCurve, 36, 0.017, 10, false), feedbackOuterMat);
  const feedbackArcInner = new THREE.Mesh(new THREE.TubeGeometry(feedbackCurve, 36, 0.007, 8, false), feedbackInnerMat);

  // Traveling glowing telemetry pulse spheres along the closed-loop arc (pre-allocated!)
  const feedbackPulseGeo = new THREE.SphereGeometry(0.036, 12, 12);
  const feedbackPulseMat = makeEmissiveMat(0x22d3ee, 2.4);
  const feedbackPulses = [];
  for (let i = 0; i < 4; i++) {
    const pMesh = new THREE.Mesh(feedbackPulseGeo, feedbackPulseMat);
    visFutureExtras.add(pMesh);
    feedbackPulses.push(pMesh);
  }
  const feedbackTargetRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 10, 28), mats.futureCyan);
  feedbackTargetRing.position.set(srcX, 1.54, portalZ + 0.18);

  visFutureExtras.add(
    ftFrame,
    ftDarkL,
    ftDarkR,
    ftHoloRing,
    ftScanPlane,
    feedbackArcOuter,
    feedbackArcInner,
    feedbackTargetRing
  );
  visFutureExtras.visible = false;

  visOpticsGroup.add(visBox, visLens, visRing, visGlass, visCone, visAvailExtras, visFutureExtras);
  visOpticsGroup.visible = false; // Completely hidden in OEM baseline & removed!
  bufVisGroup.add(visOpticsGroup);

  root.add(wrapExplodable(bufVisGroup, 0.08, -0.18, 0.32));

  // === 3. LEFT-to-CENTER (3 Side-by-Side Open-Front Multi-BIN Customer Tray Bays + Traceability RFID/Laser) ===
  const binBays = [];
  const binGroup = new THREE.Group();
  const rfidAvailArches = [];
  const rfidFutureReticles = [];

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

    // [AVAILABLE: traceability_rfid_2d] Glowing Emerald FRAM RFID Wave Arch over each BIN bay!
    const rfidArch = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.016, 8, 28, Math.PI), mats.availGlow);
    rfidArch.position.set(0, 0.74, 0.56);
    rfidArch.visible = false;
    bay.add(rfidArch);
    rfidAvailArches.push(rfidArch);

    // [FUTURE: traceability_rfid_2d] Violet-Cyan Laser Digital-Twin Reticle Ring hovering over BIN bay!
    const fReticle = new THREE.Group();
    const rRing = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.28, 24), mats.futureCyan);
    rRing.rotation.x = -Math.PI / 2;
    rRing.position.set(0, 0.92, 0);
    const rBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.26, 0.42, 16, 1, true), mats.futureHoloViolet);
    rBeam.position.set(0, 1.12, 0);
    fReticle.add(rRing, rBeam);
    fReticle.visible = false;
    bay.add(fReticle);
    rfidFutureReticles.push(fReticle);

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

  // [FUTURE ONLY: vision_autoteach] Sweeping 2D DPM / 3D Pocket-Seating Zero-Mixup Scan Bar over BIN1/BIN2/BIN3 trays!
  const binFutureScanGroup = new THREE.Group();
  const binSpanCenter = -1.14;
  const binSpanW = 2.66;
  const scanBridgeY = 1.02;
  for (const sx of [binSpanCenter - binSpanW / 2, binSpanCenter + binSpanW / 2]) {
    const scanPost = makeRoundedBox(0.055, 0.9, 0.065, 0.008, 2, mats.futureViolet);
    scanPost.position.set(sx, 0.58, -0.62);
    const scanRail = makeRoundedBox(0.036, 0.036, 1.32, 0.006, 2, mats.stainless);
    scanRail.position.set(sx, scanBridgeY, 0);
    binFutureScanGroup.add(scanPost, scanRail);
  }
  const binScanCarriage = new THREE.Group();
  const scanBarBody = makeRoundedBox(binSpanW + 0.06, 0.055, 0.095, 0.01, 2, mats.futureViolet);
  scanBarBody.position.set(binSpanCenter, scanBridgeY + 0.02, 0);
  const scanBarLed = makeBox(binSpanW - 0.12, 0.018, 0.025, mats.futureCyan);
  scanBarLed.position.set(binSpanCenter, scanBridgeY - 0.012, 0.048);
  const binScanSheetMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const binScanSheet = new THREE.Mesh(new THREE.PlaneGeometry(binSpanW - 0.14, 0.48), binScanSheetMat);
  binScanSheet.position.set(binSpanCenter, scanBridgeY - 0.26, 0);
  binScanCarriage.add(scanBarBody, scanBarLed, binScanSheet);
  binFutureScanGroup.add(binScanCarriage);
  binFutureScanGroup.visible = false; // Completely hidden in baseline, removed, and available!
  binGroup.add(wrapExplodable(binFutureScanGroup, -0.32, 0.24, 0.22));

  root.add(binGroup);

  // === 4. Overhead OEM Portal (Hidden in Future MagLev Mode!) + 2×3 Selective-Vacuum Gang Head ===
  const gantryGroup = new THREE.Group();
  const mechPortal = new THREE.Group();
  for (const gx of [-2.48, 2.42]) {
    const col = makeRoundedBox(0.16, 2.48, 0.22, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.3, -0.82);
    mechPortal.add(col);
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
  mechPortal.add(xBeam, beamAccent, xRail, goldScale);

  // [REMOVED: gantry_drive] Belt-stepper block + amber warning
  const gantryRemovedGroup = new THREE.Group();
  const stepperBlk = makeRoundedBox(0.42, 0.26, 0.3, 0.016, 2, mats.removedGrey);
  stepperBlk.position.set(2.42, 2.42, -0.8);
  const warnLed = makeCyl(0.055, 0.055, 0.14, 14, mats.ledAmber);
  warnLed.position.set(2.42, 2.62, -0.8);
  gantryRemovedGroup.add(stepperBlk, warnLed);
  gantryRemovedGroup.visible = false;
  mechPortal.add(gantryRemovedGroup);

  // [AVAILABLE: gantry_drive] Glowing Emerald Coreless Linear-Motor Stator Track
  const gantryAvailGroup = new THREE.Group();
  const emTrack = makeBox(4.74, 0.09, 0.035, mats.availEmerald);
  emTrack.position.set(-0.03, 2.4, -0.66);
  const emStrip = makeBox(4.84, 0.03, 0.025, mats.availGlow);
  emStrip.position.set(-0.03, 2.56, -0.68);
  gantryAvailGroup.add(emTrack, emStrip);
  gantryAvailGroup.visible = false;
  mechPortal.add(gantryAvailGroup);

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
    mechPortal.add(copperInst);
  }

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
  mechPortal.add(dragChain.mesh);
  gantryGroup.add(mechPortal);

  // Sorting X-Carriage + Y-Arm + Wide 2×3 Gang Sorting Head
  const sortCarriage = new THREE.Group();
  const carriageArm = new THREE.Group();
  const cBlock = makeRoundedBox(0.58, 0.34, 0.32, 0.018, 2, mats.chassisDark);
  cBlock.position.set(0, 2.4, -0.66);
  const yRailArm = makeRoundedBox(0.42, 0.14, 1.46, 0.016, 2, isM62 ? mats.brandAccent : mats.brightAlum);
  yRailArm.position.set(0, 2.34, -0.04);
  carriageArm.add(cBlock, yRailArm);
  sortCarriage.add(carriageArm);

  const gangHead = new THREE.Group();
  const headPlate = makeRoundedBox(0.68, 0.14, 1.18, 0.018, 2, mats.brushedAlum);
  headPlate.position.y = 2.02;
  gangHead.add(headPlate);

  // [FUTURE: gantry_drive] Hovering MagLev 3BIN Auto-Routing Shuttle Cap & Plasma Levitation Ring!
  const magLevHeadPod = new THREE.Group();
  const mlCap = makeRoundedBox(0.84, 0.16, 1.32, 0.026, 3, mats.futureViolet);
  mlCap.position.y = 2.12;
  const mlRing = makeRoundedBox(0.92, 0.045, 1.38, 0.02, 2, mats.futureCyan);
  mlRing.position.y = 2.04;
  const mlField = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.5), mats.futurePlasma);
  mlField.rotation.x = -Math.PI / 2;
  mlField.position.y = 1.96;
  magLevHeadPod.add(mlCap, mlRing, mlField);
  magLevHeadPod.visible = false;
  gangHead.add(magLevHeadPod);

  // Top-mounted 6-Channel SMC Solenoid Valve Bank
  const smcBank = buildSmcValveBank({ channels: 6, length: 1.06, axis: 'z', mats, initialLedHex: 0x38bdf8 });
  smcBank.group.position.set(0, 2.13, 0);
  gangHead.add(smcBank.group);

  // [REMOVED: vacuum_valve_sensor] Single bulky grey shared pressure switch
  const vacRemovedSwitch = new THREE.Group();
  const swBox = makeRoundedBox(0.32, 0.18, 0.34, 0.016, 2, mats.removedGrey);
  swBox.position.y = 2.18;
  const swRed = makeBox(0.24, 0.036, 0.08, mats.removedWarn);
  swRed.position.set(0, 2.28, 0.12);
  vacRemovedSwitch.add(swBox, swRed);
  vacRemovedSwitch.visible = false;
  gangHead.add(vacRemovedSwitch);

  // [AVAILABLE: vacuum_valve_sensor] Glowing Emerald MEMS Pressure/Flow Bar
  const vacAvailBar = makeBox(0.04, 0.045, 1.02, mats.availGlow);
  vacAvailBar.position.set(0.11, 2.22, 0);
  vacAvailBar.visible = false;
  gangHead.add(vacAvailBar);

  // 6 Independent Z-Plungers with 4-tier visual sleeves!
  const plungers = [];
  for (let i = 0; i < gangLayout.length; i++) {
    const item = gangLayout[i];
    const bin = BIN_META[item.binIdx];
    const px = (item.col - 0.5) * gangPitchX;
    const pz = (item.row - 1) * gangPitchZ;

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

    // [REMOVED: nozzle_z_pitch] Chunky grey pneumatic cylinder
    const pneumSleeve = makeCyl(0.056, 0.056, 0.34, 12, mats.removedGrey);
    pneumSleeve.position.y = 1.72;
    pneumSleeve.visible = false;

    // [AVAILABLE: nozzle_z_pitch] Emerald VCM coil
    const vcmCoil = makeCyl(0.048, 0.048, 0.24, 16, mats.availEmerald);
    vcmCoil.position.y = 1.72;
    vcmCoil.visible = false;

    // [FUTURE: nozzle_z_pitch] Violet µN smart piezo nozzle
    const piezoStack = makeCyl(0.042, 0.036, 0.3, 16, mats.futureViolet);
    piezoStack.position.y = 1.68;
    piezoStack.visible = false;

    // [FUTURE: vacuum_valve_sensor] Glowing 0.4ms nozzle-tip piezo micro-valve collar!
    const piezoValveMat = makeEmissiveMat(0x22d3ee, 1.8);
    const piezoValveCollar = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 8, 18), piezoValveMat);
    piezoValveCollar.rotation.x = Math.PI / 2;
    piezoValveCollar.position.y = 1.38;
    piezoValveCollar.visible = false;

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

    pGroup.add(shaft, spring, pneumSleeve, vcmCoil, piezoStack, piezoValveCollar, suctionCup, ledRing, carriedChip);
    gangHead.add(pGroup);

    plungers.push({
      group: pGroup,
      chip: carriedChip,
      spring,
      pneumSleeve,
      vcmCoil,
      piezoStack,
      piezoValveCollar,
      piezoValveMat,
      hose,
      ringMat,
      smcLedMat: smcBank.ledMats[i],
      binIdx: item.binIdx,
      binMeta: bin,
    });
  }

  sortCarriage.add(gangHead);
  gantryGroup.add(sortCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.56, -0.22));

  const initVisionTier = initialTiers.vision_autoteach || 'baseline';
  const resolveBufCalloutLabel = (tier) =>
    tier === 'future'
      ? 'BGA 접촉흔(Witness Mark) AI · 512P 소켓 역추적'
      : tier === 'available'
      ? 'UL 버퍼 · CoaXPress 비전'
      : 'UL 버퍼 셔틀 (표준 비전 없음)';

  const bufCallout = {
    label: resolveBufCalloutLabel(initVisionTier),
    pos: new THREE.Vector3(bufVisX, 1.24, -0.1),
  };

  const callouts = [
    { label: isM62 ? 'Exit Chamber 출구 (N2 에어커튼)' : 'DESOAK 출구 (N2 에어커튼)', pos: new THREE.Vector3(srcX, 1.88, portalZ + 0.1) },
    { label: isM62 ? 'Exit 출고 테스트 트레이' : '디소크 테스트 트레이', pos: new THREE.Vector3(srcX, 0.86, 0.72) },
    bufCallout,
    { label: isM62 ? '6-노즐 선택 진공 복합 암 · SMC 밸브' : '6-노즐 선택 진공 소터 · SMC 밸브', pos: new THREE.Vector3(0.45, 2.74, 0.05) },
    { label: 'BIN1 PASS (3개 드롭)', pos: new THREE.Vector3(BIN_META[0].bayX, 0.96, 0.68) },
    { label: 'BIN2 RETEST (2개)', pos: new THREE.Vector3(BIN_META[1].bayX, 1.18, 0.68) },
    { label: 'BIN3 FAIL (1개)', pos: new THREE.Vector3(BIN_META[2].bayX, 0.96, 0.68) },
  ];

  let localPhase = 0;
  let curtainPhase = 0;
  const tmpArcPos = new THREE.Vector3();

  return {
    root,
    callouts,
    defaultCamera: {
      position: [-0.45, 2.68, 5.15],
      target: [-0.14, 1.08, 0.0],
    },
    update(dt, { playing, speed, explodeFactor, tiers = {} }) {
      const gantryTier = tiers.gantry_drive || 'baseline';
      const nozzleTier = tiers.nozzle_z_pitch || 'baseline';
      const vacTier = tiers.vacuum_valve_sensor || 'baseline';
      const visionTier = tiers.vision_autoteach || 'baseline';
      const rfidTier = tiers.traceability_rfid_2d || 'baseline';

      const isMagLev = gantryTier === 'future';
      mechPortal.visible = !isMagLev;
      carriageArm.visible = !isMagLev;
      magLevDeck.visible = isMagLev;
      magLevHeadPod.visible = isMagLev;
      gantryRemovedGroup.visible = gantryTier === 'removed';
      gantryAvailGroup.visible = gantryTier === 'available';

      smcBank.group.visible = vacTier === 'baseline' || vacTier === 'available';
      vacRemovedSwitch.visible = vacTier === 'removed';
      vacAvailBar.visible = vacTier === 'available';

      // Vision tiers — Authentic OEM Baseline Fidelity!
      // Standard M6242 & STH-5800 unloading units have NO inline vision camera; only UL Buffer + optical fiber/vacuum-check sensor!
      // Bottom-up inline inspection vision optics appear ONLY on 'available' (200fps CoaXPress OTF) or 'future' (AI 3D verification)!
      const visionUpgraded = visionTier === 'available' || visionTier === 'future';
      visOpticsGroup.visible = visionUpgraded;
      fiberSensorGroup.visible = !visionUpgraded;
      visAvailExtras.visible = visionTier === 'available';
      visFutureExtras.visible = visionTier === 'future';
      binFutureScanGroup.visible = visionTier === 'future';

      const nextBufLabel = resolveBufCalloutLabel(visionTier);
      if (bufCallout.label !== nextBufLabel) {
        bufCallout.label = nextBufLabel;
      }

      for (const a of rfidAvailArches) a.visible = rfidTier === 'available';
      for (const r of rfidFutureReticles) {
        r.visible = rfidTier === 'future';
        if (r.visible) r.rotation.y = localPhase * Math.PI * 6;
      }

      const motionScale = gantryTier === 'removed' ? 0.72 : isMagLev ? 1.25 : 1.0;
      if (playing) {
        const s = Math.min(speed, 4);
        localPhase = (localPhase + dt * 0.11 * motionScale * s) % 1;
        curtainPhase = (curtainPhase + dt * 1.4 * s) % 1;
      }

      curtainMat.opacity = 0.18 + Math.sin(curtainPhase * Math.PI * 2) * 0.06;
      for (let i = 0; i < curtainStreaks.length; i++) {
        const f = (curtainPhase + i * 0.17) % 1;
        curtainStreaks[i].position.y = 1.38 - f * 0.78;
      }

      let curX = srcX;
      let latchOpen = 0;
      let overCheckZone = false;
      const plungerDrops = [0, 0, 0];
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
            ? isM62
              ? '1. 우측 Exit Chamber 출구 래치 개방 · 6-노즐 동시 접근'
              : '1. 우측 DESOAK 출구 래치 개방 · 6-노즐 동시 접근'
            : '2. 혼합 BIN 6개 패키지 동시 진공 흡착 (PASS 3 · RT 2 · FAIL 1)';
      } else if (localPhase < 0.32) {
        const move = smoothstep(0.18, 0.32, localPhase);
        curX = THREE.MathUtils.lerp(srcX, BIN_META[0].bayX, move);
        pickedFromSource = true;
        overCheckZone = curX > 0.15 && curX < 1.02;
        stepIndex = 1;
        statusLabel = isMagLev
          ? visionTier === 'future'
            ? '2. MagLev 호버 3BIN · BGA 접촉흔 AI 512P 소켓 폐루프 피드백'
            : '2. 6-DOF 자기부상 호버 3BIN 자동 경로 라우팅'
          : overCheckZone
          ? visionTier === 'future'
            ? '2. BGA 접촉흔(Witness Mark) AI 분석 → 512P 피에조·레이저 세정 폐루프 피드백'
            : visionTier === 'available'
            ? '2. 200fps CoaXPress OTF 하부 비전 스캔 · BIN별 노즐 매핑 확인'
            : '2. 개별 노즐 진공압·광센서 확인 · BIN별 매핑 이송'
          : '3. BIN1 PASS 최단 동선 고속 이송';
      } else if (localPhase < 0.48) {
        curX = BIN_META[0].bayX;
        pickedFromSource = true;
        const down = smoothstep(0.32, 0.38, localPhase);
        const up = smoothstep(0.42, 0.48, localPhase);
        plungerDrops[0] = down * (1 - up) * 0.52;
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
        plungerDrops[1] = down * (1 - up) * 0.52;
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
        plungerDrops[2] = down * (1 - up) * 0.52;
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
      gangHead.position.y = isMagLev ? Math.sin(localPhase * Math.PI * 12) * 0.032 : 0;
      if (!isMagLev) dragChain.update(curX);

      bufShuttle.position.x = bufVisX + Math.sin(localPhase * Math.PI * 4) * 0.08;
      bufPad.position.x = bufShuttle.position.x;
      bufLed.position.x = bufShuttle.position.x;

      if (visionUpgraded) {
        const isFutureVis = visionTier === 'future';
        const ringHex = isFutureVis ? 0x22d3ee : 0x34d399;
        const coneHex = isFutureVis ? 0x8b5cf6 : 0x10b981;
        visRingMat.color.setHex(ringHex);
        visRingMat.emissive.setHex(ringHex);
        visRingMat.emissiveIntensity = overCheckZone ? 2.6 : 0.75;
        visConeMat.color.setHex(coneHex);
        visConeMat.opacity = overCheckZone ? 0.36 : 0.1;
        if (isFutureVis) {
          ftHoloRing.rotation.z = localPhase * Math.PI * 8;
          ftScanPlane.position.y = 0.74 + Math.sin(localPhase * Math.PI * 16) * 0.14;
          // Animate traveling closed-loop feedback pulses along arc toward right Test/Exit portal!
          for (let i = 0; i < feedbackPulses.length; i++) {
            const t = (localPhase * 3.5 + i * 0.25) % 1;
            feedbackCurve.getPointAt(t, tmpArcPos);
            feedbackPulses[i].position.copy(tmpArcPos);
            const pScale = 0.75 + 0.45 * Math.sin(t * Math.PI);
            feedbackPulses[i].scale.setScalar(pScale);
          }
          feedbackTargetRing.rotation.z = localPhase * Math.PI * 6;
          feedbackInnerMat.opacity = overCheckZone ? 1.0 : 0.72;
          // Sweep 2D DPM / 3D pocket-seating Zero-Mixup scan bar across BIN1/BIN2/BIN3 trays!
          binScanCarriage.position.z = Math.sin(localPhase * Math.PI * 6) * 0.48;
          binScanSheetMat.opacity = 0.18 + 0.14 * Math.abs(Math.cos(localPhase * Math.PI * 6));
        }
      } else {
        fCheckLedMat.emissiveIntensity = overCheckZone ? 2.2 : 0.55;
      }

      openerPins.position.y = latchOpen * 0.13;
      for (const lp of latches) lp.rotation.z = latchOpen * 0.65;

      for (const p of plungers) {
        const held = pickedFromSource && !binReleased[p.binIdx];
        p.group.position.y = -plungerDrops[p.binIdx];
        p.chip.visible = held;

        p.spring.visible = nozzleTier === 'baseline';
        p.pneumSleeve.visible = nozzleTier === 'removed';
        p.vcmCoil.visible = nozzleTier === 'available';
        p.piezoStack.visible = nozzleTier === 'future';
        p.piezoValveCollar.visible = vacTier === 'future';
        p.hose.visible = vacTier !== 'future' && !isMagLev;

        if (held) {
          p.ringMat.color.setHex(p.binMeta.hex);
          p.ringMat.emissive.setHex(p.binMeta.hex);
          p.ringMat.emissiveIntensity = 1.9;
          p.smcLedMat.color.setHex(p.binMeta.hex);
          p.smcLedMat.emissive.setHex(p.binMeta.hex);
          p.smcLedMat.emissiveIntensity = 2.0;
          p.piezoValveMat.color.setHex(p.binMeta.hex);
          p.piezoValveMat.emissive.setHex(p.binMeta.hex);
          p.piezoValveMat.emissiveIntensity = 2.3;
        } else {
          p.ringMat.color.setHex(0x334155);
          p.ringMat.emissive.setHex(0x0f172a);
          p.ringMat.emissiveIntensity = 0.2;
          p.smcLedMat.color.setHex(0x334155);
          p.smcLedMat.emissive.setHex(0x0f172a);
          p.smcLedMat.emissiveIntensity = 0.15;
          p.piezoValveMat.color.setHex(0x22d3ee);
          p.piezoValveMat.emissive.setHex(0x22d3ee);
          p.piezoValveMat.emissiveIntensity = 0.45;
        }
      }

      for (const sc of sourceChips) {
        sc.mesh.visible = !pickedFromSource;
      }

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

      const driveTag = isMagLev
        ? 'MagLev 호버 3BIN'
        : vacTier === 'future'
        ? '0.4ms 피에조 밸브'
        : '6-노즐 선택 진공';
      return {
        stepIndex,
        statusLabel,
        telemetry: `${driveTag} · PASS ${batchCounts[0]}/3 · RT ${batchCounts[1]}/2 · FAIL ${batchCounts[2]}/1`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
