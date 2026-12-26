import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA_PRESETS, COMPARE_OFFSETS, getModuleById, getModuleBySpecId } from '../data/handlerSpecs.js';

/**
 * SceneManager manages the Three.js WebGLRenderer, bright-dark cleanroom
 * industrial studio lighting & PMREM environment, adaptive cleanroom floor,
 * OrbitControls with smooth camera fly-to, multi-machine mounting
 * ('m6242p' | 'sth5800' | 'compare'), raycast hover/selection across active
 * models, cutaway/exploded view modes, and 3D-to-2D label projection.
 */
export class SceneManager {
  /**
   * @param {object} options
   * @param {HTMLCanvasElement} options.canvas
   * @param {object} [options.simState]
   * @param {(id: string|null, meta: object|null) => void} [options.onSelect]
   * @param {(id: string|null, meta: object|null, screenPos: {x:number,y:number}|null) => void} [options.onHover]
   * @param {(dt: number, simState: object) => void} [options.onFrame]
   */
  constructor({ canvas, simState = null, onSelect = null, onHover = null, onFrame = null }) {
    if (!canvas) {
      throw new Error('SceneManager requires a valid <canvas> element.');
    }

    this.canvas = canvas;
    this.simState = simState;
    this.onSelect = onSelect;
    this.onHover = onHover;
    this.onFrame = onFrame;

    // Multi-machine registry: machineId ('m6242p' | 'sth5800') -> record
    this.machines = new Map();
    this.activeMachineMode = 'm6242p'; // 'm6242p' | 'sth5800' | 'compare'

    // Component registry across all registered machines
    this.components = new Map();
    this.claimedMaterials = new WeakSet();
    this.hoveredId = null;
    this.selectedId = null;

    // View mode state
    this.viewMode = 'cutaway';
    this.cutawayFactor = 1;
    this.explodeFactor = 0;

    // Animation loop & updatables
    this.clock = new THREE.Clock();
    this.updatables = new Set();
    this.rafId = null;
    this.disposed = false;

    // Smooth camera fly-to state
    this.cameraTransition = null;

    // Raycaster & pointer tracking
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerActive = false;

    // Reusable scratch math objects
    this._tmpVec3 = new THREE.Vector3();
    this._tmpVec3B = new THREE.Vector3();
    this._tmpBox = new THREE.Box3();
    this._tmpSize = new THREE.Vector3();
    this._tmpCenter = new THREE.Vector3();
    this._tmpColor = new THREE.Color();

    this._initRenderer();
    this._initSceneAndEnvironment();
    this._initCameraAndControls();
    this._initCleanroomFloor();
    this._bindEvents();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const { width, height } = this._getViewportSize();
    this.renderer.setSize(width, height, false);
  }

  _getViewportSize() {
    const parent = this.canvas.parentElement;
    const width = Math.max(1, parent ? parent.clientWidth : window.innerWidth);
    const height = Math.max(1, parent ? parent.clientHeight : window.innerHeight);
    return { width, height };
  }

