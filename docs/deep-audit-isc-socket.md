# Deep OSINT & Patent Audit: ISC Co., Ltd. (㈜아이에스시) Conductive Silicone Rubber Test Socket (`iSC`) for 512P+ Memory Test Handlers

**Document Scope:** Official product, IR/SKC report, patent (KIPRIS/USPTO/WIPO), and engineering audit of **ISC Co., Ltd. (㈜아이에스시)** — global #1 supplier of **Conductive Silicone Rubber Test Sockets (`iSC` series)** for mass-production DRAM (DDR5/LPDDR5X), NAND Flash (UFS/eMMC), and HBM memory testing on Advantest M6242P & SEMES STH-5800 handlers — plus a concrete line-by-line **Discrepancy & 3D/Spec Upgrade Audit** against our current simulator.

**Provenance Tagging Convention:**
- **`[ISC 공식/특허 확인]`**: Verified directly from ISC official pages (`isc21.kr`), SKC/ISC IR reports, or granted/published ISC patents (`KR`/`WO`/`CN`/`US`).
- **`[동급 추정 / 업계 표준]`**: Engineering baseline derived from equivalent PCR (Pressure Conductive Rubber) / pogo-pin test-socket industry specifications (TestConX, Chip Scale Review, Shin-Etsu, WinWay, Smiths Interconnect) where ISC keeps per-part-number datasheets under NDA.

---

## Executive Summary

1. **Industry Reality Check (`"SOCKET은 ISC"`):** In Samsung Electronics and SK Hynix 512P memory mass-production lines (Advantest M6242P, SEMES STH-5800), the dominant Final Test contactor is **NOT** a traditional metallic Pogo-Pin socket — it is **ISC's Conductive Silicone Rubber Socket (`iSC` series)** (`[ISC 공식/특허 확인]`). ISC (acquired by SKC in 2023) commercialized the world's first mass-production silicone rubber test socket and holds global #1 share in memory rubber test sockets.
2. **Why Memory Fabs Choose ISC Silicone Rubber (`iSC`) Over Pogo-Pin (`iSP`):**
   - **Ultra-Short Signal Path (`0.3–1.0 mm` vs `2.0–5.0 mm`):** Minimizes parasitic inductance ($L < 0.3\text{ nH}$) for high-speed DDR5 (6.4–8.8 GT/s), LPDDR5X (8.5–10.7 GT/s), GDDR7, and up to 224 Gbps SerDes environments (`[ISC 공식/특허 확인]`).
   - **Low Contact Force & Zero Ball Damage (`10–25 gf/ball` vs `20–40 gf/pin`):** Soft elastomer cushions fragile lead-free SAC305 BGA solder balls and glass/thin substrates without leaving destructive metallic gouges (`[ISC 공식/특허 확인]`), cutting 512P total press load by **30–45%**!
   - **Fine-Pitch & 512P Molding Economics:** Magnetic-aligned batch molding produces tens of thousands of fine-pitch contacts ($\ge 0.20\text{ mm}$ pitch) simultaneously at vastly lower per-pin cost than machined individual pogo pins (`[ISC 공식/특허 확인]`).
3. **Critical Simulator Discrepancy Found:** All 5 contact-related files in our current simulator (`contactScene.js`, `zoneContent.js`, `handlerSpecs.js`, `m6242p/thermalTestSite.js`, `sth5800/thermalTestChambers.js`) currently model and describe **only cylindrical Gold Pogo-Pin sockets**, omitting ISC's ultra-thin silicone rubber sheet, vertical magnetic-aligned Ni/Au conductive particle columns, polyimide reinforcement frame, and modular elastomer pad maintenance workflow!

---

## 1. ISC Co., Ltd. Memory Socket Lineup & Multi-Layer Mechanical Anatomy

### 1.1 Official ISC Product Portfolio (`[ISC 공식/특허 확인]`)

