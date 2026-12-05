import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function createSurfaceTexture(kind: 'stone' | 'wood' | 'plaster' | 'water') {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const noise = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    const grain = noise - Math.floor(noise);
    let value = 220 + grain * 30;
    if (kind === 'stone') value = 190 + grain * 28 + 18 * Math.sin(y * 0.12 + Math.sin(x * 0.02));
    if (kind === 'wood') value = 165 + grain * 30 + 28 * Math.sin(y * 0.8 + 2 * Math.sin(x * 0.016));
    if (kind === 'water') value = 125 + 50 * Math.sin(x * Math.PI / 32 + 2 * Math.sin(y * Math.PI / 64))
      + 35 * Math.sin(y * Math.PI / 16 + Math.sin(x * Math.PI / 64));
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Static scenery outside the office's walkable bounds; no continuous render loop needed. */
export function createIslandLandscape(lowDetail: boolean) {
  const group = new THREE.Group();
  group.name = 'Office island landscape';
  const resources: { dispose(): void }[] = [];
  let seed = 9127;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const material = (color: number, roughness = 0.9) => {
    const value = new THREE.MeshStandardMaterial({ color, roughness });
    resources.push(value);
    return value;
  };
  const sandstone = material(0xc49b69);
  const grass = material(0x65723c);
  const bark = material(0x735237);
  const leaves = material(0x65763d);
  const water = material(0x236d70, 0.26);
  water.metalness = 0.18;
  const stoneTex = createSurfaceTexture('stone');
  const woodTex = createSurfaceTexture('wood');
  const waterTex = createSurfaceTexture('water');
  waterTex.repeat.set(5, 5);
  sandstone.bumpMap = stoneTex; sandstone.bumpScale = 0.18;
  bark.bumpMap = woodTex; bark.bumpScale = 0.12;
  grass.bumpMap = stoneTex; grass.bumpScale = 0.08;
  water.bumpMap = waterTex; water.bumpScale = 0.09;
  resources.push(stoneTex, woodTex, waterTex);
  const foam = material(0x9fc5b5);
  const rockGeometry = new THREE.DodecahedronGeometry(1, 1);
  const vertices = rockGeometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
    const r = 1 + 0.09 * Math.sin(x * 8 + z * 5) * Math.cos(y * 7);
    vertices.setXYZ(i, x * r, y * r, z * r);
  }
  rockGeometry.computeVertexNormals();
  const crownGeometry = new THREE.IcosahedronGeometry(1, 1);
  const trunkGeometry = new THREE.CylinderGeometry(0.17, 0.29, 1, 7);
  resources.push(rockGeometry, crownGeometry, trunkGeometry);

  const add = (geometry: THREE.BufferGeometry, mat: THREE.Material,
    position: [number, number, number], scale: [number, number, number]) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.castShadow = !lowDetail;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  const outline = new THREE.Shape();
  outline.moveTo(-17, -17);
  outline.quadraticCurveTo(-22, -17, -22, -11);
  outline.lineTo(-22, 12);
  outline.quadraticCurveTo(-21, 17, -16, 18);
  outline.lineTo(16, 18);
  outline.quadraticCurveTo(22, 17, 22, 12);
  outline.lineTo(22, -11);
  outline.quadraticCurveTo(22, -17, 17, -17);
  outline.closePath();
  const islandGeometry = new THREE.ExtrudeGeometry(outline, {
    depth: 2.6, bevelEnabled: true, bevelSegments: 2,
    steps: 1, bevelSize: 0.6, bevelThickness: 0.45, curveSegments: 8,
  });
  islandGeometry.rotateX(-Math.PI / 2);
  resources.push(islandGeometry);
  add(islandGeometry, sandstone, [0, -3.2, 1.5], [1, 1, 1]);
  const grassGeometry = new THREE.ShapeGeometry(outline, 8);
  grassGeometry.rotateX(-Math.PI / 2);
  resources.push(grassGeometry);
  add(grassGeometry, grass, [0, -0.13, 1.5], [1, 1, 1]).castShadow = false;

  // Instance the shoreline so its silhouette costs one draw call per material.
  const rocksPerLayer = lowDetail ? 55 : 90;
  const rockCount = rocksPerLayer * 4;
  const rocks = new THREE.InstancedMesh(rockGeometry, sandstone, rockCount);
  const transform = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const layer = Math.floor(i / rocksPerLayer);
    const angle = (i % rocksPerLayer + layer * 0.35) / rocksPerLayer * Math.PI * 2;
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * 21.4;
    const z = Math.sign(s) * Math.pow(Math.abs(s), 0.45) * 17.5 + 1.5;
    const variation = (Math.sin(i * 127.1) + 1) / 2;
    transform.position.set(x + random() * 0.4, -0.65 - layer * 0.82, z + random() * 0.4);
    transform.rotation.set(random() * 0.12, i * 1.7, random() * 0.1);
    transform.scale.set(1.1 + variation, 0.5 + random() * 0.2, 1.1 + variation * 0.7);
    transform.updateMatrix();
    rocks.setMatrixAt(i, transform.matrix);
    rocks.setColorAt(i, tint.setHSL(0.1, 0.13, 0.72 + variation * 0.2));
  }
  rocks.castShadow = !lowDetail;
  rocks.receiveShadow = true;
  group.add(rocks);
  resources.push(rocks);

  const treePositions = [[-19, -11], [-20, -3], [-19, 8], [19.5, -10],
    [20, 1], [19.5, 10], [-13, -14], [1, -14], [12, -14]];
  const crowns: THREE.Vector3[] = [];
  const branch = (start: THREE.Vector3, end: THREE.Vector3, radius: number) => {
    const direction = end.clone().sub(start);
    const middle = start.clone().add(end).multiplyScalar(0.5);
    const object = add(trunkGeometry, bark, [middle.x, middle.y, middle.z], [radius, direction.length(), radius]);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  };
  treePositions.forEach(([x, z], index) => {
    const height = 4 + (index % 3) * 0.6;
    const fork = new THREE.Vector3(x + 0.25, height * 0.55, z);
    branch(new THREE.Vector3(x, -0.1, z), fork, 1.35);
    for (let j = 0; j < 5; j++) {
      const angle = j * 2.4 + index;
      const tip = new THREE.Vector3(x + Math.cos(angle) * 1.3, height + random() * 0.7, z + Math.sin(angle) * 1.3);
      branch(fork, tip, 0.6);
      crowns.push(tip);
    }
    for (let j = 0; j < 4; j++) {
      const angle = j * Math.PI / 2;
      branch(new THREE.Vector3(x + Math.cos(angle) * 0.85, -0.05, z + Math.sin(angle) * 0.85),
        new THREE.Vector3(x, 0.6, z), 0.65);
    }
  });
  const leafGeometry = new THREE.IcosahedronGeometry(1, 0);
  const leavesPerCrown = lowDetail ? 40 : 150;
  const canopy = new THREE.InstancedMesh(leafGeometry, leaves, crowns.length * leavesPerCrown);
  for (let i = 0; i < canopy.count; i++) {
    const center = crowns[Math.floor(i / leavesPerCrown)];
    const angle = random() * Math.PI * 2, elevation = random() * 2 - 1;
    const radius = Math.cbrt(random()) * 1.5;
    const ring = Math.sqrt(1 - elevation * elevation);
    transform.position.set(center.x + Math.cos(angle) * ring * radius, center.y + elevation * radius * 0.7, center.z + Math.sin(angle) * ring * radius);
    transform.rotation.set(random() * 3, random() * 6, random() * 3);
    const size = 0.19 + random() * 0.18;
    transform.scale.set(size, size * 0.48, size * 1.4);
    transform.updateMatrix(); canopy.setMatrixAt(i, transform.matrix);
    canopy.setColorAt(i, tint.setHSL(0.15 + random() * 0.05, 0.3, 0.46 + random() * 0.5));
  }
  canopy.castShadow = !lowDetail; canopy.receiveShadow = true;
  group.add(canopy); resources.push(leafGeometry, canopy);

  const shrubCount = lowDetail ? 400 : 1600;
  const shrubs = new THREE.InstancedMesh(leafGeometry, leaves, shrubCount);
  for (let i = 0; i < shrubCount; i++) {
    const side = i % 4;
    const along = random();
    const x = side < 2 ? (side === 0 ? -19 : 19) : -17 + along * 34;
    const z = side < 2 ? -12 + along * 27 : (side === 2 ? -14 : 17.4);
    const size = 0.12 + random() * 0.16;
    transform.position.set(Math.abs(x) < 2.5 && z > 15 ? x + 4 : x + Math.sin(i) * 0.6, size * 0.6, z + random() * 0.9);
    transform.rotation.set(0, i, 0);
    transform.scale.set(size, size * 2, size * 0.45);
    transform.updateMatrix();
    shrubs.setMatrixAt(i, transform.matrix);
    shrubs.setColorAt(i, tint.setHSL(0.19, 0.2, 0.65 + (i % 4) * 0.07));
  }
  shrubs.receiveShadow = true;
  group.add(shrubs);
  resources.push(shrubs);

  const timber = material(0x805332);
  timber.bumpMap = woodTex; timber.bumpScale = 0.1;
  const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
  resources.push(box);
  const walkMeshes: THREE.Object3D[] = [];
  walkMeshes.push(add(box, sandstone, [0, -0.24, 17.4], [4.4, 0.45, 4.3]));
  for (let i = 0; i < 13; i++) {
    const plank = add(box, timber, [0, -0.16, 19.4 + i * 0.62], [3.6, 0.28, 0.57]);
    plank.rotation.y = (random() - 0.5) * 0.012;
    walkMeshes.push(plank);
  }
  for (const x of [-1.85, 1.85]) {
    for (let i = 0; i < 5; i++) {
      const z = 19.4 + i * 1.86;
      add(box, timber, [x, -0.48, z], [0.16, 1.15, 0.16]);
      add(box, timber, [x, 0.72, z], [0.24, 0.12, 0.24]);
    }
    add(box, timber, [x, 0.72, 23.1], [0.12, 0.14, 7.6]);
    add(box, timber, [x, 0.34, 23.1], [0.08, 0.08, 7.6]);
  }
  add(box, timber, [0, 0.72, 26.85], [3.8, 0.14, 0.13]);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    add(box, sandstone, [-1.57 + col * 1.04, 0.015, 15.8 + row * 0.82], [0.98, 0.07, 0.76]);
  }
  const flowerMaterial = material(0xf5ce76);
  const flowers = new THREE.InstancedMesh(leafGeometry, flowerMaterial, 180);
  for (let i = 0; i < flowers.count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    transform.position.set(side * (18.8 + random()), 0.4, -12 + random() * 29);
    transform.scale.set(0.09, 0.04, 0.09); transform.updateMatrix();
    flowers.setMatrixAt(i, transform.matrix);
  }
  group.add(flowers); resources.push(flowers);

  const seaGeometry = new THREE.PlaneGeometry(240, 240);
  seaGeometry.rotateX(-Math.PI / 2);
  resources.push(seaGeometry);
  add(seaGeometry, water, [0, -3.4, 0], [1, 1, 1]).castShadow = false;
  const rippleGeometry = new THREE.TorusGeometry(1, 0.013, 3, 40);
  rippleGeometry.rotateX(-Math.PI / 2);
  resources.push(rippleGeometry);
  for (let i = 0; i < 24; i++) {
    const angle = i * 2.4;
    const ripple = add(rippleGeometry, foam,
      [Math.cos(angle) * (25 + i % 6), -3.37, Math.sin(angle) * (24 + i % 7)],
      [1.8 + i % 3, 1, 0.5]);
    ripple.castShadow = false;
  }

  return { group, walkMeshes, dispose: () => resources.forEach(resource => resource.dispose()) };
}
