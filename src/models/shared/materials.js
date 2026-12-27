import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Shared Industrial PBR Material Library, Procedural Geometry Helpers,
 * and Canvas Texture Generators for the Dual Memory Test Handler 3D Simulator
 * (Advantest M6242P + SEMES STH-5800).
 */

export const PALETTE = Object.freeze({
  // Cleanroom general & structural
  cleanroomPowderWhite: 0xeef2f6,
  cleanroomPanelGray: 0xd8dfe8,
  structuralCharcoal: 0x242b36,
  darkMatte: 0x151a22,

  // Advantest M6242P signature palette
  advantestChassisGray: 0xe4e7ec,
  advantestPanelSilver: 0xc9d0da,
  advantestTrimCharcoal: 0x222833,
  advantestCrimson: 0xc8102e,
  advantestBlue: 0x005bac,

  // SEMES STH-5800 signature palette
  semesWhite: 0xf0f3f7,
  semesSilver: 0xcfd7e2,
  semesBlue: 0x0b4da2,
  anodizedBlue: 0x1565c0,

  // Teradyne ATE palette
  teradyneHousing: 0x2d3c4a,
  teradyneAccent: 0x0085ad,

  // Metals
  brushedAluminum: 0xbcc6d1,
  machinedStainless: 0xcbd3dc,
  polishedChrome: 0xe6ecf2,
  brass: 0xcaa24b,
  gold: 0xe6c25a,
  copper: 0xb86b35,

  // Glass / polycarbonate
  safetyWindow: 0x1d2c3e,
  chamberWindow: 0x283d55,
  frostedAcrylic: 0xdce6f2,

  // Semiconductor / trays / PCB
  esdTray: 0x1f2329,
  carrierInsert: 0x2c333e,
  icPackage: 0x14171d,
  siliconDie: 0x2d3c52,
  pcbGreen: 0x0e5a36,
  pcbDark: 0x0a3628,

  // Utilities & safety
  pneumaticBlue: 0x0284c7,
  ln2Insulated: 0x94a3b8,
  cableBlack: 0x171b21,
  chamberInsulation: 0x3b4758,
  emoRed: 0xd91e18,
  safetyYellow: 0xfacc15,

  // Signal LEDs
  ledRed: 0xef4444,
  ledAmber: 0xf59e0b,
  ledGreen: 0x22c55e,
  ledBlue: 0x38bdf8,
  ledOff: 0x334155,
});

// Thermal interpolation anchors (-60°C -> +160°C)
const _cCryo = new THREE.Color(0x0ea5e9);
const _cCold = new THREE.Color(0x7dd3fc);
const _cAmbient = new THREE.Color(0xdbeafe);
const _cWarm = new THREE.Color(0xf59e0b);
const _cHot = new THREE.Color(0xef4444);

/**
 * Maps handler chamber temperature (-60°C .. +160°C) to an engineering thermal color.
 * @param {number} tempC
 * @param {THREE.Color} [outColor]
 * @returns {THREE.Color}
 */
export function getThermalColor(tempC, outColor = new THREE.Color()) {
  const t = THREE.MathUtils.clamp(tempC, -60, 160);
  if (t <= 0) {
    return outColor.copy(_cCryo).lerp(_cCold, (t + 60) / 60);
  }
  if (t <= 25) {
    return outColor.copy(_cCold).lerp(_cAmbient, t / 25);
  }
  if (t <= 90) {
    return outColor.copy(_cAmbient).lerp(_cWarm, (t - 25) / 65);
  }
  return outColor.copy(_cWarm).lerp(_cHot, (t - 90) / 70);
}

/**
 * Returns 0.08..1.0 intensity representing thermal extremity away from 25°C ambient.
 * @param {number} tempC
 * @returns {number}
 */
export function getThermalIntensity(tempC) {
  return THREE.MathUtils.clamp(Math.abs(tempC - 25) / 110, 0.08, 1.0);
}

