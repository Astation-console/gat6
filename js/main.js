import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';

// ===================== SCENE =====================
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

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.4, 0.85));
composer.addPass(new SMAAPass(window.innerWidth * renderer.getPixelRatio(), window.innerHeight * renderer.getPixelRatio()));

// ===================== LIGHTING =====================
scene.add(new THREE.AmbientLight(0xfff5e6, 0.55));
const sun = new THREE.DirectionalLight(0xfff0dd, 2.4);
sun.position.set(80, 120, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 10;
sun.shadow.camera.far = 400;
sun.shadow.camera.left = sun.shadow.camera.bottom = -120;
sun.shadow.camera.right = sun.shadow.camera.top = 120;
sun.shadow.bias = -0.0002;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0x87CEEB, 0x3a5f2a, 0.45));

// ===================== MAP =====================
function createMap() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x4a7c3f, roughness: 0.92 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.85 });
  const road1 = new THREE.Mesh(new THREE.PlaneGeometry(16, 500), roadMat);
  road1.rotation.x = -Math.PI / 2;
  road1.position.y = 0.05;
  scene.add(road1);
  const road2 = new THREE.Mesh(new THREE.PlaneGeometry(500, 16), roadMat);
  road2.rotation.x = -Math.PI / 2;
  road2.position.y = 0.05;
  scene.add(road2);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f0 });
  for (let i = -240; i < 240; i += 14) {
    const l1 = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 5), lineMat);
    l1.rotation.x = -Math.PI / 2;
    l1.position.set(0, 0.07, i);
    scene.add(l1);
    const l2 = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.35), lineMat);
    l2.rotation.x = -Math.PI / 2;
    l2.position.set(i, 0.07, 0);
    scene.add(l2);
  }

  const water = new THREE.Mesh(new THREE.PlaneGeometry(800, 300), new THREE.MeshStandardMaterial({ color: 0x1a6b8a, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.9 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.4, -320);
  scene.add(water);

  const beach = new THREE.Mesh(new THREE.PlaneGeometry(600, 80), new THREE.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.95 }));
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, 0.02, -200);
  scene.add(beach);

  for (let i = 0; i < 32; i++) {
    const x = (Math.random() - 0.5) * 440;
    const z = (Math.random() - 0.5) * 440;
    if (Math.abs(x) < 22 || Math.abs(z) < 22) continue;
    createPalm(x, z);
  }

  for (let i = 0; i < 20; i++) {
    const x = (Math.random() - 0.5) * 360;
    const z = (Math.random() - 0.5) * 360;
    if (Math.abs(x) < 35 || Math.abs(z) < 35) continue;
    createBuilding(x, z);
  }
}

function createPalm(x, z) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 7 + Math.random() * 2.5, 7), new THREE.MeshStandardMaterial({ color: 0x6b4e2e, roughness: 0.9 }));
  trunk.position.y = 4;
  trunk.castShadow = true;
  g.add(trunk);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6b2d, roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), leafMat);
    leaf.position.y = 7.3;
    leaf.rotation.y = (i / 6) * Math.PI * 2;
    leaf.rotation.z = -0.55;
    leaf.castShadow = true;
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  scene.add(g);
}

function createBuilding(x, z) {
  const h = 8 + Math.random() * 18;
  const w = 8 + Math.random() * 10;
  const d = 8 + Math.random() * 10;
  const colors = [0xf5e6d3, 0xe8d5c4, 0xd4c4b0, 0xffffff, 0xf0f0f0];
  const building = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: colors[Math.floor(Math.random() * colors.length)], roughness: 0.7 }));
  building.position.set(x, h / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
}

// ===================== PLAYER =====================
const player = {
  mesh: null,
  velocity: new THREE.Vector3(),
  onGround: true,
  speed: 11,
  runMult: 1.7,
  inCar: false,
  currentCar: null,
  yaw: 0,
  pitch: 0.12
};

function createPlayer() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 1.05, 6, 12), new THREE.MeshStandardMaterial({ color: 0x2a5caa, roughness: 0.6 }));
  body.position.y = 1.25;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 }));
  head.position.y = 2.15;
  head.castShadow = true;
  g.add(head);
  player.mesh = g;
  player.mesh.position.set(5, 0, 12);
  scene.add(player.mesh);
}

// ===================== CARS =====================
const cars = [];

