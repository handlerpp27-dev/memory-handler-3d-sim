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
 * Zone 4: 컨택부 (Test Site, Pusher/Match Plate, Floating PEEK Insert, BGA Solder Balls & Gold Pogo Socket Interface)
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

  // === LAYER 3 (LOWER-MID, local Y = 0.48..0.78): Precision Test Sockets + Gold Pogo Pin Contactor Arrays ===
  const socketLayer = new THREE.Group();
  const pogoPinGroups = [];

  for (const [sx, sz] of siteCoords) {
    const sock = new THREE.Group();
    sock.position.set(sx, 0.48, sz);

    // Socket base housing
    const sockHousing = makeRoundedBox(0.76, 0.14, 0.62, 0.014, 2, mats.socketBody);
    sockHousing.position.y = 0.07;
    sock.add(sockHousing);

    // Precision Machined Socket Guide Frame (chamfered funnel walls + alignment pin bushings)
    const wallT = 0.075;
    const gF = makeRoundedBox(0.78, 0.12, wallT, 0.01, 2, mats.socketGuide);
    gF.position.set(0, 0.19, 0.275);
    const gB = gF.clone();
    gB.position.z = -0.275;
    const gL = makeRoundedBox(wallT, 0.12, 0.56, 0.01, 2, mats.socketGuide);
    gL.position.set(-0.35, 0.19, 0);
    const gR = gL.clone();
    gR.position.x = 0.35;
    sock.add(gF, gB, gL, gR);

    // Alignment Guide Bushings (2 diagonal corners per socket)
    for (const [bx, bz] of [
      [-0.31, -0.24],
      [0.31, 0.24],
    ]) {
      const bush = makeCyl(0.044, 0.044, 0.14, 16, mats.chrome);
      bush.position.set(bx, 0.19, bz);
      sock.add(bush);
    }

    // 5×4 Gold Pogo Pin / Elastomer Contactor Array (visibly compresses when BGA balls land!)
    const pogoGroup = new THREE.Group();
    const pogoCols = 5;
    const pogoRows = 4;
    const pogoGeo = new THREE.CylinderGeometry(0.014, 0.017, 0.15, 10);
    const pogoInst = new THREE.InstancedMesh(pogoGeo, mats.gold, pogoCols * pogoRows);
    const dummy = new THREE.Object3D();
    let pIdx = 0;
    for (let r = 0; r < pogoRows; r++) {
      for (let c = 0; c < pogoCols; c++) {
        const px = -0.17 + (c / (pogoCols - 1)) * 0.34;
        const pz = -0.13 + (r / (pogoRows - 1)) * 0.26;
        dummy.position.set(px, 0.185, pz);
        dummy.updateMatrix();
        pogoInst.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
    pogoInst.instanceMatrix.needsUpdate = true;
    pogoGroup.add(pogoInst);
    sock.add(pogoGroup);
    pogoPinGroups.push(pogoGroup);

    socketLayer.add(sock);
  }
  stackMount.add(wrapExplodable(socketLayer, 0, -0.15, 0));

  // [FUTURE: pusher_press_loadcell] Animated 0.3s UV Cyan-Violet Laser Socket Self-Cleaning Sweep Bar!
  const uvCleanerBar = new THREE.Group();
  const cleanHead = makeRoundedBox(2.24, 0.06, 0.1, 0.01, 2, mats.futureViolet);
  cleanHead.position.set(0, 0.86, 0);
  const uvSheet = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.32), mats.futurePlasma);
  uvSheet.position.set(0, 0.72, 0);
  const uvLine = makeBox(2.05, 0.018, 0.036, mats.futureCyan);
  uvLine.position.set(0, 0.58, 0);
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

    // Floating ±X/Y micro-compliance springs connecting insert to aluminum frame
    const spL = buildHelicalSpring({ radius: 0.02, height: 0.09, turns: 4, wireRadius: 0.005, material: mats.chrome, axis: 'x' });
    spL.position.set(-0.37, 0, 0);
    const spR = spL.clone();
    spR.position.set(0.37, 0, 0);
    ins.add(spL, spR);

    // Closed Stainless Retaining Latches holding BGA chip tightly (crucial for 90° vertical STH-5800!)
    for (const lx of [-0.26, 0.26]) {
      const latch = makeRoundedBox(0.11, 0.028, 0.14, 0.005, 2, mats.chrome);
      latch.position.set(lx, 0.068, 0);
      ins.add(latch);
    }

    // Macro BGA Memory Package with full 5×4 3D Gold Solder Ball Array underneath!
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
    bgaChip.position.y = -0.022; // Solder balls protrude cleanly below the PEEK insert!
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
        { label: '테스트 트레이 · 플로팅 PEEK 인서트 · BGA', pos: new THREE.Vector3(1.12, 1.24, 0.65) },
        { label: '골드 포고핀 소켓 & 가이드 프레임', pos: new THREE.Vector3(-1.05, 0.92, 0.55) },
        { label: 'Advantest Hi-Fix 로드보드 (하부 수평)', pos: new THREE.Vector3(0.95, 0.66, 0.92) },
      ]
    : [
        { label: '수평 가압 푸셔 (+Z→-Z)', pos: new THREE.Vector3(0.95, 1.85, 1.18) },
        { label: '매치 플레이트 & 컴플라이언스 스프링', pos: new THREE.Vector3(-1.02, 1.98, 0.78) },
        { label: '90° 수직 직립 테스트 트레이 · BGA', pos: new THREE.Vector3(1.08, 2.15, 0.16) },
        { label: '수직 소켓 월 & 골드 포고핀', pos: new THREE.Vector3(-1.05, 1.38, -0.14) },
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

      // Test Tray drops slightly into Socket Guide Frame so BGA gold solder balls touch Gold Pogo Pins!
      trayDynamicGroup.position.y = 0.94 - seat * 0.17 * strokeScale;

      // Gold Pogo Pins subtly compress under BGA solder ball contact force!
      for (const pg of pogoPinGroups) {
        pg.position.y = -seat * 0.032 * strokeScale;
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
        statusLabel = '2. 컴플라이언스 스프링 가압 · BGA-포고핀 밀착';
      } else if (localPhase < 0.74) {
        stepIndex = 2;
        statusLabel = '3. 512P 고속 병렬 전기 테스트 (ATE Pulse 인가)';
      } else {
        stepIndex = 3;
        statusLabel = '4. 가압 해제 & 푸셔 원점 후퇴';
      }

      // Verified 512P BGA press load: 6~15 kN (600~1,500 kgf, DDR5/UFS baseline; up to 55 kN LPDDR5X 315B)
      const forceKn = (seat * 11.2).toFixed(1);
      const forceKg = Math.round(seat * 1140);
      const pressModeTag =
        pressTier === 'future'
          ? cleaningWindow
            ? 'CRES 선별 레이저 세정 (0.5~2s)'
            : '30–60kN 서보프레스 + 16~32구역 피에조 레벨링'
          : isM62
          ? '수평 하부 도킹 (-Y)'
          : '90° 수직 평면 도킹 (+Z→-Z)';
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