/**
 * Creates a standalone emissive LED material (e.g., Signal Tower tiers, status strips, BIN indicators).
 */
export function createLedMaterial(hexColor, emissiveIntensity = 1.2) {
  return new THREE.MeshStandardMaterial({
    color: hexColor,
    emissive: new THREE.Color(hexColor),
    emissiveIntensity,
    metalness: 0.1,
    roughness: 0.22,
  });
}

/**
 * Creates a thermal heater/cryo coil material initialized for the given temperature.
 */
export function createThermalCoilMaterial(tempC = 85) {
  const c = getThermalColor(tempC);
  return new THREE.MeshStandardMaterial({
    color: c.clone(),
    emissive: c.clone(),
    emissiveIntensity: 0.65 * getThermalIntensity(tempC),
    metalness: 0.55,
    roughness: 0.28,
  });
}

/**
 * Creates a shadow-casting RoundedBoxGeometry mesh.
 */
export function makeRoundedBox(w, h, d, radius = 0.02, segments = 3, material = null, name = '') {
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const geo = new RoundedBoxGeometry(w, h, d, segments, r);
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a shadow-casting BoxGeometry mesh.
 */
export function makeBox(w, h, d, material = null, name = '') {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a shadow-casting CylinderGeometry mesh.
 */
export function makeCyl(rt, rb, h, radialSegs = 20, material = null, name = '') {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, radialSegs), material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a smooth curved pneumatic / cryogenic / umbilical pipe from 3D control points.
 * @param {Array<[number,number,number]|THREE.Vector3>} points
 * @param {number} [radius=0.014]
 * @param {THREE.Material} [material]
 * @param {number} [tubularSegs=24]
 * @param {string} [name='']
 */
export function makePipe(points, radius = 0.014, material = null, tubularSegs = 24, name = '') {
  const vecs = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2])));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, 10, false);
  const mesh = new THREE.Mesh(geo, material);
  if (name) mesh.name = name;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Marks an enclosure object (or all child meshes in a group) so Cutaway mode
 * smoothly fades it and allows raycasts to click directly through to inner modules.
 * @param {THREE.Object3D} object3D
 * @param {number} [cutawayOpacity=0.12]
 */
export function tagEnclosure(object3D, cutawayOpacity = 0.12) {
  object3D.traverse((child) => {
    if (child.isMesh) {
      child.userData.isEnclosure = true;
      child.userData.cutawayOpacity = cutawayOpacity;
    }
  });
  return object3D;
}

/**
 * Generates a crisp industrial nameplate CanvasTexture for either machine.
 */
export function createMachineNameplateTexture({
  brand = 'ADVANTEST',
  model = 'M6242P',
  subtitle = 'MEMORY TEST HANDLER  ·  HIGH-PARALLEL  ·  -55°C ~ +125°C',
  footer = 'MULTI-SITE THERMAL CHAMBER  |  DIRECT ATE DOCKING  |  MULTI-BIN SORT',
  bgTop = '#edf0f4',
  bgBottom = '#dde2ea',
  accentColor = '#C8102E',
  brandColor = '#1e293b',
  badgeTextColor = '#ffffff',
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 1024, 192);
  bg.addColorStop(0, bgTop);
  bg.addColorStop(1, bgBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 192);

  // Bottom accent stripe
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 160, 1024, 32);

  // Brand emblem box
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.roundRect(34, 38, 66, 66, 10);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(50, 71);
  ctx.lineTo(67, 54);
  ctx.lineTo(84, 71);
  ctx.lineTo(67, 88);
  ctx.closePath();
  ctx.stroke();

  // Brand wordmark
  ctx.fillStyle = brandColor;
  ctx.font = '800 54px "Segoe UI", "Malgun Gothic", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 118, 74);

  // Vertical divider
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(464, 32, 3, 100);

  // Model designation
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 54px "Segoe UI", Arial, sans-serif';
  ctx.fillText(model, 492, 62);

  // Subtitle
  ctx.fillStyle = '#475569';
  ctx.font = '600 19px "Consolas", "Courier New", monospace';
  ctx.fillText(subtitle, 494, 116);

  // Footer text on accent bar
  ctx.fillStyle = badgeTextColor;
  ctx.font = '600 16px "Consolas", "Courier New", monospace';
  ctx.fillText(footer, 36, 177);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createAdvantestNameplateTexture() {
  return createMachineNameplateTexture({
    brand: 'ADVANTEST',
    model: 'M6242P',
    subtitle: 'MEMORY HANDLER  ·  DYNAMIC THERMAL  ·  HIGH-PARALLELISM',
    footer: 'DIRECT ATE DOCKING  |  PRECISION TRAY CIRCULATION  |  MULTI-BIN SORTING',
    bgTop: '#eceff3',
    bgBottom: '#d9dfe8',
    accentColor: '#C8102E',
    brandColor: '#1e2430',
  });
}