function createCar(x, z, color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.65, 4.5), new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.65 }));
  body.position.y = 0.52;
  body.castShadow = true;
  g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.6, 2.1), new THREE.MeshStandardMaterial({ color: 0x111118, roughness: 0.3, metalness: 0.5 }));
  cabin.position.set(0, 1.1, -0.25);
  cabin.castShadow = true;
  g.add(cabin);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 });
  [[1.0, 0.35, 1.45], [-1.0, 0.35, 1.45], [1.0, 0.35, -1.45], [-1.0, 0.35, -1.45]].forEach(p => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(...p);
    w.castShadow = true;
    g.add(w);
  });
  g.position.set(x, 0, z);
  g.userData = { velocity: 0, maxSpeed: 42, accel: 26, brake: 40, turn: 2.0, occupied: false };
  scene.add(g);
  cars.push(g);
  return g;
}

// ===================== NPCS =====================
const npcs = [];

function createNPC(x, z) {
  const g = new THREE.Group();
  const colors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf39c12, 0x9b59b6, 0x1abc9c];
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 0.9, 5, 10), new THREE.MeshStandardMaterial({ color: colors[Math.floor(Math.random() * colors.length)], roughness: 0.7 }));
  body.position.y = 1.1;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7 }));
  head.position.y = 1.9;
  head.castShadow = true;
  g.add(head);
  g.position.set(x, 0, z);
  g.userData = { speed: 2.2 + Math.random() * 1.8, dir: Math.random() * Math.PI * 2, timer: 0, offset: Math.random() * 10 };
  scene.add(g);
  npcs.push(g);
}

// ===================== MOBILE + DESKTOP CONTROLS =====================
const input = { forward: 0, right: 0, run: false, jump: false };

const stick = document.getElementById('joystick-stick');
const base = document.getElementById('joystick-base');
const maxDist = 45;
let joyActive = false;
let joyOriginX = 0, joyOriginY = 0;

function joyStart(e) {
  e.preventDefault();
  const t = e.touches ? e.touches[0] : e;
  const rect = base.getBoundingClientRect();
  joyActive = true;
  joyOriginX = rect.left + rect.width / 2;
  joyOriginY = rect.top + rect.height / 2;
}
function joyMove(e) {
  if (!joyActive) return;
  e.preventDefault();
  const t = e.touches ? e.touches[0] : e;
  let dx = t.clientX - joyOriginX;
  let dy = t.clientY - joyOriginY;
  const dist = Math.hypot(dx, dy);
  if (dist > maxDist) { dx = dx / dist * maxDist; dy = dy / dist * maxDist; }
  stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  input.right = dx / maxDist;
  input.forward = -dy / maxDist;
}
function joyEnd() {
  joyActive = false;
  stick.style.transform = 'translate(-50%, -50%)';
  input.forward = 0;
  input.right = 0;
}

base.addEventListener('touchstart', joyStart, { passive: false });
base.addEventListener('touchmove', joyMove, { passive: false });
base.addEventListener('touchend', joyEnd);
base.addEventListener('mousedown', joyStart);
window.addEventListener('mousemove', joyMove);
window.addEventListener('mouseup', joyEnd);

// Buttons
const btnRun = document.getElementById('btn-run');
const btnJump = document.getElementById('btn-jump');
const btnEnter = document.getElementById('btn-enter');

function bindBtn(btn, key) {
  const down = (e) => { e.preventDefault(); input[key] = true; btn.classList.add('active'); };
  const up = () => { input[key] = false; btn.classList.remove('active'); };
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('touchend', up);
  btn.addEventListener('mousedown', down);
  btn.addEventListener('mouseup', up);
  btn.addEventListener('mouseleave', up);
}
bindBtn(btnRun, 'run');
bindBtn(btnJump, 'jump');

btnEnter.addEventListener('touchstart', (e) => { e.preventDefault(); tryEnterExitCar(); }, { passive: false });
btnEnter.addEventListener('mousedown', () => tryEnterExitCar());

// Touch look (right side)
let lookActive = false;
let lastX = 0, lastY = 0;

renderer.domElement.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1 && e.touches[0].clientX > window.innerWidth * 0.42) {
    lookActive = true;
    lastX = e.touches[0].clientX;
    lastY = e.touches[0].clientY;
  }
}, { passive: false });

renderer.domElement.addEventListener('touchmove', (e) => {
  if (!lookActive) return;
  e.preventDefault();
  const t = e.touches[0];
  player.yaw -= (t.clientX - lastX) * 0.0055;
  player.pitch -= (t.clientY - lastY) * 0.004;
  player.pitch = Math.max(-0.55, Math.min(0.65, player.pitch));
  lastX = t.clientX;
  lastY = t.clientY;
}, { passive: false });

renderer.domElement.addEventListener('touchend', () => lookActive = false);

