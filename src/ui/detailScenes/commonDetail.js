import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getThermalColor, getThermalIntensity } from '../../models/shared/materials.js';

export { getThermalColor, getThermalIntensity };

/**
 * Creates an isolated PBR material palette for a single close-up diorama instance
 * so disposing the diorama cleanly releases every material and texture without
 * affecting the main simulator scene.
 *
 * @param {'m6242p'|'sth5800'} machineId
 */
export function createDetailMaterials(machineId = 'm6242p') {
  const isM62 = machineId === 'm6242p';
  const brandHex = isM62 ? 0xc8102e : 0x0b4da2;
  const brandBrightHex = isM62 ? 0xfb7185 : 0x38bdf8;
  const chassisHex = isM62 ? 0xe4e7ec : 0xf0f4f8;

  const mats = {
    brandAccent: new THREE.MeshStandardMaterial({
      color: brandHex,
      metalness: 0.28,
      roughness: 0.28,
    }),
    brandBright: new THREE.MeshStandardMaterial({
      color: brandBrightHex,
      emissive: new THREE.Color(brandBrightHex),
      emissiveIntensity: 0.65,
      metalness: 0.15,
      roughness: 0.22,
    }),
    chassisLight: new THREE.MeshStandardMaterial({
      color: chassisHex,
      metalness: 0.18,
      roughness: 0.34,
    }),
    chassisMid: new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.34,
      roughness: 0.34,
    }),
    chassisDark: new THREE.MeshStandardMaterial({
      color: 0x1e2633,
      metalness: 0.44,
      roughness: 0.44,
    }),
    darkMatte: new THREE.MeshStandardMaterial({
      color: 0x111722,
      metalness: 0.22,
      roughness: 0.66,
    }),
    brightAlum: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      metalness: 0.86,
      roughness: 0.22,
    }),
    brushedAlum: new THREE.MeshStandardMaterial({
      color: 0xb8c4d2,
      metalness: 0.84,
      roughness: 0.28,
    }),
    stainless: new THREE.MeshStandardMaterial({
      color: 0xd0d8e2,
      metalness: 0.9,
      roughness: 0.18,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xedf2f7,
      metalness: 0.96,
      roughness: 0.1,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: 0xf0c954,
      metalness: 0.94,
      roughness: 0.16,
    }),
    solderSac305: new THREE.MeshStandardMaterial({
      color: 0xd4dde8,
      metalness: 0.9,
      roughness: 0.18,
    }),
    smokySilicone: new THREE.MeshPhysicalMaterial({
      color: 0x453220,
      metalness: 0.04,
      roughness: 0.28,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
    polyimideAmber: new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: new THREE.Color(0x78350f),
      emissiveIntensity: 0.16,
      metalness: 0.18,
      roughness: 0.24,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0xc97438,
      metalness: 0.86,
      roughness: 0.26,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: 0xd1aa4e,
      metalness: 0.88,
      roughness: 0.24,
    }),
    peekInsert: new THREE.MeshStandardMaterial({
      color: 0x3b352d,
      metalness: 0.16,
      roughness: 0.46,
    }),
    peekHighlight: new THREE.MeshStandardMaterial({
      color: 0x52493d,
      metalness: 0.2,
      roughness: 0.42,
    }),
    jedecTray: new THREE.MeshStandardMaterial({
      color: 0x1e242d,
      metalness: 0.16,
      roughness: 0.52,
    }),
    icMold: new THREE.MeshStandardMaterial({
      color: 0x171c24,
      metalness: 0.18,
      roughness: 0.36,
    }),
    icSubstrate: new THREE.MeshStandardMaterial({
      color: 0x115232,
      metalness: 0.22,
      roughness: 0.36,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: 0x0d5c36,
      metalness: 0.22,
      roughness: 0.34,
    }),
    pcbDark: new THREE.MeshStandardMaterial({
      color: 0x083424,
      metalness: 0.25,
      roughness: 0.38,
    }),
    pneumaticBlue: new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      metalness: 0.18,
      roughness: 0.3,
    }),
    vacuumTip: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      metalness: 0.12,
      roughness: 0.36,
    }),
    rubberBlack: new THREE.MeshStandardMaterial({
      color: 0x14181f,
      metalness: 0.08,
      roughness: 0.82,
    }),
    insulationWall: new THREE.MeshStandardMaterial({
      color: 0x3a485c,
      metalness: 0.28,
      roughness: 0.56,
    }),
    glassClear: new THREE.MeshPhysicalMaterial({
      color: 0x9ec5e8,
      metalness: 0.04,
      roughness: 0.08,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    glassChamber: new THREE.MeshPhysicalMaterial({
      color: 0x7db2e0,
      metalness: 0.05,
      roughness: 0.1,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
    ledCyan: makeEmissiveMat(0x38bdf8, 1.35),
    ledGreen: makeEmissiveMat(0x22c55e, 1.35),
    ledAmber: makeEmissiveMat(0xf59e0b, 1.35),
    ledRed: makeEmissiveMat(0xef4444, 1.4),
    ledOff: new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.15,
      roughness: 0.45,
    }),
    binPass: new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: new THREE.Color(0x16a34a),
      emissiveIntensity: 0.38,
      metalness: 0.2,
      roughness: 0.32,
    }),
    binRetest: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xd97706),
      emissiveIntensity: 0.38,
      metalness: 0.2,
      roughness: 0.32,
    }),
    binFail: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 0.42,
      metalness: 0.2,
      roughness: 0.32,
    }),
    socketBody: new THREE.MeshStandardMaterial({
      color: 0x2c3442,
      metalness: 0.26,
      roughness: 0.42,
    }),
    socketGuide: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.58,
      roughness: 0.32,
    }),

    // === 4-Tier Mechatronics Upgrade Materials ===
    removedGrey: new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.22,
      roughness: 0.78,
    }),
    removedWarn: makeEmissiveMat(0xef4444, 1.55),
    availEmerald: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.68,
      roughness: 0.26,
    }),
    availGlow: makeEmissiveMat(0x34d399, 1.65),
    ceramicWhite: new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.08,
      roughness: 0.16,
    }),
    futureViolet: new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      metalness: 0.74,
      roughness: 0.24,
    }),
    futureGlow: makeEmissiveMat(0xa78bfa, 1.75),
    futureCyan: makeEmissiveMat(0x22d3ee, 1.85),
    futureGlass: new THREE.MeshPhysicalMaterial({
      color: 0x8b5cf6,
      emissive: new THREE.Color(0x4c1d95),
      emissiveIntensity: 0.35,
      metalness: 0.1,
      roughness: 0.12,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    futurePlasma: new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    futureHoloViolet: new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    availLaserSheet: new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };

  return mats;
}