export function createSemesNameplateTexture() {
  return createMachineNameplateTexture({
    brand: 'SEMES',
    model: 'STH-5800',
    subtitle: 'MEMORY PACKAGE HANDLER  ·  512P  ·  29,000 UPH  ·  -60~+160°C',
    footer: 'VERTICAL HEAD DOCKING  |  VISION AUTO-TEACHING  |  3BIN+ HIGH-SPEED SORT',
    bgTop: '#f5f8fc',
    bgBottom: '#e5edf7',
    accentColor: '#0B4DA2',
    brandColor: '#0B4DA2',
  });
}

/**
 * Generates an Advantest or Teradyne ATE Tester Head nameplate texture.
 * @param {'advantest'|'teradyne'} brand
 * @param {string|null} [modelLine] Optional model designation (e.g. 'T5588 / T5503HS', 'T5833 / T5503', 'MAGNUM VPM')
 * @param {string|null} [subtitleLine] Optional orientation/role subtitle (e.g. 'HORIZONTAL BOTTOM-UP ATE HEAD', '90° VERTICAL PLANE ATE HEAD')
 */
export function createTesterBrandTexture(brand = 'advantest', modelLine = null, subtitleLine = null) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const isAdv = brand !== 'teradyne';

  const resolvedModel = modelLine || (isAdv ? 'T5588 / T5503HS' : 'MAGNUM VPM');
  const badgeText = resolvedModel.length <= 12
    ? resolvedModel
    : resolvedModel.split('/')[0].trim().slice(0, 12);
  const resolvedSubtitle =
    subtitleLine ||
    (isAdv ? 'MEMORY ATE TEST HEAD' : 'VERTICAL PLANE ATE HEAD');

  ctx.fillStyle = isAdv ? '#1f2735' : '#223342';
  ctx.fillRect(0, 0, 512, 160);

  ctx.fillStyle = isAdv ? '#C8102E' : '#0085AD';
  ctx.fillRect(0, 0, 512, 16);
  ctx.fillRect(0, 146, 512, 14);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 22, 492, 118);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 42px "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(isAdv ? 'ADVANTEST' : 'TERADYNE', 26, 66);

  ctx.fillStyle = isAdv ? '#C8102E' : '#00A9CE';
  ctx.fillRect(346, 42, 142, 38);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 16px "Consolas", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, 417, 62);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 15px "Consolas", monospace';
  ctx.fillText(`${resolvedModel} · ${resolvedSubtitle}`, 26, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/**
 * Generates a PCB solder-mask & gold pad texture for DUT / Hi-Fix Load Boards.
 */
export function createLoadBoardTexture(label = 'HIGH-PARALLEL DUT LOAD BOARD') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0c4a2e';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(230, 194, 90, 0.26)';
  ctx.lineWidth = 1.5;
  for (let i = 16; i < 512; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 12);
    ctx.lineTo(i, 500);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, i);
    ctx.lineTo(500, i);
    ctx.stroke();
  }

  ctx.fillStyle = '#e6c25a';
  for (let i = 28; i < 484; i += 14) {
    ctx.fillRect(i, 14, 8, 12);
    ctx.fillRect(i, 486, 8, 12);
    ctx.fillRect(14, i, 12, 8);
    ctx.fillRect(486, i, 12, 8);
  }

  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.font = '700 16px "Consolas", monospace';
  ctx.fillText(label, 38, 46);
  ctx.fillText('HI-FIX SOCKET INTERFACE MATRIX', 38, 474);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an analog pressure gauge face CanvasTexture for pneumatic FRL manifolds.
 */
