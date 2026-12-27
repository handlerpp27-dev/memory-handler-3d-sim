import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  createDetailedPcbTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  buildDetailedBGAChip,
  buildHelicalSpring,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 4: 컨택부 (Test Site, Pusher/Match Plate, TFE Floating Insert, SAC305 BGA & ISC Conductive Silicone Rubber Socket iSC)
 * Verified against ISC Co., Ltd. (㈜아이에스시) patents KR101366171B1 & CN104884964A:
 *  - Layer 3 features authentic ISC iSC 5-layer conductive silicone rubber socket:
 *      Hi-Fix ENIG/Au landing pads -> Ultra-thin translucent smoky silicone elastomer sheet (0.3-1.0mm)
 *      + Embedded 5×4 vertically magnetic-aligned Ni/Au conductive particle columns (Z-compression animation!)
 *      + Amber Polyimide (PI) reinforcement film frame + Chamfered CNC metallic Socket Guide Frame!
 * Machine-Accurate Contact Orientation:
 *  - Advantest M6242P: Horizontal Bottom-Up Contact (Test Tray horizontal, Pusher presses downward -Y onto bottom Hi-Fix socket board)
 *  - SEMES STH-5800: 90° Vertical Plane Contact (Test Tray 90° upright vertical, Pusher presses horizontally +Z -> -Z onto rear vertical TIU socket wall!)
 */
