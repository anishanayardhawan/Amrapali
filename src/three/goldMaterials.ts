import * as THREE from 'three';
import { GOLD_FINISH_PRESETS } from '../data/studioPieces';
import type { GoldFinishId, LayerAnatomyCounts, LayerRole } from '../types/studio';

const ROLE_PATTERNS: Array<{ role: LayerRole; regex: RegExp }> = [
  { role: 'pearl', regex: /pearl|moti|drop|tassel|fringe|ghungroo|bead/i },
  { role: 'gemstone', regex: /gem|polki|diamond|emerald|panna|ruby|sapphire|stone|cabochon/i },
  { role: 'enamel', regex: /enamel|meenakari|meena|lacquer/i },
  { role: 'setting', regex: /setting|kundan|bezel|collet|gallery|prong|claw/i },
  { role: 'chassis', regex: /chassis|collar|frame|base|band|torque|hansli|link|chain|dori/i },
];

/**
 * Classifies a mesh into an anatomical jewellery layer based on explicit metadata,
 * mesh name, or material name so both .glb assets and procedural models respond uniformly.
 */
export function classifyMeshRole(mesh: THREE.Mesh): LayerRole {
  const explicit = mesh.userData.layerRole as LayerRole | undefined;
  if (explicit) return explicit;

  const matName = Array.isArray(mesh.material)
    ? mesh.material.map((m) => m.name).join(' ')
    : mesh.material?.name ?? '';
  const searchKey = `${mesh.name} ${matName}`;

  for (const entry of ROLE_PATTERNS) {
    if (entry.regex.test(searchKey)) {
      return entry.role;
    }
  }

  return 'chassis';
}

/**
 * Prepares normalized meshes for exploded anatomy and live finish switching,
 * returning per-layer mesh counts for UI telemetry.
 */
export function prepareModelAnatomy(root: THREE.Object3D): LayerAnatomyCounts {
  const counts: LayerAnatomyCounts = {
    chassis: 0,
    setting: 0,
    gemstone: 0,
    pearl: 0,
    enamel: 0,
  };

  const bounds = new THREE.Box3().setFromObject(root);
  const center = bounds.getCenter(new THREE.Vector3());
  const worldPos = new THREE.Vector3();
  const parentWorldQuat = new THREE.Quaternion();
  const parentWorldScale = new THREE.Vector3();
  const parentInvQuat = new THREE.Quaternion();

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    const role = classifyMeshRole(obj);
    obj.userData.layerRole = role;
    counts[role] += 1;

    if (!obj.userData.basePosition) {
      obj.userData.basePosition = obj.position.clone();
    }

    obj.getWorldPosition(worldPos);
    const rx = THREE.MathUtils.clamp(worldPos.x - center.x, -1, 1);

    let worldExplodeVec: THREE.Vector3;
    switch (role) {
      case 'chassis':
        worldExplodeVec = new THREE.Vector3(rx * 0.04, -0.06, -0.08);
        break;
      case 'setting':
        worldExplodeVec = new THREE.Vector3(rx * 0.14, 0.24, 0.14);
        break;
      case 'gemstone':
        worldExplodeVec = new THREE.Vector3(rx * 0.22, 0.48, 0.34);
        break;
      case 'enamel':
        worldExplodeVec = new THREE.Vector3(rx * 0.18, 0.16, -0.28);
        break;
      case 'pearl':
        worldExplodeVec = new THREE.Vector3(rx * 0.18, -0.3, 0.18);
        break;
    }

    // Convert world-space separation vector into mesh parent's local space so any GLB hierarchy explodes accurately
    const localExplodeVec = worldExplodeVec.clone();
    if (obj.parent) {
      obj.parent.getWorldQuaternion(parentWorldQuat);
      obj.parent.getWorldScale(parentWorldScale);
      parentInvQuat.copy(parentWorldQuat).invert();
      localExplodeVec.applyQuaternion(parentInvQuat);
      localExplodeVec.set(
        localExplodeVec.x / (Math.abs(parentWorldScale.x) > 1e-4 ? parentWorldScale.x : 1),
        localExplodeVec.y / (Math.abs(parentWorldScale.y) > 1e-4 ? parentWorldScale.y : 1),
        localExplodeVec.z / (Math.abs(parentWorldScale.z) > 1e-4 ? parentWorldScale.z : 1),
      );
    }

    obj.userData.explodeVector = localExplodeVec;
    obj.castShadow = true;
    obj.receiveShadow = true;
  });

  return counts;
}

/**
 * Applies a 22K gold finish preset to chassis and setting meshes without altering
 * gemstones, pearls, or fired meenakari enamelwork.
 */
export function applyGoldFinishToModel(root: THREE.Object3D, finishId: GoldFinishId): void {
  const preset = GOLD_FINISH_PRESETS[finishId];
  const targetColor = new THREE.Color(preset.colorHex);
  const targetEmissive = new THREE.Color(preset.emissiveHex);

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const role = classifyMeshRole(obj);
    if (role !== 'chassis' && role !== 'setting') return;

    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    materials.forEach((mat) => {
      if (!mat) return;
      if (mat instanceof THREE.MeshPhysicalMaterial || mat instanceof THREE.MeshStandardMaterial) {
        // Setting collets stay slightly brighter than the chassis for crisp visual separation
        const settingBoost = role === 'setting' ? 0.06 : 0;
        mat.color.copy(targetColor);
        if (role === 'setting') {
          mat.color.offsetHSL(0, 0.02, 0.04);
        }
        mat.emissive.copy(targetEmissive);
        mat.emissiveIntensity = preset.emissiveIntensity;
        mat.metalness = THREE.MathUtils.clamp(preset.metalness + settingBoost * 0.4, 0, 1);
        mat.roughness = THREE.MathUtils.clamp(preset.roughness - settingBoost, 0.08, 0.9);
        if (mat instanceof THREE.MeshPhysicalMaterial) {
          mat.clearcoat = preset.clearcoat;
          mat.clearcoatRoughness = 0.22;
        }
        mat.needsUpdate = true;
      }
    });
  });
}

/**
 * Smoothly sets exploded layer anatomy separation across all meshes (0 = assembled, 1 = exploded).
 */
export function applyExplodedAnatomy(root: THREE.Object3D, amount: number): void {
  const clamped = THREE.MathUtils.clamp(amount, 0, 1);
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const basePos = obj.userData.basePosition as THREE.Vector3 | undefined;
    const explodeVec = obj.userData.explodeVector as THREE.Vector3 | undefined;
    if (!basePos || !explodeVec) return;

    obj.position.copy(basePos).addScaledVector(explodeVec, clamped);
  });
}
