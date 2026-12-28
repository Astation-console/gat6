import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

// ===================== SCENE SETUP =====================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87CEEB);
scene.fog = new THREE.FogExp2(0x87CEEB, 0.0018);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 8, 20);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// Post-processing
const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.4, 0.85);
composer.addPass(bloomPass);

const smaaPass = new SMAAPass(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio());
composer.addPass(smaaPass);

// ===================== LIGHTING (GTA 6 vibe) =====================
const ambient = new THREE.AmbientLight(0xfff5e6, 0.55);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff0dd, 2.4);
sun.position.set(80, 120, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 400;
sun.shadow.camera.left = -150;
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150;
sun.shadow.camera.bottom = -150;
sun.shadow.bias = -0.0002;
scene.add(sun);

const hemi = new THREE.HemisphereLight(0x87CEEB, 0x3a5f2a, 0.45);
scene.add(hemi);

// ===================== GROUND / MAP =====================
function createMap() {
  // Main ground
  const groundGeo = new THREE.PlaneGeometry(600, 600, 128, 128);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x4a7c3f,
    roughness: 0.92,
    metalness: 0.05
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Roads
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.85 });
  const road1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 500), roadMat);
  road1.rotation.x = -Math.PI / 2;
  road1.position.y = 0.05;
  road1.receiveShadow = true;
  scene.add(road1);

  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(500, 18), roadMat);
  road2.rotation.x = -Math.PI / 2;
  road2.position.y = 0.05;
  road2.receiveShadow = true;
  scene.add(road2);

  // Road markings
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f0 });
  for (let i = -240; i < 240; i += 14) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 6), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.07, i);
    scene.add(line);
  }
  for (let i = -240; i < 240; i += 14) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.4), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(i, 0.07, 0);
    scene.add(line);
  }

  // Sidewalks
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xb8b0a0, roughness: 0.9 });
  const side1 = new THREE.Mesh(new THREE.BoxGeometry(26, 0.25, 500), sideMat);
  side1.position.set(0, 0.12, 0);
  side1.receiveShadow = true;
  scene.add(side1);

  // Water (ocean feel)
  const waterGeo = new THREE.PlaneGeometry(800, 300);
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1a6b8a,
    roughness: 0.15,
    metalness: 0.6,
    transparent: true,
    opacity: 0.92
  });
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.4, -320);
  scene.add(water);

  // Beach
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(600, 80),
    new THREE.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.95 })
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.02, -200);
  beach.receiveShadow = true;
  scene.add(beach);

  // Palm trees (stylized)
  for (let i = 0; i < 40; i++) {
    createPalmTree(
      (Math.random() - 0.5) * 480,
      (Math.random() - 0.5) * 480
    );
  }

  // Buildings (simple but nice)
  for (let i = 0; i < 25; i++) {
    createBuilding(
      (Math.random() - 0.5) * 400,
      (Math.random() - 0.5) * 400
    );
  }
}

function createPalmTree(x, z) {
  const group = new THREE.Group();

  // Trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.4, 7 + Math.random() * 3, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4e2e, roughness: 0.9 })
  );
  trunk.position.y = 4;
  trunk.castShadow = true;
  group.add(trunk);

  // Leaves
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6b2d, roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.2), leafMat);
    leaf.position.y = 7.5 + Math.random() * 0.5;
    leaf.rotation.y = (i / 7) * Math.PI * 2;
    leaf.rotation.z = -0.6 + Math.random() * 0.2;
    leaf.castShadow = true;
    group.add(leaf);
  }

  group.position.set(x, 0, z);
  // Avoid roads
  if (Math.abs(x) < 20 || Math.abs(z) < 20) return;
  scene.add(group);
}

function createBuilding(x, z) {
  if (Math.abs(x) < 30 || Math.abs(z) < 30) return;

  const h = 8 + Math.random() * 22;
  const w = 8 + Math.random() * 12;
  const d = 8 + Math.random() * 12;

  const colors = [0xf5e6d3, 0xe8d5c4, 0xd4c4b0, 0xc9b8a5, 0xffffff, 0xf0f0f0];
  const mat = new THREE.MeshStandardMaterial({
    color: colors[Math.floor(Math.random() * colors.length)],
    roughness: 0.7,
    metalness: 0.1
  });

  const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  building.position.set(x, h / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);

  // Windows
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x88ccee,
    emissive: 0x224466,
    emissiveIntensity: 0.15,
    roughness: 0.2,
    metalness: 0.6
  });
  const floors = Math.floor(h / 3);
  for (let f = 1; f < floors; f++) {
    for (let side = 0; side < 2; side++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), winMat);
      win.position.set(
        side === 0 ? x + w / 2 + 0.02 : x - w / 2 - 0.02,
        f * 3,
        z + (Math.random() - 0.5) * (d - 2)
      );
      win.rotation.y = side === 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(win);
    }
  }
}

