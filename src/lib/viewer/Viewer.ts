import {
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Body, Catalogue, Part, SystemId } from '../data/catalogue';
import { BodyModel } from './BodyModel';

const BACKGROUND = { light: '#ECEAE5', dark: '#141518' };
const ACCENT = { light: '#2463EB', dark: '#7AB0FF' };
const FOV = 30;
const TAP_MAX_MOVE = 8;
const TAP_MAX_MS = 500;
const FLY_MS = 650;

interface Flight {
  start: number;
  fromPosition: Vector3;
  toPosition: Vector3;
  fromTarget: Vector3;
  toTarget: Vector3;
}

/**
 * Owns the WebGL scene: camera, lights, the body model, selection highlight and
 * touch handling. Frames are only drawn when something changed, which keeps a
 * tablet cool while the app sits idle.
 */
export class Viewer {
  onPick: (id: string | null) => void = () => {};

  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 0.01, 50);
  private readonly controls: OrbitControls;
  private readonly model = new BodyModel();
  private readonly raycaster = new Raycaster();
  private readonly resizeObserver: ResizeObserver;
  private readonly highlightSolid: MeshBasicMaterial;
  private readonly highlightGhost: MeshBasicMaterial;
  /** Draws the selection in its own colours while the rest of the body is faded. */
  private readonly focusMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.62,
    metalness: 0,
    // Wins against the faded copy of the same part underneath.
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  private highlight: Mesh[] = [];
  private selection: string[] = [];
  private focusMode = false;
  private parts = new Map<string, Part>();
  private readonly wanted = new Map<SystemId, boolean>();
  private shadow: Mesh | null = null;
  private flight: Flight | null = null;
  private dirty = true;
  private frame = 0;
  private pointers = new Map<number, { x: number; y: number; time: number }>();
  private multiTouch = false;
  private dark = false;

  constructor(private readonly canvas: HTMLCanvasElement, dark: boolean) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();

    // A strong key from the upper left and a weak fill from behind give the bones shape.
    const key = new DirectionalLight(0xffffff, 2.3);
    key.position.set(-1.8, 2.6, 2.4);
    this.scene.add(key);
    const rim = new DirectionalLight(0xffffff, 0.7);
    rim.position.set(2, 1.5, -2.5);
    this.scene.add(rim);
    this.scene.add(this.model.root);

    const overlay = { transparent: true, depthWrite: false, toneMapped: false };
    this.highlightSolid = new MeshBasicMaterial({
      ...overlay,
      opacity: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    // Drawn through everything else, so a selected organ stays findable behind the ribs.
    this.highlightGhost = new MeshBasicMaterial({ ...overlay, opacity: 0.16, depthTest: false });

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.09;
    this.controls.rotateSpeed = 0.9;
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 0.12;
    this.controls.maxDistance = 9;
    // Wheel and pinch zoom towards the spot under the pointer or between the
    // fingers, so one gesture is enough to get close to an organ.
    this.controls.zoomToCursor = true;
    this.controls.addEventListener('start', () => {
      this.flight = null;
    });

    this.setDark(dark);

    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  /** Load the model with the given systems visible. Other systems are fetched when first shown. */
  async load(
    baseUrl: string,
    catalogue: Catalogue,
    systems: Iterable<SystemId>,
    onProgress: (fraction: number) => void,
    body: Body = 'male',
  ): Promise<void> {
    this.select(null);
    this.wanted.clear();
    this.parts = new Map(catalogue.parts.map((p) => [p.id, p]));
    await this.model.load(baseUrl, catalogue, systems, onProgress, body);
    this.addGroundShadow();
    this.placeCamera(this.homeView());
    this.dirty = true;
  }

  setDark(dark: boolean): void {
    this.dark = dark;
    this.scene.background = new Color(dark ? BACKGROUND.dark : BACKGROUND.light);
    const accent = new Color(dark ? ACCENT.dark : ACCENT.light);
    this.highlightSolid.color.copy(accent);
    this.highlightGhost.color.copy(accent);
    if (this.shadow) (this.shadow.material as MeshBasicMaterial).opacity = dark ? 0.5 : 0.22;
    this.dirty = true;
  }

  /**
   * Show or hide a system. Showing may first have to download its models;
   * the promise settles when the system is on screen, or rejects if the
   * download failed. Hiding is immediate.
   */
  async setSystemVisible(system: SystemId, visible: boolean): Promise<void> {
    this.wanted.set(system, visible);
    if (visible) await this.model.ensureSystem(system);
    // The user may have switched it off again while it was loading.
    this.model.setSystemVisible(system, this.wanted.get(system) ?? visible);
    this.dirty = true;
  }

  /**
   * Show the male or the female body. The promise settles when the new body
   * is on screen, or rejects if a download failed and the old one stays.
   */
  async setBody(body: Body): Promise<void> {
    try {
      await this.model.setBody(body);
    } finally {
      this.drawSelection();
      this.dirty = true;
    }
  }

  /** Hide or show single parts within their system. */
  setPartsVisible(ids: Iterable<string>, visible: boolean): void {
    this.model.setPartsVisible(ids, visible);
    this.dirty = true;
  }

  /**
   * Highlight one part, or clear the highlight with null. `extra` parts are
   * highlighted with it (the other chambers of the heart, the other lobes of a lung).
   */
  select(id: string | null, extra: string[] = []): void {
    this.selection = id ? [id, ...extra] : [];
    this.drawSelection();
  }

  /**
   * Focus mode: while something is selected, the rest of the body fades to a
   * faint outline and the selection is drawn in its own colours.
   */
  setFocusMode(on: boolean): void {
    this.focusMode = on;
    this.drawSelection();
  }

  private drawSelection(): void {
    for (const mesh of this.highlight) this.scene.remove(mesh);
    this.highlight = [];
    const faded = this.focusMode && this.selection.length > 0;
    this.model.setGhost(faded);
    const materials = faded ? [this.focusMaterial] : [this.highlightGhost, this.highlightSolid];
    for (const id of this.selection) {
      const source = this.model.geometryOf(id);
      if (!source) continue;
      for (const material of materials) {
        const mesh = new Mesh(source.geometry, material);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(source.matrix);
        mesh.renderOrder = material === this.highlightSolid ? 2 : 1;
        this.scene.add(mesh);
        this.highlight.push(mesh);
      }
    }
    this.dirty = true;
  }

  /** Fly the camera to a part, or to a group of parts, keeping the current viewing direction. */
  focus(ids: string | string[]): void {
    const parts = [ids].flat().flatMap((id) => this.parts.get(id) ?? []);
    if (!parts.length) return;
    const box = new Box3();
    for (const part of parts) {
      const center = new Vector3(...part.center);
      box.expandByPoint(center.clone().subScalar(part.radius));
      box.expandByPoint(center.addScalar(part.radius));
    }
    const target = box.getCenter(new Vector3());
    const size = box.getSize(new Vector3());
    const radius = Math.max(size.x, size.y, size.z) / 2;
    const direction = this.camera.position.clone().sub(this.controls.target).normalize();
    // Leave context around small parts instead of filling the screen with them.
    const extent = Math.max(radius, 0.05) * 4.4;
    // On a narrow (portrait) screen the width is the tighter fit.
    const distance = Math.max(this.fitDistance(extent), this.fitDistance(extent * 0.8, true));
    this.flyTo(target.clone().addScaledVector(direction, distance), target);
  }

  resetView(): void {
    const home = this.homeView();
    this.flyTo(home.position, home.target);
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.controls.dispose();
    this.model.dispose();
    for (const material of [this.highlightSolid, this.highlightGhost, this.focusMaterial]) material.dispose();
    if (this.shadow) {
      this.shadow.geometry.dispose();
      (this.shadow.material as MeshBasicMaterial).map?.dispose();
      (this.shadow.material as MeshBasicMaterial).dispose();
    }
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  private homeView(): { position: Vector3; target: Vector3 } {
    const bounds = this.model.bounds;
    const target = bounds.getCenter(new Vector3());
    const size = bounds.getSize(new Vector3());
    const distance = Math.max(this.fitDistance(size.y * 1.12), this.fitDistance(size.x * 1.25, true));
    return { position: new Vector3(target.x, target.y, target.z + distance), target };
  }

  /** Camera distance at which `extent` metres fill the view vertically (or horizontally). */
  private fitDistance(extent: number, horizontal = false): number {
    const vertical = extent / 2 / Math.tan((FOV * Math.PI) / 360);
    return horizontal ? vertical / this.camera.aspect : vertical;
  }

  private placeCamera(view: { position: Vector3; target: Vector3 }): void {
    this.camera.position.copy(view.position);
    this.controls.target.copy(view.target);
    this.controls.update();
  }

  private flyTo(position: Vector3, target: Vector3): void {
    this.flight = {
      start: performance.now(),
      fromPosition: this.camera.position.clone(),
      toPosition: position,
      fromTarget: this.controls.target.clone(),
      toTarget: target,
    };
  }

  private addGroundShadow(): void {
    if (this.shadow) {
      this.scene.remove(this.shadow);
      this.shadow.geometry.dispose();
      (this.shadow.material as MeshBasicMaterial).map?.dispose();
      (this.shadow.material as MeshBasicMaterial).dispose();
      this.shadow = null;
    }
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d')!;
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(0,0,0,1)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);

    const bounds = this.model.bounds;
    const width = (bounds.max.x - bounds.min.x) * 1.1;
    const material = new MeshBasicMaterial({
      map: new CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      opacity: 0.22,
    });
    this.shadow = new Mesh(new PlaneGeometry(width, width * 0.55), material);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.set((bounds.min.x + bounds.max.x) / 2, bounds.min.y - 0.002, (bounds.min.z + bounds.max.z) / 2);
    this.scene.add(this.shadow);
    this.setDark(this.dark);
  }

  private resize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private tick = (now: number): void => {
    this.frame = requestAnimationFrame(this.tick);

    if (this.flight) {
      const raw = Math.min(1, (now - this.flight.start) / FLY_MS);
      const eased = 1 - Math.pow(1 - raw, 3);
      this.camera.position.lerpVectors(this.flight.fromPosition, this.flight.toPosition, eased);
      this.controls.target.lerpVectors(this.flight.fromTarget, this.flight.toTarget, eased);
      if (raw === 1) this.flight = null;
      this.dirty = true;
    }

    if (this.controls.update() || this.dirty) {
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
    }
  };

  private onPointerDown = (event: PointerEvent): void => {
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, time: performance.now() });
    if (this.pointers.size > 1) this.multiTouch = true;
  };

  private onPointerUp = (event: PointerEvent): void => {
    const down = this.pointers.get(event.pointerId);
    this.pointers.delete(event.pointerId);
    const wasMultiTouch = this.multiTouch;
    if (this.pointers.size === 0) this.multiTouch = false;
    if (!down || wasMultiTouch) return;

    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
    if (moved > TAP_MAX_MOVE || performance.now() - down.time > TAP_MAX_MS) return;

    const rect = this.canvas.getBoundingClientRect();
    const point = new Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(point, this.camera);
    this.onPick(this.model.pick(this.raycaster));
  };

  private onPointerCancel = (event: PointerEvent): void => {
    this.pointers.delete(event.pointerId);
    if (this.pointers.size === 0) this.multiTouch = false;
  };
}
