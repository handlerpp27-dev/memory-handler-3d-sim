import * as THREE from 'three';

/**
 * Project HYPER-H1 — Next-Gen Zero-Chamber MagLev Swarm Memory Test Handler
 * Live Interactive 3D Concept Prototype for InnovationConceptModal.
 *
 * Visualizes all 5 breakthrough pillars simultaneously (IEEE/ASME/SPIE physics-calibrated):
 *  1. Zero-Chamber Direct Thermal Control (Pre-Chilled Loop + Multi-Stage TEC + 2-Phase Micro-Channel ATC; Exposed-Die 808-980nm Laser option)
 *  2. Active-Compliance Contact & Self-Cleaning (30-60kN Macro Servo + 16-32 Zone Piezo Active Leveling + Hard-Stop Landing + CRES Selective 0.5-2s Laser Cleaning)
 *  3. Zero-Loss 3BIN Load/Unload (20 Hovering 6-DOF MagLev Swarm Mini-Pallets + Mid-Plane Auto BIN Split + 64-128ch 0.4ms Piezo-Valve Micro-Vacuum Array)
 *  4. End-to-End Closed-Loop Vision & Optical AI (Loader OTF + DVS 1µs Event-Cam + 3D DFP Fringe Pre-Screen -> Test-Site 4-Corner Invar Fiducial Tracking -> Unloader BGA Witness-Mark Closed-Loop Feedback Arc -> Outgoing 2D DPM / 3D Pocket-Seating Audit)
 *  5. Integrated HYPER-H1 Architecture (Dual-Zone Mechanical Swap 1.0-1.5s, Zero Convection Chamber, Lights-Out Cell)
 */

function makeRoundedBox(w, h, d, r = 0.03, mat) {
  const rr = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
  const shape = new THREE.Shape();
  const hw = w / 2 - rr;
  const hd = d / 2 - rr;
  shape.moveTo(-hw, -d / 2);
  shape.lineTo(hw, -d / 2);
  shape.quadraticCurveTo(w / 2, -d / 2, w / 2, -hd);
  shape.lineTo(w / 2, hd);
  shape.quadraticCurveTo(w / 2, d / 2, hw, d / 2);
  shape.lineTo(-hw, d / 2);
  shape.quadraticCurveTo(-w / 2, d / 2, -w / 2, hd);
  shape.lineTo(-w / 2, -hd);
  shape.quadraticCurveTo(-w / 2, -d / 2, -hw, -d / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.004, h - rr * 0.5),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: rr * 0.35,
    bevelThickness: rr * 0.25,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createStatorDeckTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  // Deep carbon-titanium base
  const bg = ctx.createLinearGradient(0, 0, 1024, 680);
  bg.addColorStop(0, '#09111f');
  bg.addColorStop(0.5, '#0d192d');
  bg.addColorStop(1, '#08101d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 680);

  // Chessboard MagLev planar stator coils (16 x 10 tiles)
  const cols = 16;
  const rows = 10;
  const padX = 36;
  const padY = 34;
  const cw = (1024 - padX * 2) / cols;
  const ch = (680 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * cw;
      const y = padY + r * ch;
      const checker = (r + c) % 2 === 0;
      ctx.fillStyle = checker ? 'rgba(18, 34, 58, 0.95)' : 'rgba(12, 24, 43, 0.95)';
      ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);

      // Electromagnetic coil trace rectangle
      ctx.strokeStyle = checker ? 'rgba(56, 189, 248, 0.22)' : 'rgba(139, 92, 246, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);

      // Inner coil spiral mark
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 13, y + 13, cw - 26, ch - 26);

      // Micro hall-sensor dot at tile center
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.arc(x + cw / 2, y + ch / 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Highlighted zone outlines on the deck
  const drawZoneBox = (x, y, w, h, stroke, fill, label, sub) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, w, h);

    ctx.fillStyle = stroke;
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.fillText(label, x + 10, y + 22);
    if (sub) {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = '600 11px "Consolas", monospace';
      ctx.fillText(sub, x + 10, y + 38);
    }
  };

  // Zone A & Zone B Dual-Zone Test Matrix (rear-center: lower Y in UV = -Z in 3D)
  drawZoneBox(280, 120, 210, 185, '#38bdf8', 'rgba(56, 189, 248, 0.08)', 'ZONE A · CHILLER+TEC', '512P HARD-STOP');
  drawZoneBox(534, 120, 210, 185, '#a855f7', 'rgba(168, 85, 247, 0.08)', 'ZONE B · DUAL SWAP', '1.2s MECH SWAP');

  // Input High-Speed Micro-Vacuum Array Zone (front-left: +Z)
  drawZoneBox(60, 415, 225, 190, '#22d3ee', 'rgba(34, 211, 238, 0.08)', '128CH PIEZO-VAC IN', '0.4ms VAR-PITCH ARRAY');

  // BIN Split Output Lanes (front-right: +Z)
  drawZoneBox(640, 405, 130, 200, '#22c55e', 'rgba(34, 197, 94, 0.08)', 'BIN1 PASS', 'AUTO STREAM');
  drawZoneBox(780, 405, 92, 200, '#f59e0b', 'rgba(245, 158, 11, 0.08)', 'BIN2 RT', 'LOOP');
  drawZoneBox(882, 405, 84, 200, '#ef4444', 'rgba(239, 68, 68, 0.08)', 'BIN3 NG', 'EXIT');

  // Swarm flow guide arrows (subtle glowing lines)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(288, 510);
  ctx.quadraticCurveTo(360, 420, 385, 310);
  ctx.moveTo(300, 460);
  ctx.quadraticCurveTo(470, 390, 620, 310);
  ctx.stroke();
  ctx.setLineDash([]);

  // Outer perimeter frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 18, 984, 644);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSocketBoardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#092320';
  ctx.fillRect(0, 0, 512, 512);

  // High-speed impedance-matched gold differential trace lines
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 24; i < 512; i += 24) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  // 2x2 high-density socket pad arrays
  const centers = [
    [136, 136],
    [376, 136],
    [136, 376],
    [376, 376],
  ];
  for (const [cx, cy] of centers) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 88, cy - 88, 176, 176);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 88, cy - 88, 176, 176);

    // 8x8 gold micro-pogo / contactless RF array pads
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const px = cx - 70 + c * 20;
        const py = cy - 70 + r * 20;
        ctx.fillStyle = (r + c) % 3 === 0 ? '#38bdf8' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getThermalColor(tempC, targetColor) {
  // Smooth mapping: -40°C (Cryo Cyan) -> 25°C (Teal/Blue) -> 85°C (Amber) -> 150°C (Hot Orange-Red)
  const t = Math.max(-40, Math.min(150, Number(tempC) || 85));
  if (t <= 25) {
    const f = (t + 40) / 65;
    targetColor.setRGB(
      0.08 + f * 0.14,
      0.72 + f * 0.12,
      1.0 - f * 0.12
    );
  } else if (t <= 90) {
    const f = (t - 25) / 65;
    targetColor.setRGB(
      0.22 + f * 0.74,
      0.84 - f * 0.24,
      0.88 - f * 0.72
    );
  } else {
    const f = (t - 90) / 60;
    targetColor.setRGB(
      0.96 + f * 0.04,
      0.60 - f * 0.34,
      0.16 - f * 0.08
    );
  }
  return targetColor;
}

