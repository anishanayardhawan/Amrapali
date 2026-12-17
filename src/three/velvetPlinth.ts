import * as THREE from 'three';

export const PLINTH_TOP_Y = 0;

/**
 * Creates a grounded museum-grade deep burgundy velvet plinth with brushed
 * antique gold bezel rings and a matte shadow-receiving floor stage.
 */
export function createVelvetPlinth(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'AmrapaliVelvetPlinth';

  // Deep burgundy-oxblood woven velvet cushion
  const velvetMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2E0A14'),
    roughness: 0.9,
    metalness: 0.02,
    sheen: 0.9,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color('#5C182B'),
  });

  const obsidianBaseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#16050A'),
    roughness: 0.62,
    metalness: 0.18,
  });

  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#D4A64A'),
    roughness: 0.25,
    metalness: 0.94,
  });

  // Top velvet cushion deck (top surface sits at y = PLINTH_TOP_Y = 0)
  const deckGeom = new THREE.CylinderGeometry(1.38, 1.44, 0.12, 72);
  const deck = new THREE.Mesh(deckGeom, velvetMat);
  deck.position.y = -0.06;
  deck.receiveShadow = true;
  group.add(deck);

  // Brass inlay ring around upper edge
  const upperRimGeom = new THREE.TorusGeometry(1.39, 0.014, 16, 84);
  const upperRim = new THREE.Mesh(upperRimGeom, brassTrimMat);
  upperRim.rotation.x = Math.PI / 2;
  upperRim.position.y = -0.008;
  upperRim.receiveShadow = true;
  group.add(upperRim);

  // Lower dark oxblood stone pedestal tier
  const lowerTierGeom = new THREE.CylinderGeometry(1.52, 1.62, 0.22, 72);
  const lowerTier = new THREE.Mesh(lowerTierGeom, obsidianBaseMat);
  lowerTier.position.y = -0.23;
  lowerTier.receiveShadow = true;
  group.add(lowerTier);

  // Lower brass fillet ring
  const lowerRimGeom = new THREE.TorusGeometry(1.52, 0.01, 12, 84);
  const lowerRim = new THREE.Mesh(lowerRimGeom, brassTrimMat);
  lowerRim.rotation.x = Math.PI / 2;
  lowerRim.position.y = -0.12;
  group.add(lowerRim);

  // Matte studio shadow catcher floor
  const stageGeom = new THREE.CircleGeometry(7.5, 64);
  const stageMat = new THREE.ShadowMaterial({ opacity: 0.32 });
  const stage = new THREE.Mesh(stageGeom, stageMat);
  stage.rotation.x = -Math.PI / 2;
  stage.position.y = -0.34;
  stage.receiveShadow = true;
  group.add(stage);

  return group;
}