| ISC Product Brand | Contactor Technology | Primary Target Applications | Key Official Characteristics |
| :--- | :--- | :--- | :--- |
| **`iSC` Series** *(Flagship)* | **Conductive Silicone Rubber Socket** (PCR / Elastomer) | **Memory Mass Production** (DDR5, LPDDR5X, NAND/UFS, HBM) & High-Speed System ICs | World-first mass-produced silicone rubber socket; ultra-short signal path, ultra-fine pitch ($\ge 0.20\text{–}0.25\text{ mm}$), low contact force, **No Ball Damage** (`[ISC 공식/특허 확인]`) |
| **`iSC-WiDER` Series** (`WiDER-G`, `WiDER-Coax`, `WiDER-FLEX`, `WiDER-Max`) | Advanced High-Speed / Large-Body / Glass-Substrate Silicone Rubber | AI GPU/ASIC, Server CPU, CoWoS / 2.5D–3D, **SKC Absolics Glass Substrates (`WiDER-G`)** | Coaxial impedance matching (`WiDER-Coax`, up to 224 Gbps), large-body warpage compliance (`WiDER-FLEX`/`Max`), fragile glass-substrate zero-crack contact (`[ISC 공식/특허 확인]`) |
| **`iSC-M` / `iSC-W` / `iSC-S` / `iSC-G`** | Specialized `iSC` Sub-Variants | `iSC-M`: Memory / Micro-pitch; `iSC-W`: Wide-body high-pin-count; `iSC-S`: High-speed system/sensor; `iSC-G`: Glass/advanced substrate | Custom-molded per customer JEDEC BGA/LGA/CSP/PoP ball-map (`[ISC 공식/특허 확인]`) |
| **`iSP` Series** *(Non-Rubber)* | **Spring Probe (Pogo Pin) & MEMS Pyramid PIN** | Mobile AP, RF, PMIC, R&D / Engineering Debug, high-warpage sockets | Metal barrel + internal spring + plunger (including subsidiary Prowell tech); coaxial & MEMS Pyramid PIN variants (`[ISC 공식/특허 확인]`) |
| **`iSB` Series** | **Burn-In Test Socket** | Memory & Automotive Burn-In (HTOL) | Extended thermal endurance for high-temp reliability stress (`[ISC 공식/특허 확인]`) |

### 1.2 Exact 5-Layer Mechanical Anatomy of an ISC Silicone Rubber Socket (`iSC`)

Unlike a pogo-pin socket (hollow metal barrels housing coiled springs and sliding plungers), an ISC conductive silicone rubber socket is a **precision laminated composite** mounted onto the ATE Hi-Fix / TIU Load Board (`[ISC 공식/특허 확인]`, corroborated by ISC patents `KR101366171B1`, `KR101593936B1`, `CN104884964A`, `WO2017082510A1`, `WO2024025237A1`):

