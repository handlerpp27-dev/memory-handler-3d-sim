# Semiconductor Test Handler Robots, Vision Auto-Teaching & Unloader Mechanical Blueprint

**Target Models**: Advantest **M6242 / M6243** (`m6242p`) & SEMES **STH-5800** (`sth5800`)  
**Consumers**: `@model-m6242p` (`src/models/m6242p/frontHandling.js`), `@model-sth5800` (`src/models/sth5800/loadingHandling.js`, `carrierVision.js`), `@detail-3d` (`src/ui/detailScenes/loadingScene.js`, `unloadingScene.js`)  
**Purpose**: 3D-modeling-ready industrial mechanical & optical reference bridging **verified public OSINT / patent architectures** with exact Three.js coordinates, primitive assemblies, `shared/materials.js` palettes, and kinematic choreography.

---

## 0. Evidence Provenance & Root-Cause Audit of Current 3D Gaps

### 0.1 Verified Public Sources vs. 3D Visual Engineering Parameters
To preserve strict engineering honesty, every specification below distinguishes:
- **[VERIFIED — Tier A/B OSINT]**: Official Advantest/SEMES specs, SEC Form 20-F, GAT Asset real equipment manifest (`GATT10006`, S/N `810108421`), aftermarket modification catalogs (`Hiroi Asia`), and OEM partner disclosures (`SANNER`, `Teradyne`).
- **[VERIFIED — Tier C Patents]**: Advantest & SEMES/Secron registered handler patents defining real mechanical topologies (`US20080074118A1`, `US20080106293A1` / `US7642795B2`, `WO2007007406A1`, `KR101327454B1`, `KR101452095B1`, `KR20160001004A`, `KR101525462B1`, `KR102041182B1`, `KR101076741B1`, `KR101132141B1`, `KR101842114B1`).
- **[3D VISUAL SPEC]**: Exact Three.js world-space coordinates (meters), draw-call-budgeted plunger counts, and optical effects chosen to faithfully represent unpublished internal CAD dimensions inside our existing machine envelopes.

### 0.2 Root-Cause Diagnosis of Current 3D Visual Deficiencies
Inspecting `frontHandling.js`, `loadingHandling.js`, `carrierVision.js`, `loadingScene.js`, and `unloadingScene.js` revealed **four exact visual/mechanical gaps** explaining user feedback (*"STH-5800 looks like it has no Vision"*, *"robots look too bare compared to real memory handlers"*):

| Deficiency in Current 3D Scene | Current Implementation | Real Memory Test Handler Hardware |
|---|---|---|
| **1. STH-5800 Vision Appears Missing** | `carrierVision.js` places only a tiny overhead bridge (`0.54 m × 0.055 m`) tucked high at `Y = 1.71`, whose laser scan sheet & reticle stay **OFF for 88% of the cycle** (visible only when `stage === 2`). Zero deck-mounted bottom-up vision; zero head-mounted auto-teach camera. | **Dual-Axis Optical System**: (a) **Deck-Mounted Bottom-Up Alignment Vision Station** sitting visibly between front Stockers and Test Tray deck with recessed glass window, upward Telecentric Lens & Coaxial LED dome; (b) **Head-Mounted Downward Vision Auto-Teaching Camera + Laser Pod** bolted directly onto the picker heads; (c) Visible overhead verification bridge with always-on standby coaxial LEDs. |
| **2. Toy-Like Picker Heads (Low Density, Missing Pneumatics)** | Both `frontHandling.js` and `loadingHandling.js` model a plain dark `0.15 m` cube with only **2×4 = 8 stick nozzles** and 1 single tube. `unloadingScene.js` shows only **1 single nozzle**! | Real high-parallelism DRAM handlers (`42,200 UPH` M6242 / `64-Picker` STH lineage) use wide, flat **Multi-Head Gang Pickers (16 / 32 / 64 Z-plungers)** topped with **stacked SMC/CKD micro-solenoid valve & vacuum ejector manifolds**, fanned **Ø4 mm blue/black polyurethane tubing bundles**, and **variable-pitch cam/scissor/cylinder rails**. |
| **3. Static Box Drag-Chains & Bare Gantry Beams** | Cable drag-chains are single flat black boxes (`makeBox`) with no ribbed links, no U-loop bend, no exposed linear motor stator tracks, no linear scales, and no overhead ESD ionizer bar. | Twin box-section gantry beams with exposed THK/NSK chrome LM guides, magnetic linear-motor stator tracks (STH-5800) or ball-screw/servo brake housings (M6242), optical linear scale tape, **ribbed articulated U-loop cableveyors**, and full-width **overhead Ionizer Bar (`SH4-913885`)**. |
| **4. Missing Buffer Shuttle & Selective-Vacuum Sorting Detail** | M6242 lacks its verified `Buffer Unit` and `Replace Unit (N Pitch)` (`SH4-913993`); STH-5800 shows only a single 8-nozzle output head without `제1/제2 언로딩암` / Unloader Buffer staging or per-channel selective BIN drop. | M6242 pairs **`Buffer Unit` + `Replace Unit (N Pitch)` + Dual Complex Arm (`UL-1`/`UL-2`)** across front stockers (`9 Stockers` verified in `GATT10006`); STH-5800 combines **Unloader Buffer Shuttle / Dual-Arm staging (`KR101327454B1`)** with **per-row selective-vacuum 32/64-picker 3BIN+ release**. |

---

## 1. Advantest M6242 / M6243 — Real Loader & Unloader Robot (`Device Carrying Unit`)