  _initSceneAndEnvironment() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0d1524);
    this.scene.fog = new THREE.FogExp2(0x0d1524, 0.022);

    // Procedural cleanroom industrial studio PMREM reflection environment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();
    const envScene = this._buildProceduralStudioEnvScene();
    this.envRenderTarget = pmremGenerator.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    // Bright-dark cleanroom studio 3-point + hemisphere light rig
    this.hemiLight = new THREE.HemisphereLight(0xe6f0ff, 0x1e293b, 1.0);
    this.hemiLight.position.set(0, 14, 0);
    this.scene.add(this.hemiLight);

    // Overhead key light bank
    this.keyLight = new THREE.DirectionalLight(0xf8fafc, 1.95);
    this.keyLight.position.set(6.5, 11.0, 7.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1.0;
    this.keyLight.shadow.camera.far = 28.0;
    this._configureShadowBounds(false);
    this.keyLight.shadow.bias = -0.0004;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Cool fill light
    this.fillLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    this.fillLight.position.set(-7.5, 5.5, 4.8);
    this.scene.add(this.fillLight);

    // Crisp rim light highlighting rear vertical docking & chassis silhouette
    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.78);
    this.rimLight.position.set(-1.5, 6.0, -8.5);
    this.scene.add(this.rimLight);

    // Front operator bounce light
    this.frontBounce = new THREE.PointLight(0xe0f2fe, 0.6, 16, 1.4);
    this.frontBounce.position.set(0.0, 2.4, 4.8);
    this.scene.add(this.frontBounce);
  }

  _configureShadowBounds(isCompare) {
    const cam = this.keyLight.shadow.camera;
    if (isCompare) {
      cam.left = -8.6;
      cam.right = 8.6;
      cam.top = 6.2;
      cam.bottom = -6.2;
    } else {
      cam.left = -4.6;
      cam.right = 4.6;
      cam.top = 4.6;
      cam.bottom = -4.6;
    }
    cam.updateProjectionMatrix();
  }

  _buildProceduralStudioEnvScene() {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0f172a);

    // Overhead cleanroom LED light panels for realistic brushed-metal & glass reflections
    const panelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const panelGeo = new THREE.PlaneGeometry(14, 2.4);
    for (const z of [-4.8, 0, 4.8]) {
      const panel = new THREE.Mesh(panelGeo, panelMat);
      panel.position.set(0, 8.5, z);
      panel.rotation.x = Math.PI / 2;
      envScene.add(panel);
    }

    const sideGeo = new THREE.PlaneGeometry(12, 3.2);
    const leftStrip = new THREE.Mesh(sideGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    leftStrip.position.set(-12, 3.8, 0);
    leftStrip.rotation.y = Math.PI / 2;
    envScene.add(leftStrip);

    const rightStrip = new THREE.Mesh(sideGeo, new THREE.MeshBasicMaterial({ color: 0x60a5fa }));
    rightStrip.position.set(12, 3.8, 0);
    rightStrip.rotation.y = -Math.PI / 2;
    envScene.add(rightStrip);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(32, 32),
      new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    floor.position.set(0, -1, 0);
    floor.rotation.x = -Math.PI / 2;
    envScene.add(floor);

    return envScene;
  }

  _initCameraAndControls() {
    const { width, height } = this._getViewportSize();
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 120);
    const overview = CAMERA_PRESETS.overview;
    this.camera.position.set(...overview.position);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.set(...overview.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.78;
    this.controls.zoomSpeed = 0.92;
    this.controls.panSpeed = 0.78;
    this.controls.minDistance = 1.1;
    this.controls.maxDistance = 24.0;
    this.controls.maxPolarAngle = Math.PI * 0.488;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.7;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.cameraTransition = null;
    });
  }

  _createBayPerimeter(centerX, width = 4.5, depth = 3.55, zOffset = -0.4, colorHex = 0xfacc15) {
    const halfW = width * 0.5;
    const minX = centerX - halfW;
    const maxX = centerX + halfW;
    const minZ = zOffset - depth * 0.5;
    const maxZ = zOffset + depth * 0.5;
    const pts = [
      new THREE.Vector3(minX, 0.006, minZ),
      new THREE.Vector3(maxX, 0.006, minZ),
      new THREE.Vector3(maxX, 0.006, maxZ),
      new THREE.Vector3(minX, 0.006, maxZ),
      new THREE.Vector3(minX, 0.006, minZ),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.46,
    });
    return new THREE.Line(geo, mat);
  }

  _initCleanroomFloor() {
    const floorGroup = new THREE.Group();
    floorGroup.name = 'CleanroomStudioFloor';

    // Procedural cleanroom raised-floor perforated tile texture
    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 256;
    tileCanvas.height = 256;
    const ctx = tileCanvas.getContext('2d');

    ctx.fillStyle = '#111a2b';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 254, 254);

    // Subtle air-return perforation dots
    ctx.fillStyle = 'rgba(56, 189, 248, 0.075)';
    for (let x = 20; x < 244; x += 24) {
      for (let y = 20; y < 244; y += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tileTexture = new THREE.CanvasTexture(tileCanvas);
    tileTexture.wrapS = THREE.RepeatWrapping;
    tileTexture.wrapT = THREE.RepeatWrapping;
    tileTexture.repeat.set(48, 48);
    tileTexture.colorSpace = THREE.SRGBColorSpace;
    tileTexture.anisotropy = 8;

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(48, 48),
      new THREE.MeshStandardMaterial({
        map: tileTexture,
        roughness: 0.72,
        metalness: 0.18,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    // Subtle technical cleanroom grid
    const grid = new THREE.GridHelper(32, 64, 0x1e3a5f, 0x17253b);
    grid.position.y = 0.002;
    grid.material.transparent = true;
    grid.material.opacity = 0.4;
    floorGroup.add(grid);

    // Radial soft ambient floor glow
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const gctx = glowCanvas.getContext('2d');
    const grad = gctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
    grad.addColorStop(0.55, 'rgba(14, 165, 233, 0.05)');
    grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 256, 256);

    const glowTex = new THREE.CanvasTexture(glowCanvas);
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    // Single-machine floor bay markings
    this.singleBayGroup = new THREE.Group();
    this.singleBayGroup.add(this._createBayPerimeter(0, 4.7, 3.55, -0.4, 0xfacc15));
    const singleGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 5.8), glowMat);
    singleGlow.rotation.x = -Math.PI / 2;
    singleGlow.position.set(0.1, 0.004, -0.35);
    this.singleBayGroup.add(singleGlow);
    floorGroup.add(this.singleBayGroup);

    // Dual comparison floor bay markings (M6242P @ X=-3.4 crimson accent, STH-5800 @ X=+3.4 blue accent)
    this.compareBayGroup = new THREE.Group();
    this.compareBayGroup.visible = false;
    this.compareBayGroup.add(this._createBayPerimeter(COMPARE_OFFSETS.m6242p, 4.5, 3.55, -0.4, 0xf43f5e));
    this.compareBayGroup.add(this._createBayPerimeter(COMPARE_OFFSETS.sth5800, 4.6, 3.55, -0.4, 0x38bdf8));

    // Center comparison divider line
    const divGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.007, -2.6),
      new THREE.Vector3(0, 0.007, 2.0),
    ]);
    const divLine = new THREE.Line(
      divGeo,
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 })
    );
    this.compareBayGroup.add(divLine);

    const dualGlow = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6.2), glowMat);
    dualGlow.rotation.x = -Math.PI / 2;
    dualGlow.position.set(0, 0.004, -0.35);
    this.compareBayGroup.add(dualGlow);
    floorGroup.add(this.compareBayGroup);

    this.floorGroup = floorGroup;
    this.scene.add(floorGroup);
  }

  _bindEvents() {
    this._onResize = () => this.resize();
    this._onPointerMove = (e) => this._handlePointerMove(e);
    this._onPointerDown = (e) => this._handlePointerDown(e);
    this._onPointerUp = (e) => this._handlePointerUp(e);
    this._onPointerLeave = () => this._clearHover();

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
    this.canvas.addEventListener('pointerleave', this._onPointerLeave);
  }

  resize() {
    if (this.disposed) return;
    const { width, height } = this._getViewportSize();
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  /**
   * Registers a HandlerModel instance ('m6242p' or 'sth5800') built by its specialist.
   * Automatically attaches `handlerModel.group` to the scene, registers all of its
   * `components` for raycasting/highlight/labels, and collects cutaway/explode targets.
   *
   * @param {'m6242p'|'sth5800'} machineId
   * @param {object} handlerModel - { id, group, components, update, setViewMode, getModuleBounds, dispose }
   */
  registerMachine(machineId, handlerModel) {
    if (!machineId || !handlerModel || !handlerModel.group) {
      throw new Error(`Invalid HandlerModel passed to registerMachine("${machineId}").`);
    }

    // Remove previous instance if re-registered
    if (this.machines.has(machineId)) {
      this.unregisterMachine(machineId);
    }

    const group = handlerModel.group;
    group.userData.machineId = machineId;
    this.scene.add(group);

    const record = {
      id: machineId,
      model: handlerModel,
      group,
      componentIds: [],
      enclosureMeshes: [],
      explodableObjects: [],
    };
    this.machines.set(machineId, record);

    // Register every component declared by the HandlerModel
    if (Array.isArray(handlerModel.components)) {
      for (const comp of handlerModel.components) {
        if (!comp || !comp.id || !comp.object3D) continue;
        // Normalize bare spec IDs (e.g. 'soak-chamber') into canonical machine-prefixed IDs
        const catalogMeta = getModuleById(comp.id) || getModuleBySpecId(machineId, comp.id);
        const canonicalId = catalogMeta
          ? catalogMeta.id
          : comp.id.startsWith(`${machineId}-`)
            ? comp.id
            : `${machineId}-${comp.id}`;
        const meta = {
          ...(catalogMeta || {}),
          ...(comp.meta || {}),
          id: canonicalId,
          machineId,
          labelAnchor: comp.labelAnchor ?? comp.meta?.labelAnchor ?? catalogMeta?.labelAnchor ?? null,
          explodedOffset:
            comp.explodedOffset ??
            comp.meta?.explodeOffset ??
            comp.meta?.explodedOffset ??
            catalogMeta?.explodeOffset ??
            null,
          isEnclosure: Boolean(comp.isEnclosure),
        };
        this.registerComponent(canonicalId, comp.object3D, meta, machineId);
        record.componentIds.push(canonicalId);
      }
    }

    this._refreshMachineViewModeTargets(record);
    this._applyViewModeToMachine(record, true, true);
    this._syncMachineLayout(false);
    this._viewModeDirty = true;
  }

  unregisterMachine(machineId) {
    const rec = this.machines.get(machineId);
    if (!rec) return;
    for (const compId of rec.componentIds) {
      this.unregisterComponent(compId);
    }
    this.scene.remove(rec.group);
    this.machines.delete(machineId);
  }

  /**
   * Switches between single machine ('m6242p' | 'sth5800') and side-by-side ('compare').
   * @param {'m6242p'|'sth5800'|'compare'} mode
   * @param {{ animateCamera?: boolean }} [options]
   */
  setActiveMachine(mode, { animateCamera = true } = {}) {
    if (mode !== 'm6242p' && mode !== 'sth5800' && mode !== 'compare') return;
    this.activeMachineMode = mode;

    // Clear selection if selected component belongs to a now-hidden machine
    if (this.selectedId) {
      const selRec = this.components.get(this.selectedId);
      if (selRec && mode !== 'compare' && selRec.machineId !== mode) {
        this.selectComponent(null, { focus: false, silent: false });
      }
    }

    this._syncMachineLayout(animateCamera);
  }

  _syncMachineLayout(animateCamera = true) {
    const isCompare = this.activeMachineMode === 'compare';

    for (const [mId, rec] of this.machines.entries()) {
      if (isCompare) {
        rec.group.visible = true;
        rec.group.position.set(COMPARE_OFFSETS[mId] ?? 0, 0, 0);
      } else {
        rec.group.visible = mId === this.activeMachineMode;
        rec.group.position.set(0, 0, 0);
      }
      rec.group.updateMatrixWorld(true);
    }

    this.singleBayGroup.visible = !isCompare;
    this.compareBayGroup.visible = isCompare;
    this._configureShadowBounds(isCompare);

    if (animateCamera) {
      this.setCameraPreset(isCompare ? 'compareOverview' : 'overview', 0.9);
    }
  }

  /**
   * Returns currently visible HandlerModel instances.
   */
  getActiveModels() {
    const list = [];
    for (const [mId, rec] of this.machines.entries()) {
      if (this.activeMachineMode === 'compare' || mId === this.activeMachineMode) {
        list.push(rec.model);
      }
    }
    return list;
  }

  _refreshMachineViewModeTargets(machineRec) {
    machineRec.enclosureMeshes = [];
    machineRec.explodableObjects = [];
    const seenExplodable = new Set();

    machineRec.group.traverse((obj) => {
      if (obj.isMesh && (obj.userData.isEnclosure || obj.userData.cutawayOpacity !== undefined)) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        const matRecords = materials
          .filter(Boolean)
          .map((mat) => ({
            material: mat,
            origOpacity:
              typeof mat.userData._origOpacity === 'number' ? mat.userData._origOpacity : mat.opacity,
            origTransparent:
              typeof mat.userData._origTransparent === 'boolean'
                ? mat.userData._origTransparent
                : mat.transparent,
            origDepthWrite:
              typeof mat.userData._origDepthWrite === 'boolean'
                ? mat.userData._origDepthWrite
                : mat.depthWrite,
            targetOpacity:
              typeof obj.userData.cutawayOpacity === 'number' ? obj.userData.cutawayOpacity : 0.12,
          }));

        for (const r of matRecords) {
          r.material.userData._origOpacity = r.origOpacity;
          r.material.userData._origTransparent = r.origTransparent;
          r.material.userData._origDepthWrite = r.origDepthWrite;
        }
        machineRec.enclosureMeshes.push({ mesh: obj, matRecords });
      }

      const rawOffset = obj.userData.explodedOffset || obj.userData.explodeOffset;
      if (rawOffset && !seenExplodable.has(obj)) {
        seenExplodable.add(obj);
        const offset = rawOffset.isVector3
          ? rawOffset.clone()
          : new THREE.Vector3(rawOffset[0] || 0, rawOffset[1] || 0, rawOffset[2] || 0);
        const basePos = obj.userData._basePosition
          ? obj.userData._basePosition.clone()
          : obj.position.clone();
        obj.userData._basePosition = basePos.clone();
        machineRec.explodableObjects.push({ object: obj, basePos, offset });
      }
    });
  }

  /**
   * Registers an interactive subsystem for raycasting hover/selection,
   * camera focus, floating 3D labels, and exploded/cutaway support.
   */
  registerComponent(id, object3D, meta = {}, machineId = null) {
    if (!id || !object3D) return;
    const resolvedMachineId = machineId || meta.machineId || 'm6242p';

    const meshes = [];
    const emissiveRecords = [];

    object3D.userData.componentId = id;
    object3D.userData.machineId = resolvedMachineId;

    const explodeVec = meta.explodedOffset || meta.explodeOffset;
    if (explodeVec && !object3D.userData.explodedOffset && !object3D.userData.explodeOffset) {
      object3D.userData.explodedOffset = explodeVec;
    }

    if (meta.isEnclosure) {
      object3D.traverse((ch) => {
        if (ch.isMesh && ch.userData.isEnclosure === undefined) {
          ch.userData.isEnclosure = true;
        }
      });
    }

    object3D.traverse((child) => {
      if (!child.userData.componentId) {
        child.userData.componentId = id;
        child.userData.machineId = resolvedMachineId;
      }

      if (child.isMesh && child.userData.componentId === id) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => this._ensureUniqueMaterial(m));
        } else if (child.material) {
          child.material = this._ensureUniqueMaterial(child.material);
        }

        meshes.push(child);
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of mats) {
          if (mat && 'emissive' in mat && mat.emissive) {
            emissiveRecords.push({
              material: mat,
              baseEmissive: mat.emissive.clone(),
              baseIntensity:
                typeof mat.emissiveIntensity === 'number' ? mat.emissiveIntensity : 1.0,
            });
          }
        }
      }
    });

    this.components.set(id, {
      id,
      machineId: resolvedMachineId,
      object3D,
      meta: { ...meta, id, machineId: resolvedMachineId },
      meshes,
      emissiveRecords,
      highlightColor: new THREE.Color(meta.highlightColor || '#38bdf8'),
    });
  }

  _ensureUniqueMaterial(material) {
    if (!material) return material;
    if (this.claimedMaterials.has(material)) {
      const cloned = material.clone();
      this.claimedMaterials.add(cloned);
      return cloned;
    }
    this.claimedMaterials.add(material);
    return material;
  }

  unregisterComponent(id) {
    if (this.hoveredId === id) this.hoveredId = null;
    if (this.selectedId === id) this.selectedId = null;
    this.components.delete(id);
  }

  getComponent(id) {
    return this.components.get(id) || null;
  }

  /**
   * Smoothly flies the camera and OrbitControls target to world-space coordinates.
   */
  focusOn(position, target, duration = 0.85) {
    const toPos = position.isVector3
      ? position.clone()
      : new THREE.Vector3(position[0], position[1], position[2]);
    const toTarget = target.isVector3
      ? target.clone()
      : new THREE.Vector3(target[0], target[1], target[2]);

    this.cameraTransition = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.controls.target.clone(),
      toTarget,
      elapsed: 0,
      duration: Math.max(0.05, duration),
    };
  }

  /**
   * Smoothly focuses the camera on a registered component, automatically accounting
   * for machine world offset in `compare` mode.
   */
  focusOnComponent(id, duration = 0.85) {
    const record = this.components.get(id);
    if (!record) return;

    const machineRec = this.machines.get(record.machineId);
    const offsetX = machineRec ? machineRec.group.position.x : 0;
    const offsetY = machineRec ? machineRec.group.position.y : 0;
    const offsetZ = machineRec ? machineRec.group.position.z : 0;

    const { meta, object3D } = record;
    const camPos = meta.cameraOffset || meta.cameraPos;
    const camTarget = meta.cameraTarget;

    if (camPos && camTarget) {
      this.focusOn(
        [camPos[0] + offsetX, camPos[1] + offsetY, camPos[2] + offsetZ],
        [camTarget[0] + offsetX, camTarget[1] + offsetY, camTarget[2] + offsetZ],
        duration
      );
      return;
    }

    this._tmpBox.setFromObject(object3D);
    if (this._tmpBox.isEmpty()) return;

    this._tmpBox.getCenter(this._tmpCenter);
    this._tmpBox.getSize(this._tmpSize);
    const maxDim = Math.max(this._tmpSize.x, this._tmpSize.y, this._tmpSize.z, 0.65);
    const dist = maxDim * 2.15;

    const localX = this._tmpCenter.x - offsetX;
    const localZ = this._tmpCenter.z - offsetZ;
    const dir = new THREE.Vector3(
      localX >= 0 ? 0.55 : -0.55,
      0.52,
      localZ < -0.45 ? -0.9 : 0.95
    ).normalize();

    const pos = this._tmpCenter.clone().addScaledVector(dir, dist);
    pos.y = Math.max(pos.y, 0.65);
    this.focusOn(pos, this._tmpCenter, duration);
  }

  resetCamera(duration = 0.85) {
    const preset = this.activeMachineMode === 'compare' ? 'compareOverview' : 'overview';
    this.setCameraPreset(preset, duration);
  }

  setCameraPreset(presetName, duration = 0.85) {
    let resolved = presetName;
    if (this.activeMachineMode === 'compare') {
      const compareMap = {
        overview: 'compareOverview',
        front: 'compareFront',
        rearDocking: 'compareRear',
        top: 'compareTop',
      };
      if (compareMap[presetName]) {
        resolved = compareMap[presetName];
      }
    }
    const preset = CAMERA_PRESETS[resolved];
    if (!preset) return;
    this.focusOn(preset.position, preset.target, duration);
  }

  setAutoOrbit(enabled) {
    this.controls.autoRotate = Boolean(enabled);
  }

  /**
   * Programmatically selects a component and updates highlights.
   */
  selectComponent(id, { focus = false, silent = false } = {}) {
    const nextId = id && this.components.has(id) ? id : null;
    const prevId = this.selectedId;
    this.selectedId = nextId;

    if (prevId && prevId !== nextId) {
      this._applyComponentHighlight(prevId);
    }
    if (nextId) {
      this._applyComponentHighlight(nextId);
      if (focus) {
        this.focusOnComponent(nextId);
      }
    }

    if (!silent && this.onSelect) {
      const rec = nextId ? this.components.get(nextId) : null;
      this.onSelect(nextId, rec ? rec.meta : null);
    }
  }

  /**
   * Sets visual view mode ('normal' | 'cutaway' | 'exploded') across all mounted models.
   */
  setViewMode(mode) {
    if (mode !== 'normal' && mode !== 'cutaway' && mode !== 'exploded') return;
    this.viewMode = mode;
    this._viewModeDirty = true;
    for (const rec of this.machines.values()) {
      rec.model.setViewMode?.(mode);
    }
  }

  _applyComponentHighlight(id) {
    const record = this.components.get(id);
    if (!record) return;

    const isSelected = this.selectedId === id;
    const isHovered = this.hoveredId === id;

    for (const item of record.emissiveRecords) {
      const { material, baseEmissive, baseIntensity } = item;
      if (isSelected) {
        this._tmpColor.copy(baseEmissive).lerp(record.highlightColor, 0.72);
        material.emissive.copy(this._tmpColor);
        material.emissiveIntensity = Math.max(baseIntensity, 0.55);
      } else if (isHovered) {
        this._tmpColor.copy(baseEmissive).lerp(record.highlightColor, 0.42);
        material.emissive.copy(this._tmpColor);
        material.emissiveIntensity = Math.max(baseIntensity, 0.32);
      } else {
        material.emissive.copy(baseEmissive);
        material.emissiveIntensity = baseIntensity;
      }
    }
  }

  _updatePointerNdc(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  _isMachineVisible(machineId) {
    return this.activeMachineMode === 'compare' || this.activeMachineMode === machineId;
  }

  _raycastComponents() {
    if (this.components.size === 0) return null;

    const skipGhostedEnclosure = this.viewMode === 'cutaway' || this.cutawayFactor > 0.35;
    const targets = [];

    for (const rec of this.components.values()) {
      if (!this._isMachineVisible(rec.machineId)) continue;
      for (const mesh of rec.meshes) {
        if (!mesh.visible) continue;
        if (skipGhostedEnclosure && mesh.userData.isEnclosure) continue;
        targets.push(mesh);
      }
    }
    if (targets.length === 0) return null;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    for (const hit of hits) {
      const compId = hit.object.userData.componentId;
      if (compId && this.components.has(compId)) {
        return compId;
      }
    }
    return null;
  }

  _handlePointerMove(event) {
    const screenPos = this._updatePointerNdc(event);
    if (event.buttons !== 0) return;

    const hitId = this._raycastComponents();
    if (hitId !== this.hoveredId) {
      const prev = this.hoveredId;
      this.hoveredId = hitId;
      if (prev) this._applyComponentHighlight(prev);
      if (hitId) this._applyComponentHighlight(hitId);
      this.canvas.style.cursor = hitId ? 'pointer' : 'grab';

      if (this.onHover) {
        const rec = hitId ? this.components.get(hitId) : null;
        this.onHover(hitId, rec ? rec.meta : null, hitId ? screenPos : null);
      }
    } else if (hitId && this.onHover) {
      const rec = this.components.get(hitId);
      this.onHover(hitId, rec ? rec.meta : null, screenPos);
    }
  }

  _handlePointerDown(event) {
    if (event.button !== 0) return;
    this.pointerActive = true;
    this.pointerDownPos.x = event.clientX;
    this.pointerDownPos.y = event.clientY;
    if (!this.hoveredId) {
      this.canvas.style.cursor = 'grabbing';
    }
  }

  _handlePointerUp(event) {
    if (!this.pointerActive || event.button !== 0) return;
    this.pointerActive = false;

    const movedPx = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    this.canvas.style.cursor = this.hoveredId ? 'pointer' : 'grab';

    if (movedPx <= 5) {
      this._updatePointerNdc(event);
      const hitId = this._raycastComponents();
      this.selectComponent(hitId, { focus: false, silent: false });
    }
  }

  _clearHover() {
    if (this.hoveredId) {
      const prev = this.hoveredId;
      this.hoveredId = null;
      this._applyComponentHighlight(prev);
      this.canvas.style.cursor = 'grab';
      if (this.onHover) {
        this.onHover(null, null, null);
      }
    }
  }

  /**
   * Projects every visible component's 3D anchor point into 2D canvas CSS coordinates
   * so UIManager can render crisp floating Korean labels in both single and compare modes.
   * @returns {Array<{ id: string, machineId: string, x: number, y: number, visible: boolean, distance: number, meta: object }>}
   */
  getProjectedLabelPositions() {
    const rect = this.canvas.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const results = [];

    for (const rec of this.components.values()) {
      if (!this._isMachineVisible(rec.machineId)) continue;

      const { id, machineId, object3D, meta } = rec;
      const machineRec = this.machines.get(machineId);

      if (meta.labelAnchor) {
        if (meta.labelAnchor.isVector3) {
          this._tmpVec3.copy(meta.labelAnchor);
        } else {
          this._tmpVec3.set(meta.labelAnchor[0], meta.labelAnchor[1], meta.labelAnchor[2]);
        }
        // Apply machine world offset (for compare mode) + current exploded displacement
        if (machineRec) {
          this._tmpVec3.add(machineRec.group.position);
        }
        const rawExp = meta.explodedOffset || meta.explodeOffset;
        if (rawExp && this.explodeFactor > 0.001) {
          this._tmpVec3.x += (rawExp[0] || 0) * this.explodeFactor;
          this._tmpVec3.y += (rawExp[1] || 0) * this.explodeFactor;
          this._tmpVec3.z += (rawExp[2] || 0) * this.explodeFactor;
        }
      } else {
        this._tmpBox.setFromObject(object3D);
        if (this._tmpBox.isEmpty()) continue;
        this._tmpBox.getCenter(this._tmpVec3);
        this._tmpVec3.y = this._tmpBox.max.y + 0.08;
      }

      const distance = this.camera.position.distanceTo(this._tmpVec3);
      this._tmpVec3.project(this.camera);

      const visible =
        this._tmpVec3.z >= -1 &&
        this._tmpVec3.z <= 1 &&
        this._tmpVec3.x >= -1.04 &&
        this._tmpVec3.x <= 1.04 &&
        this._tmpVec3.y >= -1.04 &&
        this._tmpVec3.y <= 1.04;

      results.push({
        id,
        machineId,
        x: (this._tmpVec3.x * 0.5 + 0.5) * width,
        y: (-this._tmpVec3.y * 0.5 + 0.5) * height,
        visible,
        distance,
        meta,
      });
    }
    return results;
  }

  // Compatibility alias
  getComponentScreenPositions() {
    return this.getProjectedLabelPositions();
  }

  addUpdatable(fn) {
    if (typeof fn === 'function') this.updatables.add(fn);
  }

  removeUpdatable(fn) {
    this.updatables.delete(fn);
  }

  _updateCameraTransition(dt) {
    const tr = this.cameraTransition;
    if (!tr) return;

    tr.elapsed += dt;
    const t = Math.min(1, tr.elapsed / tr.duration);
    // Smooth cubic ease-out
    const ease = 1 - Math.pow(1 - t, 3);

    this.camera.position.lerpVectors(tr.fromPos, tr.toPos, ease);
    this.controls.target.lerpVectors(tr.fromTarget, tr.toTarget, ease);
    this.controls.update();

    if (t >= 1) {
      this.cameraTransition = null;
    }
  }

  _applyViewModeToMachine(rec, applyCutaway = true, applyExplode = true) {
    if (rec.model.handlesOwnViewMode) return;

    if (applyCutaway) {
      const ghosted = this.cutawayFactor > 0.02;
      for (const entry of rec.enclosureMeshes) {
        for (const mr of entry.matRecords) {
          const nextOpacity = THREE.MathUtils.lerp(mr.origOpacity, mr.targetOpacity, this.cutawayFactor);
          const nextTransparent = ghosted ? true : mr.origTransparent;
          const nextDepthWrite = ghosted ? false : mr.origDepthWrite;
          if (mr.material.transparent !== nextTransparent) {
            mr.material.transparent = nextTransparent;
            mr.material.needsUpdate = true;
          }
          mr.material.opacity = nextOpacity;
          mr.material.depthWrite = nextDepthWrite;
        }
      }
    }

    if (applyExplode) {
      for (const item of rec.explodableObjects) {
        item.object.position.set(
          item.basePos.x + item.offset.x * this.explodeFactor,
          item.basePos.y + item.offset.y * this.explodeFactor,
          item.basePos.z + item.offset.z * this.explodeFactor
        );
      }
    }
  }

  _updateViewModes(dt) {
    const targetCutaway = this.viewMode === 'cutaway' ? 1 : 0;
    const targetExplode = this.viewMode === 'exploded' ? 1 : 0;
    const rate = Math.min(1, dt * 7.5);

    const prevCut = this.cutawayFactor;
    const prevExp = this.explodeFactor;
    this.cutawayFactor = THREE.MathUtils.lerp(this.cutawayFactor, targetCutaway, rate);
    this.explodeFactor = THREE.MathUtils.lerp(this.explodeFactor, targetExplode, rate);

    if (Math.abs(this.cutawayFactor - targetCutaway) < 0.002) this.cutawayFactor = targetCutaway;
    if (Math.abs(this.explodeFactor - targetExplode) < 0.002) this.explodeFactor = targetExplode;

    const force = Boolean(this._viewModeDirty);
    const cutDirty = force || Math.abs(this.cutawayFactor - prevCut) > 0.0001 || this.cutawayFactor !== targetCutaway;
    const expDirty = force || Math.abs(this.explodeFactor - prevExp) > 0.0001 || this.explodeFactor !== targetExplode;
    this._viewModeDirty = false;

    if (!cutDirty && !expDirty) return;

    for (const rec of this.machines.values()) {
      this._applyViewModeToMachine(rec, cutDirty, expDirty);
    }
  }

  start() {
    if (this.rafId !== null || this.disposed) return;
    this.clock.start();

    const tick = () => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);

      const dt = Math.min(this.clock.getDelta(), 0.1);
      this._updateCameraTransition(dt);
      this._updateViewModes(dt);
      this.controls.update();

      for (const fn of this.updatables) {
        fn(dt, this.simState);
      }

      this.renderer.render(this.scene, this.camera);

      if (this.onFrame) {
        this.onFrame(dt, this.simState);
      }
    };

    tick();
  }

  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  dispose() {
    this.disposed = true;
    this.stop();

    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('pointerleave', this._onPointerLeave);

    for (const rec of this.machines.values()) {
      rec.model.dispose?.();
    }
    this.machines.clear();
    this.components.clear();

    this.controls.dispose();
    this.envRenderTarget?.dispose();
    this.renderer.dispose();
  }
}