export function makeEmissiveMat(hexColor, emissiveIntensity = 1.2) {
  return new THREE.MeshStandardMaterial({
    color: hexColor,
    emissive: new THREE.Color(hexColor),
    emissiveIntensity,
    metalness: 0.12,
    roughness: 0.22,
  });
}

export function makeRoundedBox(w, h, d, radius = 0.02, segments = 3, material = null) {
  const r = Math.min(radius, w * 0.44, h * 0.44, d * 0.44);
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, segments, r), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeBox(w, h, d, material = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeCyl(rt, rb, h, segs = 20, material = null) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeTube(points, radius = 0.02, material = null, tubularSegs = 28, radialSegs = 10) {
  const vecs = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Generates a realistic laser-marked IC top surface texture for FBGA memory packages.
 */
export function createChipTopTexture(code = 'DDR5-6400', subCode = '16Gb FBGA') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#191f28';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle epoxy texture border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 240);

  // Pin-1 laser dot
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.arc(34, 34, 10, 0, Math.PI * 2);
  ctx.fill();

  // Laser-etched markings
  ctx.fillStyle = '#d8e1ec';
  ctx.font = '700 28px "Consolas", monospace';
  ctx.fillText(code, 30, 118);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px "Consolas", monospace';
  ctx.fillText(subCode, 30, 154);

  ctx.fillStyle = '#64748b';
  ctx.font = '600 16px "Consolas", monospace';
  ctx.fillText('LOT 26W52 · KR', 30, 198);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a crisp Carrier Tray RFID / 2D DataMatrix barcode nameplate texture.
 */
export function createCarrierTagTexture(machineId = 'm6242p') {
  const isM62 = machineId === 'm6242p';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);

  ctx.fillStyle = isM62 ? '#A6192E' : '#0B4DA2';
  ctx.fillRect(0, 0, 14, 128);
  ctx.fillRect(0, 112, 512, 16);

  // Barcode stripes
  ctx.fillStyle = '#0f172a';
  let x = 28;
  for (let i = 0; i < 24; i++) {
    const w = (i * 7 + 3) % 4 === 0 ? 5 : 2;
    ctx.fillRect(x, 18, w, 74);
    x += w + 3;
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 30px "Consolas", monospace';
  ctx.fillText(isM62 ? 'TT-512P-M6242' : 'TT-512P-STH58', 196, 52);

  ctx.fillStyle = '#475569';
  ctx.font = '700 20px "Consolas", monospace';
  ctx.fillText(isM62 ? 'TFE COK · -55/+125°C' : 'TFE COK · -60/+160°C', 196, 86);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates a high-detail Hi-Fix / TIU multi-layer PCB Load Board texture.
 */
export function createDetailedPcbTexture(machineId = 'm6242p') {
  const isM62 = machineId === 'm6242p';
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0a4429';
  ctx.fillRect(0, 0, 512, 512);

  // High-speed differential pair trace grid
  ctx.strokeStyle = 'rgba(240, 201, 84, 0.34)';
  ctx.lineWidth = 2;
  for (let i = 24; i < 490; i += 20) {
    ctx.beginPath();
    ctx.moveTo(i, 16);
    ctx.lineTo(i, 496);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, i);
    ctx.lineTo(496, i);
    ctx.stroke();
  }

  // Diagonal trace fan-out
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 64; i < 448; i += 32) {
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(i, 24);
    ctx.moveTo(256, 256);
    ctx.lineTo(i, 488);
    ctx.stroke();
  }

  // Gold edge connector pads
  ctx.fillStyle = '#f0c954';
  for (let i = 28; i < 484; i += 14) {
    ctx.fillRect(i, 8, 8, 16);
    ctx.fillRect(i, 488, 8, 16);
    ctx.fillRect(8, i, 16, 8);
    ctx.fillRect(488, i, 16, 8);
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 18px "Consolas", monospace';
  ctx.fillText(isM62 ? 'ADVANTEST HI-FIX 512P LOAD BOARD' : 'SEMES VERTICAL TIU / DSA 512P', 36, 46);
  ctx.fillText('50Ω IMPEDANCE MATCHED · DIRECT DOCK', 36, 476);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds a realistic FBGA / BGA semiconductor memory package with epoxy mold cap,
 * laser-marked top face, green PCB substrate rim, optional BIN indicator cap,
 * and a 3D silver-metallic SAC305 (Sn-Ag-Cu) solder ball grid array underneath.
 */
export function buildDetailedBGAChip({
  width = 0.34,
  depth = 0.26,
  height = 0.065,
  mats,
  showBalls = true,
  ballCols = 5,
  ballRows = 4,
  chipTopMat = null,
  binMat = null,
} = {}) {
  const group = new THREE.Group();

  // Green BGA substrate base
  const subH = height * 0.32;
  const substrate = makeRoundedBox(width, subH, depth, 0.008, 2, mats.icSubstrate);
  substrate.position.y = subH * 0.5;
  group.add(substrate);

  // Dark epoxy mold cap
  const moldH = height * 0.68;
  const mold = makeRoundedBox(width * 0.94, moldH, depth * 0.94, 0.01, 2, mats.icMold);
  mold.position.y = subH + moldH * 0.5;
  group.add(mold);

  // Laser-marked top label or BIN status cap
  if (binMat) {
    const cap = makeRoundedBox(width * 0.78, 0.012, depth * 0.74, 0.004, 2, binMat);
    cap.position.y = height + 0.005;
    group.add(cap);
  } else if (chipTopMat) {
    const topPlate = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.86, depth * 0.86), chipTopMat);
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.y = height + 0.002;
    group.add(topPlate);
  } else {
    // Pin-1 corner fiducial dot
    const pin1 = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.055, width * 0.055, 0.004, 12), mats.brightAlum);
    pin1.position.set(-width * 0.34, height + 0.002, -depth * 0.3);
    group.add(pin1);
  }

  // 3D Silver-Metallic SAC305 (Sn-Ag-Cu) Solder Ball Grid Array underneath!
  if (showBalls) {
    const ballRadius = Math.min(width / (ballCols * 3.1), depth / (ballRows * 3.1), 0.022);
    const ballGeo = new THREE.SphereGeometry(ballRadius, 10, 8);
    const count = ballCols * ballRows;
    const inst = new THREE.InstancedMesh(ballGeo, mats.solderSac305 || mats.chrome, count);
    const dummy = new THREE.Object3D();
    let idx = 0;
    const spanX = width * 0.76;
    const spanZ = depth * 0.74;
    for (let r = 0; r < ballRows; r++) {
      for (let c = 0; c < ballCols; c++) {
        const bx = ballCols > 1 ? -spanX / 2 + (c / (ballCols - 1)) * spanX : 0;
        const bz = ballRows > 1 ? -spanZ / 2 + (r / (ballRows - 1)) * spanZ : 0;
        dummy.position.set(bx, -ballRadius * 0.72, bz);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  return group;
}

/**
 * Builds a ribbed black ESD JEDEC Customer Tray with optional populated BGA chips.
 */
export function buildJedecTray({
  width = 1.4,
  depth = 0.82,
  thickness = 0.055,
  cols = 4,
  rows = 2,
  populated = true,
  mats,
  chipTopMat = null,
  binMat = null,
  showChipBalls = false,
} = {}) {
  const group = new THREE.Group();

  // Outer frame walls + recessed floor
  const floor = makeBox(width - 0.06, thickness * 0.38, depth - 0.06, mats.jedecTray);
  floor.position.y = thickness * 0.19;
  group.add(floor);

  const wallT = 0.05;
  const frontW = makeRoundedBox(width, thickness, wallT, 0.008, 2, mats.jedecTray);
  frontW.position.set(0, thickness * 0.5, depth / 2 - wallT / 2);
  const backW = frontW.clone();
  backW.position.z = -depth / 2 + wallT / 2;
  const leftW = makeRoundedBox(wallT, thickness, depth - wallT * 1.4, 0.008, 2, mats.jedecTray);
  leftW.position.set(-width / 2 + wallT / 2, thickness * 0.5, 0);
  const rightW = leftW.clone();
  rightW.position.x = width / 2 - wallT / 2;
  group.add(frontW, backW, leftW, rightW);

  // Pin-1 45° chamfer marker bar (silver/yellow accent)
  const chamferMark = makeBox(0.09, thickness + 0.004, 0.024, mats.chassisMid);
  chamferMark.position.set(-width / 2 + 0.07, thickness * 0.5, -depth / 2 + 0.07);
  chamferMark.rotation.y = Math.PI / 4;
  group.add(chamferMark);

  // Pocket divider ribs
  const innerW = width - wallT * 2.2;
  const innerD = depth - wallT * 2.2;
  for (let c = 1; c < cols; c++) {
    const x = -innerW / 2 + (c / cols) * innerW;
    const rib = makeBox(0.018, thickness * 0.72, innerD, mats.jedecTray);
    rib.position.set(x, thickness * 0.42, 0);
    group.add(rib);
  }
  for (let r = 1; r < rows; r++) {
    const z = -innerD / 2 + (r / rows) * innerD;
    const rib = makeBox(innerW, thickness * 0.72, 0.018, mats.jedecTray);
    rib.position.set(0, thickness * 0.42, z);
    group.add(rib);
  }

  // Optional populated BGA chips + return pocket coordinates
  const cellW = innerW / cols;
  const cellD = innerD / rows;
  const chips = [];
  const pocketPositions = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = -innerW / 2 + (c + 0.5) * cellW;
      const pz = -innerD / 2 + (r + 0.5) * cellD;
      pocketPositions.push(new THREE.Vector3(px, thickness * 0.38, pz));
      if (populated) {
        const chip = buildDetailedBGAChip({
          width: cellW * 0.76,
          depth: cellD * 0.72,
          height: 0.042,
          mats,
          showBalls: showChipBalls,
          ballCols: 4,
          ballRows: 3,
          chipTopMat,
          binMat,
        });
        chip.position.set(px, thickness * 0.42, pz);
        group.add(chip);
        chips.push(chip);
      }
    }
  }

  group.userData.chips = chips;
  group.userData.pocketPositions = pocketPositions;
  return group;
}

