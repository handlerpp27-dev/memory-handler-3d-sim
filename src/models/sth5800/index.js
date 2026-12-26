import * as THREE from 'three';
import { getModulesForMachine } from '../../data/handlerSpecs.js';
import { buildEnclosureModule } from './enclosure.js';
import {
  buildInputLoaderModule,
  buildInputPickerModule,
  buildOutputPickerModule,
  buildOutputUnloaderModule,
} from './loadingHandling.js';
import {
  buildTestTrayLoopModule,
  buildVisionAutoTeachModule,
} from './carrierVision.js';
import {
  buildSoakChamberModule,
  buildTestSiteChamberModule,
  buildPusherMatchPlateModule,
  buildDesoakChamberModule,
} from './thermalTestChambers.js';
import {
  buildVerticalDockingModule,
  buildThermalUtilityModule,
  buildControlHmiModule,
} from './dockingUtilityControl.js';

/**
 * Builds the complete, high-detail, 14-module interactive 3D HandlerModel for the
 * SEMES STH-5800 Memory Package Test Handler (512P · 29,000 UPH @ 3BIN · -60°C~+160°C ·
 * Vision Auto-Teaching · Vertical Head Docking System).
 *
 * Coordinate convention:
 *   Floor Y = 0, front facing +Z, main chassis centered at X = 0, Z = 0
 *   Main envelope: 3.60m (W) × 2.20m (H) × 1.90m (D)
 *
 * @param {object} sharedMaterials - Output of `createSharedMaterials()`
 * @returns {object} HandlerModel contract
 */
export function buildSTH5800Model(sharedMaterials) {
  const group = new THREE.Group();
  group.name = 'SEMES_STH5800_Root';

  const disposables = {
    materials: [],
    textures: [],
    controllers: [],
  };

  // Instantiate all 14 non-overlapping mechanical & optical subsystems
  const subModules = {
    'enclosure-safety': buildEnclosureModule(sharedMaterials, disposables),
    'input-loader': buildInputLoaderModule(sharedMaterials, disposables),
    'input-picker': buildInputPickerModule(sharedMaterials, disposables),
    'test-tray-loop': buildTestTrayLoopModule(sharedMaterials, disposables),
    'vision-autoteach': buildVisionAutoTeachModule(sharedMaterials, disposables),
    'soak-chamber': buildSoakChamberModule(sharedMaterials, disposables),
    'test-site-chamber': buildTestSiteChamberModule(sharedMaterials, disposables),
    'pusher-matchplate': buildPusherMatchPlateModule(sharedMaterials, disposables),
    'vertical-docking': buildVerticalDockingModule(sharedMaterials, disposables),
    'desoak-chamber': buildDesoakChamberModule(sharedMaterials, disposables),
    'output-picker': buildOutputPickerModule(sharedMaterials, disposables),
    'output-unloader': buildOutputUnloaderModule(sharedMaterials, disposables),
    'thermal-utility': buildThermalUtilityModule(sharedMaterials, disposables),
    'control-hmi': buildControlHmiModule(sharedMaterials, disposables),
  };

  const catalogModules = getModulesForMachine('sth5800');
  const components = [];
  const objectById = new Map();
  const updaters = [];

  for (const meta of catalogModules) {
    const built = subModules[meta.specId];
    if (!built) continue;

    const obj = built.group;
    obj.userData.moduleId = meta.id;
    obj.userData.specId = meta.specId;
    obj.traverse((child) => {
      child.userData.moduleId = meta.id;
      child.userData.specId = meta.specId;
    });

    group.add(obj);

    const isEnclosure = meta.specId === 'enclosure-safety';
    components.push({
      id: meta.id,
      object3D: obj,
      labelAnchor: meta.labelAnchor,
      meta,
      explodedOffset: meta.explodeOffset,
      isEnclosure,
    });

    objectById.set(meta.id, obj);
    objectById.set(meta.specId, obj);

    if (typeof built.update === 'function') {
      updaters.push(built.update);
    }
  }

  const tmpBox = new THREE.Box3();
  let currentViewMode = 'cutaway';

  return {
    id: 'sth5800',
    group,
    components,

    update(dt, simState) {
      const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
      for (let i = 0; i < updaters.length; i++) {
        updaters[i](safeDt, simState);
      }
    },

    setViewMode(mode) {
      currentViewMode = mode;
      // SceneManager smoothly interpolates cutaway opacity (via tagEnclosure) & explodedOffset.
      // Return current mode awareness if needed later.
      void currentViewMode;
    },

    getModuleBounds(id) {
      const obj = objectById.get(id);
      if (!obj) return null;
      return tmpBox.setFromObject(obj).clone();
    },

    dispose() {
      for (const ctrl of disposables.controllers) {
        ctrl.dispose?.();
      }
      for (const tex of disposables.textures) {
        tex.dispose?.();
      }
      for (const mat of disposables.materials) {
        mat.dispose?.();
      }
      group.traverse((child) => {
        if (child.isMesh && child.geometry) {
          child.geometry.dispose();
        }
      });
    },
  };
}
