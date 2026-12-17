import * as THREE from 'three';
import type { ProceduralVariant } from '../types/studio';

interface SharedMaterials {
  goldChassis: THREE.MeshPhysicalMaterial;
  goldSetting: THREE.MeshPhysicalMaterial;
  polkiDiamond: THREE.MeshPhysicalMaterial;
  emeraldGem: THREE.MeshPhysicalMaterial;
  rubyGem: THREE.MeshPhysicalMaterial;
  pearl: THREE.MeshPhysicalMaterial;
  meenakariEmerald: THREE.MeshPhysicalMaterial;
  meenakariCrimson: THREE.MeshPhysicalMaterial;
  reshamDori: THREE.MeshStandardMaterial;
}

function createSharedMaterials(): SharedMaterials {
  return {
    goldChassis: new THREE.MeshPhysicalMaterial({
      name: 'chassis_22k_gold',
      color: new THREE.Color('#C79B3B'),
      metalness: 0.92,
      roughness: 0.34,
      clearcoat: 0.08,
    }),
    goldSetting: new THREE.MeshPhysicalMaterial({
      name: 'setting_24k_kundan',
      color: new THREE.Color('#D9AE4E'),
      metalness: 0.95,
      roughness: 0.24,
      clearcoat: 0.14,
    }),
    polkiDiamond: new THREE.MeshPhysicalMaterial({
      name: 'gemstone_polki_diamond',
      color: new THREE.Color('#F7F5EE'),
      metalness: 0.05,
      roughness: 0.04,
      transmission: 0.72,
      ior: 2.38,
      thickness: 0.25,
      reflectivity: 1.0,
      clearcoat: 1.0,
    }),
    emeraldGem: new THREE.MeshPhysicalMaterial({
      name: 'gemstone_zambian_emerald',
      color: new THREE.Color('#0E6B42'),
      metalness: 0.02,
      roughness: 0.08,
      transmission: 0.56,
      ior: 1.58,
      thickness: 0.35,
      clearcoat: 0.9,
    }),
    rubyGem: new THREE.MeshPhysicalMaterial({
      name: 'gemstone_burmese_ruby',
      color: new THREE.Color('#8E1728'),
      metalness: 0.04,
      roughness: 0.1,
      transmission: 0.45,
      ior: 1.76,
      thickness: 0.28,
      clearcoat: 0.85,
    }),
    pearl: new THREE.MeshPhysicalMaterial({
      name: 'pearl_basra_moti',
      color: new THREE.Color('#F6F0E4'),
      metalness: 0.04,
      roughness: 0.18,
      iridescence: 0.65,
      iridescenceIOR: 1.38,
      clearcoat: 0.75,
      clearcoatRoughness: 0.12,
    }),
    meenakariEmerald: new THREE.MeshPhysicalMaterial({
      name: 'enamel_meenakari_emerald',
      color: new THREE.Color('#14452F'),
      metalness: 0.12,
      roughness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    }),
    meenakariCrimson: new THREE.MeshPhysicalMaterial({
      name: 'enamel_meenakari_crimson',
      color: new THREE.Color('#8B1E2B'),
      metalness: 0.12,
      roughness: 0.14,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    }),
    reshamDori: new THREE.MeshStandardMaterial({
      name: 'chassis_resham_dori',
      color: new THREE.Color('#7C242B'),
      roughness: 0.86,
      metalness: 0.04,
    }),
  };
}