/**
 * Builds a true 3D helical spring using TubeGeometry along a spiral curve.
 */
export function buildHelicalSpring({
  radius = 0.055,
  height = 0.24,
  turns = 5,
  wireRadius = 0.011,
  material = null,
  axis = 'y',
} = {}) {
  const pts = [];
  const steps = turns * 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    const y = (t - 0.5) * height;
    if (axis === 'x') {
      pts.push(new THREE.Vector3(y, x, z));
    } else if (axis === 'z') {
      pts.push(new THREE.Vector3(x, z, y));
    } else {
      pts.push(new THREE.Vector3(x, y, z));
    }
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, steps, wireRadius, 8, false), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a precision linear guide rail with end blocks.
 */
export function buildLinearRail({ length = 2.0, width = 0.075, height = 0.055, mats } = {}) {
  const group = new THREE.Group();
  const base = makeBox(length, height * 0.5, width, mats.chassisDark);
  base.position.y = height * 0.25;
  const rail = makeRoundedBox(length, height * 0.6, width * 0.62, 0.008, 2, mats.chrome);
  rail.position.y = height * 0.7;
  group.add(base, rail);
  return group;
}

/**
 * Builds a precision ball-screw shaft with top/bottom pillow blocks and a moving nut collar.
 */
export function buildBallScrew({ length = 1.8, radius = 0.036, mats } = {}) {
  const group = new THREE.Group();

  const shaft = makeCyl(radius, radius, length, 20, mats.chrome);
  group.add(shaft);

  // Subtle helical thread rings along shaft
  const ringCount = Math.min(28, Math.max(10, Math.floor(length * 14)));
  const ringGeo = new THREE.TorusGeometry(radius * 1.04, radius * 0.14, 6, 16);
  const ringInst = new THREE.InstancedMesh(ringGeo, mats.stainless, ringCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < ringCount; i++) {
    const y = -length * 0.44 + (i / (ringCount - 1)) * length * 0.88;
    dummy.position.set(0, y, 0);
    dummy.rotation.set(Math.PI / 2 + 0.08, 0, 0);
    dummy.updateMatrix();
    ringInst.setMatrixAt(i, dummy.matrix);
  }
  ringInst.instanceMatrix.needsUpdate = true;
  group.add(ringInst);

  // End bearing housings
  const topCap = makeRoundedBox(radius * 4.2, 0.09, radius * 4.2, 0.014, 2, mats.chassisDark);
  topCap.position.y = length / 2 + 0.03;
  const botCap = topCap.clone();
  botCap.position.y = -length / 2 - 0.03;
  group.add(topCap, botCap);

  // Flange nut (caller can animate nut.position.y)
  const nut = new THREE.Group();
  const nutBody = makeCyl(radius * 1.85, radius * 1.85, 0.14, 20, mats.brushedAlum);
  const nutFlange = makeCyl(radius * 2.55, radius * 2.55, 0.032, 20, mats.brandAccent);
  nutFlange.position.y = 0.055;
  nut.add(nutBody, nutFlange);
  group.add(nut);

  return { group, nut };
}