export function createContactScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture('HBM/DDR5', '512P BGA');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.34, metalness: 0.16 });
  const pcbTex = createDetailedPcbTexture(machineId);
  const pcbTopMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.32, metalness: 0.24 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.25, 0));

  // Core contact stack built cleanly along local +Y (Bottom = ATE/LoadBoard, Mid = Socket & Test Tray, Top = Pusher).
  // For M6242P: stack stands upright (Horizontal Bottom-Up Contact, Pusher presses -Y).
  // For STH-5800: stack is rotated +90° around X so local +Y becomes +Z!
  //   -> Rear (-Z) = Vertical ATE Test Head & TIU Socket Wall, Center = 90° Upright Vertical Test Tray, Front (+Z) = Horizontal Pusher pressing +Z -> -Z!
  const stackMount = new THREE.Group();
  if (isM62) {
    stackMount.position.set(0, 0.25, 0);
  } else {
    // 90° Vertical Plane Contact mounting frame on cleanroom plinth
    const vFrameBase = makeRoundedBox(3.15, 0.14, 3.05, 0.02, 3, mats.chassisDark);
    vFrameBase.position.set(0, 0.07, 0);
    // Vertical ATE Docking Rear Support Pillars
    for (const sx of [-1.22, 1.22]) {
      const pillar = makeRoundedBox(0.16, 2.38, 0.22, 0.018, 2, mats.brushedAlum);
      pillar.position.set(sx, 1.26, -1.16);
      const brace = makeBox(0.08, 0.65, 0.65, mats.brandAccent);
      brace.position.set(sx, 0.42, -0.78);
      root.add(pillar, brace);
    }
    root.add(vFrameBase);

    stackMount.position.set(0, 1.38, -0.78);
    stackMount.rotation.x = Math.PI / 2;
  }
  root.add(stackMount);

  // 2×2 Macro High-Parallelism Contact Site Coordinates (in stackMount local X-Z plane)
  const siteCoords = [
    [-0.56, -0.44],
    [0.56, -0.44],
    [-0.56, 0.44],
    [0.56, 0.44],
  ];

  // === LAYER 4 (BOTTOM, local Y = 0.0..0.46): ATE Test Head Interface + Hi-Fix / TIU Multi-Layer Load Board ===
  const loadBoardLayer = new THREE.Group();

  // Heavy ATE Test Head Docking Base
  const ateHead = makeRoundedBox(2.55, 0.26, 2.05, 0.025, 3, mats.chassisDark);
  ateHead.position.y = 0.13;
  const ateStripe = makeBox(2.58, 0.06, 2.08, mats.brandAccent);
  ateStripe.position.y = 0.08;
  loadBoardLayer.add(ateHead, ateStripe);

  // Docking alignment pillars on corners
  for (const [cx, cz] of [
    [-1.12, -0.88],
    [1.12, -0.88],
    [-1.12, 0.88],
    [1.12, 0.88],
  ]) {
    const col = makeCyl(0.055, 0.055, 0.16, 16, mats.chrome);
    col.position.set(cx, 0.31, cz);
    loadBoardLayer.add(col);
  }

  // Multi-Layer PCB Load Board (Hi-Fix / TIU)
  const pcbBody = makeRoundedBox(2.26, 0.11, 1.82, 0.012, 2, mats.pcbDark);
  pcbBody.position.y = 0.42;
  const pcbTopFace = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.76), pcbTopMat);
  pcbTopFace.rotation.x = -Math.PI / 2;
  pcbTopFace.position.y = 0.478;
  loadBoardLayer.add(pcbBody, pcbTopFace);

  // Glowing PCB High-Speed Signal Bus Bars + Electrical Pulse Rings (animated during Test phase!)
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRings = [];
  const siteLedMats = [];

  for (const [sx, sz] of siteCoords) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.27, 28), pulseMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sx, 0.484, sz);
    loadBoardLayer.add(ring);
    pulseRings.push(ring);

    // Per-site Pass/Active SMD status LED on load board
    const ledMat = mats.ledOff.clone();
    siteLedMats.push(ledMat);
    const led = makeBox(0.09, 0.03, 0.045, ledMat);
    led.position.set(sx + 0.34, 0.49, sz + 0.26);
    loadBoardLayer.add(led);
  }

  // Glowing PCB edge bus strip
  const busGlowMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.15 });
  const busStripF = makeBox(1.8, 0.018, 0.035, busGlowMat);
  busStripF.position.set(0, 0.484, 0.82);
  const busStripB = busStripF.clone();
  busStripB.position.z = -0.82;
  loadBoardLayer.add(busStripF, busStripB);

  // [AVAILABLE: traceability_rfid_2d] Emerald Auto-Docking Alignment Beacon Rings on ATE Load Board Corners
  const dockAvailRings = new THREE.Group();
  for (const [cx, cz] of [
    [-1.12, -0.88],
    [1.12, -0.88],
    [-1.12, 0.88],
    [1.12, 0.88],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 20), mats.availGlow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.42, cz);
    dockAvailRings.add(ring);
  }
  dockAvailRings.visible = false;
  loadBoardLayer.add(dockAvailRings);

  // [FUTURE: traceability_rfid_2d] 4-Point Laser Interferometer Zero-Drift Auto-Docking Beams & Micron-Lock Reticles!
  const dockFutureBeams = new THREE.Group();
  for (const [cx, cz] of [
    [-1.12, -0.88],
    [1.12, -0.88],
    [-1.12, 0.88],
    [1.12, 0.88],
  ]) {
    const laser = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.95, 10), mats.futureCyan);
    laser.position.set(cx, 1.38, cz);
    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.13, 20), mats.futureGlow);
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.set(cx, 0.48, cz);
    const reticleTop = reticle.clone();
    reticleTop.position.y = 2.05;
    dockFutureBeams.add(laser, reticle, reticleTop);
  }
  dockFutureBeams.visible = false;
  loadBoardLayer.add(dockFutureBeams);

  stackMount.add(wrapExplodable(loadBoardLayer, 0, -0.52, 0));

  // === LAYER 3 (LOWER-MID, local Y = 0.48..0.72): ISC iSC 5-Layer Conductive Silicone Rubber Socket ===
  // (Hi-Fix ENIG/Au landing pads -> Ultra-Thin Smoky Silicone Elastomer Sheet + Embedded 5×4 Vertical Ni/Au Conductive Columns
  //  -> Amber Polyimide PI Reinforcement Frame -> Chamfered CNC Metallic Socket Guide Frame + Hard-Stop Bushings!)
  const socketLayer = new THREE.Group();
  const elastomerCompressGroups = [];
  const padGeo = new THREE.BoxGeometry(0.044, 0.006, 0.044);
  const colShaftGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.064, 10);
  const colCapGeo = new THREE.CylinderGeometry(0.018, 0.015, 0.01, 10);

  for (const [sx, sz] of siteCoords) {
    const sock = new THREE.Group();
    sock.position.set(sx, 0.48, sz);

    // 1. Hi-Fix / TIU Direct-Pressure ENIG/Au Landing Pad Array (5×4 gold pads, solderless fast modular sheet swap!)
    const padInst = new THREE.InstancedMesh(padGeo, mats.gold, 20);
    const pDummy = new THREE.Object3D();
    let idxPad = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        pDummy.position.set(-0.17 + (c / 4) * 0.34, 0.005, -0.13 + (r / 3) * 0.26);
        pDummy.updateMatrix();
        padInst.setMatrixAt(idxPad++, pDummy.matrix);
      }
    }
    padInst.instanceMatrix.needsUpdate = true;
    sock.add(padInst);

    // 2. Low-Profile Socket Retainer Seat + Over-Compression Hard-Stop Perimeter
    const retainerL = makeRoundedBox(0.08, 0.036, 0.6, 0.006, 2, mats.socketBody);
    retainerL.position.set(-0.34, 0.022, 0);
    const retainerR = retainerL.clone();
    retainerR.position.x = 0.34;
    const retainerF = makeRoundedBox(0.76, 0.036, 0.08, 0.006, 2, mats.socketBody);
    retainerF.position.set(0, 0.022, 0.26);
    const retainerB = retainerF.clone();
    retainerB.position.z = -0.26;
    sock.add(retainerL, retainerR, retainerF, retainerB);

    // 3. Compressible ISC Elastomer Assembly (anchored at y = 0.008 so scale.y compresses cleanly downward onto ENIG pads!)
    const elastomerGroup = new THREE.Group();
    elastomerGroup.position.y = 0.008;

    // 3a. Embedded 5×4 Vertically Magnetic-Aligned Ni/Au Conductive Particle Columns (KR101366171B1)
    const colInst = new THREE.InstancedMesh(colShaftGeo, mats.gold, 20);
    const capInst = new THREE.InstancedMesh(colCapGeo, mats.gold, 20);
    const cDummy = new THREE.Object3D();
    let idxCol = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const px = -0.17 + (c / 4) * 0.34;
        const pz = -0.13 + (r / 3) * 0.26;
        cDummy.position.set(px, 0.032, pz);
        cDummy.updateMatrix();
        colInst.setMatrixAt(idxCol, cDummy.matrix);
        cDummy.position.set(px, 0.066, pz);
        cDummy.updateMatrix();
        capInst.setMatrixAt(idxCol, cDummy.matrix);
        idxCol++;
      }
    }
    colInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    elastomerGroup.add(colInst, capInst);

    // 3b. Ultra-Thin Translucent Smoky Silicone Elastomer Matrix (0.3-1.0mm scaled h=0.058 — reveals gold Ni/Au columns inside!)
    const siliconeSheet = makeRoundedBox(0.56, 0.058, 0.44, 0.006, 2, mats.smokySilicone);
    siliconeSheet.position.y = 0.032;
    elastomerGroup.add(siliconeSheet);

    // 3c. Amber Polyimide (PI) Reinforcement Film Frame (CN104884964A — locks >=0.20mm pitch & prevents lateral bulging!)
    const piThick = 0.016;
    const piBorder = 0.052;
    const piF = makeBox(0.62, piThick, piBorder, mats.polyimideAmber);
    piF.position.set(0, 0.038, 0.215);
    const piB = piF.clone();
    piB.position.z = -0.215;
    const piL = makeBox(piBorder, piThick, 0.48, mats.polyimideAmber);
    piL.position.set(-0.285, 0.038, 0);
    const piR = piL.clone();
    piR.position.x = 0.285;
    elastomerGroup.add(piF, piB, piL, piR);

    sock.add(elastomerGroup);
    elastomerCompressGroups.push(elastomerGroup);

    // 4. Chamfered CNC Metallic Socket Guide Frame (Socket Guide) + Alignment Bushings + Over-Compression Hard-Stops
    const wallT = 0.072;
    const gF = makeRoundedBox(0.78, 0.095, wallT, 0.01, 2, mats.socketGuide);
    gF.position.set(0, 0.088, 0.275);
    const gB = gF.clone();
    gB.position.z = -0.275;
    const gL = makeRoundedBox(wallT, 0.095, 0.56, 0.01, 2, mats.socketGuide);
    gL.position.set(-0.35, 0.088, 0);
    const gR = gL.clone();
    gR.position.x = 0.35;
    // Bright CNC chamfered lead-in trim strips mating cleanly to TFE Insert Carrier
    const trimF = makeBox(0.66, 0.014, 0.022, mats.stainless);
    trimF.position.set(0, 0.136, 0.246);
    const trimB = trimF.clone();
    trimB.position.z = -0.246;
    sock.add(gF, gB, gL, gR, trimF, trimB);

    // Hardened Diagonal Alignment Guide Bushings + Over-Compression Hard-Stop Pads
    for (const [bx, bz] of [
      [-0.31, -0.24],
      [0.31, 0.24],
    ]) {
      const bush = makeCyl(0.044, 0.044, 0.12, 16, mats.chrome);
      bush.position.set(bx, 0.092, bz);
      sock.add(bush);
    }
    for (const [hx, hz] of [
      [-0.31, 0.24],
      [0.31, -0.24],
    ]) {
      const hardStop = makeCyl(0.026, 0.026, 0.032, 12, mats.brass);
      hardStop.position.set(hx, 0.142, hz);
      sock.add(hardStop);
    }

    socketLayer.add(sock);
  }
  stackMount.add(wrapExplodable(socketLayer, 0, -0.15, 0));

  // [FUTURE: pusher_press_loadcell] Animated Elastomer Pad AOI / Non-Abrasive Cleaning Sweep (UV Laser for iSP Pogo)
  const uvCleanerBar = new THREE.Group();
  const cleanHead = makeRoundedBox(2.24, 0.06, 0.1, 0.01, 2, mats.futureViolet);
  cleanHead.position.set(0, 0.82, 0);
  const uvSheet = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.28), mats.futurePlasma);
  uvSheet.position.set(0, 0.68, 0);
  const uvLine = makeBox(2.05, 0.018, 0.036, mats.futureCyan);
  uvLine.position.set(0, 0.55, 0);
  uvCleanerBar.add(cleanHead, uvSheet, uvLine);
  uvCleanerBar.visible = false;
  stackMount.add(uvCleanerBar);

  // === LAYER 2 (UPPER-MID, local Y = 0.86..1.08): Metallic Test Tray + Floating PEEK Inserts + BGA Chips w/ Gold Balls ===
  const trayLayer = new THREE.Group();
  const trayDynamicGroup = new THREE.Group();
  trayDynamicGroup.position.y = 0.94;

  // Bright Machined Anodized Aluminum Test Tray Section Frame
  const frameOuterW = 2.18;
  const frameOuterD = 1.66;
  const beamT = 0.13;
  const tfF = makeRoundedBox(frameOuterW, 0.09, beamT, 0.012, 2, mats.brightAlum);
  tfF.position.z = frameOuterD / 2 - beamT / 2;
  const tfB = tfF.clone();
  tfB.position.z = -frameOuterD / 2 + beamT / 2;
  const tfL = makeRoundedBox(beamT, 0.09, frameOuterD - beamT, 0.012, 2, mats.brightAlum);
  tfL.position.x = -frameOuterW / 2 + beamT / 2;
  const tfR = tfL.clone();
  tfR.position.x = frameOuterW / 2 - beamT / 2;
  const tfMidX = makeBox(0.09, 0.075, frameOuterD - beamT * 1.5, mats.brushedAlum);
  const tfMidZ = makeBox(frameOuterW - beamT * 1.5, 0.075, 0.09, mats.brushedAlum);
  const trayAccent = makeBox(frameOuterW * 0.92, 0.028, 0.032, mats.brandAccent);
  trayAccent.position.set(0, 0.048, frameOuterD / 2 - 0.02);
  trayDynamicGroup.add(tfF, tfB, tfL, tfR, tfMidX, tfMidZ, trayAccent);

  // Floating PEEK Inserts + Retention Latches + Macro BGA Packages (with 5×4 Gold Solder Balls clearly visible!)
  for (const [sx, sz] of siteCoords) {
    const ins = new THREE.Group();
    ins.position.set(sx, 0, sz);

    // PEEK insert open perimeter collar (open underside so BGA gold solder balls face Pogo pins directly!)
    const iF = makeRoundedBox(0.68, 0.085, 0.09, 0.008, 2, mats.peekInsert);
    iF.position.z = 0.21;
    const iB = iF.clone();
    iB.position.z = -0.21;
    const iL = makeRoundedBox(0.09, 0.085, 0.44, 0.008, 2, mats.peekInsert);
    iL.position.x = -0.295;
    const iR = iL.clone();
    iR.position.x = 0.295;
    ins.add(iF, iB, iL, iR);

    // TFE 2-step coupling shoulder-screw floating mounts (matching TFE Insert Carrier!)
    for (const [fx, fz] of [
      [-0.35, -0.22],
      [0.35, 0.22],
    ]) {
      const fPin = makeCyl(0.022, 0.022, 0.09, 12, mats.brass);
      fPin.position.set(fx, 0.005, fz);
      ins.add(fPin);
    }

    // Closed Recessed Retaining Latches holding BGA chip tightly (crucial for 90° vertical STH-5800!)
    for (const lx of [-0.26, 0.26]) {
      const latch = makeRoundedBox(0.11, 0.028, 0.14, 0.005, 2, mats.chrome);
      latch.position.set(lx, 0.068, 0);
      ins.add(latch);
    }

    // Macro BGA Memory Package with full 5×4 3D Silver-Metallic SAC305 Solder Ball Array underneath!
    const bgaChip = buildDetailedBGAChip({
      width: 0.46,
      depth: 0.35,
      height: 0.075,
      mats,
      showBalls: true,
      ballCols: 5,
      ballRows: 4,
      chipTopMat,
    });
    bgaChip.position.y = -0.022; // SAC305 solder balls protrude cleanly below the TFE Insert Support Film!
    ins.add(bgaChip);

    trayDynamicGroup.add(ins);
  }
  trayLayer.add(trayDynamicGroup);
  stackMount.add(wrapExplodable(trayLayer, 0, 0.26, 0));

  // === LAYER 1 (TOP, local Y = 1.48..2.28): Pusher Block + Floating Compliance Springs + Match Plate COK + Pedestals ===
  const pusherLayer = new THREE.Group();
  const pusherDynamic = new THREE.Group();
  const pusherRestY = 1.66;
  pusherDynamic.position.y = pusherRestY;

  // Heavy Upper Pusher Drive Plate + Twin Precision Guide Shafts
  const pusherBlock = makeRoundedBox(2.22, 0.18, 1.72, 0.02, 2, mats.brightAlum);
  pusherBlock.position.y = 0.46;
  const pusherCap = makeRoundedBox(1.45, 0.14, 1.05, 0.018, 2, mats.chassisDark);
  pusherCap.position.y = 0.62;
  const pusherStripe = makeBox(2.24, 0.04, 0.12, mats.brandAccent);
  pusherStripe.position.set(0, 0.48, 0.82);

  // Twin actuator drive rods extending above Pusher Block
  for (const rx of [-0.72, 0.72]) {
    const rod = makeCyl(0.065, 0.065, 0.48, 20, mats.chrome);
    rod.position.set(rx, 0.86, 0);
    pusherDynamic.add(rod);
  }
  pusherDynamic.add(pusherBlock, pusherCap, pusherStripe);

  // Match Plate COK (suspended below Pusher Block via 4 real 3D Helical Compliance Springs!)
  const matchPlateGroup = new THREE.Group();
  const matchPlate = makeRoundedBox(2.04, 0.08, 1.56, 0.014, 2, mats.brushedAlum);
  matchPlate.position.y = 0.12;
  matchPlateGroup.add(matchPlate);

  // 4 Floating Compliance Springs (compress slightly during contact!)
  const complianceSprings = [];
  for (const [sx, sz] of siteCoords) {
    const spring = buildHelicalSpring({
      radius: 0.075,
      height: 0.26,
      turns: 5,
      wireRadius: 0.014,
      material: mats.stainless,
      axis: 'y',
    });
    spring.position.set(sx, 0.26, sz);
    pusherDynamic.add(spring);
    complianceSprings.push(spring);

    // Copper Thermal Contact Pedestal pressing directly onto BGA package top!
    const pedestal = makeRoundedBox(0.42, 0.16, 0.32, 0.012, 2, mats.copper);
    pedestal.position.set(sx, 0.0, sz);
    const tipPad = makeBox(0.38, 0.025, 0.28, mats.gold);
    tipPad.position.set(sx, -0.09, sz);
    matchPlateGroup.add(pedestal, tipPad);

    // Precision Tapered Alignment Guide Pins mating into Socket Guide Frame bushings!
    for (const [gx, gz] of [
      [-0.31, -0.24],
      [0.31, 0.24],
    ]) {
      const pinShaft = makeCyl(0.024, 0.024, 0.26, 12, mats.chrome);
      pinShaft.position.set(sx + gx, -0.04, sz + gz);
      const pinTip = makeCyl(0.024, 0.008, 0.06, 12, mats.chrome);
      pinTip.position.set(sx + gx, -0.2, sz + gz);
      matchPlateGroup.add(pinShaft, pinTip);
    }
  }

  pusherDynamic.add(matchPlateGroup);

  // === 4-TIER PUSHER / LOADCELL & THERMAL ATC SUB-GROUPS ===
  // [REMOVED: pusher_press_loadcell] Chunky Plain Grey Pneumatic Cylinder + Red Uneven-Force Pulse
  const pusherRemovedGroup = new THREE.Group();
  const pneumCyl = makeCyl(0.32, 0.32, 0.56, 20, mats.removedGrey);
  pneumCyl.position.y = 0.88;
  const unevenWarn = makeBox(2.12, 0.045, 1.62, mats.removedWarn);
  unevenWarn.position.y = 0.16;
  pusherRemovedGroup.add(pneumCyl, unevenWarn);
  pusherRemovedGroup.visible = false;
  pusherDynamic.add(pusherRemovedGroup);

  // [AVAILABLE: pusher_press_loadcell] 4-Corner Glowing Emerald 10kHz Piezo Load-Cell Columns + Balance Perimeter Ring!
  const pusherAvailGroup = new THREE.Group();
  for (const [lx, lz] of [
    [-0.92, -0.68],
    [0.92, -0.68],
    [-0.92, 0.68],
    [0.92, 0.68],
  ]) {
    const lcCol = makeCyl(0.075, 0.075, 0.28, 16, mats.availEmerald);
    lcCol.position.set(lx, 0.28, lz);
    const lcRing = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 8, 18), mats.availGlow);
    lcRing.rotation.x = Math.PI / 2;
    lcRing.position.set(lx, 0.28, lz);
    pusherAvailGroup.add(lcCol, lcRing);
  }
  const balF = makeBox(2.08, 0.03, 0.032, mats.availGlow);
  balF.position.set(0, 0.14, 0.78);
  const balB = balF.clone();
  balB.position.z = -0.78;
  pusherAvailGroup.add(balF, balB);
  pusherAvailGroup.visible = false;
  pusherDynamic.add(pusherAvailGroup);

  // [FUTURE: pusher_press_loadcell] Multi-Zone Piezo Active Leveling Matrix + FBG Optical Harnesses!
  const pusherFutureGroup = new THREE.Group();
  for (const [sx, sz] of siteCoords) {
    // 2×2 micro-piezo active leveling actuators per site (16 micro-actuators total!)
    for (const dx of [-0.14, 0.14]) {
      for (const dz of [-0.11, 0.11]) {
        const piezo = makeRoundedBox(0.11, 0.26, 0.09, 0.01, 2, mats.futureViolet);
        piezo.position.set(sx + dx, 0.27, sz + dz);
        const cap = makeBox(0.115, 0.025, 0.095, mats.gold);
        cap.position.set(sx + dx, 0.39, sz + dz);
        pusherFutureGroup.add(piezo, cap);
      }
    }
    // Glowing cyan FBG fiber-optic loop
    const fbg = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 8, 24), mats.futureCyan);
    fbg.rotation.x = Math.PI / 2;
    fbg.position.set(sx, 0.2, sz);
    pusherFutureGroup.add(fbg);
  }
  pusherFutureGroup.visible = false;
  pusherDynamic.add(pusherFutureGroup);

  // [FUTURE: thermal_sensor_atc] Per-DUT Stacked Copper/Violet TEC + 2-Phase Micro-Channel Cold-Plates on Pusher!
  const pusherTecGroup = new THREE.Group();
  for (const [sx, sz] of siteCoords) {
    const tecPlate = makeRoundedBox(0.56, 0.075, 0.44, 0.012, 2, mats.futureViolet);
    tecPlate.position.set(sx, 0.06, sz);
    const coolantRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.016, 8, 22), mats.futureCyan);
    coolantRing.rotation.x = Math.PI / 2;
    coolantRing.position.set(sx, 0.09, sz);
    pusherTecGroup.add(tecPlate, coolantRing);
  }
  pusherTecGroup.visible = false;
  matchPlateGroup.add(pusherTecGroup);

  pusherLayer.add(pusherDynamic);
  stackMount.add(wrapExplodable(pusherLayer, 0, 0.72, 0));

  // Contact zone pulse point light
  const pulseLight = new THREE.PointLight(0x38bdf8, 0.0, 4.0, 1.5);
  pulseLight.position.set(0, 0.78, 0);
  stackMount.add(pulseLight);

  // Callout anchors tailored accurately to horizontal (M6242P) vs 90° vertical (STH-5800) orientation!
  const callouts = isM62
    ? [
        { label: '푸셔 블록 & 컴플라이언스 스프링', pos: new THREE.Vector3(0.95, 2.38, 0.52) },
        { label: '매치 플레이트 & 구리 가압 페데스탈', pos: new THREE.Vector3(-0.98, 1.82, 0.56) },
        { label: 'TFE 테스트 트레이 · SAC305 BGA', pos: new THREE.Vector3(1.12, 1.24, 0.65) },
        { label: 'ISC 실리콘 러버 소켓 (iSC · Ni/Au 칼럼 · PI 프레임)', pos: new THREE.Vector3(-1.05, 0.9, 0.55) },
        { label: 'Advantest Hi-Fix 로드보드 (하부 수평)', pos: new THREE.Vector3(0.95, 0.64, 0.92) },
      ]
    : [
        { label: '수평 가압 푸셔 (+Z→-Z)', pos: new THREE.Vector3(0.95, 2.28, 1.38) },
        { label: '매치 플레이트 & 컴플라이언스 스프링', pos: new THREE.Vector3(-1.12, 2.08, 0.86) },
        { label: '90° 수직 TFE 테스트 트레이 · SAC305 BGA', pos: new THREE.Vector3(1.08, 2.22, 0.16) },
        { label: '수직 ISC 실리콘 러버 소켓 (iSC · Ni/Au 칼럼 · PI)', pos: new THREE.Vector3(-1.05, 1.24, -0.14) },
        { label: '90° 수직 TIU 로드보드 · ATE 헤드', pos: new THREE.Vector3(0.95, 0.72, -0.58) },
      ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: isM62
      ? { position: [3.65, 2.85, 3.95], target: [0.0, 1.32, 0.0] }
      : { position: [3.85, 2.35, 3.25], target: [0.0, 1.32, 0.05] },
    update(dt, { playing, speed, explodeFactor, tiers = {} }) {
      const pressTier = tiers.pusher_press_loadcell || 'baseline';
      const thermalTier = tiers.thermal_sensor_atc || 'baseline';
      const dockTier = tiers.traceability_rfid_2d || 'baseline';

      // Apply Live 4-Tier 3D Hardware Visibility
      pusherRemovedGroup.visible = pressTier === 'removed';
      pusherAvailGroup.visible = pressTier === 'available';
      pusherFutureGroup.visible = pressTier === 'future';
      for (const sp of complianceSprings) {
        sp.visible = pressTier === 'baseline' || pressTier === 'available';
      }
      pusherTecGroup.visible = thermalTier === 'future';
      dockAvailRings.visible = dockTier === 'available';
      dockFutureBeams.visible = dockTier === 'future';

      if (playing) {
        localPhase = (localPhase + dt * 0.17 * Math.min(speed, 4)) % 1;
      }

      // Animated CRES Selective UV Cyan-Violet Laser Socket Cleaning Sweep (0.5-2s) between contact cycles!
      const cleaningWindow = pressTier === 'future' && (localPhase < 0.16 || localPhase > 0.84);
      uvCleanerBar.visible = cleaningWindow;
      if (cleaningWindow) {
        const sweepT = localPhase < 0.16 ? localPhase / 0.16 : (localPhase - 0.84) / 0.16;
        uvCleanerBar.position.z = THREE.MathUtils.lerp(-0.78, 0.78, sweepT);
      }

      // 4-phase Contact Cycle:
      // 0.00 - 0.24: Pusher advances, alignment pins enter Socket Guide Frame
      // 0.24 - 0.36: Compliance springs compress, Test Tray seats onto Gold Pogo Pins!
      // 0.36 - 0.74: ATE Electrical Test Pulse waves propagate across sockets & load board!
      // 0.74 - 1.00: Pusher retracts smoothly back to standby position
      const engage = smoothstep(0.02, 0.28, localPhase) * (1 - smoothstep(0.74, 0.96, localPhase));
      const seat = smoothstep(0.22, 0.34, localPhase) * (1 - smoothstep(0.72, 0.84, localPhase));
      const testing = localPhase >= 0.35 && localPhase <= 0.73;

      // When exploded, pull back motion stroke slightly so layers stay cleanly separated
      const strokeScale = 1 - explodeFactor * 0.45;

      // Pusher moves from restY (1.66) down to contact (1.01) along local -Y
      pusherDynamic.position.y = pusherRestY - engage * 0.64 * strokeScale;

      // Compliance springs visually compress slightly on final seat!
      const springScaleY = 1 - seat * 0.24 * strokeScale;
      for (const sp of complianceSprings) {
        sp.scale.y = springScaleY;
      }
      matchPlateGroup.position.y = seat * 0.055 * strokeScale;

      // Test Tray drops into Socket Guide Frame so SAC305 BGA solder balls land cleanly on ISC Ni/Au elastomer columns!
      trayDynamicGroup.position.y = 0.94 - seat * 0.25 * strokeScale;

      // ISC Silicone Elastomer & Vertical Ni/Au Conductive Columns smoothly compress along Z (0.10-0.25mm stroke)!
      const elastomerScaleY = 1 - seat * 0.22 * strokeScale;
      for (const eg of elastomerCompressGroups) {
        eg.scale.y = elastomerScaleY;
      }

      // Glowing Electrical Test Pulse Waves during ATE Test!
      if (testing) {
        const testT = (localPhase - 0.35) / 0.38;
        const wave = (testT * 3.0) % 1;
        pulseMat.opacity = (1 - wave) * 0.92;
        pulseMat.color.setHex(testT > 0.68 ? 0x22c55e : 0x38bdf8);
        for (const r of pulseRings) {
          const s = 0.65 + wave * 1.35;
          r.scale.set(s, s, 1);
        }
        busGlowMat.opacity = 0.55 + Math.sin(testT * Math.PI * 12) * 0.35;
        pulseLight.color.setHex(testT > 0.68 ? 0x22c55e : 0x38bdf8);
        pulseLight.intensity = 1.6 + Math.sin(testT * Math.PI * 10) * 0.6;
        for (const lm of siteLedMats) {
          lm.color.setHex(testT > 0.55 ? 0x22c55e : 0x38bdf8);
          lm.emissive.setHex(testT > 0.55 ? 0x22c55e : 0x38bdf8);
          lm.emissiveIntensity = 1.8;
        }
      } else {
        pulseMat.opacity = 0;
        busGlowMat.opacity = 0.12;
        pulseLight.intensity = 0;
        for (const lm of siteLedMats) {
          lm.color.setHex(0x334155);
          lm.emissive.setHex(0x000000);
          lm.emissiveIntensity = 0;
        }
      }

      applyExplodeFactor(root, explodeFactor);

      let stepIndex = 0;
      let statusLabel = '1. 푸셔 전진 & 가이드 핀 1차 정렬';
      if (localPhase < 0.24) {
        stepIndex = 0;
        statusLabel = isM62
          ? '1. 상부 푸셔 하강(-Y) & 가이드 핀 정렬'
          : '1. 수평 푸셔 전진(+Z→-Z) & 90° 수직 가이드 정렬';
      } else if (localPhase < 0.36) {
        stepIndex = 1;
        statusLabel = '2. ISC 러버 소켓(iSC) 0.10~0.25mm 압축 · SAC305 BGA 무손상 밀착';
      } else if (localPhase < 0.74) {
        stepIndex = 2;
        statusLabel = '3. 512P 고속 병렬 전기 테스트 (0.3~1.0mm 초단경로 · 20~40+GHz)';
      } else {
        stepIndex = 3;
        statusLabel = '4. 가압 해제 & 푸셔 원점 후퇴';
      }

      // Verified ISC iSC 512P press load: 10~25 gf/ball (~40% lighter than pogo) -> DDR5/UFS 6.2~15.4 kN (LPDDR5X 315B ~24~32 kN)
      const forceKn = (seat * 8.4).toFixed(1);
      const forceKg = Math.round(seat * 855);
      const pressModeTag =
        pressTier === 'future'
          ? cleaningWindow
            ? '엘라스토머 패드 AOI·비연마 세정 (포고 iSP용 UV 레이저)'
            : '16~32구역 피에조 레벨링 · ISC iSC (10~25gf/ball)'
          : isM62
          ? '수평 도킹 · ISC iSC (10~25gf/ball · No Ball Damage)'
          : '90° 수직 도킹 · ISC iSC (10~25gf/ball · No Ball Damage)';
      return {
        stepIndex,
        statusLabel,
        telemetry: `${pressModeTag} · 가압: ${forceKn} kN (${forceKg.toLocaleString()} kgf) · ${testing ? 'ATE PULSE ON' : 'STANDBY'}`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