function addPolkiCollet(
  parent: THREE.Group,
  mats: SharedMaterials,
  pos: THREE.Vector3,
  normal: THREE.Vector3,
  scale: number,
  gemType: 'polki' | 'emerald' | 'ruby',
  index: number,
) {
  const up = new THREE.Vector3(0, 0, 1);
  const quat = new THREE.Quaternion().setFromUnitVectors(up, normal.clone().normalize());

  // Gold bezel collet
  const bezelGeom = new THREE.CylinderGeometry(0.068 * scale, 0.078 * scale, 0.036 * scale, 8);
  bezelGeom.rotateX(Math.PI / 2);
  const bezel = new THREE.Mesh(bezelGeom, mats.goldSetting);
  bezel.name = `setting_kundan_bezel_${index}`;
  bezel.userData.layerRole = 'setting';
  bezel.position.copy(pos);
  bezel.quaternion.copy(quat);
  parent.add(bezel);

  // Gemstone table/cabochon sitting inside bezel
  const gemGeom =
    gemType === 'polki'
      ? new THREE.CylinderGeometry(0.048 * scale, 0.058 * scale, 0.026 * scale, 7)
      : new THREE.SphereGeometry(0.054 * scale, 18, 12);
  if (gemType === 'polki') {
    gemGeom.rotateX(Math.PI / 2);
  } else {
    gemGeom.scale(1, 1.15, 0.65);
  }

  const gemMat =
    gemType === 'polki'
      ? mats.polkiDiamond
      : gemType === 'emerald'
        ? mats.emeraldGem
        : mats.rubyGem;

  const gem = new THREE.Mesh(gemGeom, gemMat);
  gem.name = `gemstone_${gemType}_${index}`;
  gem.userData.layerRole = 'gemstone';
  gem.position.copy(pos).addScaledVector(normal, 0.018 * scale);
  gem.quaternion.copy(quat);
  parent.add(gem);
}

function addPearlDrop(
  parent: THREE.Group,
  mats: SharedMaterials,
  anchor: THREE.Vector3,
  scale: number,
  index: number,
  includeEmeraldBead = false,
) {
  // Small gold ghungroo cap
  const capGeom = new THREE.ConeGeometry(0.022 * scale, 0.028 * scale, 10);
  const cap = new THREE.Mesh(capGeom, mats.goldSetting);
  cap.name = `setting_drop_cap_${index}`;
  cap.userData.layerRole = 'setting';
  cap.position.copy(anchor).add(new THREE.Vector3(0, -0.02 * scale, 0));
  parent.add(cap);

  let yOffset = -0.068 * scale;
  if (includeEmeraldBead) {
    const beadGeom = new THREE.SphereGeometry(0.026 * scale, 14, 12);
    const bead = new THREE.Mesh(beadGeom, mats.emeraldGem);
    bead.name = `gemstone_drop_emerald_${index}`;
    bead.userData.layerRole = 'gemstone';
    bead.position.copy(anchor).add(new THREE.Vector3(0, -0.056 * scale, 0));
    parent.add(bead);
    yOffset = -0.118 * scale;
  }

  const pearlGeom = new THREE.SphereGeometry(0.044 * scale, 18, 14);
  pearlGeom.scale(0.88, 1.24, 0.88);
  const pearl = new THREE.Mesh(pearlGeom, mats.pearl);
  pearl.name = `pearl_drop_${index}`;
  pearl.userData.layerRole = 'pearl';
  pearl.position.copy(anchor).add(new THREE.Vector3(0, yOffset, 0));
  parent.add(pearl);
}