export function createPressureGaugeTexture(label = 'MPa', needleAngle = -0.35) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 64, 44, Math.PI * 0.85, Math.PI * 1.75);
  ctx.stroke();

  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(64, 64, 44, Math.PI * 1.75, Math.PI * 2.15);
  ctx.stroke();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38);
    ctx.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.stroke();
  }

  ctx.fillStyle = '#334155';
  ctx.font = '700 16px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, 64, 96);

  ctx.save();
  ctx.translate(64, 64);
  ctx.rotate(needleAngle);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(40, 0);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a louvered ventilation grille texture for utility & service doors.
 */
export function createLouverTexture(bgHex = '#ced6e0') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 18; y < 238; y += 16) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, y, 208, 7);
    ctx.fillStyle = '#eef2f7';
    ctx.fillRect(24, y + 7, 208, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a live-updating HMI touchscreen CanvasTexture controller.
 * Supports both 'm6242p' (Advantest crimson theme) and 'sth5800' (SEMES blue theme).
 * @param {{ machineId?: 'm6242p'|'sth5800', title?: string, headerColor?: string, accentColor?: string, parallelismLabel?: string }} [config]
 */
export function createHmiScreenController(config = {}) {
  const machineId = config.machineId || 'sth5800';
  const isM6242P = machineId === 'm6242p';
  const title = config.title || (isM6242P ? 'ADVANTEST M6242P HMI' : 'SEMES STH-5800 HMI');
  const headerColor = config.headerColor || (isM6242P ? '#9f1229' : '#0B4DA2');
  const accentColor = config.accentColor || (isM6242P ? '#f43f5e' : '#38bdf8');
  const parallelismLabel = config.parallelismLabel || (isM6242P ? '256P/512P MATRIX' : '512P [16×32]');

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 440;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const stageNames = [
    '1.LOAD',
    '2.PICK',
    '3.ALIGN',
    '4.SOAK',
    '5.PRESS',
    '6.TEST',
    '7.DESOAK',
    '8.SORT',
    '9.RETURN',
  ];

  function redraw(simState) {
    const temp = simState?.temperature ?? 85;
    const mMetrics = simState?.metrics?.[machineId] || simState?.metrics || {};
    const uph = mMetrics.uph ?? (isM6242P ? 42200 : 29000);
    const passCount = mMetrics.passCount ?? 0;
    const retestCount = mMetrics.retestCount ?? 0;
    const failCount = mMetrics.failCount ?? 0;
    const total = Math.max(1, passCount + retestCount + failCount);
    const yieldPct = passCount > 0 ? ((passCount / total) * 100).toFixed(1) : '96.5';
    const step = typeof simState?.activeStage === 'number' ? simState.activeStage : 0;
    const playing = simState?.playing ?? true;
    const emo = simState?.emoStop ?? false;
    const docked = simState?.docked ?? true;
    const autoTeach = simState?.autoTeaching ?? false;
    const tester = (simState?.testerType || 'advantest').toUpperCase();

    ctx.fillStyle = '#09111f';
    ctx.fillRect(0, 0, 640, 440);

    // Header
    ctx.fillStyle = emo ? '#991b1b' : headerColor;
    ctx.fillRect(0, 0, 640, 56);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 23px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, 18, 36);

    let statusText = 'AUTO RUN';
    let statusColor = '#10b981';
    if (emo) {
      statusText = 'EMO STOP';
      statusColor = '#ef4444';
    } else if (!docked) {
      statusText = 'UNDOCKED';
      statusColor = '#f59e0b';
    } else if (autoTeach) {
      statusText = 'AUTO-TEACH';
      statusColor = '#38bdf8';
    } else if (!playing) {
      statusText = 'PAUSED';
      statusColor = '#f59e0b';
    }

    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.roundRect(470, 12, 152, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#06101f';
    ctx.font = '800 16px "Consolas", monospace';
    ctx.fillText(statusText, 490, 33);

    const drawCard = (x, y, w, h, label, val, accent) => {
      ctx.fillStyle = '#111c30';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#1e3a5f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 13px "Consolas", monospace';
      ctx.fillText(label, x + 12, y + 23);
      ctx.fillStyle = accent;
      ctx.font = '800 28px "Consolas", monospace';
      ctx.fillText(val, x + 12, y + 60);
    };

    const tempColor = temp < 0 ? '#38bdf8' : temp > 50 ? '#fb923c' : '#e2e8f0';
    drawCard(16, 72, 194, 78, 'CHAMBER TEMP', `${temp > 0 ? '+' : ''}${Math.round(temp)}°C`, tempColor);
    drawCard(222, 72, 196, 78, 'LIVE UPH', `${Math.round(uph).toLocaleString()}`, accentColor);
    drawCard(430, 72, 194, 78, 'BATCH YIELD', `${yieldPct}%`, '#22c55e');

    // Stage progress bar
    ctx.fillStyle = '#111c30';
    ctx.fillRect(16, 164, 608, 66);
    ctx.strokeStyle = '#1e3a5f';
    ctx.strokeRect(16, 164, 608, 66);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px "Consolas", monospace';
    ctx.fillText(`PROCESS CYCLE  ·  ATE: ${tester}  ·  ${docked ? 'DOCKED' : 'SERVICE UNDOCK'}`, 28, 184);

    for (let i = 0; i < 9; i++) {
      const bx = 26 + i * 65;
      const active = i === step;
      ctx.fillStyle = active ? accentColor : i < step ? '#1e3a5f' : '#172338';
      ctx.fillRect(bx, 194, 59, 24);
      ctx.fillStyle = active ? '#041220' : '#cbd5e1';
      ctx.font = '700 11px "Consolas", monospace';
      ctx.fillText(`${i + 1}`, bx + 25, 210);
    }

    // Contact site map
    ctx.fillStyle = '#111c30';
    ctx.fillRect(16, 244, 306, 180);
    ctx.strokeStyle = '#1e3a5f';
    ctx.strokeRect(16, 244, 306, 180);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 13px "Consolas", monospace';
    ctx.fillText(`SITE MAP ${parallelismLabel}`, 28, 266);

    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 16; col++) {
        const idx = r * 16 + col;
        const hash = (idx * 37 + step * 13 + (isM6242P ? 7 : 0)) % 100;
        let fill = '#22c55e';
        if (hash < 2) fill = '#ef4444';
        else if (hash < 5) fill = '#f59e0b';
        else if (step === 5 && (col + r) % 3 === 0) fill = accentColor;
        ctx.fillStyle = emo ? '#7f1d1d' : fill;
        ctx.fillRect(30 + col * 17, 280 + r * 16, 13, 12);
      }
    }

    // BIN Telemetry
    ctx.fillStyle = '#111c30';
    ctx.fillRect(334, 244, 290, 180);
    ctx.strokeStyle = '#1e3a5f';
    ctx.strokeRect(334, 244, 290, 180);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 13px "Consolas", monospace';
    ctx.fillText('MULTI-BIN TELEMETRY', 348, 266);

    const drawBinBar = (y, label, count, ratio, color) => {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 13px "Consolas", monospace';
      ctx.fillText(label, 348, y);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(count.toLocaleString(), 530, y);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(348, y + 8, 262, 14);
      ctx.fillStyle = color;
      ctx.fillRect(348, y + 8, Math.max(8, 262 * Math.min(1, ratio)), 14);
    };

    const maxRef = Math.max(256, total);
    drawBinBar(300, 'BIN1 PASS', passCount, passCount > 0 ? passCount / maxRef : 0.95, '#22c55e');
    drawBinBar(344, 'BIN2 RETEST', retestCount, retestCount > 0 ? Math.min(1, (retestCount / maxRef) * 8) : 0.14, '#f59e0b');
    drawBinBar(388, 'BIN3 FAIL', failCount, failCount > 0 ? Math.min(1, (failCount / maxRef) * 10) : 0.08, '#ef4444');

    ctx.fillStyle = accentColor;
    ctx.font = '700 12px "Consolas", monospace';
    ctx.fillText(`STAGE: ${stageNames[step] || '1.LOAD'}`, 192, 266);

    texture.needsUpdate = true;
  }

  redraw(null);

  return {
    texture,
    redraw,
    dispose() {
      texture.dispose();
    },
  };
}

