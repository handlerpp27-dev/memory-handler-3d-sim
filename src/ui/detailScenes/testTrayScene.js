import * as THREE from 'three';
import {
  createDetailMaterials,
  createChipTopTexture,
  createCarrierTagTexture,
  makeRoundedBox,
  makeBox,
  makeCyl,
  buildDetailedBGAChip,
  buildHelicalSpring,
  buildOpticalScannerBridge,
  buildDioramaPedestal,
  wrapExplodable,
  applyExplodeFactor,
  smoothstep,
  disposeObject3D,
} from './commonDetail.js';

/**
 * Zone 6: 테스트 트레이 (512P Carrier Tray — Hero CAD Anatomy Inspection)
 * Ultra-detailed macro CAD inspection of a 3×2 hero section of a 512P Carrier Tray:
 *  - Machined Anodized Aluminum Carrier Frame (datum bushings, 45° orientation notch, RFID/Barcode plate, side grip rails)
 *  - Floating PEEK / Torlon Inserts suspended on ±X/Y compliance micro-springs
 *  - Dual Spring-Loaded Retention Latches (animated opening/closing via cutaway Latch Opener Actuator Bar below!)
 *  - Detailed BGA Memory Packages (epoxy mold cap, laser marking, PCB substrate, 5×4 3D Gold Solder Ball Grid Array!)
 *  - Dramatic 5-layer CAD Exploded View when "분해 보기" is toggled!
 */