/**
 * Builds a sleek dark cleanroom CAD inspection pedestal beneath each diorama.
 */
export function buildDioramaPedestal(radius = 2.85, yOffset = -0.02) {
  const group = new THREE.Group();
  group.position.y = yOffset;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.35,
    roughness: 0.62,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.3,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.04, 0.06, 64), baseMat);
  disc.position.y = -0.03;
  disc.receiveShadow = true;
  group.add(disc);

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.985, 0.012, 8, 72), rimMat);
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.y = 0.004;
  group.add(outerRing);

  const grid = new THREE.GridHelper(radius * 1.6, 16, 0x264166, 0x16253c);
  grid.position.y = 0.005;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  group.add(grid);

  return group;
}

/**
 * Wraps an Object3D inside a dedicated explode-offset wrapper group so its internal
 * animations stay completely independent of the interactive Explode toggle!
 */
export function wrapExplodable(obj, dx = 0, dy = 0, dz = 0) {
  const wrapper = new THREE.Group();
  wrapper.userData.explodeOffset = new THREE.Vector3(dx, dy, dz);
  wrapper.add(obj);
  return wrapper;
}

/**
 * Applies smooth exploded-view translation to all wrapped explodable groups under `root`.
 */
export function applyExplodeFactor(root, factor) {
  const eased = factor * factor * (3 - 2 * factor);
  root.traverse((child) => {
    if (child.userData && child.userData.explodeOffset) {
      child.position.copy(child.userData.explodeOffset).multiplyScalar(eased);
    }
  });
}