function buildRaniHaar(root: THREE.Group, mats: SharedMaterials) {
  // Sculpted horseshoe collar curve in 3D museum display posture
  const linkCount = 19;
  for (let i = 0; i < linkCount; i++) {
    const t = i / (linkCount - 1);
    const theta = THREE.MathUtils.lerp(-Math.PI * 0.78, Math.PI * 0.78, t);
    const radiusX = 0.72;
    const radiusY = 0.78;

    const x = Math.sin(theta) * radiusX;
    const y = 0.92 - Math.cos(theta) * radiusY * 0.65;
    const z = (1 - Math.abs(t - 0.5) * 1.8) * 0.16;

    const pos = new THREE.Vector3(x, y, z);
    const forward = new THREE.Vector3(Math.sin(theta) * 0.25, -Math.cos(theta) * 0.18, 1).normalize();

    // Articulated gold ghaat link
    const linkScale = 1 - Math.abs(t - 0.5) * 0.42;
    const linkGeom = new THREE.BoxGeometry(0.145 * linkScale, 0.175 * linkScale, 0.042);
    const link = new THREE.Mesh(linkGeom, mats.goldChassis);
    link.name = `chassis_ghaat_link_${i}`;
    link.userData.layerRole = 'chassis';
    link.position.copy(pos);
    link.lookAt(pos.clone().add(forward));
    root.add(link);

    // Reverse Meenakari enamel plate on back of link
    const enamelGeom = new THREE.BoxGeometry(0.11 * linkScale, 0.135 * linkScale, 0.012);
    const enamelMat = i % 2 === 0 ? mats.meenakariEmerald : mats.meenakariCrimson;
    const enamel = new THREE.Mesh(enamelGeom, enamelMat);
    enamel.name = `enamel_meenakari_back_${i}`;
    enamel.userData.layerRole = 'enamel';
    enamel.position.copy(pos).addScaledVector(forward, -0.025);
    enamel.lookAt(pos.clone().add(forward));
    root.add(enamel);

    // Front kundan polki collet
    const gemType = i === 9 ? 'emerald' : i % 3 === 0 ? 'ruby' : 'polki';
    addPolkiCollet(
      root,
      mats,
      pos.clone().addScaledVector(forward, 0.026),
      forward,
      1.15 * linkScale,
      gemType,
      i,
    );

    // Pearl drops along lower arc
    if (i >= 4 && i <= 14) {
      addPearlDrop(
        root,
        mats,
        pos.clone().add(new THREE.Vector3(0, -0.09 * linkScale, 0.01)),
        0.95 * linkScale,
        i,
        i % 2 === 1,
      );
    }
  }

  // Central Chandbali pendant below center link
  const pendantPos = new THREE.Vector3(0, 0.18, 0.19);
  const crescentGeom = new THREE.TorusGeometry(0.16, 0.036, 14, 36, Math.PI * 1.38);
  const crescent = new THREE.Mesh(crescentGeom, mats.goldChassis);
  crescent.name = 'chassis_chandbali_crescent';
  crescent.userData.layerRole = 'chassis';
  crescent.position.copy(pendantPos);
  crescent.rotation.z = Math.PI * 0.81;
  root.add(crescent);

  // Pendant reverse enamel disc
  const pendantBackGeom = new THREE.CylinderGeometry(0.12, 0.12, 0.016, 24);
  pendantBackGeom.rotateX(Math.PI / 2);
  const pendantBack = new THREE.Mesh(pendantBackGeom, mats.meenakariEmerald);
  pendantBack.name = 'enamel_chandbali_reverse';
  pendantBack.userData.layerRole = 'enamel';
  pendantBack.position.copy(pendantPos).add(new THREE.Vector3(0, 0.02, -0.025));
  root.add(pendantBack);

  addPolkiCollet(
    root,
    mats,
    pendantPos.clone().add(new THREE.Vector3(0, 0.02, 0.024)),
    new THREE.Vector3(0, 0, 1),
    1.55,
    'polki',
    99,
  );

  for (let p = -2; p <= 2; p++) {
    addPearlDrop(
      root,
      mats,
      pendantPos.clone().add(new THREE.Vector3(p * 0.068, -0.14 + Math.abs(p) * 0.022, 0)),
      p === 0 ? 1.25 : 0.92,
      100 + p,
      p === 0,
    );
  }

  // Braided Resham Dori tie cords at collar ends
  [-1, 1].forEach((side, idx) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.48, 1.38, -0.04),
      new THREE.Vector3(side * 0.42, 1.56, -0.12),
      new THREE.Vector3(side * 0.24, 1.66, -0.18),
    ]);
    const cordGeom = new THREE.TubeGeometry(curve, 16, 0.018, 8, false);
    const cord = new THREE.Mesh(cordGeom, mats.reshamDori);
    cord.name = `chassis_resham_dori_${idx}`;
    cord.userData.layerRole = 'chassis';
    root.add(cord);
  });
}

