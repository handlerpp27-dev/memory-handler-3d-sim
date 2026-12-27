import * as THREE from 'three';
import { getModulesForMachine } from '../../data/handlerSpecs.js';
import { buildExteriorEnclosure } from './enclosure.js';
import {
  buildLoaderStocker,
  buildLoadComplexArm,
  buildTestTrayShuttle,
  buildAlignVisionUnit,
  buildUnloadComplexArm,
  buildUnloaderBinStocker,
} from './frontHandling.js';
import {
  buildSoakChamber,
  buildTestSiteContact,
  buildPusherMatchKit,
  buildDesoakChamber,
} from './thermalTestSite.js';
import {
  buildTesterDocking,
  buildThermalUtilityUnit,
  buildControlHmiSafety,
} from './dockingUtilityControl.js';

/**
 * Builds the complete, mechanically faithful, interactive 3D HandlerModel for the
 * **Advantest M6242P Dynamic Memory Test Handler** (42,200 UPH · 512P · -10~+100°C / -40~+125°C).
 *
 * Envelope: 3.80m (W) × 2.15m (H) × 1.96m (D), floor Y=0, front +Z, centered X=0, Z=0.
 * Registers all 14 non-overlapping clickable modules synchronized with `handlerSpecs.js`
 * and `docs/m6242p-spec.md`.
 *
 * @param {object} sharedMaterials - Shared PBR material library from `createSharedMaterials()`
 */
export function buildM6242PModel(sharedMaterials) {
  const group = new THREE.Group();
  group.name = 'Advantest_M6242P_Root';

  // Build all 14 non-overlapping modules
  const builtModules = [
    buildLoaderStocker(sharedMaterials),       // 01. loader-stocker
    buildLoadComplexArm(sharedMaterials),      // 02. load-complex-arm
    buildTestTrayShuttle(sharedMaterials),     // 03. test-tray-shuttle
    buildAlignVisionUnit(sharedMaterials),     // 04. align-vision-unit
    buildSoakChamber(sharedMaterials),         // 05. soak-chamber
    buildTestSiteContact(sharedMaterials),     // 06. test-site-contact
    buildPusherMatchKit(sharedMaterials),      // 07. pusher-match-kit
    buildTesterDocking(sharedMaterials),       // 08. tester-docking
    buildDesoakChamber(sharedMaterials),       // 09. desoak-chamber
    buildUnloadComplexArm(sharedMaterials),    // 10. unload-complex-arm
    buildUnloaderBinStocker(sharedMaterials),  // 11. unloader-bin-stocker
    buildThermalUtilityUnit(sharedMaterials),  // 12. thermal-utility-unit
    buildControlHmiSafety(sharedMaterials),    // 13. control-hmi-safety
    buildExteriorEnclosure(sharedMaterials),   // 14. exterior-enclosure (isEnclosure: true)
  ];

  // Index built modules by bare specId
  const builtBySpecId = new Map();
  for (const mod of builtModules) {
    builtBySpecId.set(mod.id, mod);
    group.add(mod.object3D);
  }

  // Register all 14 canonical components against handlerSpecs.js metadata
  const specCatalog = getModulesForMachine('m6242p');
  const components = [];
  const objectById = new Map();

  for (const meta of specCatalog) {
    const built = builtBySpecId.get(meta.specId);
    if (!built) continue;

    components.push({
      id: meta.id,
      object3D: built.object3D,
      labelAnchor: meta.labelAnchor,
      meta,
      explodedOffset: meta.explodeOffset,
      isEnclosure: Boolean(built.isEnclosure || meta.specId === 'exterior-enclosure'),
    });
    objectById.set(meta.id, built.object3D);
    objectById.set(meta.specId, built.object3D);
  }

  const tmpBox = new THREE.Box3();
  let wallElapsed = 0;

  // Modules that always stay visually responsive even when mechanical cycle is paused
  // (signal tower, HMI live telemetry, thermal glow/airflow, LN2 frost, docking actuator, vision auto-teaching)
  const alwaysActiveIds = new Set([
    'soak-chamber',
    'desoak-chamber',
    'test-site-contact',
    'pusher-match-kit',
    'tester-docking',
    'thermal-utility-unit',
    'control-hmi-safety',
    'align-vision-unit',
    'exterior-enclosure',
  ]);

  return {
    id: 'm6242p',
    group,
    components,

    /**
     * Drives continuous 9-stage kinematics across `simState.cyclePhase` (0..1),
     * while keeping signal tower, thermal glow, HMI telemetry, vision auto-teaching,
     * and T5503HS docking/undocking smoothly animated even when paused.
     */
    update(dt, simState) {
      const safeDt = Math.min(dt, 0.1);
      wallElapsed += safeDt;

      const playing = simState?.playing ?? true;
      const emo = simState?.emoStop ?? false;
      const docked = simState?.docked ?? true;
      const speed = simState?.speed ?? 1.0;
      const mechanicalRunning = playing && !emo && docked;
      const mechDt = mechanicalRunning ? safeDt * speed : 0;

      for (const mod of builtModules) {
        if (!mod.update) continue;
        if (alwaysActiveIds.has(mod.id)) {
          mod.update(safeDt, simState, wallElapsed);
        } else {
          // Front handling kinematics still update positions from cyclePhase (so jumping
          // stages while paused updates the 3D pose immediately!) with dt scaled cleanly.
          mod.update(mechDt, simState, wallElapsed);
        }
      }
    },

    setViewMode(_mode) {
      // SceneManager handles smooth cutaway fading & exploded-view interpolation
    },

    getModuleBounds(id) {
      const obj = objectById.get(id);
      if (!obj) return null;
      return tmpBox.setFromObject(obj).clone();
    },

    dispose() {
      for (const mod of builtModules) {
        mod.dispose?.();
      }
      const disposedGeos = new Set();
      group.traverse((child) => {
        if (child.isMesh && child.geometry && !disposedGeos.has(child.geometry)) {
          disposedGeos.add(child.geometry);
          child.geometry.dispose();
        }
      });
    },
  };
}