/**
 * Builds an industrial top-mounted SMC/CKD micro-solenoid valve & vacuum manifold bank
 * with black solenoid coils, orange manual override buttons, brass push-in fittings,
 * and per-channel emissive status LEDs.
 */
export function buildSmcValveBank({
  channels = 8,
  length = 1.24,
  axis = 'z',
  mats,
  initialLedHex = 0x38bdf8,
} = {}) {
  const group = new THREE.Group();
  const isZ = axis === 'z';

  const manifold = isZ
    ? makeRoundedBox(0.18, 0.085, length, 0.012, 2, mats.stainless)
    : makeRoundedBox(length, 0.085, 0.18, 0.012, 2, mats.stainless);
  group.add(manifold);

  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.25,
    metalness: 0.15,
    roughness: 0.35,
  });

  const ledMats = [];
  const span = length * 0.84;

  for (let i = 0; i < channels; i++) {
    const offset = channels > 1 ? -span / 2 + (i / (channels - 1)) * span : 0;
    const ch = new THREE.Group();
    if (isZ) ch.position.set(0, 0, offset);
    else ch.position.set(offset, 0, 0);

    // Black solenoid coil block
    const coil = isZ
      ? makeRoundedBox(0.13, 0.095, Math.min(0.1, (span / channels) * 0.78), 0.008, 2, mats.darkMatte)
      : makeRoundedBox(Math.min(0.1, (span / channels) * 0.78), 0.095, 0.13, 0.008, 2, mats.darkMatte);
    coil.position.y = 0.088;
    ch.add(coil);

    // Signature SMC orange manual override button
    const overrideBtn = makeBox(0.032, 0.024, 0.032, orangeMat);
    overrideBtn.position.set(isZ ? 0.055 : 0, 0.142, isZ ? 0 : 0.055);
    ch.add(overrideBtn);

    // Per-channel vacuum / BIN status LED
    const ledMat = makeEmissiveMat(initialLedHex, 0.55);
    ledMats.push(ledMat);
    const led = makeBox(0.028, 0.018, 0.028, ledMat);
    led.position.set(isZ ? -0.045 : 0, 0.142, isZ ? 0 : -0.045);
    ch.add(led);

    // Brass push-in pneumatic air fitting on side
    const fitting = makeCyl(0.016, 0.018, 0.048, 10, mats.brass);
    if (isZ) {
      fitting.rotation.z = Math.PI / 2;
      fitting.position.set(-0.105, 0.0, 0);
    } else {
      fitting.rotation.x = Math.PI / 2;
      fitting.position.set(0, 0.0, 0.105);
    }
    ch.add(fitting);

    group.add(ch);
  }

  return { group, ledMats };
}