// ===================== PLAYER =====================
const player = {
  mesh: null,
  velocity: new THREE.Vector3(),
  direction: new THREE.Vector3(),
  onGround: true,
  speed: 12,
  runMultiplier: 1.8,
  inCar: false,
  currentCar: null
};

function createPlayer() {
  const group = new THREE.Group();

  // Body
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.4, 1.1, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x2a5caa, roughness: 0.6 })
  );
  body.position.y = 1.3;
  body.castShadow = true;
  group.add(body);

  // Head
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })
  );
  head.position.y = 2.25;
  head.castShadow = true;
  group.add(head);

  // Simple hair
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 })
  );
  hair.position.y = 2.35;
  group.add(hair);

  player.mesh = group;
  player.mesh.position.set(5, 0, 15);
  scene.add(player.mesh);
}

// ===================== CARS =====================
const cars = [];

function createCar(x, z, color = 0xff2d75) {
  const group = new THREE.Group();

  // Body
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.7, 4.6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.7 })
  );
  body.position.y = 0.55;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Cabin
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.65, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.3, metalness: 0.5 })
  );
  cabin.position.set(0, 1.15, -0.3);
  cabin.castShadow = true;
  group.add(cabin);

  // Windows
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x88ccee,
    transparent: true,
    opacity: 0.4,
    roughness: 0.1,
    metalness: 0.8
  });
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.55), glassMat);
  windshield.position.set(0, 1.2, 0.85);
  windshield.rotation.x = -0.3;
  group.add(windshield);

  // Wheels
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  const positions = [
    [1.05, 0.38, 1.5],
    [-1.05, 0.38, 1.5],
    [1.05, 0.38, -1.5],
    [-1.05, 0.38, -1.5]
  ];
  positions.forEach(p => {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(...p);
    wheel.castShadow = true;
    group.add(wheel);
  });

  // Lights
  const headlight = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.18, 0.1),
    new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc, emissiveIntensity: 0.6 })
  );
  headlight.position.set(0.7, 0.55, 2.3);
  group.add(headlight);
  const headlight2 = headlight.clone();
  headlight2.position.x = -0.7;
  group.add(headlight2);

  group.position.set(x, 0, z);
  group.userData = {
    velocity: 0,
    maxSpeed: 48,
    acceleration: 28,
    brake: 45,
    turnSpeed: 2.1,
    occupied: false
  };

  scene.add(group);
  cars.push(group);
  return group;
}

// ===================== NPCs =====================
const npcs = [];

function createNPC(x, z) {
  const group = new THREE.Group();

  const colors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6, 0x1abc9c];
  const shirtColor = colors[Math.floor(Math.random() * colors.length)];

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.35, 0.95, 6, 12),
    new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 })
  );
  body.position.y = 1.15;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 })
  );
  head.position.y = 2.0;
  head.castShadow = true;
  group.add(head);

  group.position.set(x, 0, z);
  group.userData = {
    speed: 2.5 + Math.random() * 2,
    direction: Math.random() * Math.PI * 2,
    changeTimer: 0,
    walkOffset: Math.random() * 10
  };

  scene.add(group);
  npcs.push(group);
}

// ===================== CONTROLS =====================
const keys = {};
let pointerLocked = false;

document.addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'KeyE') tryEnterExitCar();
});
document.addEventListener('keyup', e => keys[e.code] = false);

const controls = new PointerLockControls(camera, document.body);
document.body.addEventListener('click', () => {
  if (!pointerLocked) controls.lock();
});
controls.addEventListener('lock', () => pointerLocked = true);
controls.addEventListener('unlock', () => pointerLocked = false);

// ===================== GAME LOGIC =====================
function tryEnterExitCar() {
  if (player.inCar) {
    // Exit
    player.inCar = false;
    player.currentCar.userData.occupied = false;
    player.mesh.visible = true;
    player.mesh.position.copy(player.currentCar.position);
    player.mesh.position.x += 2.5;
    player.currentCar = null;
  } else {
    // Find nearest car
    let nearest = null;
    let minDist = 4.5;
    cars.forEach(car => {
      const dist = player.mesh.position.distanceTo(car.position);
      if (dist < minDist && !car.userData.occupied) {
        minDist = dist;
        nearest = car;
      }
    });
    if (nearest) {
      player.inCar = true;
      player.currentCar = nearest;
      nearest.userData.occupied = true;
      player.mesh.visible = false;
    }
  }
}

