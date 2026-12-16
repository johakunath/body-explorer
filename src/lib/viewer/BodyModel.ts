import {
  BatchedMesh,
  Box3,
  type BufferGeometry,
  Group,
  type Intersection,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  type Raycaster,
  Sphere,
  Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { inBody, type Body, type Catalogue, type ModelFile, type Part, type SystemId } from '../data/catalogue';

/** How much of the body stays visible around a part in focus. */
const GHOST_OPACITY = 0.07;

interface PartHandle {
  part: Part;
  batch: BatchedMesh;
  instanceId: number;
  geometry: BufferGeometry;
  matrix: Matrix4;
  /** Encloses the part, in metres; a ray that misses it cannot hit the part. */
  sphere: Sphere;
  /** Part of a see-through shell (the skin), which is never picked. */
  shell: boolean;
}

/** Slack around a part's bounding sphere; the catalogue rounds positions to a tenth of a millimetre. */
const SPHERE_MARGIN = 0.002;

/**
 * The whole body as a handful of draw calls.
 *
 * Each .glb file becomes one BatchedMesh: several hundred parts are drawn in a
 * single call but can still be shown, hidden and picked individually. Colours
 * live in the vertices, so one shared material covers everything.
 *
 * Files are loaded when a system they belong to is first shown, so opening
 * the app does not wait for muscles or nerves nobody has asked for yet.
 */
export class BodyModel {
  readonly root = new Group();
  /** Extent of the parts loaded when the app opened; the camera's home view is fitted to it. */
  readonly bounds = new Box3();
  private readonly handles = new Map<string, PartHandle>();
  private readonly byInstance = new Map<BatchedMesh, string[]>();
  private readonly pickable: BatchedMesh[] = [];
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  /**
   * The skin. Alone it is drawn solid; with anything inside it, it turns
   * see-through, clearer where it faces the camera and denser towards its
   * outline, so the body keeps its shape without hiding what is inside.
   */
  private readonly shellMaterial = createShellMaterial();
  /** Stand-in for `material` while one part is in focus: the rest of the body fades to a faint outline. */
  private readonly ghostMaterial = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    opacity: GHOST_OPACITY,
    depthWrite: false,
  });
  private ghost = false;
  /** Stands in for one part at a time while picking. */
  private readonly probe = new Mesh(undefined, this.material);
  private readonly probePoint = new Vector3();
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly visibleSystems = new Set<SystemId>();
  /** Parts the user has hidden one by one; they stay hidden while their system is shown. */
  private readonly hiddenParts = new Set<string>();
  private readonly loadedFiles = new Set<string>();
  private readonly pending = new Map<string, Promise<void>>();
  private baseUrl = '';
  private files: ModelFile[] = [];
  private partsById = new Map<string, Part>();
  private attempt = 0;
  /** The body on screen. */
  private body: Body = 'male';
  /** The body asked for last; it is on screen once its files have arrived. */
  private wantedBody: Body = 'male';

  /**
   * Start over with the given systems visible and load the files they need.
   * `onProgress` receives 0..1.
   *
   * This first load is all-or-nothing: parts are only added once every file
   * has arrived, and a new call discards whatever an earlier call left behind,
   * so a retry after a failed download never leaves duplicate parts in the scene.
   */
  async load(
    baseUrl: string,
    catalogue: Catalogue,
    systems: Iterable<SystemId>,
    onProgress: (fraction: number) => void,
    body: Body = 'male',
  ): Promise<void> {
    const attempt = ++this.attempt;
    this.clear();
    this.body = this.wantedBody = body;
    this.baseUrl = baseUrl;
    this.files = catalogue.files;
    this.partsById = new Map(catalogue.parts.map((p) => [p.id, p]));
    for (const system of systems) this.visibleSystems.add(system);
    this.updateShell();

    const files = this.files.filter(
      (file) => this.needed(file, body) && file.systems.some((system) => this.visibleSystems.has(system)),
    );
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    const loaded = new Map<string, number>();
    const report = () => {
      if (attempt !== this.attempt) return;
      let sum = 0;
      for (const bytes of loaded.values()) sum += bytes;
      onProgress(Math.min(1, sum / totalBytes));
    };

    const scenes = await Promise.all(
      files.map(async (file) => {
        const gltf = await this.loader.loadAsync(`${baseUrl}${file.url}`, (event) => {
          loaded.set(file.id, event.loaded);
          report();
        });
        loaded.set(file.id, file.bytes);
        report();
        return gltf.scene;
      }),
    );
    // A newer load() started while this one was waiting; its results win.
    if (attempt !== this.attempt) return;

    files.forEach((file, i) => this.addFile(file, scenes[i]));

    for (const batch of this.byInstance.keys()) {
      batch.computeBoundingBox();
      if (batch.boundingBox) this.bounds.union(batch.boundingBox);
    }
  }

  /** Download the files of a system that are not in the scene yet. Resolves at once if there are none. */
  async ensureSystem(system: SystemId): Promise<void> {
    const missing = this.files.filter(
      (file) => this.needed(file, this.wantedBody) && file.systems.includes(system) && !this.loadedFiles.has(file.id),
    );
    await Promise.all(missing.map((file) => this.loadFile(file)));
  }

  /**
   * Switch to the other body. The parts change in one go once the files the
   * new body needs for the visible systems have arrived; rejects if a download failed.
   */
  async setBody(body: Body): Promise<void> {
    this.wantedBody = body;
    const missing = this.files.filter(
      (file) =>
        this.needed(file, body) &&
        !this.loadedFiles.has(file.id) &&
        file.systems.some((system) => this.visibleSystems.has(system)),
    );
    try {
      await Promise.all(missing.map((file) => this.loadFile(file)));
    } catch (error) {
      // Stay with the body on screen, unless another switch has been asked for since.
      if (this.wantedBody === body) this.wantedBody = this.body;
      throw error;
    }
    // A later switch overtook this one.
    if (this.wantedBody !== body) return;
    this.body = body;
    for (const handle of this.handles.values()) {
      handle.batch.setVisibleAt(handle.instanceId, this.shouldShow(handle.part));
    }
  }

  /** Whether the given body needs a file at all. */
  private needed(file: ModelFile, body: Body): boolean {
    return !file.body || file.body === body;
  }

  private loadFile(file: ModelFile): Promise<void> {
    let pending = this.pending.get(file.id);
    if (!pending) {
      const attempt = this.attempt;
      pending = this.loader
        .loadAsync(`${this.baseUrl}${file.url}`)
        .then((gltf) => {
          if (attempt === this.attempt && !this.loadedFiles.has(file.id)) this.addFile(file, gltf.scene);
        })
        // A failed download may be tried again; a finished one is remembered in loadedFiles.
        .finally(() => this.pending.delete(file.id));
      this.pending.set(file.id, pending);
    }
    return pending;
  }

  /** Remove every loaded part and free its GPU memory. */
  private clear(): void {
    for (const batch of this.byInstance.keys()) {
      this.root.remove(batch);
      batch.dispose();
    }
    this.byInstance.clear();
    this.pickable.length = 0;
    this.handles.clear();
    this.loadedFiles.clear();
    this.pending.clear();
    this.visibleSystems.clear();
    this.hiddenParts.clear();
    this.bounds.makeEmpty();
  }

  private addFile(file: ModelFile, scene: Object3D): void {
    scene.updateMatrixWorld(true);
    const meshes: Mesh[] = [];
    scene.traverse((object) => {
      if ((object as Mesh).isMesh) meshes.push(object as Mesh);
    });

    let vertexCount = 0;
    let indexCount = 0;
    for (const mesh of meshes) {
      vertexCount += mesh.geometry.getAttribute('position').count;
      indexCount += mesh.geometry.index ? mesh.geometry.index.count : 0;
    }

    const batch = new BatchedMesh(meshes.length, vertexCount, indexCount, file.shell ? this.shellMaterial : this.bodyMaterial());
    // Nothing here needs back-to-front order, so the per-frame depth sort would be wasted work.
    batch.sortObjects = false;
    const ids: string[] = [];

    for (const mesh of meshes) {
      const part = this.partsById.get(mesh.name);
      if (!part) continue;
      const geometryId = batch.addGeometry(mesh.geometry);
      const instanceId = batch.addInstance(geometryId);
      // Positions are quantised; the node matrix restores real-world metres.
      const matrix = mesh.matrixWorld.clone();
      batch.setMatrixAt(instanceId, matrix);
      batch.setVisibleAt(instanceId, this.shouldShow(part));
      ids[instanceId] = part.id;
      this.handles.set(part.id, {
        part,
        batch,
        instanceId,
        geometry: mesh.geometry,
        matrix,
        sphere: new Sphere(new Vector3(...part.center), part.radius + SPHERE_MARGIN),
        shell: file.shell,
      });
    }

    this.byInstance.set(batch, ids);
    if (!file.shell) this.pickable.push(batch);
    this.loadedFiles.add(file.id);
    this.root.add(batch);
  }

  /** Show or hide the loaded parts of a system. Call ensureSystem() first to have them loaded. */
  setSystemVisible(system: SystemId, visible: boolean): void {
    if (visible) this.visibleSystems.add(system);
    else this.visibleSystems.delete(system);
    for (const handle of this.handles.values()) {
      if (handle.part.system === system) handle.batch.setVisibleAt(handle.instanceId, this.shouldShow(handle.part));
    }
    this.updateShell();
  }

  /** Whether the skin is drawn solid: only while no system inside it is shown. */
  get shellSolid(): boolean {
    return !this.shellMaterial.transparent;
  }

  private updateShell(): void {
    const shellSystems = new Set(this.files.filter((file) => file.shell).flatMap((file) => file.systems));
    const solid = ![...this.visibleSystems].some((system) => !shellSystems.has(system));
    if (solid === this.shellSolid) return;
    this.shellMaterial.transparent = !solid;
    this.shellMaterial.depthWrite = solid;
    this.shellMaterial.needsUpdate = true;
  }

  /** Hide or show single parts. A shown part still needs its system to be visible. */
  setPartsVisible(ids: Iterable<string>, visible: boolean): void {
    for (const id of ids) {
      if (visible) this.hiddenParts.delete(id);
      else this.hiddenParts.add(id);
      const handle = this.handles.get(id);
      if (handle) handle.batch.setVisibleAt(handle.instanceId, this.shouldShow(handle.part));
    }
  }

  /** Fade every part to a faint outline (true) or draw the body solid again (false). */
  setGhost(ghost: boolean): void {
    if (ghost === this.ghost) return;
    this.ghost = ghost;
    for (const batch of this.pickable) batch.material = this.bodyMaterial();
  }

  private bodyMaterial(): MeshStandardMaterial {
    return this.ghost ? this.ghostMaterial : this.material;
  }

  private shouldShow(part: Part): boolean {
    return this.visibleSystems.has(part.system) && !this.hiddenParts.has(part.id) && inBody(part, this.body);
  }

  isVisible(id: string): boolean {
    const handle = this.handles.get(id);
    return handle ? handle.batch.getVisibleAt(handle.instanceId) : false;
  }

  /** Geometry and placement of one part, for drawing a highlight over it. */
  geometryOf(id: string): { geometry: BufferGeometry; matrix: Matrix4 } | null {
    const handle = this.handles.get(id);
    return handle ? { geometry: handle.geometry, matrix: handle.matrix } : null;
  }

  /**
   * Id of the nearest visible part under the ray, or null.
   *
   * Only the nearest hit matters, so the parts are tried front to back by
   * their bounding spheres and the search stops once no remaining sphere
   * starts in front of the best hit. A tap then tests the triangles of a
   * few parts instead of every part along the ray.
   */
  pick(raycaster: Raycaster): string | null {
    const ray = raycaster.ray;
    const candidates: { handle: PartHandle; entry: number }[] = [];
    for (const handle of this.handles.values()) {
      if (handle.shell || !this.shouldShow(handle.part)) continue;
      const inside = handle.sphere.containsPoint(ray.origin);
      const point = inside ? null : ray.intersectSphere(handle.sphere, this.probePoint);
      if (!inside && !point) continue;
      candidates.push({ handle, entry: point ? point.distanceTo(ray.origin) : 0 });
    }
    candidates.sort((a, b) => a.entry - b.entry);

    let nearest: string | null = null;
    let distance = Infinity;
    const hits: Intersection[] = [];
    for (const { handle, entry } of candidates) {
      if (entry > distance) break;
      this.probe.geometry = handle.geometry;
      this.probe.matrixWorld.copy(handle.matrix);
      hits.length = 0;
      this.probe.raycast(raycaster, hits);
      for (const hit of hits) {
        if (hit.distance < distance) {
          distance = hit.distance;
          nearest = handle.part.id;
        }
      }
    }
    return nearest;
  }

  dispose(): void {
    this.attempt++;
    this.clear();
    this.material.dispose();
    this.shellMaterial.dispose();
    this.ghostMaterial.dispose();
  }
}

/** How opaque the see-through skin is where it faces the camera, and at its outline. */
const SHELL_FACE_OPACITY = 0.42;
const SHELL_EDGE_OPACITY = 0.95;

function createShellMaterial(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    metalness: 0,
    transparent: true,
    // The see-through shell must never hide what is inside it.
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      /* glsl */ `
      #ifndef OPAQUE
        float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
        float rim = 1.0 - facing;
        diffuseColor.a = mix(${SHELL_FACE_OPACITY.toFixed(2)}, ${SHELL_EDGE_OPACITY.toFixed(2)}, rim);
      #endif
      #include <opaque_fragment>`,
    );
  };
  return material;
}
