import * as THREE from 'three';

/**
 * Shared 4-Tier Mechatronics Upgrade Helpers & Material Resolver for Advantest M6242P.
 *
 * Reads `simState?.activeTiers || simState?.mechatronicsTiers?.m6242p` and resolves
 * `sharedMaterials.upgrade` (falling back safely to locally owned PBR materials
 * disposed cleanly on model teardown).
 */

export const DEFAULT_TIERS = Object.freeze({
  gantry_drive: 'baseline',
  nozzle_z_pitch: 'baseline',
  vacuum_valve_sensor: 'baseline',
  preciser_align: 'baseline',
  vision_autoteach: 'baseline',
  pusher_press_loadcell: 'baseline',
  thermal_sensor_atc: 'baseline',
  dewpoint_n2_purge: 'baseline',
  tray_optical_laser: 'baseline',
  traceability_rfid_2d: 'baseline',
});

/**
 * Returns the active 10-module tier map for M6242P.
 */
export function getM6242PTiers(simState) {
  const src = simState?.activeTiers || simState?.mechatronicsTiers?.m6242p;
  return src && typeof src === 'object' ? src : DEFAULT_TIERS;
}

/**
 * Returns the tier string ('removed' | 'baseline' | 'available' | 'future') for a module key.
 */
export function getTier(tiers, key) {
  const v = tiers?.[key];
  if (v === 'removed' || v === 'baseline' || v === 'available' || v === 'future') return v;
  return 'baseline';
}

/**
 * Computes dominant tier across all 10 modules (for chassis accent / scan-pulse tinting).
 */
export function getDominantTier(tiers) {
  let future = 0;
  let available = 0;
  let removed = 0;
  for (const k of Object.keys(DEFAULT_TIERS)) {
    const t = getTier(tiers, k);
    if (t === 'future') future++;
    else if (t === 'available') available++;
    else if (t === 'removed') removed++;
  }
  if (future >= 3) return 'future';
  if (available >= 3 && available >= removed) return 'available';
  if (removed >= 3) return 'removed';
  if (future > 0) return 'future';
  if (available > 0) return 'available';
  if (removed > 0) return 'removed';
  return 'baseline';
}

/**
 * Resolves `sharedMaterials.upgrade` PBR materials with safe local fallbacks
 * so M6242P upgrade visuals always render crisply with zero undefined material errors.
 */
export function resolveUpgradeMaterials(sharedMaterials) {
  const ext = sharedMaterials?.upgrade || {};
  const ownedFallbacks = [];

  function pick(key, factory) {
    if (ext[key]) return ext[key];
    const m = factory();
    ownedFallbacks.push(m);
    return m;
  }

  const mats = {
    maglevDeck: pick('maglevDeck', () =>
      new THREE.MeshStandardMaterial({
        color: 0x1e1b4b,
        emissive: new THREE.Color(0x312e81),
        emissiveIntensity: 0.45,
        metalness: 0.72,
        roughness: 0.22,
      })
    ),
    maglevCoil: pick('maglevCoil', () =>
      new THREE.MeshStandardMaterial({
        color: 0x7c3aed,
        emissive: new THREE.Color(0x8b5cf6),
        emissiveIntensity: 0.95,
        metalness: 0.65,
        roughness: 0.24,
      })
    ),
    maglevPlasma: pick('maglevPlasma', () =>
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
    piezoViolet: pick('piezoViolet', () =>
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: new THREE.Color(0x6d28d9),
        emissiveIntensity: 0.55,
        metalness: 0.76,
        roughness: 0.20,
      })
    ),
    availableEmerald: pick('availableEmerald', () =>
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: new THREE.Color(0x059669),
        emissiveIntensity: 0.42,
        metalness: 0.62,
        roughness: 0.24,
      })
    ),
    availableGlow: pick('availableGlow', () =>
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: new THREE.Color(0x10b981),
        emissiveIntensity: 1.5,
        metalness: 0.15,
        roughness: 0.20,
      })
    ),
    removedSteel: pick('removedSteel', () =>
      new THREE.MeshStandardMaterial({
        color: 0x525864,
        metalness: 0.35,
        roughness: 0.78,
      })
    ),
    removedWarning: pick('removedWarning', () =>
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xdc2626),
        emissiveIntensity: 1.35,
        metalness: 0.15,
        roughness: 0.28,
      })
    ),
    ceramicWhite: pick('ceramicWhite', () =>
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: new THREE.Color(0xe0f2fe),
        emissiveIntensity: 0.12,
        metalness: 0.06,
        roughness: 0.16,
      })
    ),
    tecCopper: pick('tecCopper', () =>
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        emissive: new THREE.Color(0x7c2d12),
        emissiveIntensity: 0.22,
        metalness: 0.88,
        roughness: 0.22,
      })
    ),
    laserViolet: pick('laserViolet', () =>
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
    laserCyan: pick('laserCyan', () =>
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
    hologramGrid: pick('hologramGrid', () =>
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        wireframe: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    ),
  };

  return {
    ...mats,
    dispose() {
      for (const m of ownedFallbacks) m.dispose();
    },
  };
}