function sampleCatmullPath(points, u) {
  const n = points.length;
  const clamped = ((u % 1) + 1) % 1;
  const scaled = clamped * (n - 1);
  const idx = Math.min(n - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const p0 = points[Math.max(0, idx - 1)];
  const p1 = points[idx];
  const p2 = points[Math.min(n - 1, idx + 1)];
  const p3 = points[Math.min(n - 1, idx + 2)];

  const t2 = localT * localT;
  const t3 = t2 * localT;

  const x =
    0.5 *
    (2 * p1[0] +
      (-p0[0] + p2[0]) * localT +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
  const z =
    0.5 *
    (2 * p1[1] +
      (-p0[1] + p2[1]) * localT +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);

  return { x, z };
}

export function createInnovationScene() {
  const root = new THREE.Group();
  const disposables = [];
  const track = (obj) => {
    disposables.push(obj);
    return obj;
  };

  // Shared futuristic cleanroom materials
  const matCarbon = track(
    new THREE.MeshStandardMaterial({
      color: 0x111a2c,
      roughness: 0.34,
      metalness: 0.72,
    })
  );
  const matTitanium = track(
    new THREE.MeshStandardMaterial({
      color: 0xbcd0e8,
      roughness: 0.24,
      metalness: 0.84,
    })
  );
  const matDarkAlum = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2c44,
      roughness: 0.38,
      metalness: 0.68,
    })
  );
  const matCopper = track(
    new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.25,
      metalness: 0.88,
    })
  );
  const matGold = track(
    new THREE.MeshStandardMaterial({
      color: 0xf5b942,
      roughness: 0.22,
      metalness: 0.92,
    })
  );
  const matChipBody = track(
    new THREE.MeshStandardMaterial({
      color: 0x172033,
      roughness: 0.35,
      metalness: 0.25,
    })
  );
  const matCyanGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const matVioletGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x9333ea,
      emissiveIntensity: 1.25,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  const matGlass = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.16,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.35,
    })
  );

  // Dynamic thermal glow materials (Zone A & Zone B micro-channels + TEC plates)
  const matThermalA = track(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.45,
    })
  );
  const matThermalB = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.2,
      roughness: 0.22,
      metalness: 0.45,
    })
  );

  // =========================================================================
  // 1. CLEANROOM PLINTH & PLANAR MAGLEV STATOR DECK (ZERO-CHAMBER BASE)
  // =========================================================================
  const floorRingGeo = track(new THREE.RingGeometry(3.45, 3.52, 64));
  const floorRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
  floorRing.rotation.x = -Math.PI / 2;
  floorRing.position.y = 0.005;
  root.add(floorRing);

  // Sleek low-profile cleanroom pedestal
  const plinth = makeRoundedBox(6.45, 0.22, 4.35, 0.06, matCarbon);
  plinth.position.y = 0.11;
  root.add(plinth);

  // Glowing cyan perimeter light strip around MagLev deck
  const railGeo = track(new THREE.BoxGeometry(6.5, 0.028, 4.4));
  const railMesh = new THREE.Mesh(railGeo, matCyanGlow);
  railMesh.position.y = 0.225;
  root.add(railMesh);

  // Planar MagLev Stator Deck Surface (Chessboard electromagnetic coil matrix)
  const statorTex = track(createStatorDeckTexture());
  const statorMat = track(
    new THREE.MeshStandardMaterial({
      map: statorTex,
      roughness: 0.28,
      metalness: 0.55,
    })
  );
  const statorDeck = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.08, 4.12)), statorMat);
  statorDeck.position.y = 0.27;
  statorDeck.receiveShadow = true;
  root.add(statorDeck);

  // Corner cleanroom status pillars (ultra-minimal open frame — emphasizing ZERO CHAMBER!)
  const cornerCoords = [
    [-3.02, -1.96],
    [3.02, -1.96],
    [-3.02, 1.96],
    [3.02, 1.96],
  ];
  for (const [cx, cz] of cornerCoords) {
    const foot = makeRoundedBox(0.18, 0.34, 0.18, 0.02, matDarkAlum);
    foot.position.set(cx, 0.17, cz);
    root.add(foot);
  }

  // =========================================================================
  // 2. DUAL-ZONE TEST SOCKETS (ZONE A & ZONE B) + REAR ATE DOCKING SPINE
  // =========================================================================
  const socketTex = track(createSocketBoardTexture());
  const socketBoardMat = track(
    new THREE.MeshStandardMaterial({
      map: socketTex,
      roughness: 0.28,
      metalness: 0.42,
    })
  );

  const ZONE_A_CENTER = { x: -0.78, z: -0.68 };
  const ZONE_B_CENTER = { x: 0.78, z: -0.68 };

  const zonePulseMats = [];
  const buildSocketZone = (cx, cz, accentHex) => {
    const g = new THREE.Group();
    g.position.set(cx, 0.312, cz);

    // Flush ATE Planar Load Board / Zero-Warpage RF-Optical Socket Deck
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.24, 0.032, 1.06)), socketBoardMat);
    board.position.y = 0.016;
    board.receiveShadow = true;
    g.add(board);

    // Glowing RF / 10Gbps+ Electrical Test Pulse Halo Frame
    const pulseMat = track(
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    zonePulseMats.push(pulseMat);
    const frameGeo = track(new THREE.RingGeometry(0.54, 0.61, 4));
    const frameMesh = new THREE.Mesh(frameGeo, pulseMat);
    frameMesh.rotation.x = -Math.PI / 2;
    frameMesh.rotation.z = Math.PI / 4;
    frameMesh.scale.set(1.2, 1.02, 1);
    frameMesh.position.y = 0.036;
    g.add(frameMesh);

    // Corner precision optical alignment fiducials
    for (const [fx, fz] of [
      [-0.56, -0.46],
      [0.56, -0.46],
      [-0.56, 0.46],
      [0.56, 0.46],
    ]) {
      const pin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.022, 0.06, 12)), matGold);
      pin.position.set(fx, 0.04, fz);
      g.add(pin);
    }

    root.add(g);
    return g;
  };

  buildSocketZone(ZONE_A_CENTER.x, ZONE_A_CENTER.z, 0x38bdf8);
  buildSocketZone(ZONE_B_CENTER.x, ZONE_B_CENTER.z, 0xa855f7);

  // Rear Compact ATE Optical/High-Speed Tester Docking Spine (No bulky soak/desoak chamber!)
  const ateSpine = makeRoundedBox(3.45, 0.92, 0.46, 0.04, matDarkAlum);
  ateSpine.position.set(0, 0.72, -1.82);
  root.add(ateSpine);

  const ateTrim = new THREE.Mesh(track(new THREE.BoxGeometry(3.26, 0.05, 0.49)), matCyanGlow);
  ateTrim.position.set(0, 1.06, -1.82);
  root.add(ateTrim);

  // High-speed liquid coolant & optical fiber umbilical manifolds on rear spine
  for (let i = -3; i <= 3; i++) {
    const port = new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.038, 0.34, 14)), i % 2 === 0 ? matCopper : matTitanium);
    port.rotation.x = Math.PI / 2;
    port.position.set(i * 0.42, 0.74, -1.55);
    root.add(port);
  }

  // =========================================================================
  // 3. CANTILEVERED OVERHEAD BRIDGE + DUAL DIRECT TEC / 2-PHASE ATC HEADS
  //    & PER-DUT ACTIVE-COMPLIANCE MICRO-PUSHERS
  // =========================================================================
  // Twin sculpted bridge pillars behind Zone A & B
  for (const bx of [-1.92, 1.92]) {
    const col = makeRoundedBox(0.22, 1.85, 0.34, 0.03, matTitanium);
    col.position.set(bx, 1.18, -1.34);
    root.add(col);

    const accentBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.55, 0.36)), matCyanGlow);
    accentBar.position.set(bx > 0 ? bx - 0.1 : bx + 0.1, 1.18, -1.34);
    root.add(accentBar);
  }

  // Sleek top gantry bridge beam spanning Zone A & B
  const bridgeBeam = makeRoundedBox(4.24, 0.24, 0.48, 0.035, matCarbon);
  bridgeBeam.position.set(0, 2.04, -0.72);
  root.add(bridgeBeam);

  // Bridge forward cantilever arms
  for (const bx of [-1.92, 1.92]) {
    const arm = makeRoundedBox(0.2, 0.22, 0.88, 0.025, matDarkAlum);
    arm.position.set(bx, 2.04, -1.02);
    root.add(arm);
  }

  // Build Dual Direct Thermal + Active Micro-Pusher Heads (Zone A & Zone B)
  const buildThermalContactHead = (cx, cz, thermalMat, accentMat) => {
    const head = new THREE.Group();
    head.position.set(cx, 1.48, cz);

    // Dual Voice-Coil / Linear Servo Z-Actuator Rods connecting to bridge
    for (const rx of [-0.36, 0.36]) {
      const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.048, 0.048, 0.85, 16)), matTitanium);
      rod.position.set(rx, 0.44, 0);
      head.add(rod);
    }

    // Upper Two-Phase Micro-Channel Manifold Block
    const manifold = makeRoundedBox(1.16, 0.22, 0.96, 0.03, matDarkAlum);
    manifold.position.y = 0.08;
    head.add(manifold);

    // Copper Micro-Fin Heat Exchanger Array
    for (let f = -5; f <= 5; f++) {
      const fin = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.16, 0.84)), matCopper);
      fin.position.set(f * 0.095, 0.24, 0);
      head.add(fin);
    }

    // Glowing Two-Phase Micro-Channel Coolant Loops (react dynamically to temperature!)
    const channelTubes = [];
    for (const tz of [-0.3, -0.1, 0.1, 0.3]) {
      const tube = new THREE.Mesh(track(new THREE.CylinderGeometry(0.022, 0.022, 1.18, 12)), thermalMat);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(0, 0.06, tz);
      head.add(tube);
      channelTubes.push(tube);
    }

    // Multi-Stage Peltier (TEC) Solid-State Thermal Plate
    const tecPlate = makeRoundedBox(1.08, 0.09, 0.88, 0.015, thermalMat);
    tecPlate.position.y = -0.08;
    head.add(tecPlate);

    // Accent Perimeter Frame (Thermal / Exposed-Die 808-980nm Optical Boost Ring)
    const nirRing = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.03, 0.92)), accentMat);
    nirRing.position.y = -0.14;
    head.add(nirRing);

    // 4x4 = 16 Multi-Zone Piezo Active-Leveling Micro-Actuators (beneath 30-60kN Macro Servo Press)
    const pushers = [];
    const pusherGeo = track(new THREE.CylinderGeometry(0.038, 0.044, 0.18, 12));
    const tipGeo = track(new THREE.CylinderGeometry(0.048, 0.048, 0.024, 12));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const px = -0.36 + c * 0.24;
        const pz = -0.27 + r * 0.18;
        const pGroup = new THREE.Group();
        pGroup.position.set(px, -0.22, pz);

        const shaft = new THREE.Mesh(pusherGeo, matGold);
        const tip = new THREE.Mesh(tipGeo, thermalMat);
        tip.position.y = -0.095;
        pGroup.add(shaft, tip);
        head.add(pGroup);
        pushers.push({ group: pGroup, phase: r * 0.7 + c * 1.1 });
      }
    }

    // Translucent Thermal Flux Aura Cone (visible during active ramp/test)
    const auraMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const auraMesh = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.24, 0.86)), auraMat);
    auraMesh.position.y = -0.31;
    head.add(auraMesh);

    root.add(head);
    return { head, pushers, auraMat, auraMesh, thermalMat };
  };

  const headA = buildThermalContactHead(ZONE_A_CENTER.x, ZONE_A_CENTER.z, matThermalA, matCyanGlow);
  const headB = buildThermalContactHead(ZONE_B_CENTER.x, ZONE_B_CENTER.z, matThermalB, matVioletGlow);

  // =========================================================================
  // 4. INLINE CRES-SELECTIVE (0.5-2s) MICRO-LASER SOCKET SELF-CLEANING SCANNER
  // =========================================================================
  const cleanerRail = makeRoundedBox(3.15, 0.07, 0.1, 0.015, matTitanium);
  cleanerRail.position.set(0, 0.86, -1.28);
  root.add(cleanerRail);

  const cleanerCarriage = new THREE.Group();
  cleanerCarriage.position.set(ZONE_B_CENTER.x, 0.86, -1.24);
  const carriageBody = makeRoundedBox(0.24, 0.16, 0.2, 0.02, matDarkAlum);
  const laserNozzle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.045, 0.12, 14)), matCyanGlow);
  laserNozzle.rotation.x = Math.PI / 4;
  laserNozzle.position.set(0, -0.08, 0.1);
  cleanerCarriage.add(carriageBody, laserNozzle);

  // Sweeping UV/Cyan Micro-Laser Sheet Beam
  const laserBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const laserBeamGeo = track(new THREE.ConeGeometry(0.46, 0.82, 4, 1, true));
  const laserBeam = new THREE.Mesh(laserBeamGeo, laserBeamMat);
  laserBeam.position.set(0, -0.36, 0.42);
  laserBeam.rotation.x = -0.68;
  laserBeam.scale.set(1.15, 1.0, 0.14);
  cleanerCarriage.add(laserBeam);
  root.add(cleanerCarriage);

  // =========================================================================
  // 5. 64-128CH PIEZO-VALVE MICRO-VACUUM ARRAY HEAD (FRONT-LEFT INPUT)
  //    & ON-THE-FLY 200FPS 3D LINE-LASER VISION PORTAL
  // =========================================================================
  const stampPortal = new THREE.Group();
  stampPortal.position.set(-2.05, 0.31, 1.18);

  // Sleek arch portal frame
  for (const sx of [-0.74, 0.74]) {
    const leg = makeRoundedBox(0.11, 1.12, 0.16, 0.02, matTitanium);
    leg.position.set(sx, 0.56, 0);
    stampPortal.add(leg);
  }
  const stampCrossbar = makeRoundedBox(1.66, 0.14, 0.22, 0.02, matCarbon);
  stampCrossbar.position.set(0, 1.14, 0);
  stampPortal.add(stampCrossbar);

  // Moving 64-128ch 0.4ms Piezo-Valve Variable-Pitch Micro-Vacuum Array Head
  const stampHead = new THREE.Group();
  stampHead.position.set(0, 0.74, 0);
  const stampBlock = makeRoundedBox(0.92, 0.14, 0.78, 0.02, matDarkAlum);
  const stampGlowPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.032, 0.72)), matCyanGlow);
  stampGlowPlate.position.y = -0.08;
  stampHead.add(stampBlock, stampGlowPlate);

  // Micro-vacuum nozzle array pads beneath head
  const padGeo = track(new THREE.BoxGeometry(0.11, 0.03, 0.09));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const pad = new THREE.Mesh(padGeo, matGold);
      pad.position.set(-0.27 + c * 0.18, -0.105, -0.21 + r * 0.14);
      stampHead.add(pad);
    }
  }
  stampPortal.add(stampHead);

  // Electrostatic transfer energy curtain
  const stampFieldMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const stampField = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.42, 0.7)), stampFieldMat);
  stampField.position.set(0, 0.26, 0);
  stampPortal.add(stampField);
  root.add(stampPortal);

  // On-the-Fly 3D Line-Laser Vision Arch (mid-plane between Input and Test Zones — zero stop!)
  const visionArch = new THREE.Group();
  visionArch.position.set(-1.32, 0.31, 0.28);
  visionArch.rotation.y = 0.42;

  for (const vx of [-0.52, 0.52]) {
    const vPost = makeRoundedBox(0.06, 0.66, 0.08, 0.01, matTitanium);
    vPost.position.set(vx, 0.33, 0);
    visionArch.add(vPost);
  }
  const vBar = makeRoundedBox(1.14, 0.09, 0.12, 0.015, matCarbon);
  vBar.position.set(0, 0.68, 0);
  visionArch.add(vBar);

  const visionSheetMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const visionSheet = new THREE.Mesh(track(new THREE.PlaneGeometry(0.98, 0.62)), visionSheetMat);
  visionSheet.position.set(0, 0.34, 0);
  visionArch.add(visionSheet);

  // 5A. Loader DVS Neuromorphic Event-Cam Pod (Sony-Prophesee IMX636, 1µs) + 3D DFP Fringe Projectors
  const dvsPod = makeRoundedBox(0.18, 0.14, 0.16, 0.02, matDarkAlum);
  dvsPod.position.set(-0.34, 0.72, 0.1);
  const dvsPulseMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe879f9,
      transparent: true,
      opacity: 0.9,
    })
  );
  const dvsLensRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.042, 0.011, 10, 20)), dvsPulseMat);
  dvsLensRing.position.set(-0.34, 0.65, 0.15);
  dvsLensRing.rotation.x = Math.PI / 3;
  visionArch.add(dvsPod, dvsLensRing);

  // Twin angled 3D DFP (Digital Fringe Projection) micro-projectors + fringe bars
  const dfpBarMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const dfpFringes = [];
  for (let fi = -2; fi <= 2; fi++) {
    const fLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.94, 0.024)), dfpBarMat);
    fLine.position.set(0, 0.14 + (fi + 2) * 0.105, 0.012);
    visionArch.add(fLine);
    dfpFringes.push(fLine);
  }
  for (const px of [-0.28, 0.28]) {
    const proj = new THREE.Mesh(track(new THREE.CylinderGeometry(0.024, 0.032, 0.09, 12)), matCyanGlow);
    proj.position.set(px, 0.62, 0.04);
    proj.rotation.z = px < 0 ? -0.35 : 0.35;
    visionArch.add(proj);
  }
  root.add(visionArch);

  // 5B. Test-Site 4-Corner Invar Fiducial Tracking Lasers (Thermal-Drift Closed-Loop -55°C <-> +150°C)
  const invarBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  const invarBeamGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 1.56, 8));
  const invarRingGeo = track(new THREE.RingGeometry(0.032, 0.052, 16));
  const invarLasersA = new THREE.Group();
  const invarLasersB = new THREE.Group();
  for (const [group, center] of [
    [invarLasersA, ZONE_A_CENTER],
    [invarLasersB, ZONE_B_CENTER],
  ]) {
    for (const [fx, fz] of [
      [-0.56, -0.46],
      [0.56, -0.46],
      [-0.56, 0.46],
      [0.56, 0.46],
    ]) {
      const beam = new THREE.Mesh(invarBeamGeo, invarBeamMat);
      beam.position.set(center.x + fx, 1.15, center.z + fz);
      const reticle = new THREE.Mesh(invarRingGeo, invarBeamMat);
      reticle.rotation.x = -Math.PI / 2;
      reticle.position.set(center.x + fx, 0.365, center.z + fz);
      group.add(beam, reticle);
    }
    root.add(group);
  }

  // 5C. Unloader BGA Witness-Mark (접촉흔) Vision Bridge + Animated Closed-Loop Feedback Arc to Test Site!
  const witnessBridge = new THREE.Group();
  witnessBridge.position.set(1.06, 0.31, 0.36);
  witnessBridge.rotation.y = -0.32;

  for (const wx of [-0.46, 0.46]) {
    const wPost = makeRoundedBox(0.06, 0.62, 0.08, 0.01, matTitanium);
    wPost.position.set(wx, 0.31, 0);
    witnessBridge.add(wPost);
  }
  const wBar = makeRoundedBox(1.04, 0.1, 0.14, 0.015, matCarbon);
  wBar.position.set(0, 0.64, 0);
  witnessBridge.add(wBar);

  const witnessRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  for (const cx of [-0.2, 0.2]) {
    const camPod = makeRoundedBox(0.14, 0.11, 0.12, 0.015, matDarkAlum);
    camPod.position.set(cx, 0.56, 0);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.055, 0.012, 10, 20)), witnessRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(cx, 0.49, 0);
    witnessBridge.add(camPod, ring);
  }
  const witnessSheetMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const witnessSheet = new THREE.Mesh(track(new THREE.PlaneGeometry(0.86, 0.48)), witnessSheetMat);
  witnessSheet.position.set(0, 0.26, 0);
  witnessBridge.add(witnessSheet);
  root.add(witnessBridge);

  // Curved Closed-Loop Feedback Arc (Unloader Witness-Mark Vision -> Rear Test-Site Piezo Press & Laser Cleaner)
  const feedbackCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.06, 0.98, 0.36),
    new THREE.Vector3(0.95, 1.56, 0.02),
    new THREE.Vector3(0.45, 1.88, -0.45),
    new THREE.Vector3(-0.08, 1.62, -0.82),
  ]);
  const feedbackArcMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  const feedbackArcMesh = new THREE.Mesh(track(new THREE.TubeGeometry(feedbackCurve, 44, 0.018, 8, false)), feedbackArcMat);
  root.add(feedbackArcMesh);

  // 5 Pre-Allocated Traveling Data-Pulse Spheres along the Closed-Loop Feedback Arc
  const feedbackPulseGeo = track(new THREE.SphereGeometry(0.044, 12, 12));
  const feedbackPulseMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.95,
    })
  );
  const feedbackPulses = [];
  for (let pi = 0; pi < 5; pi++) {
    const sp = new THREE.Mesh(feedbackPulseGeo, feedbackPulseMat);
    root.add(sp);
    feedbackPulses.push({ mesh: sp, offset: pi / 5 });
  }

  // 5D. Outgoing 2D DPM / 3D Pocket-Seating Zero-Mixup Scan Bar over BIN1 / BIN2 / BIN3
  const dpmGantry = new THREE.Group();
  dpmGantry.position.set(1.88, 0.31, 1.18);
  for (const dx of [-1.06, 1.06]) {
    const dPost = makeRoundedBox(0.06, 0.62, 0.08, 0.01, matTitanium);
    dPost.position.set(dx, 0.31, 0);
    dpmGantry.add(dPost);
  }
  const dpmBeam = makeRoundedBox(2.22, 0.08, 0.1, 0.015, matCarbon);
  dpmBeam.position.set(0, 0.64, 0);
  dpmGantry.add(dpmBeam);

  const dpmScannerCarriage = new THREE.Group();
  dpmScannerCarriage.position.set(0, 0.58, 0);
  const dpmHead = makeRoundedBox(0.22, 0.09, 0.14, 0.015, matDarkAlum);
  const dpmScanMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const dpmFan = new THREE.Mesh(track(new THREE.PlaneGeometry(0.32, 0.56)), dpmScanMat);
  dpmFan.position.set(0, -0.3, 0);
  dpmScannerCarriage.add(dpmHead, dpmFan);
  dpmGantry.add(dpmScannerCarriage);
  root.add(dpmGantry);

  // Output BIN-Split OHT Transfer Bay Markers (Front-Right: PASS / RETEST / FAIL)
  const buildBinBeacon = (x, z, w, hex) => {
    const g = new THREE.Group();
    g.position.set(x, 0.31, z);
    const bMat = track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.15,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.04, 0.07)), bMat);
    bar.position.set(0, 0.02, 0.66);
    const shield = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.34, 0.03)), matGlass);
    shield.position.set(0, 0.19, 0.66);
    g.add(bar, shield);
    root.add(g);
  };
  buildBinBeacon(1.22, 1.15, 0.72, 0x22c55e); // BIN1 PASS
  buildBinBeacon(2.02, 1.15, 0.48, 0xf59e0b); // BIN2 RETEST
  buildBinBeacon(2.62, 1.15, 0.44, 0xef4444); // BIN3 FAIL

  // =========================================================================
  // 6. 20 HOVERING 6-DOF SMART MAGLEV SWARM MINI-PALLETS (ZERO TEST-TRAY!)
  // =========================================================================
  // Define 3 smooth, collision-free closed-loop swarm lanes across the planar stator deck:
  //  - Stream 1 (PASS Mainline — Emerald): Input Stamp -> Vision -> Zone A/B -> BIN1 PASS Output -> Return edge
  //  - Stream 2 (RETEST Autonomous Loop — Amber): Zone A/B -> Mid-Plane Retest Curve -> Re-enter Vision/Test (0s unload!)
  //  - Stream 3 (FAIL Reject Exit — Red): Zone B -> BIN3 Reject Chute -> Empty Return to Input Stamp
  const PATH_PASS_A = [
    [-2.05, 1.18],
    [-1.48, 0.56],
    [-1.08, -0.18],
    [-0.78, -0.68], // Zone A
    [-0.12, -0.05],
    [0.62, 0.48],
    [1.22, 1.18], // BIN1 PASS
    [0.25, 1.66],
    [-1.15, 1.66],
    [-2.05, 1.18],
  ];

  const PATH_PASS_B = [
    [-2.05, 1.18],
    [-1.22, 0.64],
    [-0.18, 0.18],
    [0.78, -0.68], // Zone B
    [1.12, 0.12],
    [1.24, 1.18], // BIN1 PASS
    [0.42, 1.72],
    [-0.95, 1.72],
    [-2.05, 1.18],
  ];

  const PATH_RETEST = [
    [-0.78, -0.68],
    [0.0, -0.12],
    [1.92, 0.82], // Mid-plane BIN2 Retest split
    [1.56, 1.32],
    [0.12, 0.96], // Autonomous mid-plane retest return loop!
    [-0.95, 0.36],
    [-0.78, -0.68],
  ];

  const PATH_FAIL = [
    [-2.05, 1.18],
    [-0.85, 0.42],
    [0.78, -0.68], // Zone B
    [1.95, 0.08],
    [2.6, 1.15], // BIN3 FAIL exit
    [1.75, 1.76],
    [-0.65, 1.78],
    [-2.05, 1.18],
  ];

  const tileBaseGeo = track(new THREE.BoxGeometry(0.38, 0.044, 0.32));
  const chipGeo = track(new THREE.BoxGeometry(0.11, 0.022, 0.095));
  const haloGeo = track(new THREE.RingGeometry(0.16, 0.215, 24));

  const swarmTiles = [];
  const createMagLevTile = (path, offset, binType, speedMult = 1.0) => {
    const group = new THREE.Group();

    const body = new THREE.Mesh(tileBaseGeo, matCarbon);
    body.castShadow = true;
    group.add(body);

    // 2x2 BGA memory chips mounted directly on the smart MagLev tile
    const chipOffsets = [
      [-0.085, -0.072],
      [0.085, -0.072],
      [-0.085, 0.072],
      [0.085, 0.072],
    ];
    for (const [ox, oz] of chipOffsets) {
      const chip = new THREE.Mesh(chipGeo, matChipBody);
      chip.position.set(ox, 0.032, oz);
      group.add(chip);
    }

    // Dynamic status LED trim & electromagnetic levitation halo ring underneath!
    const statusMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
      })
    );
    const ledTrim = new THREE.Mesh(track(new THREE.BoxGeometry(0.39, 0.012, 0.33)), statusMat);
    ledTrim.position.y = -0.014;
    group.add(ledTrim);

    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.068;
    group.add(halo);

    root.add(group);
    return { group, path, offset, binType, speedMult, statusMat, haloMat };
  };

  // 12 moving swarm tiles gliding along autonomous BIN-splitting trajectories
  for (let i = 0; i < 5; i++) {
    swarmTiles.push(createMagLevTile(PATH_PASS_A, i / 5, 'pass', 0.115));
  }
  for (let i = 0; i < 4; i++) {
    swarmTiles.push(createMagLevTile(PATH_PASS_B, i / 4 + 0.12, 'pass', 0.11));
  }
  for (let i = 0; i < 2; i++) {
    swarmTiles.push(createMagLevTile(PATH_RETEST, i / 2 + 0.25, 'retest', 0.135));
  }
  swarmTiles.push(createMagLevTile(PATH_FAIL, 0.4, 'fail', 0.105));

  // 8 docked high-density matrix tiles (4 in Zone A, 4 in Zone B) demonstrating kinematic hard-stop lock & 1.2s swap!
  const zoneDockTiles = { A: [], B: [] };
  const matrixOffsets = [
    [-0.24, -0.2],
    [0.24, -0.2],
    [-0.24, 0.2],
    [0.24, 0.2],
  ];
  for (const [key, center] of [
    ['A', ZONE_A_CENTER],
    ['B', ZONE_B_CENTER],
  ]) {
    for (let i = 0; i < 4; i++) {
      const tile = createMagLevTile(PATH_PASS_A, 0, 'zone', 0);
      tile.baseX = center.x + matrixOffsets[i][0];
      tile.baseZ = center.z + matrixOffsets[i][1];
      tile.group.position.set(tile.baseX, 0.41, tile.baseZ);
      zoneDockTiles[key].push(tile);
    }
  }

  // =========================================================================
  // CAMERA PRESETS & 3D CALLOUTS PER PILLAR
  // =========================================================================
  const cameraPresets = {
    overview: {
      position: [5.35, 3.95, 5.85],
      target: [0.0, 0.72, 0.12],
      labelKo: 'HYPER-H1 전체 아키텍처',
    },
    architecture: {
      position: [5.35, 3.95, 5.85],
      target: [0.0, 0.72, 0.12],
      labelKo: 'HYPER-H1 통합 셀',
    },
    thermal: {
      position: [-2.15, 2.08, 1.55],
      target: [-0.75, 1.05, -0.68],
      labelKo: '무챔버 액랭 베이스 + TEC 정밀트림 ATC 헤드',
    },
    contact: {
      position: [2.35, 1.65, 1.25],
      target: [0.68, 0.72, -0.72],
      labelKo: '30~60kN 다구역 피에조 프레스 · CRES 선별 레이저 세정',
    },
    loadunload: {
      position: [-0.35, 3.45, 4.35],
      target: [-0.25, 0.55, 0.95],
      labelKo: 'MagLev 군집 자동분류 · 128ch 피에조 진공 어레이',
    },
    vision: {
      position: [2.75, 2.75, 3.55],
      target: [0.28, 0.92, 0.18],
      labelKo: '로더 OTF·DVS ↔ 언로더 BGA 접촉흔 폐루프 AI',
    },
    roadmap: {
      position: [0.0, 4.55, 5.15],
      target: [0.0, 0.65, 0.05],
      labelKo: 'HYPER-H1 탑다운 레이아웃',
    },
  };

  const callouts = [
    {
      id: 'tec-head',
      label: '액랭 베이스 + TEC 정밀트림 ATC',
      badge: '±0.3~0.5°C TSD · 10~25°C/s',
      position: [-0.78, 1.85, -0.68],
      pillars: ['overview', 'architecture', 'thermal', 'roadmap'],
      color: '#fb923c',
    },
    {
      id: 'laser-clean',
      label: 'CRES 선별 레이저 세정',
      badge: '이상 핀 0.5~2s · 전체 15s',
      position: [0.78, 1.18, -1.28],
      pillars: ['overview', 'architecture', 'contact'],
      color: '#22d3ee',
    },
    {
      id: 'active-pusher',
      label: '30~60kN 다구역 피에조',
      badge: '16~32구역 레벨링 · 하드스톱',
      position: [0.78, 1.68, -0.62],
      pillars: ['contact', 'thermal'],
      color: '#a855f7',
    },
    {
      id: 'mass-stamp',
      label: '128ch 피에조 진공 어레이',
      badge: '0.4ms 밸브 · 가변 피치',
      position: [-2.05, 1.62, 1.18],
      pillars: ['overview', 'architecture', 'loadunload'],
      color: '#38bdf8',
    },
    {
      id: 'otf-vision',
      label: '로더 OTF + DVS(1µs) · 3D DFP',
      badge: '>80µm 휨 사전차단 · Set Plate 제거',
      position: [-1.32, 1.18, 0.28],
      pillars: ['loadunload', 'vision'],
      color: '#e879f9',
    },
    {
      id: 'invar-fiducial',
      label: '4점 Invar 열드리프트 추적',
      badge: '-55↔+150°C CTE 자동보정',
      position: [-1.08, 1.88, -0.78],
      pillars: ['vision', 'thermal'],
      color: '#34d399',
    },
    {
      id: 'witness-closed-loop',
      label: 'BGA 접촉흔(Witness) 폐루프 AI',
      badge: '소켓 편심·마모 역추적 → 피에조·레이저',
      position: [0.95, 1.82, 0.12],
      pillars: ['overview', 'architecture', 'vision', 'contact'],
      color: '#a855f7',
    },
    {
      id: 'dpm-pocket-audit',
      label: '2D DPM · 3D 포켓 안착 감사',
      badge: '0 ppm BIN 혼입 차단',
      position: [1.88, 1.1, 1.18],
      pillars: ['vision', 'loadunload'],
      color: '#22c55e',
    },
    {
      id: 'maglev-split',
      label: 'MagLev 자동 BIN 분기',
      badge: '3BIN 손실 0% · 하드스톱 착지',
      position: [1.55, 0.68, 1.18],
      pillars: ['overview', 'architecture', 'loadunload', 'roadmap'],
      color: '#22c55e',
    },
  ];

  // =========================================================================
  // LIVE ANIMATION LOOP
  // =========================================================================
  let simTime = 0;
  const tmpColor = new THREE.Color();
  const colorCyan = new THREE.Color(0x38bdf8);
  const colorPass = new THREE.Color(0x22c55e);
  const colorRetest = new THREE.Color(0xf59e0b);
  const colorFail = new THREE.Color(0xef4444);
  const colorViolet = new THREE.Color(0xa855f7);

  function update(dt, { playing = true, speed = 1.0, temperature = 85 } = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt || 0));
    if (playing) {
      simTime += safeDt * speed;
    }

    // 1. Update Thermal Head Color from live target temperature (-40°C..150°C)
    getThermalColor(temperature, tmpColor);
    matThermalA.color.copy(tmpColor);
    matThermalA.emissive.copy(tmpColor);
    matThermalB.color.copy(tmpColor);
    matThermalB.emissive.copy(tmpColor);
    headA.auraMat.color.copy(tmpColor);
    headB.auraMat.color.copy(tmpColor);

    // 2. Dual-Zone Continuous Ping-Pong Cycle (6s visual period: 3s Zone A Active / 3s Zone B Active)
    const cyclePeriod = 6.0;
    const cyclePos = (simTime % cyclePeriod) / cyclePeriod; // 0..1
    const zoneAActive = cyclePos < 0.5;
    const subPhase = zoneAActive ? cyclePos * 2.0 : (cyclePos - 0.5) * 2.0; // 0..1 within half-cycle

    // Smooth press-down curve: 0.0..0.12 descend, 0.12..0.86 active contact+test, 0.86..1.0 lift (1.2s mechanical swap)
    const activeStroke =
      subPhase < 0.12
        ? subPhase / 0.12
        : subPhase > 0.86
          ? (1.0 - subPhase) / 0.14
          : 1.0;

    const downY = 0.78;
    const upY = 1.48;

    const strokeA = zoneAActive ? activeStroke : 0;
    const strokeB = zoneAActive ? 0 : activeStroke;

    headA.head.position.y = upY - strokeA * (upY - downY);
    headB.head.position.y = upY - strokeB * (upY - downY);

    // Multi-Zone Piezo Active-Leveling compensation micro-travel
    for (const p of headA.pushers) {
      p.group.position.y = -0.22 - (strokeA > 0.8 ? Math.sin(simTime * 5 + p.phase) * 0.012 : 0);
    }
    for (const p of headB.pushers) {
      p.group.position.y = -0.22 - (strokeB > 0.8 ? Math.sin(simTime * 5 + p.phase) * 0.012 : 0);
    }

    // Thermal aura & RF test pulse glow on active zone
    const pulse = 0.5 + 0.5 * Math.sin(simTime * 11.0);
    headA.auraMat.opacity = strokeA > 0.75 ? 0.14 + pulse * 0.16 : 0.03;
    headB.auraMat.opacity = strokeB > 0.75 ? 0.14 + pulse * 0.16 : 0.03;
    zonePulseMats[0].opacity = strokeA > 0.75 ? 0.35 + pulse * 0.5 : 0.12;
    zonePulseMats[1].opacity = strokeB > 0.75 ? 0.35 + pulse * 0.5 : 0.12;

    // 3. Inline CRES-Selective (0.5-2s) Micro-Laser Socket Self-Cleaning Scanner sweeps the IDLE zone!
    const idleCenterX = zoneAActive ? ZONE_B_CENTER.x : ZONE_A_CENTER.x;
    const sweepActive = subPhase >= 0.2 && subPhase <= 0.75;
    const sweepOsc = Math.sin(((subPhase - 0.2) / 0.55) * Math.PI * 2);
    const targetCleanX = idleCenterX + (sweepActive ? sweepOsc * 0.45 : 0);
    cleanerCarriage.position.x += (targetCleanX - cleanerCarriage.position.x) * Math.min(1, safeDt * 12);
    laserBeam.visible = sweepActive;
    laserBeamMat.opacity = sweepActive ? 0.45 + 0.35 * Math.sin(simTime * 28) : 0;

    // 4. Docked 2x2 MagLev Matrix Tiles in Zone A & Zone B (slide in/out during idle swap!)
    const updateZoneTiles = (tiles, isActive, sPhase) => {
      const swapSlide = !isActive && sPhase > 0.75 ? Math.sin(((sPhase - 0.75) / 0.25) * Math.PI) : 0;
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        t.group.position.set(
          t.baseX + swapSlide * 0.18,
          0.405 + (isActive ? -0.025 : Math.sin(simTime * 4 + i) * 0.012),
          t.baseZ + swapSlide * 0.42
        );
        t.statusMat.color.copy(isActive ? tmpColor : colorCyan);
        t.haloMat.color.copy(isActive ? colorViolet : colorCyan);
        t.haloMat.opacity = isActive ? 0.6 : 0.35;
      }
    };
    updateZoneTiles(zoneDockTiles.A, zoneAActive, subPhase);
    updateZoneTiles(zoneDockTiles.B, !zoneAActive, subPhase);

    // 5. 64-128ch 0.4ms Piezo-Valve Micro-Vacuum Array Stroke
    const stampCycle = (simTime * 0.85) % 1;
    const stampDrop = stampCycle < 0.25 ? Math.sin((stampCycle / 0.25) * Math.PI) : 0;
    stampHead.position.y = 0.78 - stampDrop * 0.36;
    stampFieldMat.opacity = 0.08 + stampDrop * 0.36;

    // On-the-Fly 3D DFP Fringe + DVS Event-Cam + Invar Fiducial + Witness-Mark Closed-Loop Arc + 2D DPM Scan
    visionSheetMat.opacity = 0.16 + 0.12 * Math.sin(simTime * 14);
    dvsPulseMat.opacity = 0.55 + 0.45 * Math.sin(simTime * 24);
    dfpBarMat.opacity = 0.24 + 0.22 * Math.sin(simTime * 18);

    // 4-Corner Invar Fiducial Tracking Lasers lock onto the active contact zone
    invarLasersA.visible = zoneAActive;
    invarLasersB.visible = !zoneAActive;
    invarBeamMat.opacity = 0.28 + 0.22 * Math.sin(simTime * 10);

    // Unloader Witness-Mark Vision Ring + Animated Closed-Loop Feedback Pulses arcing back to Test Site
    witnessRingMat.opacity = 0.58 + 0.35 * Math.sin(simTime * 12);
    witnessSheetMat.opacity = 0.14 + 0.14 * Math.sin(simTime * 15);
    feedbackArcMat.opacity = 0.3 + 0.2 * Math.sin(simTime * 8);
    for (let pi = 0; pi < feedbackPulses.length; pi++) {
      const fp = feedbackPulses[pi];
      const u = (fp.offset + simTime * 0.48) % 1;
      feedbackCurve.getPointAt(u, fp.mesh.position);
    }

    // Outgoing 2D DPM / 3D Pocket-Seating Scan Bar sweeps continuously across BIN1 / BIN2 / BIN3
    dpmScannerCarriage.position.x = Math.sin(simTime * 1.65) * 0.86;
    dpmScanMat.opacity = 0.24 + 0.18 * Math.sin(simTime * 16);

    // 6. Update 12 Free-Gliding 6-DOF Smart MagLev Swarm Tiles (auto BIN color split!)
    for (let i = 0; i < swarmTiles.length; i++) {
      const tile = swarmTiles[i];
      const u = (tile.offset + simTime * tile.speedMult) % 1;
      const cur = sampleCatmullPath(tile.path, u);
      const next = sampleCatmullPath(tile.path, u + 0.015);
      const yaw = Math.atan2(next.x - cur.x, next.z - cur.z);

      // Gentle 6-DOF levitation height + subtle dynamic tilt
      const hoverY = 0.42 + Math.sin(simTime * 4.5 + i * 1.3) * 0.016;
      tile.group.position.set(cur.x, hoverY, cur.z);
      tile.group.rotation.y = yaw;
      tile.group.rotation.z = Math.sin(simTime * 3.0 + i) * 0.04;

      // Dynamic color shift: Cyan (Input / Pre-Test) -> BIN result color after passing Test Zone!
      const isPostTest = u > 0.36 && u < 0.78;
      let targetCol = colorCyan;
      if (isPostTest) {
        if (tile.binType === 'pass') targetCol = colorPass;
        else if (tile.binType === 'retest') targetCol = colorRetest;
        else if (tile.binType === 'fail') targetCol = colorFail;
      }
      tile.statusMat.color.copy(targetCol);
      tile.haloMat.color.copy(targetCol);
      tile.haloMat.opacity = 0.38 + 0.22 * Math.sin(simTime * 7 + i);
    }

    const activeZoneStr = zoneAActive ? 'ZONE A' : 'ZONE B';
    const idleZoneStr = zoneAActive ? 'ZONE B' : 'ZONE A';
    const cleanStr = sweepActive
      ? `${idleZoneStr} CRES 선별 레이저 세정 (0.5~2s)`
      : `${idleZoneStr} 1.2s MagLev 스왑`;

    return {
      statusLabel: `${activeZoneStr} 하드스톱 착지 ATC 테스트 · ${cleanStr}`,
      telemetry: `ATC ${temperature > 0 ? '+' : ''}${Math.round(temperature)}°C · MagLev 20 Tiles · Swap 1.2s`,
      activeZone: activeZoneStr,
    };
  }

  function dispose() {
    root.traverse((obj) => {
      if (obj.geometry && typeof obj.geometry.dispose === 'function') {
        obj.geometry.dispose();
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m?.dispose?.());
        } else {
          obj.material.dispose?.();
        }
      }
    });
    for (const d of disposables) {
      d?.dispose?.();
    }
    disposables.length = 0;
  }

  return {
    root,
    cameraPresets,
    callouts,
    update,
    dispose,
  };
}