/**
 * Builds an articulated ribbed U-loop cable drag-chain (igus E-Chain style)
 * using a single InstancedMesh that smoothly rolls as the gantry carriage moves along X.
 */
export function buildArticulatedDragChain({
  xMin = -2.0,
  xMax = 2.0,
  yBottom = 2.5,
  yTop = 2.72,
  z = -0.82,
  width = 0.12,
  linkCount = 28,
  mats,
} = {}) {
  const linkGeo = new THREE.BoxGeometry(0.095, 0.042, width);
  const inst = new THREE.InstancedMesh(linkGeo, mats.rubberBlack, linkCount);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const radius = Math.max(0.05, (yTop - yBottom) * 0.5);
  const yMid = (yBottom + yTop) * 0.5;
  const anchorX = xMin + 0.18;

  function update(carriageX) {
    const cx = THREE.MathUtils.clamp(carriageX, xMin + 0.28, xMax - 0.18);
    // U-bend sits cleanly ahead of carriage or centered along travel
    const loopCenterX = Math.max(cx + 0.22, anchorX + 0.55);
    const botLen = Math.max(0.15, loopCenterX - anchorX);
    const arcLen = Math.PI * radius;
    const topLen = Math.max(0.12, loopCenterX - cx);
    const totalLen = botLen + arcLen + topLen;

    for (let i = 0; i < linkCount; i++) {
      const s = (i / Math.max(1, linkCount - 1)) * totalLen;
      if (s <= botLen) {
        dummy.position.set(anchorX + s, yBottom, z);
        dummy.rotation.set(0, 0, 0);
      } else if (s <= botLen + arcLen) {
        const a = -Math.PI / 2 + ((s - botLen) / arcLen) * Math.PI;
        dummy.position.set(loopCenterX + Math.cos(a) * radius, yMid + Math.sin(a) * radius, z);
        dummy.rotation.set(0, 0, a + Math.PI / 2);
      } else {
        const topD = s - botLen - arcLen;
        dummy.position.set(loopCenterX - topD, yTop, z);
        dummy.rotation.set(0, 0, 0);
      }
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  }

  update(0);
  return { mesh: inst, update };
}

/**
 * Builds a head-mounted Downward Vision Auto-Teaching CMOS Camera + Telecentric Lens
 * + Coaxial Ring LED + Green Triangulation Laser Dot pod.
 */
export function buildAutoTeachCameraPod({ mats, laserLength = 1.15 } = {}) {
  const group = new THREE.Group();

  const body = makeRoundedBox(0.18, 0.22, 0.16, 0.016, 2, mats.chassisDark);
  const accent = makeBox(0.19, 0.036, 0.17, mats.brandAccent);
  accent.position.y = 0.05;
  const lens = makeCyl(0.052, 0.044, 0.14, 18, mats.stainless);
  lens.position.y = -0.16;

  const ringMat = makeEmissiveMat(0x10b981, 1.4);
  const ringLed = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 10, 24), ringMat);
  ringLed.rotation.x = Math.PI / 2;
  ringLed.position.y = -0.22;

  const laserMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, laserLength, 10), laserMat);
  laserBeam.position.y = -0.23 - laserLength * 0.5;

  const dotMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const laserDot = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.048, 20), dotMat);
  laserDot.rotation.x = -Math.PI / 2;
  laserDot.position.y = -0.23 - laserLength;

  group.add(body, accent, lens, ringLed, laserBeam, laserDot);
  return { group, ringMat, laserMat, dotMat, laserBeam, laserDot };
}