### 1.1 Verified OSINT & Patent Foundation
1. **Real Equipment Manifest (`GAT Asset GATT10006`, S/N `810108421`) [Tier B]**:
   - `Device Carrying Unit`: **Loader Pick & Place**, **Unloader Pick & Place**, **Buffer Unit**, **Replace Unit (N Pitch) `SH4-913993`**.
   - `Tray Stocker`: **9 Stockers** (`Standard Loader Stocker SH4-913705`).
   - `ESD Protection`: **Ionizer Kit `SH4-913885`** + `Ionizer Software SH8-110192`.
   - Official Change Kits [Tier A]: `C-Tray Adjust`, `Set Plate`, `Latch Opener`, `Match Plate`, `Stocker`.
2. **Official Press & Performance Architecture [Tier A]**:
   - EE Times (2008-05-29) & Advantest official literature explicitly attribute M6242's **42,200 UPH** (>2× M6241) to **"optimized complex arm mechanisms"** for high-speed post-test Good/Fail sorting alongside shortened test-to-test index cycles.
   - `Hiroi Asia` aftermarket engineering confirms M6242 uses high-speed X/Y servo-driven loader/unloader axes, metal-bodied picker spindles (upgradable for low-damage BGA handling), and deck vibrators/P-turn guides.
3. **Advantest Handler Patent Architecture [Tier C]**:
   - **`US20080106293A1` / `US7642795B2`**: Loader section (`300`) and Unloader section (`400`) each employ rigid overhead **X-Y Conveyors (`304`, `404`)** spanning between front Customer Tray Stockers (`STK-B`, `STK-E`, `STK-1`..`STK-8`) and the Test Tray (`TST`) loading/unloading beds, coupled with intermediate buffer staging.
   - **`US20080074118A1`** (*Pick-And-Place Mechanism Of Electronic Device*): Movable head carries a **suction head (`501`)** mounted on a **support member (`502`)** driven vertically by a **translatory-type actuator (`503`)** with precision linear guiding and individual vacuum nozzle tips.
   - **`WO2007007406A1` / `CN100520426C`**: Multi-category sorting stockers with frame-type tray holders (`203`) and bottom vertical elevators (`204`), plus dummy/empty tray routing.

### 1.2 Exact Physical Appearance & 3D Assembly Blueprint (`@model-m6242p`)
**Target File**: `src/models/m6242p/frontHandling.js`  
**Envelope Bounds** (must remain collision-free inside `enclosure.js` `W=3.80m, H=2.15m, D=1.96m`):
- **Loader Gantry (`load-complex-arm`)**: `X: -1.80..-0.38`, `Y: 1.12..1.89`, `Z: +0.12..+0.84`
- **Align/Vision Bridge (`align-vision-unit`)**: `X: -0.28..+0.28`, `Y: 1.12..1.60`, `Z: +0.14..+0.54`
- **Dual Unloader Gantries (`unload-complex-arm`)**:
  - `UL-1` (Pass Priority): `X: -0.34..+0.78`, `Y: 1.12..1.88`, `Z: +0.12..+0.84` (rail `Y = 1.81`)
  - `UL-2` (Multi-BIN RT/NG): `X: +0.82..+1.80`, `Y: 1.12..1.92`, `Z: +0.12..+0.84` (stepped rail `Y = 1.85`)

#### A. Heavy Overhead Portal X-Y Beams (`X-Y Conveyors`) & Industrial Drive Hardware
Upgrade each gantry beam (`load-complex-arm`, `UL-1`, `UL-2`) from a plain rounded bar into an authentic Advantest industrial portal:
1. **Box-Section Structural Beam + Dual THK/NSK LM Guides**:
   - Main aluminum extrusion (`brushedAluminum` / `advantestPanelSilver`, `H=0.078m × D=0.068m`) with recessed dark-charcoal center T-slot channel (`structuralCharcoal`).
   - **Twin parallel chrome LM rails** (`polishedChrome`, `0.012m × 0.014m` on top & bottom beam face) + **Gold/Brass Optical Linear Scale Tape** (`gold`, `0.008m` strip running full X-span along front beam face) + black optical readhead mounted on the moving Y-carriage.
   - Exposed **Precision Ball-Screw Shaft** (`polishedChrome` Ø`0.014m` cylinder running parallel behind the rear X-beam at `Z = 0.14`) with machined bearing pillow blocks (`machinedStainless`) at both ends.
2. **Industrial AC Servo Motor + Electromagnetic Brake Housing**:
   - Mount at outer beam ends (`X = -1.73` Loader, `X = -0.26` UL-1, `X = +1.73` UL-2): ribbed black motor stator (`darkMatte`, `0.11 × 0.082 × 0.082 m`), cylindrical rear **brake housing collar** (`structuralCharcoal`, Ø`0.072m × 0.036m`), brand end cap (`advantestCrimson` on Loader/UL-1, `advantestBlue` on UL-2), and twin **circular military-style power + encoder connectors** (`machinedStainless` Ø`0.014m` plugs + curved `cableBlack` pigtails).
3. **Articulated Ribbed U-Loop Cable Drag-Chain (Cableveyor)**:
   - Replace the single static `makeBox` drag-chain with a **2-tier dynamic U-loop assembly** riding inside an anodized aluminum cable trough (`Y = 1.855`, `Z = 0.17`):
     - Lower fixed run + upper moving run rendered via `InstancedMesh` of **18–24 ribbed black nylon chain links** (`0.022m × 0.026m × 0.034m`, `cableBlack` with `0.004m` pitch gaps) plus a **semicircular 6-segment curved bend radius (`R = 0.032m`)** that dynamically translates horizontally at `0.5 × carriageX` as the carriage sweeps!
     - Visible **blue polyurethane air hose + dark encoder ribbon** peeking through the chain crossbars.