export function createTestTrayScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture(isM62 ? 'DDR5-6400' : 'LPDDR5X', 'FBGA-315');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.32, metalness: 0.16 });
  const tagTex = createCarrierTagTexture(machineId);
  const tagMat = new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.38, metalness: 0.1 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.1, 0));

  const trayCenterY = 1.18;

  // 3×2 macro insert coordinates inside the aluminum carrier frame
  const cols = 3;
  const rows = 2;
  const pitchX = 1.02;
  const pitchZ = 0.88;
  const pocketCoords = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pocketCoords.push([(c - 1) * pitchX, (r - 0.5) * pitchZ]);
    }
  }

  // === LAYER 5 (BOTTOM, Explodes -Y): Translucent/Machined Latch Opener Push-Pin Bar ===
  const openerLayer = new THREE.Group();
  const openerDynamic = new THREE.Group();
  const openerRestY = 0.58;
  openerDynamic.position.y = openerRestY;

  const openerFrame = makeRoundedBox(3.15, 0.08, 1.85, 0.014, 2, mats.chassisDark);
  openerDynamic.add(openerFrame);
  const openerBarAccent = makeBox(3.0, 0.03, 0.14, mats.brass);
  openerBarAccent.position.y = 0.05;
  openerDynamic.add(openerBarAccent);

  // Dual push-pins under every insert to lift the latch tails cleanly!
  for (const [px, pz] of pocketCoords) {
    for (const side of [-0.34, 0.34]) {
      const pin = makeCyl(0.022, 0.025, 0.44, 14, mats.chrome);
      pin.position.set(px + side, 0.24, pz);
      const pinTip = makeCyl(0.015, 0.022, 0.04, 14, mats.gold);
      pinTip.position.set(px + side, 0.48, pz);
      openerDynamic.add(pin, pinTip);
    }
  }
  openerLayer.add(openerDynamic);
  root.add(wrapExplodable(openerLayer, 0, -0.38, 0));

  // === LAYER 4 (LOWER-MID): Machined Anodized Aluminum Carrier Frame + Datum Holes + RFID Tag + Grip Rails ===
  const frameLayer = new THREE.Group();
  const frameW = 3.56;
  const frameD = 2.28;
  const frameH = 0.14;
  const railT = 0.22;

  // Perimeter anodized aluminum rails
  const fFront = makeRoundedBox(frameW, frameH, railT, 0.016, 2, mats.brightAlum);
  fFront.position.set(0, trayCenterY, frameD / 2 - railT / 2);
  const fBack = fFront.clone();
  fBack.position.z = -frameD / 2 + railT / 2;
  const fLeft = makeRoundedBox(railT, frameH, frameD - railT * 1.6, 0.016, 2, mats.brightAlum);
  fLeft.position.set(-frameW / 2 + railT / 2, trayCenterY, 0);
  const fRight = fLeft.clone();
  fRight.position.x = frameW / 2 - railT / 2;
  frameLayer.add(fFront, fBack, fLeft, fRight);

  // Internal machined grid ribs dividing the 3×2 floating insert bays
  for (const gx of [-pitchX / 2, pitchX / 2]) {
    const rib = makeRoundedBox(0.11, frameH * 0.85, frameD - railT * 1.8, 0.01, 2, mats.brushedAlum);
    rib.position.set(gx, trayCenterY, 0);
    frameLayer.add(rib);
  }
  const midZRib = makeRoundedBox(frameW - railT * 1.8, frameH * 0.85, 0.11, 0.01, 2, mats.brushedAlum);
  midZRib.position.set(0, trayCenterY, 0);
  frameLayer.add(midZRib);

  // Side Conveyor Grip Rails & Guide Grooves (left & right outer edges)
  for (const sx of [-1, 1]) {
    const gripRail = makeRoundedBox(0.08, 0.055, frameD * 0.86, 0.008, 2, mats.stainless);
    gripRail.position.set(sx * (frameW / 2 + 0.03), trayCenterY - 0.025, 0);
    const guideTab = makeRoundedBox(0.06, 0.075, 0.36, 0.008, 2, mats.brandAccent);
    guideTab.position.set(sx * (frameW / 2 + 0.025), trayCenterY + 0.02, 0.42);
    frameLayer.add(gripRail, guideTab);
  }

  // 4 Precision Hardened-Steel Corner Datum Alignment Holes / Bushings
  for (const [dx, dz] of [
    [-frameW / 2 + 0.12, -frameD / 2 + 0.12],
    [frameW / 2 - 0.12, -frameD / 2 + 0.12],
    [-frameW / 2 + 0.12, frameD / 2 - 0.12],
    [frameW / 2 - 0.12, frameD / 2 - 0.12],
  ]) {
    const bushingOuter = makeCyl(0.068, 0.068, frameH + 0.018, 20, mats.gold);
    bushingOuter.position.set(dx, trayCenterY, dz);
    const bushingHole = makeCyl(0.038, 0.038, frameH + 0.024, 16, mats.darkMatte);
    bushingHole.position.set(dx, trayCenterY, dz);
    frameLayer.add(bushingOuter, bushingHole);
  }

  // 45° Chamfered Orientation Notch (Front-Left Pin-1 indicator in yellow/crimson)
  const orientNotch = makeBox(0.18, frameH + 0.014, 0.05, mats.ledAmber);
  orientNotch.position.set(-frameW / 2 + 0.19, trayCenterY + 0.005, frameD / 2 - 0.19);
  orientNotch.rotation.y = Math.PI / 4;
  frameLayer.add(orientNotch);

  // Laser-Etched Barcode & RFID Tracking Tag Plate on front face
  const tagPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.22), tagMat);
  tagPlate.position.set(0, trayCenterY + 0.074, frameD / 2 - 0.11);
  tagPlate.rotation.x = -Math.PI / 2;
  const frontIdStripe = makeBox(frameW * 0.88, 0.045, 0.024, mats.brandAccent);
  frontIdStripe.position.set(0, trayCenterY, frameD / 2 + 0.006);
  frameLayer.add(tagPlate, frontIdStripe);

  root.add(wrapExplodable(frameLayer, 0, -0.05, 0));

  // === LAYER 3 (CENTER): Floating PEEK / Torlon Inserts + Visible ±X/Y Floating Compliance Micro-Springs ===
  const insertsLayer = new THREE.Group();
  const floatingInserts = [];

  for (const [px, pz] of pocketCoords) {
    const ins = new THREE.Group();
    ins.position.set(px, trayCenterY + 0.02, pz);

    // Open-bottom PEEK pocket frame (so BGA gold solder balls are unobstructed from below!)
    const w = 0.78;
    const d = 0.64;
    const h = 0.13;
    const wall = 0.1;

    const pF = makeRoundedBox(w, h, wall, 0.01, 2, mats.peekInsert);
    pF.position.z = d / 2 - wall / 2;
    const pB = pF.clone();
    pB.position.z = -d / 2 + wall / 2;
    const pL = makeRoundedBox(wall, h, d - wall * 1.4, 0.01, 2, mats.peekInsert);
    pL.position.x = -w / 2 + wall / 2;
    const pR = pL.clone();
    pR.position.x = w / 2 - wall / 2;

    // Inner step-ledge supporting the BGA substrate rim while leaving the entire solder ball field open!
    const ledgeL = makeBox(0.055, 0.035, d - wall * 2.1, mats.peekHighlight);
    ledgeL.position.set(-w / 2 + wall + 0.025, -0.02, 0);
    const ledgeR = ledgeL.clone();
    ledgeR.position.x = w / 2 - wall - 0.025;

    // Socket Guide Pin alignment holes on the PEEK insert corners
    for (const [hx, hz] of [
      [-w / 2 + 0.06, -d / 2 + 0.06],
      [w / 2 - 0.06, d / 2 - 0.06],
    ]) {
      const guideHole = makeCyl(0.026, 0.026, h + 0.01, 14, mats.darkMatte);
      guideHole.position.set(hx, 0, hz);
      ins.add(guideHole);
    }

    ins.add(pF, pB, pL, pR, ledgeL, ledgeR);

    // Visible ±X and ±Z Floating Compliance Helical Springs!
    const spLeft = buildHelicalSpring({ radius: 0.022, height: 0.09, turns: 4, wireRadius: 0.006, material: mats.chrome, axis: 'x' });
    spLeft.position.set(-w / 2 - 0.045, 0, 0);
    const spRight = spLeft.clone();
    spRight.position.set(w / 2 + 0.045, 0, 0);
    const spFront = buildHelicalSpring({ radius: 0.022, height: 0.085, turns: 4, wireRadius: 0.006, material: mats.chrome, axis: 'z' });
    spFront.position.set(0, 0, d / 2 + 0.042);
    const spBack = spFront.clone();
    spBack.position.set(0, 0, -d / 2 - 0.042);

    ins.add(spLeft, spRight, spFront, spBack);
    ins.userData = { baseX: px, baseZ: pz };
    insertsLayer.add(ins);
    floatingInserts.push(ins);
  }
  root.add(wrapExplodable(insertsLayer, 0, 0.34, 0));

  // === LAYER 2 (UPPER-MID): Detailed BGA Memory Packages (with 5×4 3D Gold Solder Ball Arrays!) ===
  const chipsLayer = new THREE.Group();
  const bgaChips = [];

  for (const [px, pz] of pocketCoords) {
    const chip = buildDetailedBGAChip({
      width: 0.52,
      depth: 0.39,
      height: 0.082,
      mats,
      showBalls: true,
      ballCols: 5,
      ballRows: 4,
      chipTopMat,
    });
    chip.position.set(px, trayCenterY + 0.02, pz);
    chipsLayer.add(chip);
    bgaChips.push(chip);
  }
  root.add(wrapExplodable(chipsLayer, 0, 0.78, 0));

  // === LAYER 1 (TOP): Dual Spring-Loaded Retention Latches (Animated Open/Close!) ===
  const latchesLayer = new THREE.Group();
  const latchPairs = [];

  for (const [px, pz] of pocketCoords) {
    const pair = { left: null, right: null };

    // Left Retention Latch + Hinge Pin + Torsion Spring
    const lPivot = new THREE.Group();
    lPivot.position.set(px - 0.34, trayCenterY + 0.11, pz);
    const lPin = makeCyl(0.018, 0.018, 0.24, 12, mats.gold);
    lPin.rotation.x = Math.PI / 2;
    const lArm = makeRoundedBox(0.17, 0.034, 0.18, 0.006, 2, mats.pneumaticBlue);
    lArm.position.set(0.068, 0.022, 0);
    const lTail = makeBox(0.06, 0.05, 0.14, mats.chrome);
    lTail.position.set(-0.025, -0.025, 0);
    lPivot.add(lPin, lArm, lTail);
    latchesLayer.add(lPivot);
    pair.left = lPivot;

    // Right Retention Latch + Hinge Pin
    const rPivot = new THREE.Group();
    rPivot.position.set(px + 0.34, trayCenterY + 0.11, pz);
    const rPin = lPin.clone();
    const rArm = makeRoundedBox(0.17, 0.034, 0.18, 0.006, 2, mats.pneumaticBlue);
    rArm.position.set(-0.068, 0.022, 0);
    const rTail = makeBox(0.06, 0.05, 0.14, mats.chrome);
    rTail.position.set(0.025, -0.025, 0);
    rPivot.add(rPin, rArm, rTail);
    latchesLayer.add(rPivot);
    pair.right = rPivot;

    latchPairs.push(pair);
  }
  root.add(wrapExplodable(latchesLayer, 0, 1.16, 0));

  // === 4-TIER OPTICAL WARPAGE SCANNER, RFID & HOLOGRAPHIC ALIGNMENT SUB-GROUPS ===
  // [REMOVED: tray_optical_laser] Mechanical Feeler Switch Arm + Red Jam-Risk Dot
  const feelerRemoved = new THREE.Group();
  const fPost = makeRoundedBox(0.2, 0.42, 0.2, 0.014, 2, mats.removedGrey);
  fPost.position.set(-1.95, trayCenterY + 0.14, 0);
  const fArm = makeBox(0.38, 0.035, 0.05, mats.chrome);
  fArm.position.set(-1.72, trayCenterY + 0.22, 0);
  const fLed = makeCyl(0.045, 0.045, 0.05, 14, mats.removedWarn);
  fLed.position.set(-1.95, trayCenterY + 0.38, 0);
  feelerRemoved.add(fPost, fArm, fLed);
  feelerRemoved.visible = false;
  root.add(feelerRemoved);

  // [AVAILABLE / FUTURE: tray_optical_laser] LJ-X8000 3D Laser Line Profiler / WLI 4D Warpage Interferometry Arch!
  const trayScannerArch = buildOpticalScannerBridge({ span: 3.76, height: 0.92, scanDepth: 2.05, mats });
  trayScannerArch.group.position.set(0, trayCenterY + 0.08, 0);
  root.add(trayScannerArch.group);

  // [AVAILABLE: traceability_rfid_2d] Glowing Emerald FRAM RFID Wave Rings radiating from front RFID Tag!
  const rfidAvailRings = new THREE.Group();
  const rfidWaveMeshes = [];
  for (let i = 0; i < 3; i++) {
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.18 + i * 0.14, 0.012, 8, 28, Math.PI), mats.availGlow);
    wave.position.set(0, trayCenterY + 0.08, frameD / 2 + 0.08);
    rfidAvailRings.add(wave);
    rfidWaveMeshes.push(wave);
  }
  rfidAvailRings.visible = false;
  root.add(rfidAvailRings);

  // [FUTURE: traceability_rfid_2d] Violet-Cyan Digital-Twin Scan Halo & Holographic Telemetry Beam!
  const rfidFutureHalo = new THREE.Group();
  const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.35, 28), mats.futureCyan);
  haloRing.rotation.x = -Math.PI / 2;
  haloRing.position.set(0, trayCenterY + 0.18, frameD / 2 - 0.11);
  const haloBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.32, 0.56, 20, 1, true), mats.futureHoloViolet);
  haloBeam.position.set(0, trayCenterY + 0.46, frameD / 2 - 0.11);
  rfidFutureHalo.add(haloRing, haloBeam);
  rfidFutureHalo.visible = false;
  root.add(rfidFutureHalo);

  // [FUTURE: preciser_align / vision_autoteach] 6-DOF Holographic Violet-Cyan Alignment & AI Defect Inspection Grid!
  const holoAlignGrid = new THREE.Group();
  const hGrid = new THREE.GridHelper(3.4, 12, 0x22d3ee, 0xa78bfa);
  hGrid.position.set(0, trayCenterY + 0.34, 0);
  const hFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.2, 0.24, 1.9)),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
  );
  hFrame.position.set(0, trayCenterY + 0.34, 0);
  holoAlignGrid.add(hGrid, hFrame);
  holoAlignGrid.visible = false;
  root.add(holoAlignGrid);

  const callouts = [
    { label: '듀얼 스프링 리텐션 래치 (자동 개폐)', pos: new THREE.Vector3(-0.72, trayCenterY + 0.26, 0.44) },
    { label: 'BGA 패키지 & 3D 골드 솔더볼 배열', pos: new THREE.Vector3(0.0, trayCenterY + 0.2, -0.44) },
    { label: '플로팅 PEEK 인서트 & ±X/Y 스프링', pos: new THREE.Vector3(1.02, trayCenterY + 0.14, 0.44) },
    { label: '아노다이징 알루미늄 캐리어 프레임', pos: new THREE.Vector3(-1.68, trayCenterY + 0.1, 0.95) },
    { label: '정밀 데이텀 부싱 · RFID 바코드', pos: new THREE.Vector3(0.25, trayCenterY + 0.12, 1.15) },
    { label: '하부 래치 오프너 액추에이터 바', pos: new THREE.Vector3(1.15, openerRestY + 0.12, 0.85) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [3.45, 2.95, 4.05],
      target: [0.0, 1.38, 0.0],
    },
    update(dt, { playing, speed, explodeFactor, tiers = {} }) {
      const optTier = tiers.tray_optical_laser || 'baseline';
      const rfidTier = tiers.traceability_rfid_2d || 'baseline';
      const preciserTier = tiers.preciser_align || 'baseline';
      const visionTier = tiers.vision_autoteach || 'baseline';

      feelerRemoved.visible = optTier === 'removed';
      trayScannerArch.update(optTier, localPhase * 1.5);
      rfidAvailRings.visible = rfidTier === 'available';
      rfidFutureHalo.visible = rfidTier === 'future';
      holoAlignGrid.visible = preciserTier === 'future' || visionTier === 'future';

      if (rfidAvailRings.visible) {
        for (let i = 0; i < rfidWaveMeshes.length; i++) {
          const s = 0.85 + 0.25 * Math.sin(localPhase * Math.PI * 10 - i * 1.0);
          rfidWaveMeshes[i].scale.setScalar(s);
        }
      }
      if (rfidFutureHalo.visible) {
        haloRing.rotation.z = localPhase * Math.PI * 6;
      }

      if (playing) {
        localPhase = (localPhase + dt * 0.18 * Math.min(speed, 4)) % 1;
      }

      // Demonstrate 2 signature Test Tray behaviors continuously:
      // 1) 0.00 - 0.55: Latch Opener bar rises -> Dual Retention Latches swing open cleanly -> closes and locks BGA chips!
      // 2) 0.55 - 1.00: Floating PEEK inserts perform subtle ±X/Y compliance self-alignment demonstration!
      const openAmt = smoothstep(0.06, 0.22, localPhase) * (1 - smoothstep(0.38, 0.52, localPhase));
      const floatDemo = smoothstep(0.56, 0.64, localPhase) * (1 - smoothstep(0.92, 0.98, localPhase));

      // Latch Opener rises to actuate latch tails
      openerDynamic.position.y = openerRestY + openAmt * 0.22;

      // Dual latches swing outward when opened
      for (const lp of latchPairs) {
        lp.left.rotation.z = openAmt * 0.78;
        lp.right.rotation.z = -openAmt * 0.78;
      }

      // Subtle floating insert ±X/Y micro-compliance motion (visible self-alignment!)
      const fx = Math.sin(localPhase * Math.PI * 12) * 0.035 * floatDemo;
      const fz = Math.cos(localPhase * Math.PI * 12) * 0.028 * floatDemo;
      for (let i = 0; i < floatingInserts.length; i++) {
        const ins = floatingInserts[i];
        ins.position.x = ins.userData.baseX + fx;
        ins.position.z = ins.userData.baseZ + fz;
        bgaChips[i].position.x = ins.userData.baseX + fx;
        bgaChips[i].position.z = ins.userData.baseZ + fz;
      }

      applyExplodeFactor(root, explodeFactor);

      let stepIndex = 0;
      let statusLabel = '';
      if (openAmt > 0.12) {
        stepIndex = 2;
        statusLabel = '래치 오프너 상승 · 듀얼 스프링 래치 개방 (로딩/언로딩 상태)';
      } else if (floatDemo > 0.12) {
        stepIndex = 1;
        statusLabel = '플로팅 PEEK 인서트 ±X/Y 미세 자가정렬 (열팽창·소켓 보정)';
      } else if (explodeFactor > 0.2) {
        stepIndex = 0;
        statusLabel = '5단 CAD 분해 뷰 · 프레임 / 인서트 / BGA 솔더볼 / 래치 구조 확인';
      } else {
        stepIndex = 3;
        statusLabel = isM62
          ? '래치 잠금 완료 · 512P 고속 순환 반송 상태'
          : '래치 잠금 완료 · 90° 수직 직립 시에도 BGA 이탈 방지';
      }

      return {
        stepIndex,
        statusLabel,
        telemetry: `래치: ${openAmt > 0.12 ? 'OPEN (개방)' : 'LOCKED (잠금)'} · 플로팅 유동: ±0.30 mm · 512P (16×32)`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
