import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type {
  GoldFinishId,
  LayerAnatomyCounts,
  ModelSourceMode,
  StudioPiece,
} from '../types/studio';
import { applyGoldFinishToModel, prepareModelAnatomy } from './goldMaterials';
import { buildProceduralNecklace } from './proceduralNecklace';
import { PLINTH_TOP_Y } from './velvetPlinth';

export interface LoadedStudioModel {
  group: THREE.Group;
  sourceMode: ModelSourceMode;
  anatomyCounts: LayerAnatomyCounts;
  boundsSize: THREE.Vector3;
  dispose: () => void;
}

const TARGET_MAX_SPAN = 1.65;

let sharedDracoLoader: DRACOLoader | null = null;
function getDracoLoader(): DRACOLoader {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/');
  }
  return sharedDracoLoader;
}

function isGlbMagicHeader(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) return false;
  const view = new DataView(buffer);
  // 'glTF' in little-endian: 0x46546C67
  return view.getUint32(0, true) === 0x46546c67;
}

async function tryLoadGlb(
  glbPath: string,
  signal?: AbortSignal,
): Promise<THREE.Group | null> {
  try {
    const response = await fetch(glbPath, { signal });
    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('text/html')) return null;

    const buffer = await response.arrayBuffer();
    if (!isGlbMagicHeader(buffer)) return null;

    const loader = new GLTFLoader();
    loader.setDRACOLoader(getDracoLoader());

    const gltf = await new Promise<import('three/examples/jsm/loaders/GLTFLoader.js').GLTF>(
      (resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      },
    );

    return gltf.scene;
  } catch {
    return null;
  }
}

/**
 * Auto-centers X/Z at origin, normalizes maximum bounding dimension to TARGET_MAX_SPAN,
 * and rests the model's lowest point cleanly atop the grounded velvet plinth.
 */
function normalizeOntoPlinth(model: THREE.Object3D): {
  wrapper: THREE.Group;
  boundsSize: THREE.Vector3;
} {
  model.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(model);
  const rawSize = rawBox.getSize(new THREE.Vector3());
  const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z, 0.001);
  const scaleFactor = TARGET_MAX_SPAN / maxDim;

  model.scale.multiplyScalar(scaleFactor);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y += PLINTH_TOP_Y + 0.025 - scaledBox.min.y;
  model.updateMatrixWorld(true);

  const finalBox = new THREE.Box3().setFromObject(model);
  const boundsSize = finalBox.getSize(new THREE.Vector3());

  const wrapper = new THREE.Group();
  wrapper.name = 'NormalizedJewelleryRoot';
  wrapper.add(model);

  return { wrapper, boundsSize };
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        for (const value of Object.values(m)) {
          if (value instanceof THREE.Texture) {
            value.dispose();
          }
        }
        m.dispose();
      });
    }
  });
}

/**
 * Loads a studio piece from `public/models/*.glb` using GLTFLoader + local DRACOLoader,
 * transparently falling back to calibrated procedural PBR geometry when missing.
 */
export async function loadStudioPieceModel(
  piece: StudioPiece,
  initialFinish: GoldFinishId,
  signal?: AbortSignal,
): Promise<LoadedStudioModel> {
  const glbScene = await tryLoadGlb(piece.glbPath, signal);
  const sourceMode: ModelSourceMode = glbScene ? 'glb' : 'procedural-fallback';
  const rawModel = glbScene ?? buildProceduralNecklace(piece.proceduralVariant);

  const { wrapper, boundsSize } = normalizeOntoPlinth(rawModel);
  const anatomyCounts = prepareModelAnatomy(wrapper);
  applyGoldFinishToModel(wrapper, initialFinish);

  return {
    group: wrapper,
    sourceMode,
    anatomyCounts,
    boundsSize,
    dispose: () => disposeObject3D(wrapper),
  };
}