#### B. Multi-Head Gang Picker Assembly (`2×8 = 16` Z-Plungers per Head, 32 Total per Gantry)
Replace the small `2×4` stick nozzles with a true Advantest **16-Spindle Multi-Head Gang Picker** (`InstancedMesh` for plungers/springs/valves to keep draw calls < 6):
1. **Rigid Z-Carriage Backplate & Twin Linear Guide Shafts**:
   - Machined aluminum Z-plate (`0.22m W × 0.16m H × 0.24m D`, `brushedAluminum` frame + `structuralCharcoal` cover) riding on twin vertical chrome LM shafts (`polishedChrome`, Ø`0.012m`) driven by a top-mounted Z-axis servo motor (`darkMatte` + `advantestCrimson` cap) & ball-screw nut.
2. **`Replace Unit (N Pitch)` (`SH4-913993`) — Visible Variable-Pitch Rail Mechanism**:
   - Underslung directly beneath the Z-plate (`Y_local = -0.065m`): twin miniature chrome cross-guide rails (`polishedChrome`, running along Z and X) with **sliding anodized carrier blocks** (`anodizedBlue` / `machinedStainless`), **brass pantograph/scissor pitch-link bars** (`brass`), and a side-mounted **pitch-drive stepper/lead-screw actuator** (`darkMatte` + `polishedChrome` threaded rod).
   - **Live Kinematic Expansion**: As the head travels between the front JEDEC C-Tray (`Z = 0.73`, tight pitch `dX = 0.022m, dZ = 0.024m`) and the 512P Test Tray Bed (`Z = 0.34`, wide pitch `dX = 0.028m, dZ = 0.036m`), the 2×8 nozzle rails physically slide outward along the chrome guide rods and the brass scissor links open smoothly!
3. **16 Individual Spring-Compliant Z-Plunger Spindles (`2 rows × 8 cols` or `4×4` gang)**:
   - Each plunger (built cleanly via shared `InstancedMesh` or lightweight sub-groups):
     - Upper brass guide bushing (`brass`, Ø`0.011m × 0.016m`)
     - Stainless precision plunger shaft (`polishedChrome`, Ø`0.0065m × 0.095m`)
     - Coiled spring-compliance sleeve (`machinedStainless`, Ø`0.009m × 0.028m` ringed collar visually representing overtravel spring compliance)
     - Tapered dark-ESD rubber vacuum suction nozzle tip (`darkMatte` / `pneumaticBlue` collar, Ø`0.005m`)
     - Vacuum-held BGA IC package (`0.015 × 0.005 × 0.013 m`, `icPackage` on Loader; dynamically tinted Green/Amber/Red on Unloader).
4. **Head-Mounted SMC/CKD Solenoid Valve & Vacuum Ejector Manifold Bank**:
   - Bolted directly onto the upper rear deck of every picker head (`0.20m W × 0.048m H × 0.075m D`, `Y_local = +0.095m`):
     - Machined silver aluminum common air manifold block (`machinedStainless`)
     - **Stacked bank of 8 miniature SMC-style solenoid valve bodies** (`darkMatte`, `0.018m` pitch) with **tiny orange/red manual override buttons** (`emoRed` / `safetyYellow` `0.006m` dots) and **micro vacuum-sensor LED strip** (`createLedMaterial`) that glows Cyan on Loader suction and pulses **Green / Amber / Red** on Unloader BIN sorting!
     - **Fanned Pneumatic Tubing Bundle**: 6–8 thin curved `makePipe` tubes (radius `0.0038m`, alternating `pneumaticBlue` for vacuum/eject & `cableBlack` for blow-off) arcing cleanly from the SMC valve push-in brass fittings (`brass`) up into the carriage cableveyor!

#### C. `Buffer Unit` Shuttle Table (`GATT10006` Verified)
Add a dedicated compact **Buffer / Pre-Staging Shuttle Stage** cleanly between the front Stockers (`Z = 0.74`) and Test Tray Deck (`Z = 0.34`) on BOTH Loader and Unloader corridors:
- **Loader Buffer Stage**: `X = -1.10`, `Y = 0.99`, `Z = +0.55` (`0.36m W × 0.028m H × 0.14m D`, `machinedStainless` shuttle plate on twin miniature X-guide rails + `advantestCrimson` end stops, holding a 2×8 staged BGA buffer nest that shifts gently in sync with `armA`/`armB` handoffs!).
- **Unloader Buffer Stage**: `X = +0.90`, `Y = 0.99`, `Z = +0.55` (`0.42m W × 0.028m H × 0.14m D`, `machinedStainless` plate + `advantestBlue` rail trim, staging Retest/Fail/Pass pockets between Desoak Test Trays and `UL-1`/`UL-2` without ever entering `align-vision-unit` at `X: -0.28..+0.28`).

#### D. Overhead ESD `Ionizer Kit (SH4-913885)`
Span a sleek **cleanroom anti-static ionizer bar** across the upper front handling zone (`Y = 1.66`, `Z = +0.86`, tucked right inside the upper front glass window above the Stocker transfer deck, clear of all moving carriages at `Z <= 0.80`):
- Brushed-aluminum/white hexagonal bar (`3.36m W × 0.028m H × 0.026m D`, `advantestChassisGray` + `advantestCrimson` end caps)
- Row of 16 tiny stainless emitter needles (`polishedChrome`, pointing downward) + glowing green **HV Ion Balance LED** (`ledGreen`).

#### E. 9-Stocker (`ST1`–`ST9`) Compatibility Note for `@model-m6242p`
- Real `GATT10006` confirms **`Tray Stocker: 9 Stockers`**.
- **If keeping 8 front bays** (`ST1`–`ST8`, pitch `0.44m`, `X: -1.54..+1.54`): maintain current zero-collision split (`Loader: ST1..ST3`, `UL-1: ST4..ST6`, `UL-2: ST7..ST8`).
- **If upgrading to 9 front bays (`ST1`–`ST9`)** inside `W = 3.80m` (`X: -1.78..+1.78`, `3.56m` frontage):
  - Bay width = `0.392m`, exact centers `X = -1.568 + i × 0.392` (`i = 0..8`):
    - `ST1..ST2` (`LD1`, `LD2`) + `ST3` (`EMP`): Loader Gantry (`X: -1.78..-0.58`)
    - `ST4..ST6` (`GD1`, `GD2`, `GD3`): Unloader 1 (`UL-1`, `X: -0.46..+0.62`, rail `Y = 1.81`)
    - `ST7..ST9` (`GD4` or `RT1`, `RT2`/`NG1`, `NG`): Unloader 2 (`UL-2`, `X: +0.68..+1.78`, stepped rail `Y = 1.85`)
  - Notice `UL-1` max X (`+0.62`) clears `UL-2` min X (`+0.68`) by `60 mm` — zero gantry collision!

