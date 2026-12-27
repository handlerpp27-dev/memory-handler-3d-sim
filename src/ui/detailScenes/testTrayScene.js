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
 * Zone 6: 테스트 트레이 (TFE Patented 6-Layer 512P Insert Carrier — Hero CAD Anatomy Inspection)
 * Verified against TFE (㈜티에프이) patents KR101794775B1, KR1020230037288A, WO2025211526A1:
 *  - Layer 6 (Bottom): Horizontally Offset Latch Opener Actuator Bar (pushes angled lower cam tails for real lever torque!)
 *  - Layer 5: Hard-Anodized Al Alloy Outer Frame with thermal convection airflow slots, datum bushings, RFID/2D tag,
 *             and stepped shoulder screws / vertical guide pins (replacing unrealistic exposed 4-side trampoline springs!)
 *  - Layer 4: Ultra-Thin TFE Support Film (지지 필름) with BGA through-holes (131), relief holes (133), & under-insert elastomer pads
 *  - Layer 3: Ring-Shaped Intermediate Metal Frame (매개 프레임) with alignment holes (155) & ESD discharge bridge
 *  - Layer 2: TFE Floating PEEK/PAI Pocket Inserts (2-step coupling holes 151, ESD blocking ribs 119, ±0.10~0.20 mm float)
 *             with dual sculpted hook retention latches + miniature torsion springs mounted INSIDE recessed side channels
 *             so latches float together with each insert & BGA chip (zero clipping!)
 *  - Layer 1 (Top): Detailed FBGA Memory Packages with 5×4 silver-metallic SAC305 (Sn-Ag-Cu) solder ball arrays!
 */