```
          [ BGA Memory Package (DDR5 / LPDDR5X / NAND) inside Floating PEEK Insert ]
                                  ▼  BGA SAC305 Solder Balls (pressed by Pusher)
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│ LAYER 1: Metallic / Engineering-Plastic Socket Guide Frame ("Socket Guide")             │
│   • Precision CNC-machined anodized Al / SUS / PEEK frame with chamfered funnel walls   │
│   • Hardened alignment guide pins / bushings mating directly to TFE Test Tray Inserts   │
│   • Provides lateral warpage confinement & mechanical hard-stop against over-compression│
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ LAYER 2: Polyimide (PI) / Rigid Polymer Support & Reinforcement Film (CN104884964A)     │
│   • High-Tg polyimide / rigid polymer perimeter & aperture sheet bonded to elastomer    │
│   • Prevents lateral silicone bulging under Z-load & locks ultra-fine pitch (≥0.20 mm)  │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ LAYER 3: Insulating Silicone Elastomer Matrix (0.3 – 1.0 mm Ultra-Thin Sheet)           │
│   • High-resilience Liquid Silicone Rubber (LSR) / Fluorosilicone (−55°C to +155°C)     │
│   • Supplies elastic rebound compliance (0.10–0.25 mm working stroke) & ball cushioning │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ LAYER 4: Vertically Magnetic-Aligned Conductive Particle Columns (KR101366171B1)        │
│   • Ferromagnetic Nickel (Ni) core micro-particles plated with Gold (Au)                │
│   • Aligned vertically in a strong magnetic field during vulcanization curing           │
│   • Forms dense Z-axis conductive chains directly beneath each BGA ball; X/Y insulated! │
│   • Optional micro-bumps/protrusions on top/bottom surfaces for oxide breakthrough      │
├─────────────────────────────────────────────────────────────────────────────────────────┤
│ LAYER 5: Hi-Fix / TIU Multi-Layer Load Board Gold Landing Pads (Direct Pressure Mount)  │
│   • Bottom ends of Ni/Au conductive columns press flush onto Load Board ENIG/Au pads    │
│   • Zero soldering — modular rubber sheet swaps out rapidly for maintenance!            │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Verified ISC Patent Portfolio (`[ISC 공식/특허 확인]`)

| Patent Number | Assignee | Title & Core Disclosed Mechanism |
| :--- | :--- | :--- |
| **`KR101366171B1`** | ISC Co., Ltd. | *Test socket having high-density conductive part and method for manufacturing the same* — Magnetic-field alignment of high-density conductive Ni/Au particles inside silicone elastomer for fine-pitch BGA testing |
| **`KR101266124B1`** | ISC Co., Ltd. | *Test socket having high-density conductive part and manufacturing method thereof* — High-density vertical conductive path formation & low-CRES elastomer molding |
| **`KR101593936B1`** | ISC Co., Ltd. | *Silicone rubber connector* — Conductive silicone rubber formulation with integrated heat-dissipation layers for high-power/high-temp semiconductor testing |
| **`KR101418590B1`** / **`WO2017082510A1`** | ISC Co., Ltd. | *Wired contact rubber / Test socket including conductive wire in conductive silicone rubber* — Hybrid conductive wire/particle paths embedded in elastomer for enhanced durability & current capacity |
| **`CN104884964A`** *(Int'l Family)* | ISC Co., Ltd. | *Test socket and socket member* — Rigid polymer / **Polyimide (PI) sheet reinforcement** bonded with silicone elastomer to anchor guide holes, alignment features, and pitch stability |
| **`KR101493898B1`** | ISC Co., Ltd. | *Contactor for semiconductor test apparatus* — Socket housing, frame guide, and insulating matrix alignment structure |
| **`WO2024025237A1`** | ISC Co., Ltd. | *Inspection connector / Test socket housing* — Modular multi-layer socket guide frame & precise positioning assembly for advanced packaging |

---

## 2. Quantitative Engineering Comparison: ISC Silicone Rubber (`iSC`) vs. Pogo-Pin (`iSP` / Leeno / Smiths)

### 2.1 Head-to-Head Electrical, Mechanical & Maintenance Matrix

| Engineering Metric | **ISC Conductive Silicone Rubber (`iSC` Series)** *(Memory 512P Primary)* | **Pogo-Pin / Spring Probe (`iSP` / Leeno / Smiths)** *(Logic / High-Warpage / R&D)* | Provenance |
| :--- | :--- | :--- | :---: |
| **Signal Path Length (Height)** | **`0.3 – 1.0 mm`** (typical memory sheet `0.5–0.8 mm`; up to `1.5 mm` thick variants) | **`2.0 – 5.0 mm`** (metal barrel + internal coil spring + double plunger) | `[ISC 공식/특허 확인]` |
| **Parasitic Inductance / RF Bandwidth** | Ultra-low ($<0.3\text{ nH}$); **`20 – 40+ GHz`** standard (up to **224 Gbps** on `iSC-WiDER-Coax`) | Higher inductance on standard pogo (`10–25 GHz`); coaxial pogo (`Smiths DaVinci Gen V`) reaches `>84 GHz` at high cost | `[ISC 공식/특허 확인]` / `[업계 표준]` |
| **Minimum Pitch Capability** | **`0.20 – 0.25 mm`** (ideal for fine-pitch LPDDR5X / HBM / WLCSP) | **`0.35 – 0.80 mm`** ($<0.35\text{ mm}$ fragile, expensive machining) | `[ISC 공식/특허 확인]` |
| **Contact Force per Ball** | **`10 – 25 gf/ball`** (typical memory low-force `15–20 gf/ball`; up to `40 gf` heavy duty) | **`20 – 40 gf/pin`** (higher preload needed to overcome spring friction & pierce oxides) | `[ISC 공식/특허 확인]` / `[동급 추정]` |
| **Working Compression Stroke** | **`0.10 – 0.25 mm`** *(tighter warpage tolerance — requires pre-screened coplanarity $\le 0.08\text{–}0.10\text{ mm}$!)* | **`0.30 – 0.60 mm`** *(absorbs severe package warpage $>0.10\text{ mm}$ better)* | `[동급 추정 / 업계 표준]` |
| **Contact Resistance (CRES)** | **`< 30 – 50 mΩ`** initial (`30–100 mΩ` production drift window) | **`< 30 – 55 mΩ`** (metallic crown wiping pierces SnO$_2$ aggressively) | `[ISC 공식/특허 확인]` / `[업계 표준]` |
| **Thermal Operating Range** | **`-40°C to +125°C`** standard (`-55°C to +155°C` extended fluorosilicone / burn-in grades) | **`-55°C to +155°C`** (`+175°C` specialty beryllium-copper / alloy springs) | `[ISC 공식/특허 확인]` / `[동급 추정]` |
| **Touchdown Lifecycle** | **`50,000 – 150,000+ touchdowns`** (up to `300k` under controlled overdrive; limited by silicone compression set) | **`300,000 – 1,000,000+ touchdowns`** (limited by Au-plating wear & spring fatigue; pins replaceable) | `[ISC 공식/특허 확인]` / `[업계 표준]` |
| **BGA Solder Ball Witness Mark** | **Gentle / Ultra-Faint Micro-Impression ("No Ball Damage")** — elastomer cushions ball apex without metallic gouging! | **Distinct `$20–60 µm$` Crown/Spear Scrub Mark** — deeper indentation, solder transfer onto tips | `[ISC 공식/특허 확인]` / `[TestConX]` |
| **Cleaning & Maintenance Protocol** | **Non-abrasive cleaning sheet / polymer sticky pad / solvent wipe + fast modular rubber sheet replacement** *(Caution: aggressive abrasive pads or high-fluence UV laser can tear/char silicone elastomer!)* | **Abrasive cleaning sheet / brush / non-contact pulsed UV or green laser ablation** (`Lee/Kim/Amkor BiTS 2015`) + individual pin replacement | `[TestConX / 업계 표준]` |
| **512P Mass-Production Cost** | **Low per-pin cost** (batch magnetic-field molding of 50k–160k+ contacts) | **High per-pin cost** (precision CNC turning & assembly of 50k–160k+ individual spring probes) | `[ISC 공식/특허 확인]` |

### 2.2 Resulting 512P Total Handler Press Load Comparison (`iSC` Rubber vs. `iSP` Pogo)

Using $F_{\text{total}} = N_{\text{sites}} \times N_{\text{balls}} \times f_{\text{ball}} \times 9.80665 \times 10^{-6}\;[\text{kN}]$ (excluding ~15% tray/latch preload overhead):

| 512P Memory Package (JEDEC) | Total Balls @ 512P | **ISC Silicone Rubber (`iSC`, 15–20 gf/ball)** | **Pogo-Pin (`iSP`, 25–35 gf/pin)** | Press Load Reduction with ISC Rubber |
| :--- | :---: | :---: | :---: | :---: |
| **DDR5 x4 / x8** (82B) | 41,984 | **6.18 – 8.23 kN** (0.63–0.84 t) | **10.29 – 14.41 kN** (1.05–1.47 t) | **$-40\%$ to $-43\%$** |
| **DDR5 x16** (102B) | 52,224 | **7.68 – 10.24 kN** (0.78–1.04 t) | **12.80 – 17.93 kN** (1.31–1.83 t) | **$-40\%$ to $-43\%$** |
| **UFS / eMMC NAND** (153B) | 78,336 | **11.52 – 15.36 kN** (1.18–1.57 t) | **19.21 – 26.89 kN** (1.96–2.74 t) | **$-40\%$ to $-43\%$** |
| **LPDDR5X** (315B) | 161,280 | **23.72 – 31.63 kN** (2.42–3.23 t) | **39.54 – 55.36 kN** (4.03–5.64 t) | **$-40\%$ to $-43\%$** |

> **Critical Design Synergy (Connecting `#222` Witness-Mark Vision + `#246` ISC Rubber Socket):**
> Because ISC silicone rubber sockets deliberately produce **zero destructive gouging / ultra-faint apex micro-flattening** (unlike pogo-pin crown scratches), **future closed-loop socket health AI on ISC 512P handlers requires two adapted optical strategies**:
> 1. **Unloader Dark-Field / Cross-Polarized Apex Flattening-Ratio Vision:** Measures subtle micro-sheen / specular-spot ellipticity rather than deep metallic scrub craters to verify contact centering across all 512 sites.
> 2. **In-Situ Coaxial Elastomer Surface AOI + Non-Abrasive / Low-Fluence Maintenance:** Inspects the **silicone rubber sheet itself** for compression-set indentation, SnO$_2$ transfer staining on Ni/Au columns, or edge tearing — triggering automated **non-abrasive sticky-pad wiping** or **fast modular rubber-pad cartridge replacement** (whereas aggressive UV laser ablation is reserved for metallic `iSP` pogo-pin sockets to avoid silicone pyrolysis!).