---

## 2. SEMES STH-5800 — Multi-Picker Robot, Dual Vision Auto-Teaching & Unloader

### 2.1 Verified OSINT & Patent Foundation
1. **Official SEMES & Lineage Specs [Tier A/B]**:
   - **STH-5800**: `29,000 UPH @ 3BIN, 512P`, `-60°C ~ +160°C`, **Vision Auto-Teaching**, **Vertical Head Docking System** (OEM `SANNER` Vertical Manipulator for Advantest `T5833`/`T5503`, 332-unit 1:1 deployment at Samsung SVS Vietnam).
   - **STH-5600** (predecessor lineage): **`64-Picker` High-Speed Multi Pick & Place**, Double Device Detect, C-Tray Automation.
   - **STH-5700F**: `40,000 UPH @ 1BIN, 512P`, Vision Auto-Teaching, Vertical Head Docking.
2. **SEMES / Secron Registered Patents [Tier C]**:
   - **`KR20160001004A`** (*피치 조절 유닛, 피치 조절유닛을 구비하는 추출 장치 및 테스트 핸들러*): Multi-picker extraction head featuring a **pneumatic cylinder + solenoid valve controlled pitch-adjustment unit** with slotted guide plate / mechanical link cam to expand/contract a gang of pickers synchronously between Customer Tray and Test Tray pitch.
   - **`KR101525462B1`** (*반도체 테스트를 위한 핸들러의 픽커 검사장치*): Camera-based inspection of multi-picker block **pitch, vertical flatness (coplanarity), vibration, and vacuum pressure**.
   - **`KR102041182B1`** (*반도체 패키지의 검사 방법*): Coordinated **1st/2nd loading & unloading pickers** paired with **Vision alignment** between Customer Tray and Test Tray.
   - **`KR101327454B1`** (*테스트 핸들러용 트레이 이송장치*) & **`KR101452095B1`**: Dual unloading arms (**`제1 언로딩암` / `제2 언로딩암`**), **Empty Stacker (`엠프티 스태커`)**, **Unloading Seating Stage (`언로딩 안착부`)**, and multi-grade Unloading Stackers eliminating arm-interference wait time.
   - **`KR101076741B1` / `KR101132141B1` / `KR101842114B1`**: **Bottom-up & Top-down Vision Inspection** (multi-lighting coaxial/ring/backlight LEDs) + **Vision-Guided Automatic Teaching** measuring coordinate deviations (`ΔX, ΔY, Δθ`) against reference marks/teaching jigs.

### 2.2 SEMES Multi-Picker Portal Gantry Robot (`32/64-Picker` Class) — 3D Blueprint (`@model-sth5800`)
**Target File**: `src/models/sth5800/loadingHandling.js`  
**Envelope Bounds** (inside `enclosure.js` `W=3.60m, H=2.20m, D=1.90m`, upper viewing window `Y: 1.02..1.98`):
- `input-picker`: `X: -1.68..-0.18`, `Y: 1.18..1.88`, `Z: +0.16..+0.84`
- `output-picker`: `X: -0.10..+1.68`, `Y: 1.18..1.88`, `Z: +0.16..+0.84`

#### A. Heavy Twin-Rail Box-Section Iron-Core Linear Motor Portal Gantry
Upgrade the current simple blue beams into a real high-acceleration (`3G+`) SEMES linear-motor portal:
1. **Box-Section Structural Gantry Beams + Exposed Magnet Stator Tracks**:
   - Wide anodized-blue / silver box-section X-beams (`H=0.088m × D=0.068m`, `semesSilver` body with `anodizedBlue` side fascia & `semesBlue` top trim).
   - **Exposed Linear-Motor Permanent Magnet Track** recessed along the inner beam face: alternating dark ferrite/copper magnet segments (`copper` / `darkMatte`, 12–16 segments via `InstancedMesh`) + **high-precision chrome THK LM guide rails** (`polishedChrome`) + **silver/gold glass optical encoder strip** (`gold`).
   - Heavy **gusseted cast-aluminum end stanchions** (`structuralCharcoal` + triangular side stiffener gussets) bolted at `X = -1.65, -0.20` (Input) and `X = -0.12, +1.65` (Output).
2. **Twin Wide Ribbed Articulated Cable Drag-Chains (Cableveyors)**:
   - Dual parallel ribbed black drag-chains riding atop the rear beam (`Y = 1.845`, `Z = 0.19` & `Z = 0.25`): one for linear-motor power/encoder cables, one for multi-channel pneumatic vacuum air lines!
   - Built with **20 articulated ribbed black links (`InstancedMesh`) + curved 180° U-loop bend** tracking `xCarriage.position.x` smoothly.