function createTfeArrayMapTexture(machineId) {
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
  ctx.font = 'bold 16px "Malgun Gothic", sans-serif';
  ctx.fillText('TFE 512P TEST TRAY MATRIX  (32 × 16 = 512)', 18, 28);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px "Malgun Gothic", sans-serif';
  ctx.fillText(
    machineId === 'm6242p'
      ? '4×2 Al 모듈 블록 × (8×8 = 64P) · M6242P (확장 768P: 32×24)'
      : '4×2 Al 모듈 블록 × (8×8 = 64P) · STH-5800 90° 수직 호환',
    18,
    47
  );

  // Draw 4×2 macro Al bays containing 32×16 = 512 pockets
  const ox = 22;
  const oy = 62;
  const bw = 110;
  const bh = 90;
  const gap = 8;
  for (let br = 0; br < 2; br++) {
    for (let bc = 0; bc < 4; bc++) {
      const bx = ox + bc * (bw + gap);
      const by = oy + br * (bh + gap);
      ctx.fillStyle = '#142238';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);

      const cellW = (bw - 12) / 8;
      const cellH = (bh - 12) / 8;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isCutaway = bc === 0 && br === 0 && c < 4 && r < 2;
          ctx.fillStyle = isCutaway ? '#22d3ee' : '#334155';
          ctx.fillRect(bx + 6 + c * cellW + 1, by + 6 + r * cellH + 1, cellW - 2.2, cellH - 2.2);
        }
      }
      if (bc === 0 && br === 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx + 5, by + 5, cellW * 4 + 2, cellH * 2 + 2);
      }
    }
  }

  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(22, 260, 12, 12);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px "Malgun Gothic", sans-serif';
  ctx.fillText('확대 단면: 4×2 (8포켓) TFE 모듈러 인서트 단위 (1/64 블록)', 40, 271);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTestTrayScene({ machineId = 'm6242p' } = {}) {
  const isM62 = machineId === 'm6242p';
  const mats = createDetailMaterials(machineId);
  const chipTex = createChipTopTexture(isM62 ? 'DDR5-6400' : 'LPDDR5X', 'FBGA-315');
  const chipTopMat = new THREE.MeshStandardMaterial({ map: chipTex, roughness: 0.32, metalness: 0.16 });
  const tagTex = createCarrierTagTexture(machineId);
  const tagMat = new THREE.MeshStandardMaterial({ map: tagTex, roughness: 0.38, metalness: 0.1 });
  const arrayMapTex = createTfeArrayMapTexture(machineId);
  const arrayMapMat = new THREE.MeshStandardMaterial({ map: arrayMapTex, roughness: 0.35, metalness: 0.08 });

  const root = new THREE.Group();
  root.add(buildDioramaPedestal(3.68, 0));

  // Front-right pedestal blueprint plaque showing full 32×16 (512P = 4×2 blocks × 8×8) TFE Test Tray array!
  const mapPlaqueGroup = new THREE.Group();
  const mapBacking = makeRoundedBox(1.56, 0.06, 0.90, 0.012, 2, mats.chassisDark);
  const mapFace = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.84), arrayMapMat);
  mapFace.position.y = 0.032;
  mapFace.rotation.x = -Math.PI / 2;
  mapPlaqueGroup.add(mapBacking, mapFace);
  mapPlaqueGroup.position.set(1.22, 0.22, 1.54);
  mapPlaqueGroup.rotation.x = 0.24;
  mapPlaqueGroup.rotation.y = -0.18;
  root.add(mapPlaqueGroup);

  const trayCenterY = 1.16;

  // Authentic 4×2 (8-pocket) macro cutaway unit of a TFE 512P (32×16 = 4×2 blocks × 8×8) Modular Insert Carrier Tray
  const cols = 4;
  const rows = 2;
  const pitchX = 1.04;
  const pitchZ = 0.88;
  const pocketCoords = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pocketCoords.push([(c - 1.5) * pitchX, (r - 0.5) * pitchZ]);
    }
  }

  // Horizontal latch geometry offsets:
  // Pivot axle at ±0.315 inside insert recessed channel; cam tail extends outward to ±0.375;
  // Latch Opener push-pins are offset to ±0.375 directly beneath the angled lower cam tails (0.06 moment arm!).
  const latchPivotX = 0.315;
  const camPinOffsetX = 0.375;

  // === LAYER 6 (BOTTOM, Explodes -Y): Horizontally Offset Latch Opener Actuator Bar ===
  const openerLayer = new THREE.Group();
  const openerDynamic = new THREE.Group();
  const openerRestY = 0.56;
  openerDynamic.position.y = openerRestY;

  const openerFrame = makeRoundedBox(4.30, 0.08, 1.86, 0.014, 2, mats.chassisDark);
  openerDynamic.add(openerFrame);
  const openerBarAccent = makeBox(4.12, 0.03, 0.14, mats.brass);
  openerBarAccent.position.y = 0.05;
  openerDynamic.add(openerBarAccent);

  // Offset push-pins striking angled lower cam tails of each latch pair for realistic rotational torque!
  for (const [px, pz] of pocketCoords) {
    for (const side of [-camPinOffsetX, camPinOffsetX]) {
      const pin = makeCyl(0.02, 0.024, 0.45, 14, mats.chrome);
      pin.position.set(px + side, 0.245, pz);
      const pinTip = makeCyl(0.013, 0.02, 0.045, 14, mats.gold);
      pinTip.position.set(px + side, 0.49, pz);
      openerDynamic.add(pin, pinTip);
    }
  }
  openerLayer.add(openerDynamic);
  root.add(wrapExplodable(openerLayer, 0, -0.48, 0));

  // === LAYER 5 (LOWER-MID, Explodes -0.16): Hard-Anodized Al Outer Frame + Airflow Slots + Stepped Shoulder Screws ===
  const frameLayer = new THREE.Group();
  const frameW = 4.68;
  const frameD = 2.3;
  const frameH = 0.14;
  const railT = 0.22;

  const fFront = makeRoundedBox(frameW, frameH, railT, 0.016, 2, mats.brightAlum);
  fFront.position.set(0, trayCenterY, frameD / 2 - railT / 2);
  const fBack = fFront.clone();
  fBack.position.z = -frameD / 2 + railT / 2;
  const fLeft = makeRoundedBox(railT, frameH, frameD - railT * 1.6, 0.016, 2, mats.brightAlum);
  fLeft.position.set(-frameW / 2 + railT / 2, trayCenterY, 0);
  const fRight = fLeft.clone();
  fRight.position.x = frameW / 2 - railT / 2;
  frameLayer.add(fFront, fBack, fLeft, fRight);

  // Internal machined grid ribs dividing the 4×2 modular insert bays + milled thermal convection airflow slots!
  for (const gx of [-pitchX, 0, pitchX]) {
    const rib = makeRoundedBox(0.11, frameH * 0.84, frameD - railT * 1.8, 0.01, 2, mats.brushedAlum);
    rib.position.set(gx, trayCenterY, 0);
    frameLayer.add(rib);
    // Thermal convection airflow ventilation slots milled along internal X ribs
    for (const sz of [-0.54, 0, 0.54]) {
      const slot = makeBox(0.048, frameH * 0.88, 0.24, mats.darkMatte);
      slot.position.set(gx, trayCenterY, sz);
      frameLayer.add(slot);
    }
  }
  const midZRib = makeRoundedBox(frameW - railT * 1.8, frameH * 0.84, 0.11, 0.01, 2, mats.brushedAlum);
  midZRib.position.set(0, trayCenterY, 0);
  frameLayer.add(midZRib);
  // Thermal convection airflow slots along center Z rib & outer perimeter flanges
  for (const sx of [-1.56, -0.52, 0.52, 1.56]) {
    const zSlot = makeBox(0.32, frameH * 0.88, 0.046, mats.darkMatte);
    zSlot.position.set(sx, trayCenterY, 0);
    const backSlot = makeBox(0.38, frameH * 0.9, 0.06, mats.darkMatte);
    backSlot.position.set(sx, trayCenterY, -frameD / 2 + railT * 0.52);
    frameLayer.add(zSlot, backSlot);
  }

  // Side Conveyor Grip Rails & Guide Grooves
  for (const sx of [-1, 1]) {
    const gripRail = makeRoundedBox(0.08, 0.055, frameD * 0.86, 0.008, 2, mats.stainless);
    gripRail.position.set(sx * (frameW / 2 + 0.03), trayCenterY - 0.025, 0);
    const guideTab = makeRoundedBox(0.06, 0.075, 0.36, 0.008, 2, mats.brandAccent);
    guideTab.position.set(sx * (frameW / 2 + 0.025), trayCenterY + 0.02, 0.42);
    frameLayer.add(gripRail, guideTab);
  }

  // 4 Precision Hardened-Steel Corner Datum Bushings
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

  // Stepped Shoulder Screws / Vertical Floating Guide Pins (anchored to Al frame, mating with TFE 2-step coupling holes 151!)
  for (const [px, pz] of pocketCoords) {
    for (const [cx, cz] of [
      [-0.39, -0.31],
      [0.39, 0.31],
    ]) {
      const boss = makeCyl(0.036, 0.042, 0.06, 14, mats.stainless);
      boss.position.set(px + cx, trayCenterY - 0.03, pz + cz);
      const pinShaft = makeCyl(0.016, 0.016, 0.15, 12, mats.chrome);
      pinShaft.position.set(px + cx, trayCenterY + 0.055, pz + cz);
      const shoulderHead = makeCyl(0.032, 0.032, 0.022, 14, mats.brass);
      shoulderHead.position.set(px + cx, trayCenterY + 0.128, pz + cz);
      frameLayer.add(boss, pinShaft, shoulderHead);
    }
  }

  // 45° Chamfered Orientation Notch (Front-Left Pin-1 indicator)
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

  root.add(wrapExplodable(frameLayer, 0, -0.16, 0));

  // === LAYER 4 (SUB-INSERT, Explodes +0.10): TFE Patented Support Film (지지 필름, 131/133) + Under-Insert Elastomer Pads ===
  const filmLayer = new THREE.Group();
  const filmUnits = [];
  const throughHoleGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.014, 10);

  for (const [px, pz] of pocketCoords) {
    const fUnit = new THREE.Group();
    fUnit.position.set(px, trayCenterY - 0.032, pz);

    // Ultra-thin amber Polyimide Support Film (지지 필름) supporting ultra-fine 0.25-0.27mm BGA packages
    const filmSheet = makeBox(0.7, 0.01, 0.56, mats.polyimideAmber);
    fUnit.add(filmSheet);

    // 5×4 BGA Ball Through-Holes (131) aligned cleanly beneath each SAC305 BGA ball!
    const holeInst = new THREE.InstancedMesh(throughHoleGeo, mats.darkMatte, 20);
    const hDummy = new THREE.Object3D();
    let hIdx = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 5; c++) {
        hDummy.position.set(-0.195 + (c / 4) * 0.39, 0.001, -0.144 + (r / 3) * 0.288);
        hDummy.updateMatrix();
        holeInst.setMatrixAt(hIdx++, hDummy.matrix);
      }
    }
    holeInst.instanceMatrix.needsUpdate = true;
    fUnit.add(holeInst);

    // 4 Corner Stress-Relief Holes (133) preventing thermal film buckling
    for (const [rx, rz] of [
      [-0.27, -0.21],
      [0.27, -0.21],
      [-0.27, 0.21],
      [0.27, 0.21],
    ]) {
      const rHole = makeCyl(0.02, 0.02, 0.014, 10, mats.darkMatte);
      rHole.position.set(rx, 0.001, rz);
      fUnit.add(rHole);
    }

    // Compact Under-Insert Elastomer / Leaf-Spring Floating Compliance Pads (KR102037924B1 / KR101794775B1)
    for (const [ex, ez] of [
      [-0.36, -0.28],
      [0.36, 0.28],
    ]) {
      const elPad = makeCyl(0.044, 0.048, 0.022, 14, mats.rubberBlack);
      elPad.position.set(ex, -0.014, ez);
      fUnit.add(elPad);
    }

    fUnit.userData = { baseX: px, baseZ: pz };
    filmLayer.add(fUnit);
    filmUnits.push(fUnit);
  }
  root.add(wrapExplodable(filmLayer, 0, 0.12, 0));

  // === LAYER 3 (MID-LOWER, Explodes +0.36): TFE Ring-Shaped Intermediate Metal Frame (매개 프레임, WO2025211526A1) ===
  const interFrameLayer = new THREE.Group();
  const interFrames = [];

  for (const [px, pz] of pocketCoords) {
    const mUnit = new THREE.Group();
    mUnit.position.set(px, trayCenterY - 0.008, pz);

    const iw = 0.78;
    const id = 0.62;
    const mh = 0.022;
    const rim = 0.075;
    const mF = makeRoundedBox(iw, mh, rim, 0.004, 2, mats.stainless);
    mF.position.z = id / 2 - rim / 2;
    const mB = mF.clone();
    mB.position.z = -id / 2 + rim / 2;
    const mL = makeRoundedBox(rim, mh, id - rim * 1.4, 0.004, 2, mats.stainless);
    mL.position.x = -iw / 2 + rim / 2;
    const mR = mL.clone();
    mR.position.x = iw / 2 - rim / 2;

    // Integrated ESD Discharge Ground Bridge Tab (WO2025211526A1) + Alignment Holes (155)
    const esdTab = makeBox(0.16, mh + 0.006, 0.045, mats.brass);
    esdTab.position.set(0, 0.002, id / 2 - 0.02);
    for (const [ax, az] of [
      [-iw / 2 + 0.045, id / 2 - 0.045],
      [iw / 2 - 0.045, -id / 2 + 0.045],
    ]) {
      const aHole = makeCyl(0.018, 0.018, mh + 0.008, 12, mats.darkMatte);
      aHole.position.set(ax, 0, az);
      mUnit.add(aHole);
    }

    mUnit.add(mF, mB, mL, mR, esdTab);
    mUnit.userData = { baseX: px, baseZ: pz };
    interFrameLayer.add(mUnit);
    interFrames.push(mUnit);
  }
  root.add(wrapExplodable(interFrameLayer, 0, 0.36, 0));

  // === LAYER 2 (CENTER, Explodes +0.66): TFE Floating PEEK/PAI Insert + 2-Step Holes (151) + ESD Ribs (119) + RECESSED LATCHES ===
  // Latches are mounted directly INSIDE recessed side channels of each floating insert so they float TOGETHER (zero clipping!).
  const insertsLayer = new THREE.Group();
  const floatingInserts = [];
  const latchPairs = [];

  for (const [px, pz] of pocketCoords) {
    const ins = new THREE.Group();
    ins.position.set(px, trayCenterY + 0.048, pz);

    const w = 0.82;
    const d = 0.64;
    const h = 0.125;
    const wallFB = 0.095;
    const wallLR = 0.095;

    // Front & Back PEEK/PAI pocket walls
    const pF = makeRoundedBox(w, h, wallFB, 0.01, 2, mats.peekInsert);
    pF.position.z = d / 2 - wallFB / 2;
    const pB = pF.clone();
    pB.position.z = -d / 2 + wallFB / 2;

    // Left & Right PEEK/PAI walls split into front/rear piers to form a real RECESSED SIDE CHANNEL for each latch!
    const pierD = 0.16;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pier = makeRoundedBox(wallLR, h, pierD, 0.008, 2, mats.peekInsert);
        pier.position.set(sx * (w / 2 - wallLR / 2), 0, sz * (d / 2 - wallFB - pierD / 2 + 0.015));
        ins.add(pier);
      }
      // Lower floor sill under the recessed latch channel
      const sill = makeBox(wallLR * 0.88, 0.028, 0.24, mats.peekHighlight);
      sill.position.set(sx * (w / 2 - wallLR / 2), -h / 2 + 0.016, 0);
      ins.add(sill);
    }

    // Molded ESD Blocking Ribs (119) along front & rear pocket walls (KR1020230037288A)
    for (const sz of [-1, 1]) {
      for (const rx of [-0.22, 0, 0.22]) {
        const rib = makeBox(0.12, 0.022, 0.024, mats.peekHighlight);
        rib.position.set(rx, h / 2 + 0.008, sz * (d / 2 - 0.045));
        ins.add(rib);
      }
    }

    // Inner step-ledge supporting the BGA substrate rim while leaving the entire SAC305 ball field open!
    const ledgeL = makeBox(0.05, 0.03, d - wallFB * 2.1, mats.peekHighlight);
    ledgeL.position.set(-w / 2 + wallLR + 0.022, -0.028, 0);
    const ledgeR = ledgeL.clone();
    ledgeR.position.x = w / 2 - wallLR - 0.022;
    ins.add(pF, pB, ledgeL, ledgeR);

    // TFE 2-Step Inner Diameter Coupling Holes (151: small inner bore 152 + larger upper counterbore 153)
    for (const [cx, cz] of [
      [-0.39, -0.31],
      [0.39, 0.31],
    ]) {
      const ear = makeRoundedBox(0.11, 0.09, 0.11, 0.012, 2, mats.peekHighlight);
      ear.position.set(cx, -0.01, cz);
      const outerStep153 = makeCyl(0.044, 0.044, 0.036, 16, mats.stainless);
      outerStep153.position.set(cx, 0.028, cz);
      const innerStep152 = makeCyl(0.026, 0.026, 0.095, 14, mats.darkMatte);
      innerStep152.position.set(cx, -0.008, cz);
      ins.add(ear, outerStep153, innerStep152);
    }

    // Socket Guide Pin alignment holes on opposite diagonal corners
    for (const [hx, hz] of [
      [-w / 2 + 0.055, d / 2 - 0.055],
      [w / 2 - 0.055, -d / 2 + 0.055],
    ]) {
      const guideHole = makeCyl(0.024, 0.024, h + 0.012, 14, mats.darkMatte);
      guideHole.position.set(hx, 0, hz);
      ins.add(guideHole);
    }

    // === Sculpted Dual Opposing Hook Retention Latches + Miniature Torsion Springs (Mounted inside insert!) ===
    const pair = { left: null, right: null };
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * latchPivotX, 0.035, 0);

      // Horizontal hinge axle pin spanning across the recessed channel
      const axle = makeCyl(0.014, 0.014, 0.26, 12, mats.gold);
      axle.rotation.x = Math.PI / 2;

      // Miniature torsion spring coil wrapped around the horizontal pivot axle!
      const torsionCoil = buildHelicalSpring({
        radius: 0.022,
        height: 0.09,
        turns: 4,
        wireRadius: 0.0045,
        material: mats.chrome,
        axis: 'z',
      });
      torsionCoil.position.set(0, 0, -0.045);

      // Sculpted upper lever arm + inward hook beak holding BGA edge securely (even at 90° vertical STH-5800!)
      const arm = makeRoundedBox(0.145, 0.028, 0.15, 0.005, 2, mats.pneumaticBlue);
      arm.position.set(-side * 0.048, 0.032, 0);
      const hookBeak = makeRoundedBox(0.042, 0.032, 0.145, 0.004, 2, mats.brightAlum);
      hookBeak.position.set(-side * 0.105, 0.018, 0);
      hookBeak.rotation.z = side * 0.22;

      // Angled lower cam tail extending OUTWARD (+0.06 moment arm) directly above the offset Latch Opener pin!
      const camTail = makeRoundedBox(0.095, 0.032, 0.13, 0.004, 2, mats.chrome);
      camTail.position.set(side * 0.056, -0.028, 0);
      camTail.rotation.z = -side * 0.34;

      pivot.add(axle, torsionCoil, arm, hookBeak, camTail);
      ins.add(pivot);
      if (side < 0) pair.left = pivot;
      else pair.right = pivot;
    }

    ins.userData = { baseX: px, baseZ: pz };
    insertsLayer.add(ins);
    floatingInserts.push(ins);
    latchPairs.push(pair);
  }
  root.add(wrapExplodable(insertsLayer, 0, 0.66, 0));

  // === LAYER 1 (TOP, Explodes +1.08): Detailed FBGA Memory Packages (5×4 Silver-Metallic SAC305 Solder Balls!) ===
  const chipsLayer = new THREE.Group();
  const bgaChips = [];

  for (const [px, pz] of pocketCoords) {
    const chip = buildDetailedBGAChip({
      width: 0.5,
      depth: 0.38,
      height: 0.08,
      mats,
      showBalls: true,
      ballCols: 5,
      ballRows: 4,
      chipTopMat,
    });
    chip.position.set(px, trayCenterY + 0.022, pz);
    chipsLayer.add(chip);
    bgaChips.push(chip);
  }
  root.add(wrapExplodable(chipsLayer, 0, 1.08, 0));

  // === 4-TIER OPTICAL WARPAGE SCANNER, RFID & HOLOGRAPHIC ALIGNMENT SUB-GROUPS ===
  // [REMOVED: tray_optical_laser] Mechanical Feeler Switch Arm + Red Jam-Risk Dot
  const feelerRemoved = new THREE.Group();
  const fPost = makeRoundedBox(0.2, 0.42, 0.2, 0.014, 2, mats.removedGrey);
  fPost.position.set(-2.50, trayCenterY + 0.14, 0);
  const fArm = makeBox(0.38, 0.035, 0.05, mats.chrome);
  fArm.position.set(-2.27, trayCenterY + 0.22, 0);
  const fLed = makeCyl(0.045, 0.045, 0.05, 14, mats.removedWarn);
  fLed.position.set(-2.50, trayCenterY + 0.38, 0);
  feelerRemoved.add(fPost, fArm, fLed);
  feelerRemoved.visible = false;
  root.add(feelerRemoved);

  // [AVAILABLE / FUTURE: tray_optical_laser] 64kHz Laser Line Profiler / Multi-Direction DFP + WLI Sampling Arch!
  const trayScannerArch = buildOpticalScannerBridge({ span: 4.88, height: 0.94, scanDepth: 2.08, mats });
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
  const hGrid = new THREE.GridHelper(4.36, 16, 0x22d3ee, 0xa78bfa);
  hGrid.position.set(0, trayCenterY + 0.36, 0);
  const hFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(4.30, 0.24, 1.92)),
    new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.85 })
  );
  hFrame.position.set(0, trayCenterY + 0.36, 0);
  holoAlignGrid.add(hGrid, hFrame);
  holoAlignGrid.visible = false;
  root.add(holoAlignGrid);

  const callouts = [
    { label: 'TFE 리세스 훅 래치 · 토션스프링', pos: new THREE.Vector3(-1.82, trayCenterY + 0.56, 0.28) },
    { label: 'FBGA 패키지 & SAC305 실버 솔더볼', pos: new THREE.Vector3(0.55, trayCenterY + 0.72, -0.58) },
    { label: 'TFE 플로팅 PEEK 인서트 · 2단 결합홀(151)', pos: new THREE.Vector3(1.62, trayCenterY + 0.24, 0.44) },
    { label: '지지 필름(131) · 매개 프레임 · ESD 리브', pos: new THREE.Vector3(-2.05, trayCenterY + 0.14, -0.68) },
    { label: '아노다이징 Al 프레임 · 대류 슬롯 · RFID', pos: new THREE.Vector3(-1.15, trayCenterY - 0.04, 1.18) },
    { label: 'TFE 512P 전체 배열 (32×16 · 4×2블록)', pos: new THREE.Vector3(1.22, 0.36, 1.54) },
  ];

  let localPhase = 0;

  return {
    root,
    callouts,
    defaultCamera: {
      position: [4.25, 3.45, 5.15],
      target: [0.05, 1.15, 0.25],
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

      // 1) 0.00 - 0.55: Offset Latch Opener pins rise -> push angled cam tails -> dual hook latches open cleanly!
      // 2) 0.55 - 1.00: TFE Floating Insert + Recessed Latches + Support Film + Intermediate Frame + BGA float TOGETHER (±0.10~0.20mm)!
      const openAmt = smoothstep(0.06, 0.22, localPhase) * (1 - smoothstep(0.38, 0.52, localPhase));
      const floatDemo = smoothstep(0.56, 0.64, localPhase) * (1 - smoothstep(0.92, 0.98, localPhase));

      openerDynamic.position.y = openerRestY + openAmt * 0.2;

      for (const lp of latchPairs) {
        lp.left.rotation.z = openAmt * 0.72;
        lp.right.rotation.z = -openAmt * 0.72;
      }

      // Co-floating motion: Insert (with recessed latches!), Support Film, Intermediate Frame, and BGA chip float together (ZERO clipping!)
      const fx = Math.sin(localPhase * Math.PI * 12) * 0.022 * floatDemo;
      const fz = Math.cos(localPhase * Math.PI * 12) * 0.018 * floatDemo;
      for (let i = 0; i < floatingInserts.length; i++) {
        const ins = floatingInserts[i];
        const bx = ins.userData.baseX + fx;
        const bz = ins.userData.baseZ + fz;
        ins.position.x = bx;
        ins.position.z = bz;
        filmUnits[i].position.x = bx;
        filmUnits[i].position.z = bz;
        interFrames[i].position.x = bx;
        interFrames[i].position.z = bz;
        bgaChips[i].position.x = bx;
        bgaChips[i].position.z = bz;
      }

      applyExplodeFactor(root, explodeFactor);

      let stepIndex = 0;
      let statusLabel = '';
      if (openAmt > 0.12) {
        stepIndex = 2;
        statusLabel = '오프셋 오프너 핀 상승 · 캠 테일 구동으로 리세스 훅 래치 개방';
      } else if (floatDemo > 0.12) {
        stepIndex = 1;
        statusLabel = 'TFE 2단 결합홀(151) ±0.10~0.20mm 미세 플로팅 (래치·칩 일체 정렬)';
      } else if (explodeFactor > 0.2) {
        stepIndex = 0;
        statusLabel = '6단 CAD 분해 뷰 · TFE Insert Carrier (지지 필름 · 매개 프레임 · ESD 10⁵–10⁹ Ω/sq)';
      } else {
        stepIndex = 3;
        statusLabel = isM62
          ? 'TFE Insert Carrier 래치 잠금 · SAC305 BGA 512P 고속 순환'
          : 'TFE Insert Carrier 래치 잠금 · 90° 수직 직립 시에도 BGA 이탈 방지';
      }

      return {
        stepIndex,
        statusLabel,
        telemetry: `래치: ${openAmt > 0.12 ? 'OPEN (개방)' : 'LOCKED (잠금)'} · 플로팅: ±0.10~0.20mm · TFE 512P (32×16 · 4×2블록×8×8)`,
      };
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}
