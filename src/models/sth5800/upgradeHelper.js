import * as THREE from 'three';

/**
 * Shared helper for resolving live `mechatronicsTiers` on SEMES STH-5800
 * and providing high-contrast PBR materials (consuming `sharedMaterials.upgrade`
 * when present, with safe locally-disposed fallbacks).
 */

export function getSTHTiers(simState) {
  return simState?.activeTiers || simState?.mechatronicsTiers?.sth5800 || {};
}

export function getTier(simState, key) {
  const tiers = getSTHTiers(simState);
  const val = tiers[key];
  if (val === 'removed' || val === 'available' || val === 'future') return val;
  return 'baseline';
}

export function getAppliedAt(simState) {
  return simState?.appliedAt ?? simState?.mechatronicsAppliedAt?.sth5800 ?? 0;
}

/**
 * Returns a consistent dictionary of upgrade PBR materials.
 * Any material created locally as a fallback is pushed to `disposables.materials`
 * so `dispose()` stays 100% leak-free.
 */
export function resolveUpgradeMaterials(sharedMaterials, disposables) {
  const ext = sharedMaterials?.upgrade || {};
  const cache = {};

  const pick = (key, factory) => {
    if (ext[key]) {
      cache[key] = ext[key];
      return;
    }
    const mat = factory();
    disposables.materials.push(mat);
    cache[key] = mat;
  };

  pick('maglevDeck', () => new THREE.MeshStandardMaterial({
    color: 0x161b2e,
    metalness: 0.62,
    roughness: 0.28,
    emissive: new THREE.Color(0x1e1b4b),
    emissiveIntensity: 0.35,
  }));
  pick('maglevCoil', () => new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    metalness: 0.55,
    roughness: 0.24,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 0.95,
  }));
  pick('maglevPlasma', () => new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  pick('piezoViolet', () => new THREE.MeshStandardMaterial({
    color: 0x6d28d9,
    metalness: 0.72,
    roughness: 0.22,
    emissive: new THREE.Color(0x8b5cf6),
    emissiveIntensity: 0.75,
  }));
  pick('availableEmerald', () => new THREE.MeshStandardMaterial({
    color: 0x059669,
    metalness: 0.58,
    roughness: 0.26,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.55,
  }));
  pick('availableGlow', () => new THREE.MeshStandardMaterial({
    color: 0x34d399,
    metalness: 0.12,
    roughness: 0.20,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 1.55,
  }));
  pick('removedSteel', () => new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.35,
    roughness: 0.68,
  }));
  pick('removedWarning', () => new THREE.MeshStandardMaterial({
    color: 0xef4444,
    metalness: 0.14,
    roughness: 0.28,
    emissive: new THREE.Color(0xef4444),
    emissiveIntensity: 1.45,
  }));
  pick('ceramicWhite', () => new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    metalness: 0.08,
    roughness: 0.16,
  }));
  pick('tecCopper', () => new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.22,
    emissive: new THREE.Color(0x7c2d12),
    emissiveIntensity: 0.28,
  }));
  pick('laserViolet', () => new THREE.MeshBasicMaterial({
    color: 0xa855f7,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  pick('laserCyan', () => new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  pick('hologramGrid', () => new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.42,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));

  return cache;
}