3. **Wide Flat `4×8 = 32` Precision Z-Plunger Gang Picker Head** *(representing SEMES 32/64-Picker Multi-P&P)*:
   - Replace the boxy `0.15 × 0.16 × 0.18 m` block with a **wide, flat, low-CG precision gang picker assembly** (`0.34m W × 0.11m H × 0.21m D`):
     - Upper rigid machined-aluminum head chassis (`brushedAluminum`) with cobalt-blue front trim (`semesBlue`) and **twin vertical linear Z-actuator columns** (`polishedChrome` guide rods + compact `anodizedBlue` Z-servo linear motors on left & right shoulders).
     - **Variable-Pitch Pneumatic Cylinder & Slotted Guide Rails (`KR20160001004A`)**: visibly mounted along the left/right edges of the lower head plate (`anodizedBlue` miniature pneumatic cylinder + `polishedChrome` rod + 4 sliding cross-bars that physically fan out along Z when moving from tight JEDEC C-Tray pitch `0.036m` to wide Test Tray pitch `0.052m`!).
     - **32 Individual Precision Z-Plungers (`4 rows × 8 cols`, rendered in 2 `InstancedMesh` calls!)**:
       - `plungerInst`: stainless steel Z-shafts (`polishedChrome`, Ø`0.0045m × 0.072m`) + spring collars (`brass`) + dark ESD suction cup pads (`darkMatte`).
       - `heldChipInst`: 32 BGA memory packages (`0.020 × 0.006 × 0.022 m`) toggling cleanly between carried/released states (on Output Picker, **selectively hidden per BIN row** as each BIN releases over its target stocker!).
     - **Twin Stacked SMC Micro-Solenoid Valve & Vacuum Ejector Manifold Banks**:
       - Mounted directly on top of the flat gang head (`Y_local = +0.075m`, two parallel rows of 16 micro-valves = 32 channels!): machined silver manifold rail (`machinedStainless`), rows of black micro-solenoid coils (`darkMatte`), tiny orange manual-override buttons (`emoRed`), **bright glowing per-bank vacuum status LEDs** (Cyan on Input Picker; **per-BIN Emerald/Amber/Red** on Output Picker!), and **2 thick curved bundles of blue/black Ø4 mm pneumatic tubing** (`makePipe`, `pneumaticBlue` + `cableBlack`) arcing up to the Y-bridge.
4. **Full-Width Overhead ESD Ionizer Bar**:
   - Mounted across the front upper gantry frame (`Y = 1.66`, `Z = +0.86`, `3.28m` span, `semesWhite` housing + `semesBlue` end caps + stainless emitter needles + green HV status LED) — clearly visible through the front polycarbonate viewing doors!

---

### 2.3 REAL Dual Vision Auto-Teaching Hardware (`@model-sth5800`) — Fixing *"No Vision on STH-5800"*

To make STH-5800's signature **Vision Auto-Teaching** 100% unmistakable from EVERY camera angle (front normal view, isometric, cutaway, and Auto-Teach mode), implement a **3-part real semiconductor handler optical suite** across `carrierVision.js` and `loadingHandling.js`:

#### Optical Unit 1 — **Deck-Mounted Bottom-Up Alignment Vision Station** (`carrierVision.js` -> `vision-autoteach`)
Real memory handlers inspect BGA solder balls & package orientation *in-flight* as the multi-picker head passes from the front Customer Stockers (`Z = +0.78`) to the elevated Test Tray deck (`Z = +0.42`).
- **Exact World Placement (TWO high-visibility deck stations sitting squarely in the front transit corridor, completely unobstructed through the center/side viewing glass!)**:
  - **Station L (Load Bottom-Up Alignment Vision)**: centered at **`X = -0.52, Y = 1.045, Z = +0.62`** (right between `STK1–STK3` at `Z = +0.78` and the Loading Test Tray at `X = -0.52, Z = +0.42` — the Input Picker literally flies DIRECTLY over it on EVERY pick-and-place trip!).
  - **Station R (Unload / Mark Bottom-Up Vision)**: centered at **`X = +0.86, Y = 1.045, Z = +0.62`** (right between the Unloading Test Tray at `X = +0.86, Z = +0.42` and `STK4–STK7` at `Z = +0.78` — the Output Picker flies directly over it on every sorting trip!).
  - *Clearance Check*: Stocker top roof ends at `Y = 0.97`, `Z = +0.63..+0.93`; Test Tray front rail sits at `Z = +0.60`, `Y = 1.115`. Placing each optical station top glass window at **`Y = 1.095`, `Z = +0.62..+0.72` (depth `0.16m`, width `0.34m`, height `0.11m`)** sits cleanly in the visual window above the front waist rail (`Y = 1.00`) and BELOW the transiting picker nozzles (`Y_nozzle_tip >= 1.24`), with ZERO collision with trays or doors!
- **3D Mechanical & Optical Components (per station)**:
  1. **Rigid Dark-Anodized Optical Housing Box**: `0.36m W × 0.105m H × 0.16m D` (`structuralCharcoal` + crisp `semesBlue` side trim band + small `VISION` badge stripe).
  2. **Recessed Anti-Reflective Optical Glass Window**: `0.30m × 0.008m × 0.11m` (`frostedAcrylic` / physical cyan-tinted optical glass, flush at `Y = 1.098`) framed by a machined stainless bezel (`machinedStainless`).
  3. **Upward-Facing Telecentric Lens Barrel** (visible right through the top optical glass!): brushed-steel stepped lens cylinder (`polishedChrome` + `darkMatte` focus rings, Ø`0.058m`, centered inside the recessed well) with deep-blue AR-coated objective lens glass (`siliconDie` / cyan physical glass).
  4. **Coaxial Blue/Red Multi-Angle Dome & Ring LED Illuminator**: glowing `TorusGeometry` / beveled square LED array surrounding the lens aperture (`createLedMaterial(0x38bdf8, 1.8)` on Load Vision; dual cyan/red strobe ring on Unload Vision) — **ALWAYS lit at visible standby glow (`intensity = 0.95`)** and **flashes to bright `2.6` strobe** whenever the overhead picker head passes over `Z ∈ [0.52, 0.72]` OR during Auto-Teaching!
  5. **Glowing Upward FOV Optical Projection Cone**: translucent additive frustum (`CylinderGeometry(0.18, 0.07, 0.28, 20, 1, true)`, `blending: THREE.AdditiveBlending`, `depthWrite: false`) + floating holographic alignment grid lines projecting upward onto the underside of the carried BGA chips as the picker flies over!

