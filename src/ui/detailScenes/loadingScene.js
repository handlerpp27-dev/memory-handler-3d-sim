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
  buildMagLevDeck,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 2: 로딩부 (OEM 2×4 = 8-Plunger Variable-Pitch Gang Picker + Dual Vision Auto-Teaching + Test Tray Loading)
 * Live 4-Tier Mechatronics Hardware Morphing (removed / baseline / available / future):
 *  - gantry_drive: belt-stepper vs OEM vs emerald coreless linear motor vs violet-cyan 6-DOF MagLev deck & hovering head!
 *  - nozzle_z_pitch: chunky pneumatic Z cylinders (locked pitch) vs OEM vs emerald VCM coils vs violet µN smart piezo tips!
 *  - vacuum_valve_sensor: single grey shared switch vs OEM SMC bank vs emerald MEMS bar vs 0.4ms nozzle-tip piezo collars!
 *  - preciser_align: hidden (or emerald DIRECT BYPASS chevrons with fast vision) vs OEM vs ESD white ceramic vs 6-DOF holo grid!
 *  - vision_autoteach: hidden cover + red manual-jig tag vs OEM vs 200fps emerald strobe vs AI 3D violet volumetric scan + NPU!
 */
export function createLoadingScene({ machineId = 'm6242p', tiers: initialTiers = {} } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('LPDDR5X', 'FBGA-315');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.16 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.52, 0));

  // Rigid machine deck plate
  const deck = makeRoundedBox(4.94, 0.14, 2.02, 0.025, 3, mats.chassisDark);
  deck.position.set(0, 0.07, 0);
  root.add(deck);

  // [FUTURE: gantry_drive] Illuminated Violet-Cyan 6-DOF MagLev Planar Stator Deck across working plane!
  const magLevDeck = buildMagLevDeck({ width: 4.78, depth: 1.88, y: 0.155, mats });
  magLevDeck.visible = false;
  root.add(magLevDeck);

  // Tight JEDEC vs Wide Test Tray pitch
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

  // === STATION 2 (CENTER, X = 0): Mechanical Set Plate / Align Buffer Deck + Optional Upgraded Vision Optics ===
  const visionGroup = new THREE.Group();
  const visionHousing = makeRoundedBox(0.92, 0.36, 1.38, 0.02, 2, mats.chassisDark);
  visionHousing.position.set(0, 0.32, 0);
  visionGroup.add(visionHousing);

  // [REMOVED: vision_autoteach] Bare manual-jig warning plate (only when vision is explicitly removed on STH-5800)
  const visionRemovedCover = new THREE.Group();
  const blankPlate = makeRoundedBox(0.84, 0.05, 1.28, 0.01, 2, mats.removedGrey);
  blankPlate.position.set(0, 0.52, 0);
  const redJigLed = makeRoundedBox(0.32, 0.04, 0.12, 0.008, 2, mats.removedWarn);
  redJigLed.position.set(0, 0.56, 0.42);
  visionRemovedCover.add(blankPlate, redJigLed);
  visionRemovedCover.visible = false;
  visionGroup.add(visionRemovedCover);

  // Active Inline Vision Optics Group (ONLY visible when upgraded to 'available' CoaXPress OTF or 'future' AI 3D Vision!)
  const visionOpticsGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const slot = makeBox(0.56, 0.022, 0.03, mats.darkMatte);
    slot.position.set(0, 0.22 + i * 0.055, 0.69);
    visionOpticsGroup.add(slot);
  }

  const ringLedMat = mats.ledCyan.clone();
  const redRingMat = mats.ledRed.clone();
  redRingMat.emissiveIntensity = 0.75;

  for (const lx of [-0.18, 0.18]) {
    const camBarrel = makeCyl(0.13, 0.16, 0.26, 20, mats.stainless);
    camBarrel.position.set(lx, 0.54, 0);
    const camLens = makeCyl(0.1, 0.1, 0.036, 20, mats.glassClear);
    camLens.position.set(lx, 0.68, 0);
    visionOpticsGroup.add(camBarrel, camLens);
  }

  const ringBlue = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 12, 36), ringLedMat);
  ringBlue.rotation.x = Math.PI / 2;
  ringBlue.position.set(0, 0.685, 0);
  const ringRed = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 10, 32), redRingMat);
  ringRed.rotation.x = Math.PI / 2;
  ringRed.position.set(0, 0.665, 0);
  visionOpticsGroup.add(ringBlue, ringRed);

  const scanWindow = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.02, 1.24), mats.glassClear);
  scanWindow.position.set(0, 0.72, 0);
  visionOpticsGroup.add(scanWindow);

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
  visionOpticsGroup.add(scanCrossX, scanCrossZ, scanCone);

  // [AVAILABLE: vision_autoteach] 200fps CoaXPress Emerald Strobe Ring-Lights + Rapid Scan Sheet
  const visionAvailExtras = new THREE.Group();
  const strobeRing = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.024, 10, 36), mats.availGlow);
  strobeRing.rotation.x = Math.PI / 2;
  strobeRing.position.set(0, 0.735, 0);
  const rapidSweepSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.48), mats.availLaserSheet);
  rapidSweepSheet.position.set(0, 0.98, 0);
  visionAvailExtras.add(strobeRing, rapidSweepSheet);
  visionAvailExtras.visible = false;
  visionOpticsGroup.add(visionAvailExtras);

  // [FUTURE: vision_autoteach] AI Edge 3D Volumetric + Multi-Direction DFP 3D Warpage Pre-Screen Fringe + DVS (1µs) Neuromorphic Event-Cam!
  const visionFutureExtras = new THREE.Group();
  const npuPod = makeRoundedBox(0.34, 0.22, 0.26, 0.018, 2, mats.futureViolet);
  npuPod.position.set(0, 0.36, 0.78);
  const npuLed = makeBox(0.26, 0.04, 0.02, mats.futureCyan);
  npuLed.position.set(0, 0.4, 0.915);
  const volPlane1 = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.68), mats.futureHoloViolet);
  volPlane1.position.set(0, 1.06, 0);
  const volPlane2 = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.68), mats.futurePlasma);
  volPlane2.rotation.y = Math.PI / 2;
  volPlane2.position.set(0, 1.06, 0);
  const holoWireGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.76, 0.34, 1.16));
  const holoWireMat = new THREE.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.9 });
  const aiHoloBox = new THREE.LineSegments(holoWireGeo, holoWireMat);
  aiHoloBox.position.set(0, 1.12, 0);

  // Compact DVS Neuromorphic Event-Camera Micro-Pod (Sony-Prophesee IMX636, 1µs motion-blur-free slip tracking)
  const dvsPod = new THREE.Group();
  dvsPod.position.set(0.56, 0.66, 0.48);
  const dvsMount = makeRoundedBox(0.08, 0.36, 0.08, 0.008, 2, mats.chassisDark);
  dvsMount.position.set(0, -0.24, 0);
  const dvsHead = new THREE.Group();
  dvsHead.rotation.set(-0.34, -0.45, 0.24);
  const dvsBody = makeRoundedBox(0.2, 0.15, 0.24, 0.014, 2, mats.futureViolet);
  const dvsBarrel = makeCyl(0.046, 0.054, 0.09, 16, mats.stainless);
  dvsBarrel.rotation.x = Math.PI / 2;
  dvsBarrel.position.set(0, 0.01, -0.14);
  const dvsLens = makeCyl(0.036, 0.036, 0.02, 16, mats.glassClear);
  dvsLens.rotation.x = Math.PI / 2;
  dvsLens.position.set(0, 0.01, -0.185);
  const dvsPulseMat = mats.futureCyan.clone();
  const dvsRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 8, 20), dvsPulseMat);
  dvsRing.position.set(0, 0.01, -0.175);
  const dvsLedBar = makeBox(0.12, 0.02, 0.02, dvsPulseMat);
  dvsLedBar.position.set(0, 0.082, 0.04);
  const dvsConeMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dvsCone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.045, 0.68, 16, 1, true), dvsConeMat);
  dvsCone.rotation.x = Math.PI / 2;
  dvsCone.position.set(0, 0.01, -0.52);
  dvsHead.add(dvsBody, dvsBarrel, dvsLens, dvsRing, dvsLedBar, dvsCone);
  dvsPod.add(dvsMount, dvsHead);

  // Multi-Direction DFP (Digital Fringe Projection) 3D Warpage Pre-Screen Fringe Sheet (>80µm reject gate)
  const dfpCanvas = document.createElement('canvas');
  dfpCanvas.width = 256;
  dfpCanvas.height = 64;
  const dfpCtx = dfpCanvas.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const wave = 0.5 + 0.5 * Math.sin((x / 256) * Math.PI * 2 * 10);
    const r = Math.round(56 + wave * 124);
    const g = Math.round(145 + wave * 105);
    const b = Math.round(235 + wave * 20);
    const a = (0.16 + wave * 0.62).toFixed(3);
    dfpCtx.fillStyle = `rgba(${r},${g},${b},${a})`;
    dfpCtx.fillRect(x, 0, 1, 64);
  }
  const dfpFringeTex = new THREE.CanvasTexture(dfpCanvas);
  dfpFringeTex.wrapS = THREE.RepeatWrapping;
  dfpFringeTex.wrapT = THREE.RepeatWrapping;
  dfpFringeTex.colorSpace = THREE.SRGBColorSpace;

  const dfpFringeMat = new THREE.MeshBasicMaterial({
    map: dfpFringeTex,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dfpFringeSheet = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.24), dfpFringeMat);
  dfpFringeSheet.rotation.x = -Math.PI / 2;
  dfpFringeSheet.position.set(0, 1.02, 0);

  const dfpCurtainMat = new THREE.MeshBasicMaterial({
    map: dfpFringeTex,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dfpProjectorL = makeRoundedBox(0.08, 0.1, 0.92, 0.01, 2, mats.futureViolet);
  dfpProjectorL.position.set(-0.49, 0.78, 0);
  const dfpProjectorR = dfpProjectorL.clone();
  dfpProjectorR.position.x = 0.49;
  const dfpCurtainL = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.18), dfpCurtainMat);
  dfpCurtainL.rotation.set(-Math.PI / 2, 0, -0.52);
  dfpCurtainL.position.set(-0.24, 0.9, 0);
  const dfpCurtainR = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 1.18), dfpCurtainMat);
  dfpCurtainR.rotation.set(-Math.PI / 2, 0, 0.52);
  dfpCurtainR.position.set(0.24, 0.9, 0);

  visionFutureExtras.add(
    npuPod,
    npuLed,
    volPlane1,
    volPlane2,
    aiHoloBox,
    dvsPod,
    dfpFringeSheet,
    dfpProjectorL,
    dfpProjectorR,
    dfpCurtainL,
    dfpCurtainR
  );
  visionFutureExtras.visible = false;
  visionOpticsGroup.add(visionFutureExtras);

  visionOpticsGroup.visible = false; // Hidden on baseline for both M6242P (no vision) & STH-5800 (compact setup auto-teach only)
  visionGroup.add(visionOpticsGroup);

  // --- Authentic Mechanical Preciser (Set Plate / Tapered Pocket Buffer) centered on Station 2 Deck! ---
  const preciserBasePlate = new THREE.Group();
  const setPlateMetal = makeRoundedBox(0.84, 0.08, 1.24, 0.012, 2, mats.brightAlum);
  setPlateMetal.position.set(0, 0.54, 0);
  const setPlateAccent = makeBox(0.86, 0.026, 0.04, mats.brandAccent);
  setPlateAccent.position.set(0, 0.56, 0.62);
  preciserBasePlate.add(setPlateMetal, setPlateAccent);
  // 2×4 machined tapered alignment pockets (mechanical Set Plate)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pocket = makeRoundedBox(0.27, 0.032, 0.22, 0.006, 2, mats.chassisDark);
      pocket.position.set((c - 0.5) * 0.36, 0.59, (r - 1.5) * 0.28);
      const chamferRim = makeBox(0.29, 0.012, 0.24, mats.stainless);
      chamferRim.position.set((c - 0.5) * 0.36, 0.58, (r - 1.5) * 0.28);
      preciserBasePlate.add(chamferRim, pocket);
    }
  }
  visionGroup.add(preciserBasePlate);

  // [AVAILABLE: preciser_align] White ESD Ceramic Preciser + Emerald-Cyan Ionizer Aura
  const preciserCeramic = new THREE.Group();
  const cerPlate = makeRoundedBox(0.86, 0.085, 1.26, 0.014, 2, mats.ceramicWhite);
  cerPlate.position.set(0, 0.54, 0);
  const ionAura = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.28), mats.availLaserSheet);
  ionAura.rotation.x = -Math.PI / 2;
  ionAura.position.set(0, 0.6, 0);
  preciserCeramic.add(cerPlate, ionAura);
  preciserCeramic.visible = false;
  visionGroup.add(preciserCeramic);

  // [REMOVED + Fast Vision Synergy: preciser_align] Glowing Emerald "DIRECT BYPASS" Flow Chevrons!
  const preciserBypassChevrons = new THREE.Group();
  const chevGeo = new THREE.ConeGeometry(0.085, 0.18, 4);
  chevGeo.rotateZ(-Math.PI / 2);
  const bypassCones = [];
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(chevGeo, mats.availGlow);
    cone.position.set(-0.48 + i * 0.32, 0.88, 0.62);
    preciserBypassChevrons.add(cone);
    bypassCones.push(cone);
  }
  preciserBypassChevrons.visible = false;
  visionGroup.add(preciserBypassChevrons);

  // [FUTURE: preciser_align] Floating 6-DOF Violet-Cyan Holographic Virtual Alignment Grid!
  const preciserHoloGrid = new THREE.Group();
  const holoGridHelper = new THREE.GridHelper(1.18, 8, 0x22d3ee, 0xa78bfa);
  holoGridHelper.position.set(0, 0.92, 0);
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.014, 8, 36), mats.futureCyan);
  holoRing.rotation.x = Math.PI / 2;
  holoRing.position.set(0, 0.92, 0);
  preciserHoloGrid.add(holoGridHelper, holoRing);
  preciserHoloGrid.visible = false;
  visionGroup.add(preciserHoloGrid);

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

  // === 4. Overhead OEM Portal Gantry (Hidden cleanly in Future MagLev Mode!) ===
  const gantryGroup = new THREE.Group();
  const mechanicalPortalStructure = new THREE.Group();

  for (const gx of [-2.26, 2.26]) {
    const col = makeRoundedBox(0.16, 2.52, 0.22, 0.018, 2, mats.chassisDark);
    col.position.set(gx, 1.32, -0.8);
    mechanicalPortalStructure.add(col);
  }

  const mainBeam = makeRoundedBox(4.72, 0.26, 0.28, 0.02, 2, isM62 ? mats.chassisLight : mats.brushedAlum);
  mainBeam.position.set(0, 2.46, -0.78);
  const beamStripe = makeBox(4.62, 0.048, 0.29, mats.brandAccent);
  beamStripe.position.set(0, 2.55, -0.78);

  const railTop = buildLinearRail({ length: 4.44, width: 0.065, height: 0.045, mats });
  railTop.position.set(0, 2.52, -0.65);
  railTop.rotation.x = Math.PI / 2;
  const railBot = buildLinearRail({ length: 4.44, width: 0.065, height: 0.045, mats });
  railBot.position.set(0, 2.34, -0.65);
  railBot.rotation.x = Math.PI / 2;
  const goldScale = makeBox(4.36, 0.022, 0.012, mats.gold);
  goldScale.position.set(0, 2.43, -0.635);
  mechanicalPortalStructure.add(mainBeam, beamStripe, railTop, railBot, goldScale);

  // [REMOVED: gantry_drive] Simple Matte Belt-Stepper Block + Amber Warning Beacon
  const gantryRemovedGroup = new THREE.Group();
  const stepperBox = makeRoundedBox(0.42, 0.28, 0.32, 0.016, 2, mats.removedGrey);
  stepperBox.position.set(-2.32, 2.46, -0.78);
  const beltBand = makeBox(4.3, 0.055, 0.035, mats.rubberBlack);
  beltBand.position.set(0, 2.44, -0.62);
  const warnBeacon = makeCyl(0.055, 0.055, 0.14, 14, mats.ledAmber);
  warnBeacon.position.set(-2.32, 2.68, -0.78);
  gantryRemovedGroup.add(stepperBox, beltBand, warnBeacon);
  gantryRemovedGroup.visible = false;
  mechanicalPortalStructure.add(gantryRemovedGroup);

  // [AVAILABLE: gantry_drive] Glowing Emerald Coreless Linear-Motor Stator Track + Emerald Drive LEDs!
  const gantryAvailGroup = new THREE.Group();
  const emTrack = makeBox(4.36, 0.095, 0.036, mats.availEmerald);
  emTrack.position.set(0, 2.43, -0.632);
  const emGlowStrip = makeBox(4.48, 0.032, 0.024, mats.availGlow);
  emGlowStrip.position.set(0, 2.6, -0.65);
  gantryAvailGroup.add(emTrack, emGlowStrip);
  gantryAvailGroup.visible = false;
  mechanicalPortalStructure.add(gantryAvailGroup);

  if (isM62) {
    const servo = makeRoundedBox(0.32, 0.2, 0.2, 0.02, 2, mats.chassisDark);
    servo.position.set(-2.46, 2.46, -0.78);
    const brake = makeCyl(0.085, 0.085, 0.14, 16, mats.darkMatte);
    brake.rotation.z = Math.PI / 2;
    brake.position.set(-2.22, 2.46, -0.78);
    mechanicalPortalStructure.add(servo, brake);
  } else {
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
    mechanicalPortalStructure.add(copperInst);
  }

  // Overhead ESD Ionizer Bar
  const ionizerBar = makeRoundedBox(4.1, 0.065, 0.075, 0.012, 2, mats.chassisLight);
  ionizerBar.position.set(0, 2.38, 0.82);
  const ionLed = makeBox(0.24, 0.025, 0.08, mats.ledGreen);
  ionLed.position.set(-1.75, 2.38, 0.82);
  mechanicalPortalStructure.add(ionizerBar, ionLed);
  for (let i = 0; i < 12; i++) {
    const pin = makeCyl(0.008, 0.003, 0.04, 8, mats.chrome);
    pin.position.set(-1.65 + i * 0.3, 2.33, 0.82);
    mechanicalPortalStructure.add(pin);
  }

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
  mechanicalPortalStructure.add(dragChain.mesh);
  gantryGroup.add(mechanicalPortalStructure);

  // Moving X-Carriage + Y-Arm + 2×4 (8-Plunger) Gang Picker Head
  const pickerCarriage = new THREE.Group();
  const carriageMechArm = new THREE.Group();
  const carriageBlock = makeRoundedBox(0.62, 0.36, 0.34, 0.02, 2, mats.chassisDark);
  carriageBlock.position.set(0, 2.44, -0.58);
  carriageMechArm.add(carriageBlock);

  if (isM62) {
    const armBeam = makeRoundedBox(0.46, 0.14, 0.9, 0.02, 2, mats.brandAccent);
    armBeam.position.set(0, 2.4, -0.18);
    const pivotDrum = makeCyl(0.13, 0.13, 0.22, 20, mats.stainless);
    pivotDrum.position.set(0, 2.38, -0.46);
    carriageMechArm.add(armBeam, pivotDrum);
  } else {
    const armL = makeRoundedBox(0.11, 0.14, 0.96, 0.015, 2, mats.brightAlum);
    armL.position.set(-0.22, 2.42, -0.16);
    const armR = armL.clone();
    armR.position.x = 0.22;
    const servoTrim = makeBox(0.54, 0.042, 0.88, mats.brandAccent);
    servoTrim.position.set(0, 2.5, -0.16);
    carriageMechArm.add(armL, armR, servoTrim);
  }
  pickerCarriage.add(carriageMechArm);

  // Z-Axis 2×4 (8-Plunger) Variable-Pitch Gang Head
  const zHead = new THREE.Group();
  const headSpine = makeRoundedBox(0.68, 0.14, 1.54, 0.018, 2, mats.brushedAlum);
  headSpine.position.set(0, 2.02, 0);
  zHead.add(headSpine);

  // [FUTURE: gantry_drive] Hovering Contactless 6-DOF MagLev Levitation Thruster Pod & Plasma Glow Halo!
  const magLevHeadPod = new THREE.Group();
  const mlCap = makeRoundedBox(0.84, 0.16, 1.66, 0.028, 3, mats.futureViolet);
  mlCap.position.set(0, 2.12, 0);
  const mlRing = makeRoundedBox(0.92, 0.045, 1.72, 0.02, 2, mats.futureCyan);
  mlRing.position.set(0, 2.04, 0);
  const mlField = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.88), mats.futurePlasma);
  mlField.rotation.x = -Math.PI / 2;
  mlField.position.set(0, 1.96, 0);
  magLevHeadPod.add(mlCap, mlRing, mlField);
  magLevHeadPod.visible = false;
  zHead.add(magLevHeadPod);

  // Top-Mounted 8-Channel SMC Solenoid Valve Bank (OEM / Available)
  const smcBank = buildSmcValveBank({ channels: 8, length: 1.38, axis: 'z', mats, initialLedHex: 0x38bdf8 });
  smcBank.group.position.set(0, 2.13, 0);
  zHead.add(smcBank.group);

  // [REMOVED: vacuum_valve_sensor] Single bulky grey shared pressure switch + red warning LED
  const vacRemovedSwitch = new THREE.Group();
  const sharedBox = makeRoundedBox(0.32, 0.18, 0.34, 0.016, 2, mats.removedGrey);
  sharedBox.position.set(0, 2.18, 0);
  const sharedRed = makeBox(0.24, 0.036, 0.08, mats.removedWarn);
  sharedRed.position.set(0, 2.28, 0.12);
  vacRemovedSwitch.add(sharedBox, sharedRed);
  vacRemovedSwitch.visible = false;
  zHead.add(vacRemovedSwitch);

  // [AVAILABLE: vacuum_valve_sensor] Glowing Emerald MEMS Pressure/Flow Bar-LED along SMC Bank
  const vacAvailBar = makeBox(0.04, 0.045, 1.34, mats.availGlow);
  vacAvailBar.position.set(0.11, 2.22, 0);
  vacAvailBar.visible = false;
  zHead.add(vacAvailBar);

  // Pitch linkage
  const scissorLinks = [];
  if (isM62) {
    for (let r = 0; r < rows - 1; r++) {
      const linkA = makeBox(0.018, 0.024, 0.34, mats.brass);
      const linkB = makeBox(0.018, 0.024, 0.34, mats.brass);
      zHead.add(linkA, linkB);
      scissorLinks.push({ linkA, linkB });
    }
  } else {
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

  // Compact Head-Mounted Downward Vision Auto-Teaching Setup Camera (STH-5800 baseline standby / Upgraded OTF & AI!)
  const autoTeachPod = buildAutoTeachCameraPod({ mats, laserLength: 1.18 });
  autoTeachPod.group.scale.setScalar(0.76); // Realistic compact setup camera size!
  autoTeachPod.group.position.set(0.36, 1.96, 0.64);
  zHead.add(autoTeachPod.group);

  // 2×4 = 8 Spring-Compliance Z-Plungers with 4-tier visual sleeves!
  const nozzles = [];
  const vacuumLedMat = mats.ledCyan.clone();
  const piezoTipLedMat = mats.futureCyan.clone();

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
      const coil = buildHelicalSpring({
        radius: 0.036,
        height: 0.22,
        turns: 5,
        wireRadius: 0.006,
        material: mats.stainless,
        axis: 'y',
      });
      coil.position.y = 1.66;

      // [REMOVED: nozzle_z_pitch] Chunky matte grey pneumatic cylinder sleeve
      const pneumSleeve = makeCyl(0.056, 0.056, 0.34, 12, mats.removedGrey);
      pneumSleeve.position.y = 1.68;
      pneumSleeve.visible = false;

      // [AVAILABLE: nozzle_z_pitch] Anodized Emerald VCM Soft-Landing Coil + Force LED
      const vcmCoil = new THREE.Group();
      const vcmBody = makeCyl(0.048, 0.048, 0.24, 16, mats.availEmerald);
      vcmBody.position.y = 1.7;
      const vcmLed = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.01, 8, 18), mats.availGlow);
      vcmLed.rotation.x = Math.PI / 2;
      vcmLed.position.y = 1.58;
      vcmCoil.add(vcmBody, vcmLed);
      vcmCoil.visible = false;

      // [FUTURE: nozzle_z_pitch] Sleek Violet-Titanium µN Smart Piezo Stack + Glowing Contact Micro-Ring
      const piezoStack = new THREE.Group();
      const pBody = makeCyl(0.042, 0.036, 0.3, 16, mats.futureViolet);
      pBody.position.y = 1.66;
      const pRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 8, 18), mats.futureGlow);
      pRing.rotation.x = Math.PI / 2;
      pRing.position.y = 1.44;
      piezoStack.add(pBody, pRing);
      piezoStack.visible = false;

      // [FUTURE: vacuum_valve_sensor] 0.4ms Nozzle-Tip Piezo Micro-Valve Collar!
      const piezoValveCollar = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 18), piezoTipLedMat);
      piezoValveCollar.rotation.x = Math.PI / 2;
      piezoValveCollar.position.y = 1.38;
      piezoValveCollar.visible = false;

      const vacRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 18), vacuumLedMat);
      vacRing.rotation.x = Math.PI / 2;
      vacRing.position.y = 1.5;

      const cup = makeCyl(0.018, 0.042, 0.068, 14, mats.vacuumTip);
      cup.position.y = 1.35;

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

      nGroup.add(slider, bushing, barrel, coil, pneumSleeve, vcmCoil, piezoStack, piezoValveCollar, vacRing, cup, hose, carriedChip);
      zHead.add(nGroup);
      nozzles.push({
        group: nGroup,
        chip: carriedChip,
        coil,
        pneumSleeve,
        vcmCoil,
        piezoStack,
        piezoValveCollar,
        hose,
        row: r,
        col: c,
      });
    }
  }

  pickerCarriage.add(zHead);
  gantryGroup.add(pickerCarriage);
  root.add(wrapExplodable(gantryGroup, 0, 0.58, -0.18));

  const initVisionTier = initialTiers.vision_autoteach || 'baseline';
  const resolveAlignCalloutLabel = (tier) =>
    tier === 'future'
      ? 'OTF 3D 프린지 + DVS(1µs) 워페이지 사전차단'
      : tier === 'available'
      ? isM62
        ? 'M6245급 200fps CoaXPress OTF 비전'
        : '200fps CoaXPress OTF 인라인 비전'
      : isM62
      ? '기계식 Set Plate · Replace Unit (표준 비전 없음)'
      : '기계식 정렬 버퍼 스테이지 (고속 생산)';

  const alignCallout = {
    label: resolveAlignCalloutLabel(initVisionTier),
    pos: new THREE.Vector3(0, isM62 ? 0.9 : 0.88, 0.45),
  };

  const callouts = isM62
    ? [
        { label: 'JEDEC 고객 트레이 (셋 스테이지)', pos: new THREE.Vector3(jedecX, 0.52, 0.58) },
        { label: '8-노즐 복합 암 · Replace Unit · Ionizer', pos: new THREE.Vector3(-0.32, 2.62, 0.05) },
        alignCallout,
        { label: '512P 테스트 트레이 (2×4 넓은 피치)', pos: new THREE.Vector3(testTrayX, 0.8, 0.78) },
        { label: '래치 오프너 액추에이터', pos: new THREE.Vector3(testTrayX, 0.28, 0.78) },
      ]
    : [
        { label: 'JEDEC 고객 트레이 (로드 플레이트)', pos: new THREE.Vector3(jedecX, 0.52, 0.58) },
        { label: '8-노즐 리니어 갠트리 · SMC 밸브뱅크', pos: new THREE.Vector3(-0.32, 2.62, 0.05) },
        alignCallout,
        { label: '소형 오토티칭 카메라 (셋업·COK 전용)', pos: new THREE.Vector3(1.02, 2.04, 0.72) },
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
    update(dt, { playing, speed, explodeFactor, tiers = {} }) {
      const gantryTier = tiers.gantry_drive || 'baseline';
      const nozzleTier = tiers.nozzle_z_pitch || 'baseline';
      const vacTier = tiers.vacuum_valve_sensor || 'baseline';
      const preciserTier = tiers.preciser_align || 'baseline';
      const visionTier = tiers.vision_autoteach || 'baseline';

      // === Apply Live 4-Tier 3D Hardware Visibility ===
      const isMagLev = gantryTier === 'future';
      mechanicalPortalStructure.visible = !isMagLev;
      carriageMechArm.visible = !isMagLev;
      magLevDeck.visible = isMagLev;
      magLevHeadPod.visible = isMagLev;
      gantryRemovedGroup.visible = gantryTier === 'removed';
      gantryAvailGroup.visible = gantryTier === 'available';

      // Vacuum Valve Bank tiers
      smcBank.group.visible = vacTier === 'baseline' || vacTier === 'available';
      vacRemovedSwitch.visible = vacTier === 'removed';
      vacAvailBar.visible = vacTier === 'available';

      // Vision tiers — Real OEM Baseline Vision Fidelity!
      // - M6242P baseline/removed: NO loading vision camera at all (pure mechanical Set Plate + Replace Unit)!
      // - STH-5800 baseline: NO oversized always-on inline vision scan; ONLY compact head-mounted Vision Auto-Teaching camera in quiet standby!
      // - Both machines reveal active inline vision optics ONLY in 'available' (200fps CoaXPress OTF / M6245급) or 'future' (AI 3D Volumetric)!
      const inlineVisionUpgraded = visionTier === 'available' || visionTier === 'future';
      visionRemovedCover.visible = !isM62 && visionTier === 'removed';
      visionOpticsGroup.visible = inlineVisionUpgraded;
      visionAvailExtras.visible = visionTier === 'available';
      visionFutureExtras.visible = visionTier === 'future';

      const nextAlignLabel = resolveAlignCalloutLabel(visionTier);
      if (alignCallout.label !== nextAlignLabel) {
        alignCallout.label = nextAlignLabel;
      }

      // Head-mounted compact Auto-Teaching camera: hidden on M6242P baseline/removed; quiet standby on STH-5800 baseline; active on available/future!
      autoTeachPod.group.visible = isM62 ? inlineVisionUpgraded : visionTier !== 'removed';
      const showActiveLaser = inlineVisionUpgraded;
      autoTeachPod.laserBeam.visible = showActiveLaser;
      autoTeachPod.laserDot.visible = showActiveLaser;

      // Preciser tiers (in baseline when inline vision is OFF, show crisp mechanical Set Plate centered on Station 2!)
      const otfSynergy = preciserTier === 'removed' && inlineVisionUpgraded;
      preciserBasePlate.visible = preciserTier === 'baseline' && !inlineVisionUpgraded;
      preciserCeramic.visible = preciserTier === 'available' && !inlineVisionUpgraded;
      preciserBypassChevrons.visible = otfSynergy;
      preciserHoloGrid.visible = preciserTier === 'future';

      const motionScale = gantryTier === 'removed' ? 0.72 : isMagLev ? 1.25 : 1.0;
      if (playing) {
        localPhase = (localPhase + dt * 0.13 * motionScale * Math.min(speed, 4)) % 1;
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
        statusLabel = isMagLev
          ? visionTier === 'future'
            ? '2. 6-DOF 자기부상 호버 · OTF 3D 프린지 + DVS(1µs) 워페이지 사전차단'
            : '2. 6-DOF 자기부상 무접촉 호버 이송 & AI 3D 볼 정렬'
          : visionTier === 'future'
          ? '2. OTF 3D 프린지 워페이지 사전차단 + DVS(1µs) 노즐 슬립 추적'
          : inlineVisionUpgraded
          ? '2. 가변 피치 확장 & 인라인 고속 비전 솔더볼 정렬'
          : isM62
          ? '2. 기계식 Set Plate 정렬 · Replace Unit 가변 피치 확장'
          : '2. 기계식 정렬 버퍼 통과 · 공압 캠 가변 피치 확장';
      } else if (localPhase < 0.6) {
        const moveToTray = smoothstep(0.44, 0.58, localPhase);
        headX = THREE.MathUtils.lerp(0, testTrayX, moveToTray);
        pitchT = 1;
        carrying = true;
        autoTeachActive = inlineVisionUpgraded && localPhase >= 0.5;
        latchOpenT = smoothstep(0.48, 0.58, localPhase);
        stepIndex = 2;
        statusLabel = inlineVisionUpgraded
          ? '3. 인라인 비전 보정 확인 & 래치 오프너 개방'
          : isM62
          ? '3. 테스트 트레이 위치 진입 & 래치 오프너 개방'
          : '3. 래치 오프너 개방 (오토티칭 카메라: COK 셋업 대기)';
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

      // Lock pitch when nozzle_z_pitch is removed!
      const effectivePitchT = nozzleTier === 'removed' ? 0.15 : pitchT;

      pickerCarriage.position.x = headX;
      // Subtle 6-DOF hover bob animation when MagLev is active!
      const hoverBob = isMagLev ? Math.sin(localPhase * Math.PI * 12) * 0.032 : 0;
      if (!isMagLev) dragChain.update(headX);

      const targetDrop = headX < 0 ? 0.88 : 0.64;
      zHead.position.y = -headDrop * targetDrop + hoverBob;

      const curPitchX = THREE.MathUtils.lerp(tightPitchX, widePitchX, effectivePitchT);
      const curPitchZ = THREE.MathUtils.lerp(tightPitchZ, widePitchZ, effectivePitchT);
      for (const n of nozzles) {
        n.group.position.x = (n.col - 0.5) * curPitchX;
        n.group.position.z = (n.row - 1.5) * curPitchZ;
        n.chip.visible = carrying;
        n.coil.visible = nozzleTier === 'baseline';
        n.pneumSleeve.visible = nozzleTier === 'removed';
        n.vcmCoil.visible = nozzleTier === 'available';
        n.piezoStack.visible = nozzleTier === 'future';
        n.piezoValveCollar.visible = vacTier === 'future';
        n.hose.visible = vacTier !== 'future' && !isMagLev;
      }

      for (let r = 0; r < scissorLinks.length; r++) {
        const zA = (r - 1.5) * curPitchZ;
        const zB = (r + 1 - 1.5) * curPitchZ;
        const midZ = (zA + zB) * 0.5;
        const angle = THREE.MathUtils.lerp(0.68, 0.28, effectivePitchT);
        scissorLinks[r].linkA.position.set(0.32, 1.94, midZ);
        scissorLinks[r].linkA.rotation.x = angle;
        scissorLinks[r].linkB.position.set(0.32, 1.94, midZ);
        scissorLinks[r].linkB.rotation.x = -angle;
      }

      vacuumLedMat.emissiveIntensity = carrying ? 1.85 : 0.18;
      vacuumLedMat.color.setHex(carrying ? 0x38bdf8 : 0x334155);
      piezoTipLedMat.emissiveIntensity = carrying ? 2.4 : 0.45;
      for (const lm of smcBank.ledMats) {
        lm.emissiveIntensity = carrying ? 1.7 : 0.2;
        lm.color.setHex(carrying ? (vacTier === 'available' ? 0x34d399 : 0x00e5ff) : 0x334155);
        lm.emissive.setHex(carrying ? (vacTier === 'available' ? 0x34d399 : 0x00e5ff) : 0x1e293b);
      }

      // Animate Vision & Preciser Upgrade Visuals
      if (visionAvailExtras.visible) {
        rapidSweepSheet.position.z = Math.sin(localPhase * Math.PI * 24) * 0.45;
      }
      if (visionFutureExtras.visible) {
        aiHoloBox.rotation.y = Math.sin(localPhase * Math.PI * 4) * 0.14;
        volPlane1.position.z = Math.sin(localPhase * Math.PI * 16) * 0.36;
        volPlane2.position.x = Math.cos(localPhase * Math.PI * 16) * 0.22;
        // Phase-shifting DFP 3D warpage fringe sweep + high-frequency 1µs DVS event pulse
        dfpFringeTex.offset.x = (localPhase * 12) % 1;
        dfpFringeSheet.position.y = 0.98 + Math.sin(localPhase * Math.PI * 16) * 0.08;
        dfpFringeMat.opacity = visionActive ? 0.86 : 0.42;
        dfpCurtainMat.opacity = visionActive ? 0.46 : 0.18;
        const dvsSpike = 0.5 + 0.5 * Math.sin(localPhase * Math.PI * 72);
        dvsPulseMat.emissiveIntensity = carrying ? 1.4 + dvsSpike * 1.8 : 0.6;
        dvsConeMat.opacity = carrying ? 0.14 + dvsSpike * 0.14 : 0.05;
      }
      if (preciserBypassChevrons.visible) {
        for (let i = 0; i < bypassCones.length; i++) {
          const pulse = 0.75 + 0.35 * Math.sin(localPhase * Math.PI * 16 - i * 1.1);
          bypassCones[i].scale.setScalar(pulse);
        }
      }
      if (preciserHoloGrid.visible) {
        holoRing.rotation.z = localPhase * Math.PI * 6;
      }

      autoTeachPod.ringMat.emissiveIntensity = showActiveLaser ? (autoTeachActive ? 2.2 : 0.75) : 0.28;
      autoTeachPod.laserMat.opacity = autoTeachActive ? 0.88 : 0.22;
      autoTeachPod.dotMat.opacity = autoTeachActive ? 0.95 : 0.25;

      for (const c of jedecTray.userData.chips) {
        c.visible = !carrying && !chipsSeated;
      }
      for (const sc of seatedChips) sc.visible = chipsSeated;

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

      const pitchMm = THREE.MathUtils.lerp(18.0, 26.5, effectivePitchT).toFixed(1);
      const modeTag = isMagLev
        ? '6-DOF MagLev 호버'
        : gantryTier === 'available'
        ? '코어리스 리니어 5m/s'
        : gantryTier === 'removed'
        ? '벨트 스텝(저하)'
        : '8-노즐 갱 헤드';
      const visionTag =
        visionTier === 'future'
          ? 'OTF 3D 프린지 + DVS(1µs)'
          : visionTier === 'available'
          ? isM62
            ? 'M6245급 CoaXPress OTF'
            : '200fps CoaXPress OTF'
          : isM62
          ? '기계식 Set Plate (표준 비전 없음)'
          : visionTier === 'removed'
          ? '수동 지그 티칭'
          : '오토티칭 대기 (COK 셋업용)';
      return {
        stepIndex,
        statusLabel,
        telemetry: `${modeTag} · 피치 ${pitchMm}mm · ${visionTag}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