/**
 * Builds a futuristic 6-DOF MagLev Planar Electromagnetic Stator Tile Deck
 * with glowing violet-cyan electromagnetic grid & hovering levitation rings.
 */
export function buildMagLevDeck({ width = 4.6, depth = 1.72, y = 0.15, mats } = {}) {
  const group = new THREE.Group();
  group.position.y = y;

  const base = makeRoundedBox(width, 0.055, depth, 0.012, 2, mats.darkMatte);
  group.add(base);

  const cols = Math.max(4, Math.round(width / 0.55));
  const rows = Math.max(2, Math.round(depth / 0.52));
  const tileW = (width - 0.18) / cols;
  const tileD = (depth - 0.16) / rows;
  const tileGeo = new THREE.BoxGeometry(tileW * 0.88, 0.018, tileD * 0.88);
  const tileInst = new THREE.InstancedMesh(tileGeo, mats.futureViolet, cols * rows);
  const coilGeo = new THREE.TorusGeometry(Math.min(tileW, tileD) * 0.3, 0.008, 6, 16);
  coilGeo.rotateX(Math.PI / 2);
  const coilInst = new THREE.InstancedMesh(coilGeo, mats.futureCyan, cols * rows);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = -((width - 0.18) / 2) + (c + 0.5) * tileW;
      const tz = -((depth - 0.16) / 2) + (r + 0.5) * tileD;
      dummy.position.set(tx, 0.032, tz);
      dummy.updateMatrix();
      tileInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tx, 0.044, tz);
      dummy.updateMatrix();
      coilInst.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  tileInst.instanceMatrix.needsUpdate = true;
  coilInst.instanceMatrix.needsUpdate = true;
  group.add(tileInst, coilInst);

  // Glowing perimeter plasma rails
  const railF = makeBox(width, 0.022, 0.024, mats.futureGlow);
  railF.position.set(0, 0.036, depth / 2 - 0.015);
  const railB = railF.clone();
  railB.position.z = -depth / 2 + 0.015;
  group.add(railF, railB);

  return group;
}