#### Optical Unit 2 — **Head-Mounted Downward Vision Auto-Teaching Camera + Laser Pod** (`loadingHandling.js`)
Bolted directly onto the front-right shoulder of **`input-picker` (`yzHead`)** AND front-left shoulder of **`output-picker` (`yzHead`)** (per `KR101132141B1` & `KR101842114B1`):
- **Exact Local Position on `yzHead`**: `X_local = ±0.195m`, `Y_local = -0.015m`, `Z_local = +0.065m` (protruding clearly on the front face of the gang head so the user immediately sees the camera riding along with the robot!).
- **3D Components**:
  1. **Compact Industrial CMOS Camera Body**: `0.052 × 0.058 × 0.052 m` (`darkMatte` + `semesBlue` collar stripe + rear GigE RJ45 & trigger cable).
  2. **Downward Telecentric C-Mount Lens**: stepped aluminum barrel (`brushedAluminum`, Ø`0.024m × 0.048m`) pointing straight down toward the tray deck.
  3. **Miniature Coaxial Ring LED**: glowing cyan/emerald torus (`R = 0.022m`, `createLedMaterial(0x10b981, 1.6)`).
  4. **Laser Displacement / Height Sensor Pod**: side-bolted `0.028 × 0.042 × 0.032 m` black sensor housing with a glowing **emerald-green laser emitter aperture** (`0x22c55e`) that projects a thin **vertical laser beam line + glowing fiducial target dot/crosshair** directly down onto the Test Tray corner fiducials / Stocker pockets during Auto-Teaching (and subtle live tracking pulse during normal operation!).

#### Optical Unit 3 — **Upgraded Central Top-Down Verification & Auto-Teach Vision Bridge** (`carrierVision.js`)
Fix why the existing `buildVisionAutoTeachModule` was nearly invisible:
- **Bring into Prime Viewing Zone**: Keep rigid overhead portal bridge at `X: -0.28..+0.28, Z = +0.42`, lower the dual downward telecentric camera heads slightly (`Y = 1.50..1.64` instead of hidden at `1.71`) with bolder industrial camera housings (`0.088 × 0.10 × 0.088 m`), exposed **machined stainless micrometer alignment stages**, **always-on visible cyan coaxial ring LEDs** (`intensity >= 1.1` even in standby, boosting to `2.5` emerald-green in Auto-Teach!), and a **continuous subtle cyan optical reticle** on the tray track (`Y = 1.168`) that expands into a full high-energy emerald/cyan laser calibration sweep when `autoTeaching` is toggled ON or `stage === 2`!
- Add a crisp miniature **`VISION AUTO-TEACH`** CanvasTexture nameplate on the front face of the anodized-blue central bridge (`Y = 1.68, Z = +0.495`) so users instantly recognize it through the center viewing door!

---

### 2.4 SEMES Unloader Architecture (`제1/제2 언로딩암` + Unloader Buffer + Selective-Vacuum 3BIN+ Sorting)
Based on **`KR101327454B1`** (`제1/제2 언로딩암` + `엠프티 스태커` + `언로딩 안착부`) and **`STH-5800` `29,000 UPH @ 3BIN, 512P`**:
1. **Unloader Buffer Shuttle (`언로딩 버퍼`)**:
   - Mount a dedicated **2-Stage Unloader Buffer Shuttle** at `X = +0.42..+1.06`, `Y = 1.075`, `Z = +0.58` (adjacent to Station R Bottom-Up Vision, bridging the Right-Side Desoak Exit Test Tray `X = +0.86, Z = +0.42` and the front BIN Stockers `STK4–STK7`, `Z = +0.78`):
   - Bright machined aluminum dual-nest shuttle tray riding on twin chrome X-rails (`anodizedBlue` servo end-block), holding sorted-grade buffer devices (Emerald Pass / Amber Retest / Red Fail) that oscillate cleanly to decouple Test Tray unloading from Stocker tray swaps!
2. **Dual-Arm / Coordinated Unloading Choreography**:
   - **Primary Sorting Gang Picker (`output-picker`, 32-Plunger Selective-Vacuum Head)**: Picks a full 4×8 gang from the Desoaked Test Tray (`X = +0.86, Z = +0.42`), flies directly over **Station R Bottom-Up Vision (`Z = +0.62`, triggering optical FOV flash!)**, then performs **Selective-Vacuum 3BIN+ Release**:
     - First drops **BIN1 PASS (Emerald Green)** rows onto `STK4`/`STK5` (`X = 0.00 / +0.48`) — shortest stroke for ~90%+ Pass yield!
     - Immediately indexes to `STK6` (`X = +0.96`) releasing **BIN2 RETEST (Amber)** plungers only (while Pass plungers stay retracted!).
     - Indexes to `STK7` (`X = +1.44`) releasing **BIN3 FAIL (Crimson Red)** plungers only.
     - On the gang head, **4 row-level SMC solenoid status LED bars** change color individually to reflect which BIN rows are currently held vs. released!
   - **Secondary Empty/Full C-Tray Transfer Arm (`제1/제2 언로딩암` shuttle bar across `STK4–STK7` top slot, `Y = 0.875, Z = +0.65`)**:
     - Mirror the `input-loader` top tray shuttle bar on `output-unloader` (`STK4–STK7`) with an articulated stainless tray-transfer gripper arm that glides smoothly across `STK3 (EMPTY) -> STK4..STK7` supplying fresh empty C-Trays as BIN stacks fill!

---

## 3. Close-Up 3D Detail Modal Upgrades (`@detail-3d`)

