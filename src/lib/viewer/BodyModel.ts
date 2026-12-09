import {
  BatchedMesh,
  Box3,
  type BufferGeometry,
  Group,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  type Object3D,
  type Raycaster,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Catalogue, Part, SystemId } from '../data/catalogue';

interface PartHandle {
  part: Part;
  batch: BatchedMesh;
  instanceId: number;
  geometry: BufferGeometry;
  matrix: Matrix4;
}

/**
 * The whole body as a handful of draw calls.
 *
 * Each .glb file becomes one BatchedMesh: several hundred parts are drawn in a
 * single call but can still be shown, hidden and picked individually. Colours
 * live in the vertices, so one shared material covers everything.
 */
export class BodyModel {
  readonly root = new Group();
  readonly bounds = new Box3();
  private readonly handles = new Map<string, PartHandle>();
  private readonly byInstance = new Map<BatchedMesh, string[]>();
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
  private attempt = 0;

  /**
   * Load every model file listed in the catalogue. `onProgress` receives 0..1.
   *
   * Loading is all-or-nothing: parts are only added once every file has
   * arrived, and a new call discards whatever an earlier call left behind, so
   * a retry after a failed download never leaves duplicate parts in the scene.
   */
  async load(baseUrl: string, catalogue: Catalogue, onProgress: (fraction: number) => void): Promise<void> {
    const attempt = ++this.attempt;
    this.clear();

    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const partsById = new Map(catalogue.parts.map((p) => [p.id, p]));
    const totalBytes = catalogue.files.reduce((sum, f) => sum + f.bytes, 0);
    const loaded = new Map<string, number>();
    const report = () => {
      if (attempt !== this.attempt) return;
      let sum = 0;
      for (const bytes of loaded.values()) sum += bytes;
      onProgress(Math.min(1, sum / totalBytes));
    };

    const scenes = await Promise.all(
      catalogue.files.map(async (file) => {
        const gltf = await loader.loadAsync(`${baseUrl}${file.url}`, (event) => {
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

    for (const scene of scenes) this.addFile(scene, partsById);

    this.bounds.makeEmpty();
    for (const batch of this.byInstance.keys()) {
      batch.computeBoundingBox();
      if (batch.boundingBox) this.bounds.union(batch.boundingBox);
    }
  }

  /** Remove every loaded part and free its GPU memory. */
  private clear(): void {
    for (const batch of this.byInstance.keys()) {
      this.root.remove(batch);
      batch.dispose();
    }
    this.byInstance.clear();
    this.handles.clear();
    this.bounds.makeEmpty();
  }

  private addFile(scene: Object3D, partsById: Map<string, Part>): void {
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

    const batch = new BatchedMesh(meshes.length, vertexCount, indexCount, this.material);
    // Everything is opaque, so the per-frame depth sort would be wasted work.
    batch.sortObjects = false;
    const ids: string[] = [];

    for (const mesh of meshes) {
      const part = partsById.get(mesh.name);
      if (!part) continue;
      const geometryId = batch.addGeometry(mesh.geometry);
      const instanceId = batch.addInstance(geometryId);
      // Positions are quantised; the node matrix restores real-world metres.
      const matrix = mesh.matrixWorld.clone();
      batch.setMatrixAt(instanceId, matrix);
      ids[instanceId] = part.id;
      this.handles.set(part.id, { part, batch, instanceId, geometry: mesh.geometry, matrix });
    }

    this.byInstance.set(batch, ids);
    this.root.add(batch);
  }

  setSystemVisible(system: SystemId, visible: boolean): void {
    for (const handle of this.handles.values()) {
      if (handle.part.system === system) handle.batch.setVisibleAt(handle.instanceId, visible);
    }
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

  /** Id of the nearest visible part under the ray, or null. */
  pick(raycaster: Raycaster): string | null {
    const hits = raycaster.intersectObjects([...this.byInstance.keys()], false);
    const hit = hits[0];
    if (!hit || hit.batchId === undefined) return null;
    return this.byInstance.get(hit.object as BatchedMesh)?.[hit.batchId] ?? null;
  }

  dispose(): void {
    this.attempt++;
    this.clear();
    this.material.dispose();
  }
}