function updatePlayer(dt) {
  if (player.inCar) {
    updateCar(player.currentCar, dt);
    // Camera follow car
    const car = player.currentCar;
    const offset = new THREE.Vector3(0, 4.5, 9);
    offset.applyQuaternion(car.quaternion);
    camera.position.lerp(car.position.clone().add(offset), 0.08);
    camera.lookAt(car.position.x, car.position.y + 1.2, car.position.z);
    return;
  }

  // Walking
  player.direction.set(0, 0, 0);
  if (keys['KeyW']) player.direction.z -= 1;
  if (keys['KeyS']) player.direction.z += 1;
  if (keys['KeyA']) player.direction.x -= 1;
  if (keys['KeyD']) player.direction.x += 1;

  if (player.direction.length() > 0) {
    player.direction.normalize();
    const speed = keys['ShiftLeft'] ? player.speed * player.runMultiplier : player.speed;

    // Move relative to camera
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const move = new THREE.Vector3();
    move.addScaledVector(forward, -player.direction.z);
    move.addScaledVector(right, player.direction.x);
    move.normalize().multiplyScalar(speed * dt);

    player.mesh.position.add(move);

    // Face movement direction
    if (move.length() > 0.01) {
      const angle = Math.atan2(move.x, move.z);
      player.mesh.rotation.y = THREE.MathUtils.lerp(player.mesh.rotation.y, angle, 0.15);
    }
  }

  // Simple gravity / jump
  if (keys['Space'] && player.onGround) {
    player.velocity.y = 9;
    player.onGround = false;
  }
  player.velocity.y -= 25 * dt;
  player.mesh.position.y += player.velocity.y * dt;

  if (player.mesh.position.y <= 0) {
    player.mesh.position.y = 0;
    player.velocity.y = 0;
    player.onGround = true;
  }

  // Camera follow player
  if (pointerLocked) {
    const offset = new THREE.Vector3(0, 3.2, 6.5);
    offset.applyQuaternion(player.mesh.quaternion);
    camera.position.lerp(player.mesh.position.clone().add(offset), 0.12);
    // Keep looking slightly ahead
    const lookTarget = player.mesh.position.clone();
    lookTarget.y += 1.6;
    camera.lookAt(lookTarget);
  }
}

function updateCar(car, dt) {
  const data = car.userData;

  if (keys['KeyW']) {
    data.velocity += data.acceleration * dt;
  } else if (keys['KeyS']) {
    data.velocity -= data.brake * dt;
  } else {
    data.velocity *= 0.985; // friction
  }

  data.velocity = THREE.MathUtils.clamp(data.velocity, -data.maxSpeed * 0.4, data.maxSpeed);

  if (Math.abs(data.velocity) > 0.5) {
    if (keys['KeyA']) car.rotation.y += data.turnSpeed * dt * Math.sign(data.velocity);
    if (keys['KeyD']) car.rotation.y -= data.turnSpeed * dt * Math.sign(data.velocity);
  }

  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(car.quaternion);
  car.position.addScaledVector(forward, data.velocity * dt);

  // Update speed UI
  document.getElementById('speed').textContent = Math.abs(Math.round(data.velocity * 3.6)) + ' km/h';
}

function updateNPCs(dt) {
  npcs.forEach(npc => {
    const data = npc.userData;
    data.changeTimer -= dt;

    if (data.changeTimer <= 0) {
      data.direction += (Math.random() - 0.5) * 1.5;
      data.changeTimer = 2 + Math.random() * 4;
    }

    const moveX = Math.sin(data.direction) * data.speed * dt;
    const moveZ = Math.cos(data.direction) * data.speed * dt;

    npc.position.x += moveX;
    npc.position.z += moveZ;

    // Keep in bounds roughly
    if (Math.abs(npc.position.x) > 250) data.direction += Math.PI;
    if (Math.abs(npc.position.z) > 250) data.direction += Math.PI;

    // Face direction
    npc.rotation.y = data.direction;

    // Simple walk bob
    npc.position.y = Math.sin(Date.now() * 0.008 + data.walkOffset) * 0.05;
  });
}

// ===================== INIT =====================
function init() {
  createMap();
  createPlayer();

  // Spawn cars
  createCar(8, 8, 0xff2d75);
  createCar(-12, 5, 0x00f5d4);
  createCar(15, -10, 0xf5c518);
  createCar(-8, -15, 0x3a86ff);
  createCar(25, 20, 0xffffff);

  // Spawn NPCs
  for (let i = 0; i < 18; i++) {
    createNPC(
      (Math.random() - 0.5) * 180,
      (Math.random() - 0.5) * 180
    );
  }

  // Hide loading
  setTimeout(() => {
    document.getElementById('loading').classList.add('hidden');
  }, 1200);
}

// ===================== LOOP =====================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  updatePlayer(dt);
  updateNPCs(dt);

  composer.render();
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

init();
animate();