### 3.1 `src/ui/detailScenes/loadingScene.js` (Zone 2: Loading & Vision Auto-Teaching Close-Up)
Upgrade the current 1×4 nozzle diorama into an OEM-grade mechanical showcase:
1. **Gang Picker Head (`2×4 = 8` High-Detail Plungers)**:
   - Double the current 1×4 row into a **2×4 (8-plunger) dual-row gang head** with **visible spring coils** (stacked chrome rings around each stainless shaft), brass guide collars, blue ESD suction cups, and **8 individually carried BGA chips with gold solder balls**.
2. **Head-Mounted SMC Solenoid Valve Bank & Pneumatic Harness**:
   - Mount a detailed **8-channel SMC valve manifold block** on top of `headSpine` (`Y = 2.14`) with 8 dark solenoid coils, orange override buttons, glowing cyan vacuum LEDs, brass push-in fittings, and **8 arched `makeTube` blue/black pneumatic hoses** routing cleanly into an **articulated ribbed black cable drag-chain** riding along `mainBeam`!
3. **Dual Vision Auto-Teaching Hardware**:
   - Keep and enrich **Station 2 (Deck-Mounted Bottom-Up Telecentric Vision Station)** at `X = 0` (add coaxial red+blue dome LED ring, optical housing louvers, and bright upward FOV scan frustum).
   - **ADD a Head-Mounted Downward Auto-Teaching Camera + Green Laser Pod** bolted to the front of `zHead` (`X_local = +0.26, Y = 1.88, Z = +0.52`), projecting a crisp green laser dot + crosshair down onto the Test Tray corner fiducial mark when `zHead` arrives at Station 3!
4. **Machine-Specific Differentiation (`isM62` vs `STH-5800`)**:
   - `m6242p`: Crimson-accented **Complex Arm + `Replace Unit (N Pitch)` brass scissor linkage + Buffer staging plate** + overhead `Ionizer Kit` bar.
   - `sth5800`: Cobalt-blue **Linear Motor Portal (exposed copper magnet track on `mainBeam`) + `KR20160001004A` pneumatic pitch-cylinder & slotted cam rails + Head-Mounted Auto-Teach Camera + Ionizer Bar**.

### 3.2 `src/ui/detailScenes/unloadingScene.js` (Zone 5: Unloading & Selective Multi-BIN Sorting Close-Up)
Replace the current **1-nozzle** head with a true **Multi-Nozzle Selective-Vacuum Sorting Gang Head** + **Unloader Buffer**:
1. **Multi-Nozzle Selective-Vacuum Gang Head (`1×4` or `2×3 = 6` Independent Z-Plungers!)**:
   - Instead of picking 1 chip at a time, the gang head descends onto the Desoaked Test Tray (`X = +1.50`), picks **3–6 mixed-BIN chips simultaneously** (e.g., 4 Green PASS + 1 Amber RETEST + 1 Red FAIL), and lifts them together!
   - **Selective-Vacuum Independent Z-Drop**:
     - Over `BIN1 PASS` (`X = -0.24`): ONLY the Green PASS Z-plungers stroke down (`dropAmt`) and release their chips while the Amber & Red plungers stay retracted with chips still vacuum-held!
     - Over `BIN2 RETEST` (`X = -1.14`): ONLY the Amber RETEST plunger drops and releases!
     - Over `BIN3 FAIL` (`X = -2.04`): ONLY the Red FAIL plunger drops and releases!
   - Top of head features a **6-channel SMC Solenoid Valve Bank** where each valve's LED glows the exact BIN color (Green/Amber/Red) of the chip held beneath it and switches OFF the instant that nozzle releases!
2. **Articulated Drag-Chain + Pneumatic Hose Bundle**:
   - Add a 6-tube blue/black pneumatic harness arcing from the SMC manifold into a ribbed drag-chain along `xBeam`.
3. **Unloader Buffer / Pitch-Staging Nest**:
   - Add a compact machined-aluminum **Unloader Buffer Plate** at `X = +0.62, Y = 0.24, Z = +0.52` (between the Desoaked Test Tray and `BIN1 PASS` bay) with a small upward **Bottom-Up Presence/Mark Vision Sensor** verifying chip orientation before BIN placement.

---

## 4. Shared Three.js Performance, Material & Clearance Checklists

### 4.1 `shared/materials.js` Key Mapping (Zero New Heavy Textures Needed)
| Physical Component | Exact `sharedMaterials` Key | Notes |
|---|---|---|
| Gantry box beams | `brushedAluminum` (M6242) / `semesSilver` + `anodizedBlue` (STH-5800) | Pair with `advantestCrimson` or `semesBlue` trim strips |
| THK/NSK LM rails, ball-screws, Z-plunger shafts | `polishedChrome` | High reflectivity pops clearly inside glass doors |
| Linear motor magnet stator track (STH-5800) | `copper` + `darkMatte` alternating | Crisp industrial contrast along X-beams |
| Optical linear scale tape & guide bushings | `gold` / `brass` | Also use `brass` for `Replace Unit` scissor links & air fittings |
| SMC solenoid valve block & coils | `machinedStainless` (manifold) + `darkMatte` (coils) + `emoRed` (override tabs) | High readability even at medium zoom |
| Pneumatic air tubing bundles | `pneumaticBlue` + `cableBlack` (`makePipe`, radius `0.0038..0.0055`) | Alternating blue/black hoses look authentically OEM |
| Articulated cable drag-chain | `cableBlack` (`InstancedMesh` links) | Translates U-bend at `0.5 × carriageX` |
| Vision optical housing & lens barrel | `structuralCharcoal` + `polishedChrome` + `siliconDie` | Add `createLedMaterial(0x38bdf8 / 0x10b981, 1.8..2.4)` for ring LEDs |
| ESD Ionizer bar | `advantestChassisGray` / `semesWhite` + `polishedChrome` pins + `ledGreen` | Mounted inside upper glass at `Y = 1.66, Z = +0.86` |