// Keyboard fallback
const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'KeyE') tryEnterExitCar(); });
window.addEventListener('keyup', e => keys[e.code] = false);

// ===================== LOGIC =====================
function tryEnterExitCar() {
  if (player.inCar) {
    player.inCar = false;
    player.currentCar.userData.occupied = false;
    player.mesh.visible = true;
    player.mesh.position.copy(player.currentCar.position);
    player.mesh.position.x += 2.8;
    player.currentCar = null;
  } else {
    let nearest = null, minD = 5;
    cars.forEach(c => {
      const d = player.mesh.position.distanceTo(c.position);
      if (d < minD && !c.userData.occupied) { minD = d; nearest = c; }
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
  let fwd = input.forward;
  let rgt = input.right;
  if (keys['KeyW']) fwd = 1;
  if (keys['KeyS']) fwd = -1;
  if (keys['KeyA']) rgt = -1;
  if (keys['KeyD']) rgt = 1;
  const isRun = input.run || keys['ShiftLeft'];

  if (player.inCar) {
    const car = player.currentCar;
    const d = car.userData;
    if (fwd > 0.1) d.velocity += d.accel * dt * fwd;
    else if (fwd < -0.1) d.velocity -= d.brake * dt;
    else d.velocity *= 0.98;
    d.velocity = THREE.MathUtils.clamp(d.velocity, -d.maxSpeed * 0.35, d.maxSpeed);
    if (Math.abs(d.velocity) > 0.8) car.rotation.y -= rgt * d.turn * dt * Math.sign(d.velocity);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(car.quaternion);
    car.position.addScaledVector(forward, d.velocity * dt);
    document.getElementById('speed').textContent = Math.abs(Math.round(d.velocity * 3.6)) + ' km/h';

    const offset = new THREE.Vector3(0, 5, 10);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
    camera.position.lerp(car.position.clone().add(offset), 0.1);
    camera.lookAt(car.position.x, car.position.y + 1.3, car.position.z);
    return;
  }

  if (Math.abs(fwd) > 0.05 || Math.abs(rgt) > 0.05) {
    const speed = isRun ? player.speed * player.runMult : player.speed;
    const moveX = (Math.sin(player.yaw) * fwd + Math.cos(player.yaw) * rgt) * speed * dt;
    const moveZ = (Math.cos(player.yaw) * fwd - Math.sin(player.yaw) * rgt) * speed * dt;
    player.mesh.position.x += moveX;
    player.mesh.position.z += moveZ;
    const targetRot = Math.atan2(moveX, moveZ);
    player.mesh.rotation.y = THREE.MathUtils.lerp(player.mesh.rotation.y, targetRot, 0.18);
  }

  if ((input.jump || keys['Space']) && player.onGround) {
    player.velocity.y = 8.5;
    player.onGround = false;
  }
  player.velocity.y -= 22 * dt;
  player.mesh.position.y += player.velocity.y * dt;
  if (player.mesh.position.y <= 0) {
    player.mesh.position.y = 0;
    player.velocity.y = 0;
    player.onGround = true;
  }

  const offset = new THREE.Vector3(0, 3.4 + player.pitch * 2, 7);
  offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), player.yaw);
  camera.position.lerp(player.mesh.position.clone().add(offset), 0.12);
  const look = player.mesh.position.clone();
  look.y += 1.5;
  camera.lookAt(look);
}

function updateNPCs(dt) {
  npcs.forEach(n => {
    const d = n.userData;
    d.timer -= dt;
    if (d.timer <= 0) { d.dir += (Math.random() - 0.5) * 1.8; d.timer = 2 + Math.random() * 3.5; }
    n.position.x += Math.sin(d.dir) * d.speed * dt;
    n.position.z += Math.cos(d.dir) * d.speed * dt;
    if (Math.abs(n.position.x) > 230) d.dir += Math.PI;
    if (Math.abs(n.position.z) > 230) d.dir += Math.PI;
    n.rotation.y = d.dir;
    n.position.y = Math.sin(Date.now() * 0.007 + d.offset) * 0.04;
  });
}

// ===================== INIT =====================
function init() {
  createMap();
  createPlayer();
  createCar(8, 6, 0xff2d75);
  createCar(-10, 4, 0x00f5d4);
  createCar(14, -8, 0xf5c518);
  createCar(-7, -12, 0x3a86ff);
  createCar(22, 18, 0xffffff);
  for (let i = 0; i < 15; i++) createNPC((Math.random() - 0.5) * 150, (Math.random() - 0.5) * 150);
  setTimeout(() => document.getElementById('loading').classList.add('hidden'), 900);
}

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