function buildGulubandChoker(root: THREE.Group, mats: SharedMaterials) {
  const panels = 11;
  for (let i = 0; i < panels; i++) {
    const t = i / (panels - 1);
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.56, Math.PI * 0.56, t);
    const r = 0.68;
    const x = Math.sin(angle) * r;
    const z = Math.cos(angle) * r * 0.45;
    const y = 0.62 + Math.abs(t - 0.5) * 0.18;

    const pos = new THREE.Vector3(x, y, z);
    const normal = new THREE.Vector3(Math.sin(angle), 0.12, Math.cos(angle)).normalize();

    const frameGeom = new THREE.BoxGeometry(0.18, 0.26, 0.042);
    const frame = new THREE.Mesh(frameGeom, mats.goldChassis);
    frame.name = `chassis_guluband_panel_${i}`;
    frame.userData.layerRole = 'chassis';
    frame.position.copy(pos);
    frame.lookAt(pos.clone().add(normal));
    root.add(frame);

    // Front Panchranga Meenakari inlay tile
    const enamelGeom = new THREE.BoxGeometry(0.145, 0.21, 0.014);
    const enamel = new THREE.Mesh(
      enamelGeom,
      i % 2 === 0 ? mats.meenakariCrimson : mats.meenakariEmerald,
    );
    enamel.name = `enamel_panchranga_tile_${i}`;
    enamel.userData.layerRole = 'enamel';
    enamel.position.copy(pos).addScaledVector(normal, 0.022);
    enamel.lookAt(pos.clone().add(normal));
    root.add(enamel);

    addPolkiCollet(
      root,
      mats,
      pos.clone().addScaledVector(normal, 0.036),
      normal,
      i === 5 ? 1.45 : 1.05,
      i === 5 ? 'polki' : i % 2 === 0 ? 'emerald' : 'polki',
      i,
    );

    addPearlDrop(
      root,
      mats,
      pos.clone().add(new THREE.Vector3(0, -0.14, 0)),
      0.95,
      i,
      i === 5,
    );
  }
}

function buildJadauHansli(root: THREE.Group, mats: SharedMaterials) {
  // Sculpted rigid crescent torque curve
  const points: THREE.Vector3[] = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = THREE.MathUtils.lerp(-Math.PI * 0.72, Math.PI * 0.72, t);
    points.push(
      new THREE.Vector3(
        Math.sin(angle) * 0.74,
        0.92 - Math.cos(angle) * 0.56,
        Math.cos(angle) * 0.16,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const torqueGeom = new THREE.TubeGeometry(curve, 48, 0.068, 16, false);
  const torque = new THREE.Mesh(torqueGeom, mats.goldChassis);
  torque.name = 'chassis_hansli_torque';
  torque.userData.layerRole = 'chassis';
  root.add(torque);

  // Jadau gallery collets along front crest
  for (let i = 0; i < 13; i++) {
    const u = 0.18 + (i / 12) * 0.64;
    const p = curve.getPointAt(u);
    const normal = new THREE.Vector3(p.x * 0.55, -0.15, 1).normalize();
    const scale = 1.25 - Math.abs(u - 0.5) * 1.1;

    addPolkiCollet(
      root,
      mats,
      p.clone().addScaledVector(normal, 0.068),
      normal,
      scale,
      i === 6 ? 'emerald' : i % 3 === 0 ? 'ruby' : 'polki',
      i,
    );

    if (i >= 3 && i <= 9) {
      addPearlDrop(
        root,
        mats,
        p.clone().add(new THREE.Vector3(0, -0.075, 0.03)),
        scale * 0.92,
        i,
        i === 6,
      );
    }
  }

  // Reverse floral enamel medallion at center back
  const medallionGeom = new THREE.CylinderGeometry(0.14, 0.14, 0.02, 24);
  medallionGeom.rotateX(Math.PI / 2);
  const medallion = new THREE.Mesh(medallionGeom, mats.meenakariCrimson);
  medallion.name = 'enamel_hansli_reverse';
  medallion.userData.layerRole = 'enamel';
  medallion.position.set(0, 0.36, 0.08);
  root.add(medallion);
}

/**
 * Generates a high-craftsmanship procedural PBR necklace fallback when a .glb file
 * is not yet present in `public/models/`.
 */
export function buildProceduralNecklace(variant: ProceduralVariant): THREE.Group {
  const root = new THREE.Group();
  root.name = `Procedural_${variant}`;
  const mats = createSharedMaterials();

  switch (variant) {
    case 'rani-haar':
      buildRaniHaar(root, mats);
      break;
    case 'guluband-choker':
      buildGulubandChoker(root, mats);
      break;
    case 'jadau-hansli':
      buildJadauHansli(root, mats);
      break;
  }

  // Slight upright museum easel tilt so collar contours read gracefully
  root.rotation.x = -0.18;
  return root;
}