---

## 3. Discrepancy Audit vs. Our Current Simulator (Exact Line-by-Line Upgrade Plan)

We audited all 5 contact-related simulator files (`contactScene.js`, `zoneContent.js`, `handlerSpecs.js`, `m6242p/thermalTestSite.js`, `sth5800/thermalTestChambers.js`). Below is every concrete 3D geometry, material, animation, and spec discrepancy that must be upgraded so the simulator accurately showcases **ISC Conductive Silicone Rubber Socket (`iSC`)** as the memory mass-production primary contactor (with optional comparison vs. Pogo-Pin `iSP`):

| # | File & Exact Lines | Current Simulator State (Discrepancy) | Required 3D / Spec Upgrade for ISC Silicone Rubber (`iSC`) |
| :-: | :--- | :--- | :--- |
| **1** | `src/ui/detailScenes/contactScene.js` L18, L167–215 | Models **only tall cylindrical Gold Pogo Pins** (`CylinderGeometry(0.014, 0.017, 0.15, 10)`) inside a generic dark housing; zero elastomer sheet, zero PI film, zero Ni/Au conductive columns | **Rebuild Layer 3 (`socketLayer`) as an authentic multi-layer ISC `iSC` Conductive Silicone Rubber Socket:**<br>1. **Load Board Gold Landing Pads** (`y=0.48`) directly beneath each column.<br>2. **Ultra-Thin Translucent/Smoky Silicone Elastomer Sheet** (`h=0.055`, soft silicone PBR material with slight translucent tint so internal vertical columns are visible in close-up/exploded view!).<br>3. **5×4 Vertical Magnetic-Aligned Ni/Au Conductive Particle Columns** (`InstancedMesh` stacked metallic gold-nickel micro-bead columns embedded *inside* the translucent silicone sheet, visually compressing in Z-axis during contact without sideways bulging!).<br>4. **Amber-Gold Polyimide (PI) Perimeter Reinforcement Film** (`h=0.012`) framing the elastomer sheet (`CN104884964A`).<br>5. **Precision CNC Metallic Socket Guide Frame (`Socket Guide`)** with chamfered lead-in walls & hardened alignment guide bushings mating to the TFE Floating PEEK Insert.<br>6. *(Optional UX Toggle or Cutaway)*: Keep a secondary compact comparison note/toggle for **ISC `iSC` (Silicone Rubber · 메모리 주력)** vs **ISC `iSP` (Pogo-Pin · 고워페이지/로직용)**. |
| **2** | `src/ui/detailScenes/contactScene.js` L380–394, L456–460, L525–537 | Callouts say `"골드 포고핀 소켓 & 가이드 프레임"` / `"수직 소켓 월 & 골드 포고핀"`; `pogoPinGroups` drop rigidly in `-Y`; status says `"BGA-포고핀 밀착"` | Update callouts to **`"ISC 실리콘 러버 소켓 (iSC · Ni/Au 도전성 칼럼 + PI 프레임)"`** and **`"수직 ISC 실리콘 러버 소켓 월 & 가이드 프레임"`**; animate **Z-axis elastic compression (`scale.y = 1 - seat * 0.22`)** of both the silicone elastomer sheet and embedded Ni/Au columns; update status label to **`"2. 컴플라이언스 스프링 가압 · BGA-ISC 실리콘 러버 밀착"`**; update `future` cleaner comment/label to **`"인시츄 러버 패드 광학검사 · 비연마/저출력 선택 세정"`**. |
| **3** | `src/ui/detailScenes/zoneContent.js` L112–138 (`contact`) & L176 (`test-tray`) | Calls contactor `"Pogo Socket"` / `"골드 포고핀 소켓"` (`20~40gf`); zero mention of ISC Co., Ltd. or Conductive Silicone Rubber (`iSC`) | Update `contact.titleEn` to **`Pusher · Match Plate · Floating Insert · ISC Rubber Socket (iSC) · Hi-Fix/TIU`**; update `summaryKo`, `specChips`, `legend[3]`, `steps[1]`, and `test-tray.legend[4]` to feature **ISC `iSC` 도전성 실리콘 러버 소켓 (`0.3~1.0mm` 초단경로 · 수직 자기배열 Ni/Au 입자 칼럼 · PI 보강 필름 · `10~25gf/ball` 무손상 접촉 · 512P `6~32 kN`)**, explicitly contrasting with Pogo-Pin (`iSP`: `2~5mm`, `20~40gf`, 고워페이지/로직용) and citing ISC patents (`KR101366171B1`, `CN104884964A`). |
| **4** | `src/models/m6242p/thermalTestSite.js` L350–380 & `src/models/sth5800/thermalTestChambers.js` L395–425 | Renders the 512P (`32×16`) socket matrix as bare tall gold boxes (`0.020` / `0.014` thick) directly on the PCB with no silicone elastomer pad bed or socket guide frame | Add a **low-profile translucent smoky-silicone elastomer interposer mat (`h=0.008`) + amber PI frame border + machined metallic Socket Guide perimeter** beneath/around the `32×16` gold Ni/Au conductive column matrix on both M6242P (horizontal bottom-up) and STH-5800 (90° vertical wall) so the 512P ISC rubber socket silhouette is visually unmistakable even on the full machine! |
| **5** | `src/data/handlerSpecs.js` (`m6242p-test-site-contact`, `sth5800-test-site-chamber`, `HANDLER_ENCYCLOPEDIA`) | Only references `"Hi-Fix 소켓 보드"` / `"소켓 월"` and generic `15~35 gf/pin` without naming ISC or contrasting Rubber vs Pogo | Add **`소켓 사양: ISC 도전성 실리콘 러버 소켓 (iSC · 0.5~1.0mm · 10~25gf/ball · 무손상 고속 20~40+GHz) [메모리 양산 주력]`** to both machine `test-site` spec cards, and add a dedicated encyclopedia entry **`ISC 실리콘 러버 소켓(iSC) vs 포고핀 소켓(iSP)`** under `mechanical` with exact 512P force/stroke/bandwidth/cleaning differences. |

