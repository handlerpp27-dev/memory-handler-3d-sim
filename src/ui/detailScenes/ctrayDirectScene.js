import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  createDetailedPcbTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  makeTube,
  buildDetailedBGAChip,
  buildHelicalSpring,
  buildLinearRail,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
  getThermalColor,
  getThermalIntensity,
} from './commonDetail.js';

/**
 * Zone 7: C-Tray 직결 (Zero-Load/Unload Open-Bottom C-Tray Direct Test — 8-Tray 2-Step Interleaved 512P)
 *
 * 5-Layer Explodable CAD Anatomy showcasing the 7 Core Enabling Technologies:
 *  - Layer 1 (Bottom, -0.56Y): ATE Hi-Fix Load Board + 6-DOF Under-Deck Optical Vision Cameras + SEMI E142 Status LEDs
 *  - Layer 2 (Lower-Mid, -0.22Y): 2× Pitch-Relaxed ISC Conductive Silicone Rubber Sockets (2×2 active sites for 2-Step!)
 *  - Layer 3 (Mid, +0.06Y): Precision XYθ Step-and-Repeat Linear Stage + Hardened Center Datum Pin (CTE 1/2)
 *                           + Vacuum Flattening Clamps + Cryo Dry N₂ Curtain Nozzles (active at T <= 0°C)
 *  - Layer 4 (Hero, +0.38Y): Open-Bottom Low-CTE CF-PEEK / Al-CFRP JEDEC C-Tray (4×2 = 8 pockets, 0 top latches!)
 *                            with 45° chamfer funnels, 0.4mm outer-edge support ledges + PI strip, UHF RFID tag,
 *                            8 FBGA chips (SAC305 balls fully exposed below!) & live Virtual BIN Map halos
 *  - Layer 5 (Top, +0.92Y): Direct-ATC Conduction Thermal Pusher Array (Temperature-reactive coolant manifold,
 *                           helical compliance springs & Graphite TIM pads heating/cooling chips locally)
 */

function createCTrayBankBlueprintTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 290;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b1526';
  ctx.fillRect(0, 0, 512, 290);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 282);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 15px "Malgun Gothic", sans-serif';
  ctx.fillText('ZERO-P&P C-TRAY DIRECT TEST (8-TRAY 2-STEP · 512P)', 16, 28);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px "Malgun Gothic", sans-serif';
  ctx.fillText('Test Tray 0매 · 2×피치 완화 ISC 러버 소켓 · SEMI E142 가상맵 → 1:N 외부 Sorter', 16, 47);

  // Draw 4×2 macro 8-Tray Bank (each JEDEC C-Tray = 128 ea -> 1,024 ea total, 512P × 2 Steps)
  const ox = 20;
  const oy = 62;
  const tw = 112;
  const th = 72;
  const gap = 8;
  for (let br = 0; br < 2; br++) {
    for (let bc = 0; bc < 4; bc++) {
      const bx = ox + bc * (tw + gap);
      const by = oy + br * (th + gap);
      ctx.fillStyle = '#142238';
      ctx.fillRect(bx, by, tw, th);
      ctx.strokeStyle = bc === 0 && br === 0 ? '#38bdf8' : '#475569';
      ctx.lineWidth = bc === 0 && br === 0 ? 2 : 1.3;
      ctx.strokeRect(bx, by, tw, th);

      const cols = 8;
      const rows = 4;
      const cw = (tw - 12) / cols;
      const ch = (th - 12) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          // Even columns = Step 1 (cyan), Odd columns = Step 2 (emerald)
          ctx.fillStyle = c % 2 === 0 ? '#38bdf8' : '#22c55e';
          ctx.fillRect(bx + 6 + c * cw + 1, by + 6 + r * ch + 1, cw - 2.2, ch - 2.2);
        }
      }
      // Center Datum Pin indicator dot
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(bx + tw / 2, by + th / 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Flow Strip at bottom
  ctx.fillStyle = '#111d33';
  ctx.fillRect(18, 224, 476, 48);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 224, 476, 48);

  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(28, 236, 10, 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px "Malgun Gothic", sans-serif';
  ctx.fillText('Step 1 (512P 짝수열)', 44, 245);

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(186, 236, 10, 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('Step 2 (512P 홀수열 · +1.3s)', 202, 245);

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(386, 236, 10, 10);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText('중앙 데이텀', 402, 245);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px "Malgun Gothic", sans-serif';
  ctx.fillText('OHT 직투입 → Dry N₂ 로드락 → 2-Step Direct-ATC → 1BIN 직배출 → 외부 1:N 고속 Sorter (2D DPM)', 28, 265);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRfidLabelTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 58);

  // Mini 2D DataMatrix grid on left
  ctx.fillStyle = '#f8fafc';
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 6; c++) {
      if ((r === 0 || c === 0 || (r * 5 + c * 3) % 2 === 0)) {
        ctx.fillRect(12 + c * 7, 11 + r * 7, 5, 5);
      }
    }
  }
  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('OPEN-BTM C-TRAY', 68, 27);
  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 12px monospace';
  ctx.fillText('CF-PEEK · E142 RFID', 68, 47);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCTrayDirectScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture(isM62 ? 'DDR5-6400' : 'LPDDR5X', 'OPEN-BTM');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.32, metalness: 0.16 });
  const pcbTex = createDetailedPcbTexture(machineId);
  const pcbTopMat = new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.32, metalness: 0.24 });
  const blueprintTex = createCTrayBankBlueprintTexture();
  const blueprintMat = new THREE.MeshStandardMaterial({ map: blueprintTex, roughness: 0.34, metalness: 0.08 });
  const rfidTex = createRfidLabelTexture();
  const rfidMat = new THREE.MeshStandardMaterial({ map: rfidTex, roughness: 0.35, metalness: 0.12 });

  // Dedicated dynamic thermal & vision materials
  const thermalPipeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 0.65,
    metalness: 0.4,
    roughness: 0.25,
  });
  const timPadMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: new THREE.Color(0xf97316),
    emissiveIntensity: 0.35,
    metalness: 0.35,
    roughness: 0.55,
  });
  const visionConeMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const n2MistMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.75, 0));

  // Front-right pedestal blueprint plaque showing 8-Tray 2-Step 512P Bank & Virtual BIN Flow
  const mapPlaqueGroup = new THREE.Group();
  const mapBacking = makeRoundedBox(1.56, 0.06, 0.90, 0.012, 2, mats.chassisDark);
  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.84), blueprintMat);
  mapFace.position.y = 0.032;
  mapFace.rotation.x = -Math.PI / 2;
  mapPlaqueGroup.add(mapBacking, mapFace);
  mapPlaqueGroup.position.set(1.24, 0.22, 1.56);
  mapPlaqueGroup.rotation.x = 0.24;
  mapPlaqueGroup.rotation.y = -0.18;
  root.add(mapPlaqueGroup);

  // Exact Interleaved Step-and-Repeat Geometry:
  // C-Tray has 4 cols × 2 rows (pitchX = 0.72, pitchZ = 0.78)
  // Fixed ISC Rubber Socket has 2 cols × 2 rows at X = ±0.72 (2× pitch-relaxed!)
  // Step 1: stageX = +0.36 -> col 0 (-1.08+0.36=-0.72) & col 2 (+0.36+0.36=+0.72) hit sockets dead-center!
  // Step 2: stageX = -0.36 -> col 1 (-0.36-0.36=-0.72) & col 3 (+1.08-0.36=+0.72) hit sockets dead-center!
  const pitchX = 0.72;
  const pitchZ = 0.78;
  const socketCoords = [
    [-0.72, -0.39],
    [0.72, -0.39],
    [-0.72, 0.39],
    [0.72, 0.39],
  ];
  const pocketCols = [-1.08, -0.36, 0.36, 1.08];
  const pocketRows = [-0.39, 0.39];

  // =========================================================================
  // LAYER 1 (BOTTOM, Explodes -0.56Y): ATE Hi-Fix Load Board + 6-DOF Under-Deck Vision
  // =========================================================================
  const loadBoardLayer = new THREE.Group();

  const ateBase = makeRoundedBox(3.45, 0.24, 2.08, 0.025, 3, mats.chassisDark);
  ateBase.position.y = 0.26;
  const ateStripe = makeBox(3.48, 0.05, 2.11, mats.brandAccent);
  ateStripe.position.y = 0.22;
  loadBoardLayer.add(ateBase, ateStripe);

  // Corner docking alignment columns
  for (const [cx, cz] of [
    [-1.56, -0.88],
    [1.56, -0.88],
    [-1.56, 0.88],
    [1.56, 0.88],
  ]) {
    const col = makeCyl(0.055, 0.055, 0.16, 16, mats.chrome);
    col.position.set(cx, 0.45, cz);
    loadBoardLayer.add(col);
  }

  // Multi-Layer Hi-Fix PCB (CTE 15 ppm/°C reference)
  const pcbBody = makeRoundedBox(3.02, 0.10, 1.72, 0.012, 2, mats.pcbDark);
  pcbBody.position.y = 0.55;
  const pcbFace = new THREE.Mesh(new THREE.PlaneGeometry(2.94, 1.64), pcbTopMat);
  pcbFace.rotation.x = -Math.PI / 2;
  pcbFace.position.y = 0.602;
  loadBoardLayer.add(pcbBody, pcbFace);

  // 6-DOF Under-Deck Optical Vision Cameras (peering upward at C-Tray datum fiducials)
  const visionCones = [];
  for (const vx of [-1.22, 1.22]) {
    const camBody = makeRoundedBox(0.22, 0.14, 0.22, 0.016, 2, mats.darkMatte);
    camBody.position.set(vx, 0.49, 0.72);
    const lens = makeCyl(0.055, 0.065, 0.08, 16, mats.chrome);
    lens.position.set(vx, 0.60, 0.72);
    const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 20), mats.ledCyan);
    lensRing.rotation.x = Math.PI / 2;
    lensRing.position.set(vx, 0.642, 0.72);

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.05, 0.42, 20, 1, true), visionConeMat);
    cone.position.set(vx, 0.86, 0.72);
    visionCones.push(cone);

    loadBoardLayer.add(camBody, lens, lensRing, cone);
  }

  // Per-site signal pulse rings & LED indicators on Load Board
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRings = [];
  const siteLedMats = [];
  for (const [sx, sz] of socketCoords) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.30, 28), pulseMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(sx, 0.606, sz);
    loadBoardLayer.add(ring);
    pulseRings.push(ring);

    const lMat = mats.ledOff.clone();
    siteLedMats.push(lMat);
    const led = makeBox(0.11, 0.025, 0.05, lMat);
    led.position.set(sx + 0.34, 0.614, sz + 0.24);
    loadBoardLayer.add(led);
  }

  root.add(wrapExplodable(loadBoardLayer, 0, -0.56, 0));

  // =========================================================================
  // LAYER 2 (LOWER-MID, Explodes -0.22Y): 2× Pitch-Relaxed ISC Silicone Rubber Socket (iSC)
  // =========================================================================
  const socketLayer = new THREE.Group();
  const elastomerCompressGroups = [];
  const padGeo = new THREE.BoxGeometry(0.036, 0.006, 0.036);
  const colShaftGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.068, 10);
  const colCapGeo = new THREE.CylinderGeometry(0.016, 0.013, 0.01, 10);

  for (const [sx, sz] of socketCoords) {
    const sock = new THREE.Group();
    sock.position.set(sx, 0.604, sz);

    // ENIG/Au Landing Pads (5×4)
    const padInst = new THREE.InstancedMesh(padGeo, mats.gold, 20);
    const pDummy = new THREE.Object3D();
    let idxPad = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        pDummy.position.set(-0.15 + (c / 4) * 0.30, 0.004, -0.11 + (r / 3) * 0.22);
        pDummy.updateMatrix();
        padInst.setMatrixAt(idxPad++, pDummy.matrix);
      }
    }
    padInst.instanceMatrix.needsUpdate = true;
    sock.add(padInst);

    // CNC Metallic Socket Guide Perimeter + Hard-Stop Frame
    const rL = makeRoundedBox(0.07, 0.044, 0.54, 0.006, 2, mats.socketGuide);
    rL.position.set(-0.29, 0.026, 0);
    const rR = rL.clone();
    rR.position.x = 0.29;
    const rF = makeRoundedBox(0.65, 0.044, 0.07, 0.006, 2, mats.socketGuide);
    rF.position.set(0, 0.026, 0.235);
    const rB = rF.clone();
    rB.position.z = -0.235;
    sock.add(rL, rR, rF, rB);

    // Compressible ISC Elastomer Matrix + Vertical Ni/Au Conductive Particle Columns + Amber PI Film
    const elGroup = new THREE.Group();
    elGroup.position.y = 0.008;

    const colInst = new THREE.InstancedMesh(colShaftGeo, mats.gold, 20);
    const capInst = new THREE.InstancedMesh(colCapGeo, mats.gold, 20);
    const cDummy = new THREE.Object3D();
    let idxCol = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        const px = -0.15 + (c / 4) * 0.30;
        const pz = -0.11 + (r / 3) * 0.22;
        cDummy.position.set(px, 0.036, pz);
        cDummy.updateMatrix();
        colInst.setMatrixAt(idxCol, cDummy.matrix);
        cDummy.position.set(px, 0.072, pz);
        cDummy.updateMatrix();
        capInst.setMatrixAt(idxCol, cDummy.matrix);
        idxCol++;
      }
    }
    colInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    elGroup.add(colInst, capInst);

    // Translucent Smoky Silicone Sheet (reveals gold Ni/Au columns inside!)
    const silSheet = makeRoundedBox(0.49, 0.064, 0.38, 0.006, 2, mats.smokySilicone);
    silSheet.position.y = 0.036;
    elGroup.add(silSheet);

    // Amber Polyimide (PI) Pitch-Lock Reinforcement Film
    const piF = makeBox(0.54, 0.014, 0.045, mats.polyimideAmber);
    piF.position.set(0, 0.042, 0.185);
    const piB = piF.clone();
    piB.position.z = -0.185;
    const piL = makeBox(0.045, 0.014, 0.41, mats.polyimideAmber);
    piL.position.set(-0.248, 0.042, 0);
    const piR = piL.clone();
    piR.position.x = 0.248;
    elGroup.add(piF, piB, piL, piR);

    sock.add(elGroup);
    elastomerCompressGroups.push(elGroup);
    socketLayer.add(sock);
  }

  root.add(wrapExplodable(socketLayer, 0, -0.22, 0));

  // =========================================================================
  // LAYER 3 (MID, Explodes +0.06Y): XYθ Step-and-Repeat Linear Stage + Dry N₂ Curtain
  // =========================================================================
  const stageBaseLayer = new THREE.Group();

  // Twin Precision Linear-Motor Rails along X (front & back of sockets)
  for (const rz of [-0.94, 0.94]) {
    const rail = buildLinearRail({ length: 3.65, width: 0.09, height: 0.06, mats });
    rail.position.set(0, 0.72, rz);
    stageBaseLayer.add(rail);
  }

  // Dry N₂ Curtain Nozzles (left & right — visually active when temperature <= 0°C!)
  const n2Particles = [];
  for (const side of [-1, 1]) {
    const manifold = makeRoundedBox(0.14, 0.14, 1.56, 0.016, 2, mats.brushedAlum);
    manifold.position.set(side * 2.02, 0.92, 0);
    const blueBand = makeBox(0.15, 0.035, 1.48, mats.pneumaticBlue);
    blueBand.position.set(side * 2.02, 0.98, 0);
    stageBaseLayer.add(manifold, blueBand);

    for (let k = 0; k < 5; k++) {
      const nz = -0.56 + k * 0.28;
      const mist = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 12, 1, true), n2MistMat);
      mist.rotation.z = side * (Math.PI / 2);
      mist.position.set(side * 1.72, 0.92, nz);
      stageBaseLayer.add(mist);
      n2Particles.push({ mesh: mist, side, baseX: side * 1.72, idx: k });
    }
  }

  root.add(wrapExplodable(stageBaseLayer, 0, 0.06, 0));

  // =========================================================================
  // LAYER 4 (HERO, Explodes +0.38Y): XYθ Moving Carriage + Vacuum Flattening Clamp
  //   + Hardened Center Datum Pin + Open-Bottom Low-CTE JEDEC C-Tray + 8 FBGA Chips
  // =========================================================================
  const trayExplodeLayer = new THREE.Group();
  const stageMover = new THREE.Group(); // Animates X (Step 1 <-> Step 2) and Y (Z-contact travel)
  const trayRestY = 0.94;
  stageMover.position.set(0.36, trayRestY, 0);
  trayExplodeLayer.add(stageMover);

  // Moving XY Carriage Side Bars + Vacuum Flattening Clamp Fingers (4 corners)
  const clampArms = [];
  for (const rz of [-0.94, 0.94]) {
    const carriageBar = makeRoundedBox(3.32, 0.09, 0.18, 0.014, 2, mats.brightAlum);
    carriageBar.position.set(0, -0.14, rz);
    stageMover.add(carriageBar);

    // Vacuum Flattening Clamp Arms pressing down onto C-Tray outer rail
    for (const cx of [-1.18, 1.18]) {
      const clampPivot = new THREE.Group();
      clampPivot.position.set(cx, -0.05, rz);
      const arm = makeRoundedBox(0.24, 0.045, 0.28, 0.008, 2, mats.pneumaticBlue);
      arm.position.set(0, 0.08, -Math.sign(rz) * 0.11);
      const vacPad = makeBox(0.20, 0.018, 0.10, mats.rubberBlack);
      vacPad.position.set(0, 0.05, -Math.sign(rz) * 0.20);
      clampPivot.add(arm, vacPad);
      stageMover.add(clampPivot);
      clampArms.push({ pivot: clampPivot, signZ: Math.sign(rz) });
    }
  }

  // Hardened Center Datum Pin (anchors C-Tray at center -> halves CTE expansion drift!)
  const datumPin = makeCyl(0.042, 0.052, 0.20, 18, mats.gold);
  datumPin.position.set(0, 0.02, 0);
  const datumRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.014, 10, 24), mats.ledAmber);
  datumRing.rotation.x = Math.PI / 2;
  datumRing.position.set(0, 0.08, 0);
  stageMover.add(datumPin, datumRing);

  // Open-Bottom Low-CTE CF-PEEK / Al-CFRP JEDEC C-Tray Frame (3.24 × 1.68)
  const trayW = 3.24;
  const trayD = 1.68;
  const trayH = 0.11;
  const trayMat = mats.peekInsert; // Low-CTE CF-PEEK dark precision composite
  const hybridTrimMat = mats.brushedAlum; // Metal/CFRP stiffener rib trim

  // Outer perimeter rails
  const railF = makeRoundedBox(trayW, trayH, 0.12, 0.012, 2, trayMat);
  railF.position.set(0, 0, trayD / 2 - 0.06);
  const railB = railF.clone();
  railB.position.z = -trayD / 2 + 0.06;
  const railL = makeRoundedBox(0.14, trayH, trayD - 0.20, 0.012, 2, trayMat);
  railL.position.set(-trayW / 2 + 0.07, 0, 0);
  const railR = railL.clone();
  railR.position.x = trayW / 2 - 0.07;

  // Embedded Al/CFRP stiffener accent strips along front/back rails (CTE 15 matching!)
  const stiffF = makeBox(trayW - 0.16, 0.024, 0.036, hybridTrimMat);
  stiffF.position.set(0, trayH / 2 + 0.008, trayD / 2 - 0.06);
  const stiffB = stiffF.clone();
  stiffB.position.z = -trayD / 2 + 0.06;

  // Front UHF RFID & 2D DataMatrix ID Tag
  const rfidPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.18), rfidMat);
  rfidPlate.position.set(-0.92, 0.0, trayD / 2 + 0.003);
  stageMover.add(railF, railB, railL, railR, stiffF, stiffB, rfidPlate);

  // Internal pocket grid dividers (leaving every pocket center COMPLETELY OPEN at bottom!)
  const midDividerZ = makeBox(trayW - 0.24, trayH * 0.92, 0.08, trayMat);
  midDividerZ.position.set(0, 0, 0);
  stageMover.add(midDividerZ);

  for (const dx of [-0.72, 0, 0.72]) {
    const divX = makeBox(0.08, trayH * 0.92, trayD - 0.20, trayMat);
    divX.position.set(dx, 0, 0);
    stageMover.add(divX);
  }

  // 8 Open-Bottom Pockets + Thin 0.4mm Support Ledges + Polyimide Strips + 8 Detailed FBGA Chips + Virtual BIN Map Halos
  const chipBinMats = [];
  const chipBinHalos = [];
  let chipIdx = 0;

  for (let r = 0; r < pocketRows.length; r++) {
    for (let c = 0; c < pocketCols.length; c++) {
      const px = pocketCols[c];
      const pz = pocketRows[r];

      // Ultra-thin Open-Bottom outer-edge support ledges (only holds outer 0.4mm package edge; BGA center is 100% open!)
      const ledgeL = makeBox(0.055, 0.018, 0.50, mats.polyimideAmber);
      ledgeL.position.set(px - 0.24, -trayH / 2 + 0.012, pz);
      const ledgeR = ledgeL.clone();
      ledgeR.position.x = px + 0.24;
      stageMover.add(ledgeL, ledgeR);

      // Detailed FBGA Package with silver-metallic SAC305 Solder Balls exposed directly through the open bottom!
      const chip = buildDetailedBGAChip({
        width: 0.48,
        depth: 0.36,
        height: 0.072,
        mats,
        showBalls: true,
        ballCols: 5,
        ballRows: 4,
        chipTopMat,
      });
      chip.position.set(px, -trayH / 2 + 0.022, pz);
      stageMover.add(chip);

      // Virtual BIN Map Floating Holographic Status Ring above each chip (updated live after Step 1, Step 2, Re-Plunge!)
      const bMat = new THREE.MeshBasicMaterial({
        color: 0x64748b,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.19, 20), bMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(px, 0.11, pz);
      stageMover.add(halo);

      chipBinMats.push(bMat);
      chipBinHalos.push({ mesh: halo, col: c, row: r, idx: chipIdx });
      chipIdx++;
    }
  }

  root.add(wrapExplodable(trayExplodeLayer, 0, 0.38, 0));

  // =========================================================================
  // LAYER 5 (TOP, Explodes +0.92Y): 상부 Direct-ATC 전도 열제어 푸셔 어레이
  // =========================================================================
  const pusherExplodeLayer = new THREE.Group();
  const pusherDynamic = new THREE.Group();
  const pusherRestY = 1.64;
  pusherDynamic.position.y = pusherRestY;
  pusherExplodeLayer.add(pusherDynamic);

  // Upper 4-Corner Servo Press Bridge Plate
  const pressPlate = makeRoundedBox(2.38, 0.14, 1.48, 0.02, 3, mats.chassisLight);
  pressPlate.position.y = 0.42;
  const pressAccent = makeBox(2.41, 0.036, 1.51, mats.brandAccent);
  pressAccent.position.y = 0.47;
  pusherDynamic.add(pressPlate, pressAccent);

  // Thermal Fluid-Loop Manifold Block (Direct-ATC Base Temperature Carrier)
  const manifoldBlock = makeRoundedBox(2.12, 0.14, 1.24, 0.016, 2, mats.copper);
  manifoldBlock.position.y = 0.24;
  pusherDynamic.add(manifoldBlock);

  // Glowing Temperature-Reactive Fluid-Loop Coolant Pipes on top of manifold
  const pipeL = makeTube(
    [
      new THREE.Vector3(-0.92, 0.52, -0.45),
      new THREE.Vector3(-0.92, 0.66, -0.45),
      new THREE.Vector3(0.92, 0.66, -0.45),
      new THREE.Vector3(0.92, 0.52, -0.45),
    ],
    0.032,
    thermalPipeMat
  );
  const pipeR = makeTube(
    [
      new THREE.Vector3(-0.92, 0.52, 0.45),
      new THREE.Vector3(-0.92, 0.66, 0.45),
      new THREE.Vector3(0.92, 0.66, 0.45),
      new THREE.Vector3(0.92, 0.52, 0.45),
    ],
    0.032,
    thermalPipeMat
  );
  pusherDynamic.add(pipeL, pipeR);

  // 2×2 Individual Compliant Direct-ATC Micro-Pusher Plungers + Helical Springs + Graphite TIM Pads
  for (const [sx, sz] of socketCoords) {
    const plungerGroup = new THREE.Group();
    plungerGroup.position.set(sx, 0, sz);

    const shaft = makeCyl(0.065, 0.065, 0.24, 16, mats.chrome);
    shaft.position.y = 0.08;
    const spring = buildHelicalSpring({
      radius: 0.095,
      height: 0.18,
      turns: 5,
      wireRadius: 0.012,
      material: mats.stainless,
    });
    spring.position.y = 0.01;

    // Direct-Conduction Thermal Foot (fits squarely onto unobstructed top EMC of BGA chip!)
    const foot = makeRoundedBox(0.42, 0.065, 0.31, 0.008, 2, mats.copper);
    foot.position.y = -0.055;
    const timPad = makeRoundedBox(0.40, 0.022, 0.29, 0.004, 2, timPadMat);
    timPad.position.y = -0.098;

    plungerGroup.add(shaft, spring, foot, timPad);
    pusherDynamic.add(plungerGroup);
  }

  root.add(wrapExplodable(pusherExplodeLayer, 0, 0.92, 0));

  // =========================================================================
  // 3D Engineering Callouts
  // =========================================================================
  const callouts = [
    { label: '상부 Direct-ATC 전도 푸셔 · TIM 패드', pos: new THREE.Vector3(-0.72, 2.26, -0.42) },
    { label: 'Open-Bottom 저CTE C-Tray (상부 래치 0개)', pos: new THREE.Vector3(1.18, 1.12, -0.78) },
    { label: '중앙 데이텀 핀 (CTE 열변위 50% 반감)', pos: new THREE.Vector3(0.0, 1.08, 0.02) },
    { label: '진공 평탄화 클램프 & XYθ 2-Step 레일', pos: new THREE.Vector3(-1.45, 0.96, 0.96) },
    { label: '2×피치 완화 ISC 러버 소켓 (Ni/Au 칼럼)', pos: new THREE.Vector3(-0.72, 0.68, 0.44) },
    { label: '하부 6-DOF 비전 정렬 카메라 & Hi-Fix', pos: new THREE.Vector3(1.22, 0.56, 0.84) },
    { label: '8-Tray 2-Step 512P 공정 맵 (1:N Sorter)', pos: new THREE.Vector3(1.24, 0.36, 1.56) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [4.35, 3.35, 4.95],
      target: [0.08, 1.05, 0.15],
    },
    update(dt, { playing, speed, explodeFactor, temperature = 85 }) {
      if (playing) {
        localPhase = (localPhase + dt * 0.125 * Math.min(speed, 4)) % 1;
      }

      // 1) Temperature-reactive Direct-ATC manifold & Cryo Dry N₂ curtain
      const tColor = getThermalColor(temperature);
      const tInt = Math.max(0.35, getThermalIntensity(temperature));
      thermalPipeMat.color.copy(tColor);
      thermalPipeMat.emissive.copy(tColor);
      thermalPipeMat.emissiveIntensity = 0.45 + tInt * 0.55;
      timPadMat.emissive.copy(tColor);
      timPadMat.emissiveIntensity = 0.25 + tInt * 0.45;

      const isCold = temperature <= 0;
      n2MistMat.opacity = isCold ? 0.16 + 0.08 * Math.sin(localPhase * Math.PI * 16) : 0.0;
      if (isCold) {
        for (const p of n2Particles) {
          p.mesh.position.x = p.baseX - p.side * ((localPhase * 4 + p.idx * 0.19) % 0.24);
        }
      }

      // 2) Full 5-Phase Choreography:
      //  0.00 - 0.14 : Vacuum Flattening Clamp Lock + 6-DOF Under-Deck Vision Scan
      //  0.14 - 0.44 : Step 1 Press & Parallel Test (Even columns col 0 & 2 on 2×2 ISC sockets!)
      //  0.44 - 0.54 : XYθ Precision Linear Stage 1-Pitch Step Shift (+0.36 -> -0.36)
      //  0.54 - 0.78 : Step 2 Press & Parallel Test (Odd columns col 1 & 3!)
      //  0.78 - 0.91 : In-Chamber Auto Re-Plunge (Site 7 Contact Fail Amber -> 1.1s micro-lift/press -> Green!)
      //  0.91 - 1.00 : Virtual BIN Map Broadcast & Reset for Next Bank
      const visionActive = localPhase < 0.16 || (localPhase > 0.46 && localPhase < 0.55);
      visionConeMat.opacity = visionActive ? 0.18 + 0.12 * Math.sin(localPhase * Math.PI * 24) : 0.03;

      // Clamp closed during 0.05..0.93
      const clampAmt = smoothstep(0.03, 0.09, localPhase) * (1 - smoothstep(0.92, 0.97, localPhase));
      for (const ca of clampArms) {
        ca.pivot.rotation.x = ca.signZ * (1 - clampAmt) * 0.48;
      }

      // Stage X shift: +0.36 (Step 1) -> -0.36 (Step 2) -> back to +0.36 at cycle reset
      const stepShift = smoothstep(0.45, 0.53, localPhase) * (1 - smoothstep(0.93, 0.99, localPhase));
      const stageX = 0.36 - stepShift * pitchX;

      // Contact Plunge Seat (0 = lifted, 1 = seated & compressing ISC rubber)
      const seat1 = smoothstep(0.14, 0.21, localPhase) * (1 - smoothstep(0.39, 0.44, localPhase));
      const seat2 = smoothstep(0.54, 0.61, localPhase) * (1 - smoothstep(0.74, 0.78, localPhase));
      const replungeSeat = smoothstep(0.80, 0.83, localPhase) * (1 - smoothstep(0.88, 0.91, localPhase));
      const seat = Math.max(seat1, seat2, replungeSeat);

      // Move stage & pusher synchronously with ZERO clipping
      stageMover.position.x = stageX;
      stageMover.position.y = trayRestY - seat * 0.175;
      // Pusher descends from 1.64 -> 0.985 so TIM pad (-0.098 local -> y = 0.887) meets chip top squarely!
      pusherDynamic.position.y = pusherRestY - seat * 0.655;

      // Elastic Z-compression of ISC Silicone Rubber Sheets & Ni/Au Conductive Columns
      for (const eg of elastomerCompressGroups) {
        eg.scale.y = 1 - seat * 0.24;
      }

      // Electrical Test Pulse & Load Board LEDs
      const testingNow = (localPhase > 0.21 && localPhase < 0.39) || (localPhase > 0.61 && localPhase < 0.74) || (localPhase > 0.83 && localPhase < 0.88);
      pulseMat.opacity = testingNow ? 0.35 + 0.35 * Math.sin(localPhase * Math.PI * 36) : 0.0;
      for (let i = 0; i < pulseRings.length; i++) {
        const s = testingNow ? 0.92 + 0.16 * Math.sin(localPhase * Math.PI * 24 + i) : 0.85;
        pulseRings[i].scale.setScalar(s);
        if (testingNow) {
          siteLedMats[i].color.setHex(0x38bdf8);
          siteLedMats[i].emissive.setHex(0x38bdf8);
          siteLedMats[i].emissiveIntensity = 1.4;
        } else if (localPhase >= 0.74 && localPhase < 0.86 && i === 3) {
          siteLedMats[i].color.setHex(0xf59e0b);
          siteLedMats[i].emissive.setHex(0xf59e0b);
          siteLedMats[i].emissiveIntensity = 1.5;
        } else if (localPhase >= 0.39) {
          siteLedMats[i].color.setHex(0x22c55e);
          siteLedMats[i].emissive.setHex(0x22c55e);
          siteLedMats[i].emissiveIntensity = 1.1;
        } else {
          siteLedMats[i].color.setHex(0x334155);
          siteLedMats[i].emissive.setHex(0x000000);
          siteLedMats[i].emissiveIntensity = 0;
        }
      }

      // Virtual BIN Map Halos above all 8 chips (SEMI E142 Electronic Map)
      for (const h of chipBinHalos) {
        const mat = chipBinMats[h.idx];
        const isStep1Chip = h.col % 2 === 0;
        const isTrueFail = h.idx === 2; // 1 true silicon fail (BIN3 Red)
        const isContactFailChip = h.idx === 7; // 1 contact fail recovered by Re-Plunge!

        if (isStep1Chip) {
          if (localPhase < 0.21) {
            mat.color.setHex(0x64748b);
            mat.opacity = 0.22;
          } else if (localPhase < 0.39) {
            mat.color.setHex(0x38bdf8);
            mat.opacity = 0.75;
          } else {
            mat.color.setHex(isTrueFail ? 0xef4444 : 0x22c55e);
            mat.opacity = 0.85;
          }
        } else {
          if (localPhase < 0.61) {
            mat.color.setHex(0x64748b);
            mat.opacity = 0.22;
          } else if (localPhase < 0.74) {
            mat.color.setHex(0x38bdf8);
            mat.opacity = 0.75;
          } else if (isContactFailChip && localPhase < 0.87) {
            mat.color.setHex(0xf59e0b); // Amber Contact Fail -> triggers In-Chamber Re-Plunge!
            mat.opacity = 0.92;
          } else {
            mat.color.setHex(0x22c55e); // Recovered to BIN1 Green!
            mat.opacity = 0.85;
          }
        }
      }

      applyExplodeFactor(root, explodeFactor);

      // Live Physics Telemetry Calculation (CF-PEEK CTE 18 + Direct-ATC + Center Datum)
      const dT = Math.abs(temperature - 25);
      const relThermalUm = Math.round(148 * Math.abs(18 * (dT * 0.45) - 15 * (dT * 0.35)) * 1e-3);
      const totalOffsetUm = Math.round(relThermalUm + Math.hypot(30, 30, 8));

      let stepIndex = 0;
      let statusLabel = '';
      if (explodeFactor > 0.25) {
        stepIndex = 0;
        statusLabel = '5단 CAD 분해 뷰 · Open-Bottom C-Tray + Direct-ATC + 2×피치 완화 ISC 러버 소켓';
      } else if (localPhase < 0.14) {
        stepIndex = 0;
        statusLabel = '1. 진공 평탄화 클램프 체결 · 중앙 데이텀 고정 & 하부 6-DOF 비전 정렬 (±8µm)';
      } else if (localPhase < 0.44) {
        stepIndex = 1;
        statusLabel = '2. Step 1 (짝수열 512P) · 상부 Direct-ATC 전도 가압 & ISC 러버 무손상 접촉';
      } else if (localPhase < 0.78) {
        stepIndex = 2;
        statusLabel = '3. XYθ 1피치 미세 이동(+1.3s) → Step 2 (홀수열 512P) 2×피치 완화 연속 테스트';
      } else {
        stepIndex = 3;
        statusLabel =
          localPhase < 0.91
            ? '4. Contact Fail 감지 → 현장 1.1s 자동 Re-Plunge 즉시 구제 (가성불량 -78%)'
            : '4. SEMI E142 가상 BIN Map 기록 완료 → 1BIN 직배출 & 외부 1:N 고속 Sorter 이송';
      }

      const tStr = `${temperature > 0 ? '+' : ''}${Math.round(temperature)}°C`;
      const n2Str = isCold ? 'Dry N₂ ON(-75°C)' : 'Dry N₂ 대기';
      return {
        stepIndex,
        statusLabel,
        telemetry: `온도 ${tStr} · 외곽 오차 ±${totalOffsetUm}µm(CTE ±${relThermalUm}µm) · ${n2Str} · Test Tray 0매`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