/**
 * Instantiates the shared PBR material library and exposes helper utilities.
 * Pass the returned `sharedMaterials` object into both `buildM6242PModel` and `buildSTH5800Model`.
 */
export function createSharedMaterials(overrides = {}) {
  const c = { ...PALETTE, ...overrides };

  const mats = {
    // Cleanroom powder-coated steel & panels
    cleanroomPowderWhite: new THREE.MeshStandardMaterial({
      color: c.cleanroomPowderWhite,
      metalness: 0.14,
      roughness: 0.34,
    }),
    cleanroomPanelGray: new THREE.MeshStandardMaterial({
      color: c.cleanroomPanelGray,
      metalness: 0.20,
      roughness: 0.38,
    }),
    structuralCharcoal: new THREE.MeshStandardMaterial({
      color: c.structuralCharcoal,
      metalness: 0.44,
      roughness: 0.46,
    }),
    darkMatte: new THREE.MeshStandardMaterial({
      color: c.darkMatte,
      metalness: 0.24,
      roughness: 0.66,
    }),

    // Advantest M6242P styling
    advantestChassisGray: new THREE.MeshStandardMaterial({
      color: c.advantestChassisGray,
      metalness: 0.18,
      roughness: 0.34,
    }),
    advantestPanelSilver: new THREE.MeshStandardMaterial({
      color: c.advantestPanelSilver,
      metalness: 0.32,
      roughness: 0.36,
    }),
    advantestTrimCharcoal: new THREE.MeshStandardMaterial({
      color: c.advantestTrimCharcoal,
      metalness: 0.42,
      roughness: 0.44,
    }),
    advantestCrimson: new THREE.MeshStandardMaterial({
      color: c.advantestCrimson,
      metalness: 0.24,
      roughness: 0.28,
    }),
    advantestBlue: new THREE.MeshStandardMaterial({
      color: c.advantestBlue,
      metalness: 0.26,
      roughness: 0.28,
    }),

    // SEMES STH-5800 styling
    semesWhite: new THREE.MeshStandardMaterial({
      color: c.semesWhite,
      metalness: 0.12,
      roughness: 0.30,
    }),
    semesSilver: new THREE.MeshStandardMaterial({
      color: c.semesSilver,
      metalness: 0.28,
      roughness: 0.34,
    }),
    semesBlue: new THREE.MeshStandardMaterial({
      color: c.semesBlue,
      metalness: 0.22,
      roughness: 0.26,
    }),
    anodizedBlue: new THREE.MeshStandardMaterial({
      color: c.anodizedBlue,
      metalness: 0.65,
      roughness: 0.28,
    }),

    // Teradyne ATE styling
    teradyneHousing: new THREE.MeshStandardMaterial({
      color: c.teradyneHousing,
      metalness: 0.34,
      roughness: 0.42,
    }),
    teradyneAccent: new THREE.MeshStandardMaterial({
      color: c.teradyneAccent,
      metalness: 0.26,
      roughness: 0.30,
    }),

    // Precision metals
    brushedAluminum: new THREE.MeshStandardMaterial({
      color: c.brushedAluminum,
      metalness: 0.84,
      roughness: 0.28,
    }),
    machinedStainless: new THREE.MeshStandardMaterial({
      color: c.machinedStainless,
      metalness: 0.88,
      roughness: 0.22,
    }),
    polishedChrome: new THREE.MeshStandardMaterial({
      color: c.polishedChrome,
      metalness: 0.95,
      roughness: 0.10,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: c.brass,
      metalness: 0.86,
      roughness: 0.26,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: c.gold,
      metalness: 0.92,
      roughness: 0.18,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: c.copper,
      metalness: 0.84,
      roughness: 0.30,
    }),

    // Tinted polycarbonate & thermal glass
    safetyWindow: new THREE.MeshPhysicalMaterial({
      color: c.safetyWindow,
      metalness: 0.05,
      roughness: 0.08,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      reflectivity: 0.72,
    }),
    chamberWindow: new THREE.MeshPhysicalMaterial({
      color: c.chamberWindow,
      metalness: 0.05,
      roughness: 0.10,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
    frostedAcrylic: new THREE.MeshPhysicalMaterial({
      color: c.frostedAcrylic,
      metalness: 0.04,
      roughness: 0.28,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),

    // Semiconductor trays, packages & load board
    esdTray: new THREE.MeshStandardMaterial({
      color: c.esdTray,
      metalness: 0.12,
      roughness: 0.56,
    }),
    carrierInsert: new THREE.MeshStandardMaterial({
      color: c.carrierInsert,
      metalness: 0.18,
      roughness: 0.48,
    }),
    icPackage: new THREE.MeshStandardMaterial({
      color: c.icPackage,
      metalness: 0.18,
      roughness: 0.38,
    }),
    siliconDie: new THREE.MeshStandardMaterial({
      color: c.siliconDie,
      metalness: 0.78,
      roughness: 0.16,
    }),
    pcbGreen: new THREE.MeshStandardMaterial({
      color: c.pcbGreen,
      metalness: 0.24,
      roughness: 0.34,
    }),
    pcbDark: new THREE.MeshStandardMaterial({
      color: c.pcbDark,
      metalness: 0.26,
      roughness: 0.36,
    }),

    // Tubing, thermal coils, insulation
    pneumaticBlue: new THREE.MeshStandardMaterial({
      color: c.pneumaticBlue,
      metalness: 0.16,
      roughness: 0.34,
    }),
    ln2Insulated: new THREE.MeshStandardMaterial({
      color: c.ln2Insulated,
      metalness: 0.72,
      roughness: 0.36,
    }),
    cableBlack: new THREE.MeshStandardMaterial({
      color: c.cableBlack,
      metalness: 0.16,
      roughness: 0.72,
    }),
    chamberInsulation: new THREE.MeshStandardMaterial({
      color: c.chamberInsulation,
      metalness: 0.28,
      roughness: 0.62,
    }),
    thermalCoilHot: createThermalCoilMaterial(140),
    thermalCoilCold: createThermalCoilMaterial(-55),

    // Safety & signal tower LEDs
    emoRed: new THREE.MeshStandardMaterial({
      color: c.emoRed,
      metalness: 0.12,
      roughness: 0.28,
      emissive: new THREE.Color(0x4a0808),
      emissiveIntensity: 0.3,
    }),
    safetyYellow: new THREE.MeshStandardMaterial({
      color: c.safetyYellow,
      metalness: 0.12,
      roughness: 0.34,
    }),
    ledRed: createLedMaterial(c.ledRed, 1.3),
    ledAmber: createLedMaterial(c.ledAmber, 1.2),
    ledGreen: createLedMaterial(c.ledGreen, 1.2),
    ledBlue: createLedMaterial(c.ledBlue, 1.2),
    ledOff: new THREE.MeshStandardMaterial({
      color: c.ledOff,
      metalness: 0.15,
      roughness: 0.42,
    }),
  };

  // High-contrast industrial PBR materials for 4-Tier Mechatronics Upgrade / Removal visuals
  const upgrade = {
    maglevDeck: new THREE.MeshStandardMaterial({
      color: 0x162033,
      emissive: new THREE.Color(0x1e293b),
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.24,
    }),
    maglevCoil: new THREE.MeshStandardMaterial({
      color: 0x6d28d9,
      emissive: new THREE.Color(0x7c3aed),
      emissiveIntensity: 0.65,
      metalness: 0.82,
      roughness: 0.22,
    }),
    maglevPlasma: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x22d3ee),
      emissiveIntensity: 1.65,
      metalness: 0.10,
      roughness: 0.15,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    piezoViolet: new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: new THREE.Color(0x5b21b6),
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.22,
    }),
    availableEmerald: new THREE.MeshStandardMaterial({
      color: 0x059669,
      emissive: new THREE.Color(0x047857),
      emissiveIntensity: 0.32,
      metalness: 0.74,
      roughness: 0.24,
    }),
    availableGlow: new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: new THREE.Color(0x10b981),
      emissiveIntensity: 1.45,
      metalness: 0.15,
      roughness: 0.18,
      transparent: true,
      opacity: 0.88,
    }),
    removedSteel: new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.32,
      roughness: 0.74,
    }),
    removedWarning: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: new THREE.Color(0xdc2626),
      emissiveIntensity: 1.35,
      metalness: 0.14,
      roughness: 0.26,
    }),
    ceramicWhite: new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.08,
      roughness: 0.14,
    }),
    tecCopper: new THREE.MeshStandardMaterial({
      color: 0xd97736,
      emissive: new THREE.Color(0x7c2d12),
      emissiveIntensity: 0.18,
      metalness: 0.90,
      roughness: 0.20,
    }),
    laserViolet: new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: new THREE.Color(0xa855f7),
      emissiveIntensity: 1.85,
      metalness: 0.05,
      roughness: 0.12,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    laserCyan: new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.75,
      metalness: 0.05,
      roughness: 0.12,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    hologramGrid: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: new THREE.Color(0x818cf8),
      emissiveIntensity: 1.35,
      metalness: 0.08,
      roughness: 0.18,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };

  return {
    palette: c,
    ...mats,
    materials: mats,
    upgrade,

    /** Returns an independent clone of any named material (safe for animated emissive/color updates). */
    clone(name) {
      const mat = mats[name] || upgrade[name] || (name.startsWith('upgrade.') ? upgrade[name.slice(8)] : null);
      if (!mat) {
        throw new Error(`Unknown shared material: "${name}"`);
      }
      return mat.clone();
    },

    helpers: {
      getThermalColor,
      getThermalIntensity,
      createLedMaterial,
      createThermalCoilMaterial,
      makeRoundedBox,
      makeBox,
      makeCyl,
      makePipe,
      tagEnclosure,
      createMachineNameplateTexture,
      createAdvantestNameplateTexture,
      createSemesNameplateTexture,
      createTesterBrandTexture,
      createLoadBoardTexture,
      createPressureGaugeTexture,
      createLouverTexture,
      createHmiScreenController,
    },

    dispose() {
      for (const mat of Object.values(mats)) {
        mat.dispose();
      }
      for (const mat of Object.values(upgrade)) {
        mat.dispose();
      }
    },
  };
}