---

## 4. Consolidated Reference & Patent Index

1. **ISC Co., Ltd. Official Product Portal (`isc21.kr` / `iscintl21.com`)**: `iSC` Silicone Rubber Test Socket, `iSC-WiDER` (`WiDER-G`, `WiDER-Coax`, `WiDER-FLEX`, `WiDER-Max`), `iSP` Spring Probe / MEMS Pyramid PIN, `iSB` Burn-In Socket portfolios (`[ISC 공식 확인]`).
2. **SKC / ISC Corporate IR & Equity Research Briefs (SKC, Mirae Asset, WK Investment, 2023–2025)**: Global #1 silicone rubber socket market position, `iSC` vs `iSP` structural comparison (0.5–1.0 mm vs 2–5 mm thickness, zero ball damage, up to 224 Gbps, mass-molding cost advantage, Absolics glass substrate synergy `WiDER-G`) (`[ISC 공식/IR 확인]`).
3. **ISC Co., Ltd. Patent `KR101366171B1` & `KR101266124B1`**: *Test socket having high-density conductive part and method for manufacturing the same* (magnetic-aligned Ni/Au conductive particle columns in silicone elastomer) (`[ISC 특허 확인]`).
4. **ISC Co., Ltd. Patent `KR101593936B1`**: *Silicone rubber connector* (high-power thermal dissipation conductive elastomer formulation) (`[ISC 특허 확인]`).
5. **ISC Co., Ltd. Patent `KR101418590B1` & `WO2017082510A1`**: *Wired contact rubber / Test socket including conductive wire in conductive silicone rubber* (`[ISC 특허 확인]`).
6. **ISC Co., Ltd. Patent `CN104884964A` (Int'l Family)**: *Test socket and socket member* (Polyimide / rigid polymer reinforcement bonded to silicone elastomer for pitch & guide-hole stability) (`[ISC 특허 확인]`).
7. **ISC Co., Ltd. Patent `KR101493898B1` & `WO2024025237A1`**: *Contactor for semiconductor test apparatus* / *Inspection connector* (modular socket housing & precision guide frame assemblies) (`[ISC 특허 확인]`).
8. **TestConX / Chip Scale Review / Semiconductor Engineering**: Pressure Conductive Rubber (PCR) vs. Pogo Pin trade-offs — solder ball witness marks ("No Ball Damage" on PCR vs. crown indentation on pogo), CRES drift, warpage stroke sensitivity (`0.15–0.25 mm` vs `0.35–0.60 mm`), and non-abrasive elastomer cleaning vs. modular pad replacement (`[업계 표준]`).