/**
 * Builds a dual-tier optical inspection arch:
 *  - availableGroup: LJ-X8000 3D Laser Line Profiler with sweeping emerald-cyan laser curtain
 *  - futureGroup: Inline WLI 4D White-Light Interferometer with iridescent violet-cyan bands
 */
export function buildOpticalScannerBridge({ span = 1.6, height = 0.72, scanDepth = 0.9, mats } = {}) {
  const root = new THREE.Group();

  // Available (TRL 9): LJ-X8000 3D Laser Line Profiler
  const availGroup = new THREE.Group();
  const aColL = makeRoundedBox(0.07, height, 0.09, 0.01, 2, mats.chassisDark);
  aColL.position.set(-span / 2, height / 2, 0);
  const aColR = aColL.clone();
  aColR.position.x = span / 2;
  const aBar = makeRoundedBox(span + 0.12, 0.11, 0.14, 0.014, 2, mats.availEmerald);
  aBar.position.set(0, height, 0);
  const aHead = makeRoundedBox(0.46, 0.13, 0.16, 0.014, 2, mats.chassisDark);
  aHead.position.set(0, height - 0.08, 0);
  const aLed = makeBox(0.36, 0.024, 0.17, mats.availGlow);
  aLed.position.set(0, height - 0.04, 0);
  const aCurtain = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.82, height * 0.88), mats.availLaserSheet);
  aCurtain.position.set(0, height * 0.44, 0);
  const aLine = makeBox(span * 0.82, 0.014, 0.022, mats.availGlow);
  aLine.position.set(0, 0.02, 0);
  availGroup.add(aColL, aColR, aBar, aHead, aLed, aCurtain, aLine);
  availGroup.visible = false;

  // Future (TRL 6): Inline WLI 4D Warpage Interferometry Arch
  const futureGroup = new THREE.Group();
  const fColL = makeRoundedBox(0.08, height + 0.08, 0.11, 0.014, 2, mats.futureViolet);
  fColL.position.set(-span / 2, (height + 0.08) / 2, 0);
  const fColR = fColL.clone();
  fColR.position.x = span / 2;
  const fBar = makeRoundedBox(span + 0.16, 0.13, 0.18, 0.016, 2, mats.chassisDark);
  fBar.position.set(0, height + 0.06, 0);
  const fTrim = makeBox(span + 0.12, 0.032, 0.19, mats.futureGlow);
  fTrim.position.set(0, height + 0.11, 0);
  const fBand1 = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.86, height * 0.9), mats.futureHoloViolet);
  fBand1.position.set(0, height * 0.46, -0.05);
  const fBand2 = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.86, height * 0.9), mats.futurePlasma);
  fBand2.position.set(0, height * 0.46, 0.05);
  const fFringe = makeBox(span * 0.86, 0.016, 0.14, mats.futureCyan);
  fFringe.position.set(0, 0.025, 0);
  futureGroup.add(fColL, fColR, fBar, fTrim, fBand1, fBand2, fFringe);
  futureGroup.visible = false;

  root.add(availGroup, futureGroup);

  function update(tier, phase) {
    availGroup.visible = tier === 'available';
    futureGroup.visible = tier === 'future';
    const sweepZ = Math.sin(phase * Math.PI * 2) * (scanDepth * 0.44);
    if (availGroup.visible) {
      availGroup.position.z = sweepZ;
    }
    if (futureGroup.visible) {
      futureGroup.position.z = sweepZ;
      fFringe.scale.z = 0.8 + 0.35 * Math.sin(phase * Math.PI * 10);
    }
  }

  return { group: root, availGroup, futureGroup, update };
}

/**
 * Smoothstep interpolation helper.
 */
export function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Recursively disposes every Geometry, Material, and Texture inside an Object3D tree.
 */
export function disposeObject3D(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  root.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of matList) {
        if (!mat) continue;
        materials.add(mat);
        for (const val of Object.values(mat)) {
          if (val && val.isTexture) textures.add(val);
        }
      }
    }
  });

  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
}