### 4.2 Draw-Call & Performance Budget
- Use **`THREE.InstancedMesh`** for:
  - All Z-plunger shafts/collars on `32-picker` STH-5800 heads (`2` draw calls per gantry) and `16-picker` M6242 heads (`2` draw calls per gantry).
  - All ribbed cable drag-chain links (`1` draw call per gantry).
  - All SMC micro-solenoid valve coils & override buttons (`2` draw calls per gantry).
  - All linear-motor magnet stator pole blocks (`1` draw call per beam).
- Register every cloned/newly allocated material & CanvasTexture in `ownedMaterials` / `disposables.materials` so `dispose()` remains leak-free.

### 4.3 Strict Collision-Free Coordinate Guardrails
| Machine | Subsystem | X Envelope (m) | Y Envelope (m) | Z Envelope (m) | Critical Clearance Rule |
|---|---|---|---|---|---|
| **M6242P** | `load-complex-arm` | `-1.80 .. -0.38` | `1.12 .. 1.89` | `+0.12 .. +0.84` | Clears `UL-1` (`X >= -0.34`) by `40 mm`; clears `align-vision-unit` (`X >= -0.28`) |
| **M6242P** | `unload-complex-arm` (`UL-1` / `UL-2`) | `UL-1: -0.34..+0.78`<br>`UL-2: +0.82..+1.80` | `UL-1 rail: 1.81`<br>`UL-2 rail: 1.85` | `+0.12 .. +0.84` | `40 mm` horizontal + `40 mm` vertical rail separation; sweep out to `Z >= 0.62` when passing `align-vision-unit` |
| **M6242P** | `Buffer Unit` (Load / Unload) | `L: -1.28..-0.92`<br>`R: +0.69..+1.11` | `0.97 .. 1.02` | `+0.48 .. +0.62` | Cleanly between Test Tray (`Z = 0.34`) and Front Stockers (`Z = 0.74`) |
| **M6242P** | `Ionizer Kit (SH4-913885)` | `-1.68 .. +1.68` | `1.64 .. 1.68` | `+0.85 .. +0.88` | Inside front doors (`Z = 0.96`), clears carriages (`Z <= 0.80`) |
| **STH-5800** | `input-picker` (32-Picker) | `-1.68 .. -0.18` | `1.18 .. 1.88` | `+0.16 .. +0.84` | Clears `output-picker` (`X >= -0.10`) by `80 mm` |
| **STH-5800** | `output-picker` (32-Picker) | `-0.10 .. +1.68` | `1.18 .. 1.88` | `+0.16 .. +0.84` | Sweeps Desoak Test Tray (`X=+0.86, Z=+0.42`) ↔ `STK4–STK7` (`Z=+0.78`) |
| **STH-5800** | **Bottom-Up Vision Stations (L / R)** | `L: -0.70..-0.34`<br>`R: +0.68..+1.04` | `0.99 .. 1.10` | `+0.56 .. +0.72` | Above Stocker top (`Y=0.97`), below picker transit nozzle tips (`Y >= 1.24`), in front of Test Tray rail (`Z=0.60`) |
| **STH-5800** | **Head-Mounted Vision + Laser** | `yzHead X ± 0.195` | `yzHead Y - 0.015` | `yzHead Z + 0.065` | Travels rigidly with `input-picker` & `output-picker`; laser cone hits tray deck `Y = 1.15` |
| **STH-5800** | **Central Top-Down Vision Bridge** | `-0.28 .. +0.28` | `1.48 .. 1.72` | `+0.26 .. +0.58` | Clearly visible through center viewing door (`Y: 1.02..1.98`); always-on standby coaxial LEDs |
| **STH-5800** | **Unloader Buffer Shuttle** | `+0.22 .. +0.64` | `1.04 .. 1.10` | `+0.58 .. +0.70` | Adjacent to Station R Bottom-Up Vision, clears `STK4–STK7` (`Z=0.78`) and Test Tray rail (`Z=0.60`) |

---

## 5. Key Public Citations
1. **GAT Asset Taiwan Limited (`GATT10006`, M6242 S/N `810108421`)** — Verified `9 Stockers`, `Loader/Unloader P&P`, `Buffer Unit`, `Replace Unit (N Pitch) SH4-913993`, `Ionizer Kit SH4-913885`.
2. **Advantest Corp. / EE Times (2008-05-29)** — M6242 `42,200 UPH`, "optimized complex arm mechanisms", Change Kits (`C-Tray Adjust`, `Set Plate`, `Latch Opener`).
3. **Advantest Patents** — `US20080074118A1` (translatory actuator `503` + support member `502` + suction head `501`), `US20080106293A1` / `US7642795B2` (Loader `300` / Unloader `400` X-Y conveyors `304`/`404`), `WO2007007406A1` (multi-stocker sorting).
4. **SEMES Official & Lineage (`semes.com`, `semirai.com`, `komachine.com`, `all.biz`, `sanner.co.kr`)** — `STH-5800` (`29,000 UPH @ 3BIN, 512P`, `Vision Auto Teaching`, `Vertical Head Docking`), `STH-5600` (`64-Picker` High-Speed Multi Pick & Place).
5. **SEMES / Secron Patents** — `KR20160001004A` (solenoid-valve/cylinder variable-pitch multi-picker unit), `KR101525462B1` (camera-based picker pitch/coplanarity/vacuum inspection), `KR101327454B1` (`제1/제2 언로딩암` + `엠프티 스태커` + `언로딩 안착부`), `KR101452095B1` (multi-stocker tray transfer), `KR102041182B1` (dual loading/unloading pickers + vision alignment), `KR101076741B1` / `KR101132141B1` / `KR101842114B1` (handler vision inspection & automatic vision teaching).
