import * as THREE from 'three';

const $ = (id) => document.getElementById(id);
const ui = {
  boot:$('boot'), menu:$('main-menu'), pause:$('pause-screen'), hud:$('hud'),
  mobile:$('mobile-controls'), play:$('play-button'), resume:$('resume-button'),
  pauseBtn:$('pause-button'), missionTitle:$('mission-title'), missionDetail:$('mission-detail'),
  missionKicker:$('mission-kicker'), clock:$('clock'), speed:$('speed'), speedFill:$('speed-fill'),
  gear:$('gear'), location:$('location-name'), hint:$('interaction-hint'),
  hintText:$('interaction-text'), toast:$('toast'), map:$('minimap'),
  stickZone:$('stick-zone'), stickBase:$('stick-base'), stickKnob:$('stick-knob'),
  lookZone:$('look-zone'), jump:$('jump-button'), run:$('run-button'), use:$('use-button')
};

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101b2a);
scene.fog = new THREE.FogExp2(0x101b2a, 0.0058);

const camera = new THREE.PerspectiveCamera(67, window.innerWidth/window.innerHeight, 0.1, 260);

const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.domElement.id = 'world';
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = false;
$('game').prepend(renderer.domElement);

const hemi = new THREE.HemisphereLight(0x8198b8,0x14191c,1.05);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffb77d,.78);
sun.position.set(-38,70,25);
scene.add(sun);
const cityGlow = new THREE.PointLight(0x5ca7a9,70,100,2);
cityGlow.position.set(-16,20,-13);
scene.add(cityGlow);

const mats = {
  asphalt:new THREE.MeshStandardMaterial({color:0x182329,roughness:.68,metalness:.08}),
  sidewalk:new THREE.MeshStandardMaterial({color:0x8a8e88,roughness:1}),
  concrete:new THREE.MeshStandardMaterial({color:0x6d7777,roughness:.95}),
  grass:new THREE.MeshStandardMaterial({color:0x52654d,roughness:1}),
  sand:new THREE.MeshStandardMaterial({color:0xc2aa7d,roughness:1}),
  water:new THREE.MeshStandardMaterial({color:0x267d86,roughness:.32,metalness:.18}),
  glass:new THREE.MeshStandardMaterial({color:0x375d68,roughness:.25,metalness:.36,emissive:0x10242a}),
  windowLit:new THREE.MeshStandardMaterial({color:0xffd99a,emissive:0xffa64a,emissiveIntensity:.75,roughness:.4}),
  white:new THREE.MeshStandardMaterial({color:0xe7e2d4,roughness:.75}),
  dark:new THREE.MeshStandardMaterial({color:0x141d22,roughness:.65}),
  trim:new THREE.MeshStandardMaterial({color:0xb0a38b,roughness:.72}),
  green:new THREE.MeshStandardMaterial({color:0x405e4e,roughness:.9}),
  neon:new THREE.MeshStandardMaterial({color:0xd9ff69,emissive:0x9fcf31,emissiveIntensity:1.6}),
  redNeon:new THREE.MeshStandardMaterial({color:0xff6d65,emissive:0xb82e2d,emissiveIntensity:1.35}),
  cyanNeon:new THREE.MeshStandardMaterial({color:0x64e7e1,emissive:0x299eac,emissiveIntensity:1.45})
};
const colliders = [];
const parkedCars = [];
const clock = new THREE.Clock();
let running = false, paused = false, gameStarted = false, mode = 'foot';
let missionStage = 0, gameMinutes = 22*60+18, toastTimer = 0;
let cameraYaw = 0.16, cameraPitch = 0.22, cameraDistance = 7.2;
let moveInput = {x:0,y:0}, lookPointer = null, stickPointer = null;
let jumpQueued = false, sprintHeld = false;
const keys = Object.create(null);
const playerVelocity = new THREE.Vector3();
const playerPosition = new THREE.Vector3(-10,0,7);
let verticalVelocity = 0, onGround = true;
const PLAYER_RADIUS = .43;
const worldTarget = new THREE.Vector3();

const mat = (color,roughness=.8,metalness=0,emissive=0x000000) => new THREE.MeshStandardMaterial({color,roughness,metalness,emissive});
function box(parent,w,h,d,material,x,y,z,cast=false){
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);
  if(cast) mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
function cylinder(parent,r1,r2,h,material,x,y,z,segments=12){
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);
  mesh.position.set(x,y,z); parent.add(mesh); return mesh;
}
function addCollider(x,z,hx,hz,kind='solid'){ colliders.push({x,z,hx,hz,kind}); }

function textTexture(text,background,foreground){
  const canvas = document.createElement('canvas');
  canvas.width=512; canvas.height=150;
  const c=canvas.getContext('2d');
  c.fillStyle=background; c.fillRect(0,0,512,150);
  c.fillStyle=foreground; c.font='900 48px Arial';
  c.textAlign='center'; c.textBaseline='middle';
  c.fillText(text,256,77);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
function makeSign(parent,label,x,y,z,w=4,h=1.05,color='#d8ff6a'){
  const board=new THREE.Mesh(new THREE.BoxGeometry(w,h,.12),new THREE.MeshStandardMaterial({map:textTexture(label,'#111a1d',color),roughness:.65,emissive:0x172016}));
  board.position.set(x,y,z); parent.add(board);
  const glow=new THREE.PointLight(color==='#ff776e'?0xff655c:0xb9ed63,1.7,8,2);
  glow.position.set(x,y,z+.7); parent.add(glow);
}
function makeBuilding(x,z,w,d,h,theme,label){
  const g=new THREE.Group();
  const palette = theme==='hotel'?[0x9a8b77,0x6b7775]:theme==='shop'?[0x727d7b,0x444f54]:theme==='res'?[0xb3a38b,0x7d8178]:[0x606d70,0x39464d];
  const bodyMat=mat(palette[0],.9);
  const base=box(g,w,h,d,bodyMat,0,h/2,0,true);
  box(g,w+.35,.34,d+.35,mat(0x242e31),0,.17,0);
  box(g,w+.5,.25,d+.5,mat(palette[1]),0,h-.12,0);
  const floors=Math.max(2,Math.floor(h/3.15));
  const cols=Math.max(2,Math.floor(w/2.45));
  const winMat=new THREE.MeshStandardMaterial({color:0x42616b,roughness:.23,metalness:.35});
  const litMat=mats.windowLit;
  for(let f=0;f<floors;f++){
    const yy=2.1+f*2.85;
    for(let c=0;c<cols;c++){
      const xx=-w/2+1.35+c*((w-2.7)/Math.max(1,cols-1));
      const lit=((Math.round(x*3+z*2+f*7+c*11)%5)+5)%5===0;
      const wm=lit?litMat:winMat;
      box(g,.82,1.34,.075,wm,xx,yy,d/2+.042);
      box(g,.82,1.34,.075,wm,xx,yy,-d/2-.042);
    }
    const rows=Math.max(2,Math.floor(d/2.8));
    for(let r=0;r<rows;r++){
      const zz=-d/2+1.45+r*((d-2.9)/Math.max(1,rows-1));
      box(g,.075,1.3,.82,((f+r+Math.round(x+z))%6===0)?litMat:winMat,w/2+.04,yy,zz);
      box(g,.075,1.3,.82,((f+r)%5===0)?litMat:winMat,-w/2-.04,yy,zz);
    }
  }
  // Ground-floor storefront, canopy and door.
  box(g,w*.72,1.2,.12,mat(0x172429),0,1.25,d/2+.11);
  box(g,w*.78,.18,.75,mat(theme==='hotel'?0x394a4a:0xb3a27d),0,2.35,d/2+.35);
  box(g,.95,2.05,.12,mat(0x243b42,.25,.25),w*.28,1.1,d/2+.15);
  if(label) makeSign(g,label,0,h>13?h-2.2:3.3,d/2+.3,Math.min(w*.8,6),.85,theme==='hotel'?'#ff8b79':'#d8ff6a');
  g.position.set(x,0,z); scene.add(g);
  addCollider(x,z,w/2+.28,d/2+.28,'building');
}

function makeRoads(){
  box(scene,124,.12,124,mats.grass,0,-.16,0);
  for(const p of [-34,0,34]){
    box(scene,124,.12,10,mats.asphalt,0,-.07,p);
    box(scene,10,.12,124,mats.asphalt,p,-.07,0);
    for(const side of [-1,1]){
      box(scene,124,.16,2.1,mats.sidewalk,0,.015,p+side*6.05);
      box(scene,2.1,.16,124,mats.sidewalk,p+side*6.05,.015,0);
      box(scene,124,.1,.18,mat(0xd0c8ac),0,.12,p+side*7.15);
      box(scene,.18,.1,124,mat(0xd0c8ac),p+side*7.15,.12,0);
    }
    for(let n=-54;n<=54;n+=8){
      box(scene,3.8,.025,.13,mat(0xd9d3bb),n,.01,p);
      box(scene,.13,.025,3.8,mat(0xd9d3bb),p,.01,n);
    }
  }
  // Intersections and zebra crossings.
  for(const x of [-34,0,34]) for(const z of [-34,0,34]){
    for(let i=-3;i<=3;i++){
      box(scene,.62,.03,4.1,mat(0xe4e1d3),x+i*1.05,.015,z-7.9);
      box(scene,.62,.03,4.1,mat(0xe4e1d3),x+i*1.05,.015,z+7.9);
      box(scene,4.1,.03,.62,mat(0xe4e1d3),x-7.9,.015,z+i*1.05);
      box(scene,4.1,.03,.62,mat(0xe4e1d3),x+7.9,.015,z+i*1.05);
    }
  }
  // Lane reflectors and manholes for street scale.
  for(let z=-49;z<=49;z+=7) for(const x of [-34,0,34]){
    cylinder(scene,.18,.18,.035,mat(0x505c5d),x,.015,z,16).rotation.x=Math.PI/2;
  }
}
function makePalm(x,z,scale=1){
  const g=new THREE.Group();
  cylinder(g,.22*scale,.32*scale,4.1*scale,mat(0x735d43),0,2.05*scale,0,8);
  const crown=new THREE.Vector3(0,4.2*scale,0);
  for(let i=0;i<7;i++){
    const a=i*Math.PI*2/7;
    const leaf=new THREE.Mesh(new THREE.ConeGeometry(.38*scale,3.6*scale,5),mat(i%2?0x456b51:0x537a58));
    leaf.position.set(Math.sin(a)*1.25*scale,4.05*scale+Math.cos(a)*.35*scale,Math.cos(a)*1.25*scale);
    leaf.rotation.z=-Math.cos(a)*.75; leaf.rotation.x=Math.sin(a)*.75+Math.PI/2;
    g.add(leaf);
  }
  g.position.set(x,0,z);scene.add(g);
  addCollider(x,z,.35*scale,.35*scale,'tree');
}
function makeStreetLight(x,z){
  const g=new THREE.Group();
  cylinder(g,.09,.13,5.4,mat(0x202c2f),0,2.7,0,8);
  box(g,.1,.1,1.55,mat(0x202c2f),0,5.2,-.63);
  const lamp=new THREE.Mesh(new THREE.BoxGeometry(.52,.14,.62),mat(0xffe3ad,.4,0,0xffd08b));
  lamp.position.set(0,5.15,-1.3);g.add(lamp);
  const light=new THREE.PointLight(0xffd49a,1.6,13,2);light.position.set(0,4.9,-1.25);g.add(light);
  g.position.set(x,0,z);scene.add(g);
}
function makePark(){
  box(scene,24,.12,20,mats.grass,17,-.03,17);
  for(let i=0;i<5;i++){
    const z=9+i*3.4;
    box(scene,1.2,.04,1.2,mat(0xb4a58c),8,.06,z);
    box(scene,1.2,.04,1.2,mat(0xb4a58c),26,.06,z);
  }
  box(scene,1.1,.45,4.2,mat(0x6d513d),17,.38,16);
  box(scene,1.2,.12,4.3,mat(0xc2ae8d),17,.66,16);
  for(const p of [[8,9],[26,9],[8,26],[26,26],[17,9],[17,26]]) makePalm(p[0],p[1],.72);
}
function makeHarbor(){
  // Coastline at the eastern edge, beach, marina deck and boats.
  box(scene,22,.12,124,mats.sand,61,-.12,0);
  box(scene,26,.1,124,mats.water,85,-.22,0);
  box(scene,2,.14,124,mat(0xeee0bf),73,-.08,0);
  for(let z=-48;z<=48;z+=15) makePalm(67,z,.9);
  box(scene,19,.28,9,mat(0x856f53),52,.05,-20);
  for(let x=45;x<=60;x+=3) box(scene,.1,.7,.1,mat(0x3e4a4b),x,.48,-24);
  // Dock edge
  box(scene,18,.3,1.2,mat(0x8d7556),58,.13,-20);
  for(let x=50;x<=66;x+=4) cylinder(scene,.16,.16,1.1,mat(0x4d5148),x,.25,-20,8);
  makeBoat(56,-14,0);
  makeBoat(62,-8,Math.PI*.08);
  const signGroup=new THREE.Group();scene.add(signGroup);
  makeSign(signGroup,'MARINA',0,4.5,0,5,1,'#6fe6e2');
  signGroup.position.set(47,0,-28);
}
function makeBoat(x,z,yaw){
  const g=new THREE.Group();
  const hull=new THREE.Mesh(new THREE.ConeGeometry(1.1,4.8,4),mat(0xe8e5d7));
  hull.rotation.x=Math.PI/2;hull.rotation.z=Math.PI/4;hull.scale.set(1,.55,1);hull.position.y=.35;g.add(hull);
  box(g,1.45,.65,1.7,mat(0x3d5d62),0,.72,.1);
  box(g,1.3,.1,1.1,mat(0xacc7c3),0,1.1,.1);
  g.position.set(x,.12,z);g.rotation.y=yaw;scene.add(g);
}
function buildCity(){
  makeRoads();
  // Four distinct downtown blocks with low-rise shops and taller residential towers.
  makeBuilding(-18,-18,12,13,19,'hotel','PALMS');
  makeBuilding(-8,-20,7,10,9,'shop','LIQUOR');
  makeBuilding(17,-18,14,13,27,'res','SUNSET');
  makeBuilding(18,-7,11,8,12,'shop','DINER');
  makeBuilding(-18,17,14,12,15,'res','MOTEL');
  makeBuilding(-7,20,8,10,11,'shop','MARKET');
  makeBuilding(18,18,14,13,22,'res','BAYVIEW');
  makeBuilding(8,9,8,8,9,'shop','CAFE');
  makeBuilding(-49,-18,12,14,13,'shop','PAWN');
  makeBuilding(-49,17,12,14,17,'res','HOTEL');
  makeBuilding(48,17,12,13,13,'shop','AUTO');
  makeBuilding(47,-48,13,12,10,'shop','FUEL');
  // Keep the park module available without placing it over the downtown buildings.
  makeHarbor();
  // Small service station canopy and pumps.
  box(scene,12,.35,8,mat(0xd6d0bb),-46,.12,-45);
  for(const x of [-50,-46,-42]){
    box(scene,.7,1.6,.7,mat(0xe9e5d8),x,.95,-45);
    box(scene,.72,.15,.72,mats.redNeon,x,1.75,-45);
    box(scene,.25,.55,.09,mat(0x26373a),x,.95,-45.42);
  }
  // Alleys, containers and rooftop accents.
  for(const p of [[-30,-6],[30,7],[-30,29],[30,-29]]){
    box(scene,3,2.7,5,mat(0x536a70),p[0],1.35,p[1]);
    box(scene,3.1,.16,5.1,mat(0x829293),p[0],2.75,p[1]);
    addCollider(p[0],p[1],1.7,2.7,'container');
  }
  for(const x of [-30,-4,30]) for(const z of [-49,-12,12,49]) makeStreetLight(x,z);
  for(const p of [[-30,-28],[-30,28],[30,-28],[30,28],[-48,-2],[48,2]]) makePalm(p[0],p[1],.78);
}
buildCity();

// Animated traffic-free parked cars; each is a complete low-poly vehicle model.
function buildCar(color=0x315e70){
  const g=new THREE.Group();
  const paint=mat(color,.34,.48);
  const black=mat(0x11191c,.56,.14);
  const glass=mat(0x243b46,.18,.32);
  const metal=mat(0x9ca8a3,.3,.78);
  box(g,2.08,.56,4.35,paint,0,.72,0,true);
  box(g,1.94,.37,1.15,paint,0,1.12,1.43);
  box(g,1.94,.32,1.05,paint,0,1.1,-1.58);
  const cabin=box(g,1.62,.92,2.15,glass,0,1.55,-.12);
  box(g,1.55,.12,1.85,paint,0,2.05,-.13);
  // Window pillars and side glass strips.
  for(const side of [-1,1]){
    box(g,.07,.87,1.85,paint,side*.83,1.57,-.1);
    box(g,.05,.06,2.0,metal,side*.87,1.1,-.1);
    box(g,.07,.68,.08,paint,side*.82,1.58,.95);
    box(g,.07,.68,.08,paint,side*.82,1.58,-1.12);
  }
  // Front fascia, headlights and rear light bar.
  box(g,1.7,.2,.11,black,0,.62,-2.17);
  box(g,.52,.2,.09,mat(0xe9f1d8,.3,0,0x879a73),-.67,.88,-2.19);
  box(g,.52,.2,.09,mat(0xe9f1d8,.3,0,0x879a73),.67,.88,-2.19);
  box(g,.55,.19,.09,mats.redNeon,-.65,.85,2.19);
  box(g,.55,.19,.09,mats.redNeon,.65,.85,2.19);
  box(g,.55,.07,.08,metal,0,.78,-2.23);
  const wheels=[];
  for(const x of [-1.04,1.04]) for(const z of [-1.42,1.42]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.25,16),black);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.45,z);g.add(wheel);wheels.push(wheel);
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.27,12),metal);
    hub.rotation.z=Math.PI/2;hub.position.set(x,.45,z);g.add(hub);
  }
  // Rear-view mirrors and spoiler.
  for(const x of [-1,1]) box(g,.22,.12,.34,paint,x,1.34,-.88);
  box(g,1.45,.12,.24,black,0,1.4,1.92);
  g.userData.wheels=wheels;
  return g;
}
function addParkedCar(x,z,yaw,color){
  const car=buildCar(color);car.position.set(x,0,z);car.rotation.y=yaw;scene.add(car);
  parkedCars.push(car);
  addCollider(x,z,1.3,2.55,'car');
  return car;
}
addParkedCar(-25,-4,.18,0x9b624c);
addParkedCar(25,5,Math.PI,0xc0ad7b);
addParkedCar(31,43,-Math.PI/2,0x476c78);
addParkedCar(-43,2,Math.PI/2,0x66765e);
addParkedCar(42,-46,Math.PI,0x7c5c6e);
addParkedCar(-26,43,Math.PI/2,0xbbb8a6);

// Player: a custom articulated streetwear character with independent limb pivots.
const playerRoot=new THREE.Group();
scene.add(playerRoot);
const playerRig=new THREE.Group();playerRoot.add(playerRig);
const skin=mat(0xb77f60,.85), shirt=mat(0x283b40,.92), jacket=mat(0x445f63,.85), pants=mat(0x222c32,.92), shoe=mat(0x11171b,.8), hair=mat(0x211b19,.9);
const torso=new THREE.Group();torso.position.y=1.08;playerRig.add(torso);
box(torso,.68,.76,.36,jacket,0,.05,0,true);
box(torso,.22,.54,.38,shirt,0,.03,.2);
box(torso,.19,.12,.39,mat(0xc4bda8),0,.26,.21);
const neck=cylinder(torso,.12,.13,.18,skin,0,.51,0,8);
const head=new THREE.Group();head.position.set(0,.68,.015);torso.add(head);
const skull=new THREE.Mesh(new THREE.BoxGeometry(.43,.5,.4),skin);skull.position.y=.13;head.add(skull);
box(head,.45,.16,.42,hair,0,.4,-.01);
box(head,.46,.07,.44,hair,0,.32,.02);
box(head,.12,.055,.025,mat(0x302320),-.11,.16,.215);
box(head,.12,.055,.025,mat(0x302320),.11,.16,.215);
const armL=new THREE.Group(),armR=new THREE.Group();
armL.position.set(-.42,.34,0);armR.position.set(.42,.34,0);torso.add(armL,armR);
function buildArm(group,side){
  const upper=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.36,4,8),jacket);upper.position.y=-.22;group.add(upper);
  const elbow=new THREE.Group();elbow.position.y=-.43;group.add(elbow);
  const fore=new THREE.Mesh(new THREE.CapsuleGeometry(.095,.33,4,8),jacket);fore.position.y=-.2;elbow.add(fore);
  const hand=new THREE.Mesh(new THREE.BoxGeometry(.18,.16,.16),skin);hand.position.y=-.43;elbow.add(hand);
  return elbow;
}
const elbowL=buildArm(armL,-1),elbowR=buildArm(armR,1);
const legL=new THREE.Group(),legR=new THREE.Group();legL.position.set(-.2,.76,0);legR.position.set(.2,.76,0);playerRig.add(legL,legR);
function buildLeg(group){
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.145,.43,4,8),pants);thigh.position.y=-.3;group.add(thigh);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.38,4,8),pants);shin.position.y=-.7;group.add(shin);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(.26,.16,.42),shoe);foot.position.set(0,-.91,-.1);group.add(foot);
}
buildLeg(legL);buildLeg(legR);
box(playerRig,.78,.08,.42,mat(0x202c30),0,.71,0);
playerRig.scale.setScalar(1);
playerRoot.position.copy(playerPosition);
let walkPhase=0, playerSpeed=0;

// Mission items and objective beacon.
const bagGroup=new THREE.Group();
const bagMat=mat(0x9b6439,.78);
box(bagGroup,.62,.48,.28,bagMat,0,.43,0);
box(bagGroup,.39,.11,.08,mat(0x30261e),0,.73,.02);
box(bagGroup,.12,.3,.07,mat(0xd6b56f),0,.45,.17);
bagGroup.position.set(-17,0,7);scene.add(bagGroup);
const bagGlow=new THREE.PointLight(0xffca65,2.4,7,2);bagGlow.position.set(-17,1.1,7);scene.add(bagGlow);

const ringMat=new THREE.MeshStandardMaterial({color:0xd8ff69,emissive:0x9bcf36,emissiveIntensity:1.8,roughness:.32});
const ring=new THREE.Mesh(new THREE.TorusGeometry(1.15,.075,9,36),ringMat);ring.rotation.x=Math.PI/2;ring.position.set(-17,.15,7);scene.add(ring);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,5,8,1,true),new THREE.MeshBasicMaterial({color:0xd8ff69,transparent:true,opacity:.14,side:THREE.DoubleSide}));
beam.position.set(-17,2.65,7);scene.add(beam);

const playerCar=buildCar(0x287a87);
playerCar.position.set(-5,0,10);playerCar.rotation.y=-.4;scene.add(playerCar);
const carState={x:-5,z:10,yaw:-.4,speed:0,steer:0};
const traffic=[];
function spawnTraffic(axis,lane,offset,color,direction=1){
  const vehicle=buildCar(color);
  const state={vehicle,axis,lane,offset,direction,speed:4.2+traffic.length*.65};
  if(axis==='z'){vehicle.position.set(lane,0,offset);vehicle.rotation.y=direction>0?Math.PI:0;}
  else{vehicle.position.set(offset,0,lane);vehicle.rotation.y=direction>0?Math.PI/2:-Math.PI/2;}
  scene.add(vehicle);
  for(const side of [-1,1]){
    const lamp=new THREE.PointLight(0xffe6bd,.8,11,2);
    lamp.position.set(side*.62,.95,-2.05);vehicle.add(lamp);
    const glow=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),mats.windowLit);
    glow.position.set(side*.67,.9,-2.2);vehicle.add(glow);
  }
  traffic.push(state);
}
spawnTraffic('z',-34,-52,0xc25b4b,1);
spawnTraffic('z',34,48,0x597c83,-1);
spawnTraffic('x',-34,-52,0xb4a06b,-1);
spawnTraffic('x',34,52,0x536d58,1);
function updateTraffic(dt){
  for(const t of traffic){
    t.offset+=t.speed*t.direction*dt;
    if(t.offset>57)t.offset=-57;
    if(t.offset< -57)t.offset=57;
    if(t.axis==='z'){t.vehicle.position.set(t.lane,0,t.offset);t.vehicle.rotation.y=t.direction>0?Math.PI:0;}
    else{t.vehicle.position.set(t.offset,0,t.lane);t.vehicle.rotation.y=t.direction>0?Math.PI/2:-Math.PI/2;}
    for(const wheel of t.vehicle.userData.wheels)wheel.rotation.x-=t.speed*dt*1.7;
  }
}
const pedestrians=[];
function makePedestrian(x,z,color,phase=0){
  const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);
  const skinTone=mat(0xb77f60,.9),shirtMat=mat(color,.9),trousers=mat(0x252c32,.95);
  box(rig,.48,.62,.28,shirtMat,0,1.08,0);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.19,10,8),skinTone);head.position.set(0,1.55,0);rig.add(head);
  const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.195,10,6,0,Math.PI*2,0,Math.PI*.52),mat(0x211b19));
  hairCap.position.copy(head.position);hairCap.position.y+=.045;rig.add(hairCap);
  const legs=[],arms=[];
  for(const side of [-1,1]){
    const leg=new THREE.Group();leg.position.set(side*.14,.78,0);rig.add(leg);
    const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.35,3,6),trousers);thigh.position.y=-.22;leg.add(thigh);
    box(leg,.17,.12,.28,mat(0x171d20),0,-.48,-.04);legs.push(leg);
    const arm=new THREE.Group();arm.position.set(side*.31,1.32,0);rig.add(arm);
    const limb=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.34,3,6),shirtMat);limb.position.y=-.2;arm.add(limb);arms.push(arm);
  }
  root.position.set(x,0,z);scene.add(root);
  pedestrians.push({root,legs,arms,phase,originX:x,originZ:z});
}
makePedestrian(-39,-17,0x9a6d55,0);
makePedestrian(-39,18,0x486b7a,1.7);
makePedestrian(39,-17,0x7d8c55,3.2);
makePedestrian(39,18,0x8c5a6e,4.6);
makePedestrian(12,-40,0x6a728b,2.1);
function updatePedestrians(dt,elapsed){
  for(const p of pedestrians){
    const t=elapsed*.72+p.phase;
    p.root.position.x=p.originX+Math.sin(t)*2.1;
    p.root.position.z=p.originZ+Math.cos(t*.7)*1.3;
    p.root.rotation.y=Math.atan2(Math.cos(t)*1.5,-Math.sin(t)*1.5);
    const stride=Math.sin(t*5)*.42;
    p.legs[0].rotation.x=stride;p.legs[1].rotation.x=-stride;
    p.arms[0].rotation.x=-stride*.65;p.arms[1].rotation.x=stride*.65;
  }
}

const carGlow=new THREE.PointLight(0x65e5df,1.2,6,2);carGlow.position.set(-5,.8,10);scene.add(carGlow);
function setRing(x,z,color=0xd8ff69){
  ring.position.set(x,.15,z);beam.position.set(x,2.65,z);ringMat.color.setHex(color);ringMat.emissive.setHex(color);
  beam.material.color.setHex(color);
}
const destination={x:51,z:-21};
function setMission(stage){
  missionStage=stage;
  if(stage===0){
    ui.missionTitle.textContent='ZBIERZ TORBĘ';
    ui.missionDetail.textContent='Podejdź do oznaczonego miejsca i naciśnij AKCJA.';
    ui.missionKicker.textContent='AKTUALNE ZADANIE';
    setRing(-17,7,0xd8ff69);
    ui.location.textContent='PALM STREET';
  } else if(stage===1){
    ui.missionTitle.textContent='JEDŹ DO MARINY';
    ui.missionDetail.textContent='Wsiądź do niebieskiego auta i dotrzyj do portu.';
    ui.missionKicker.textContent='CEL ZAKTUALIZOWANY';
    setRing(destination.x,destination.z,0x66e8df);
    ui.location.textContent='COASTAL HIGHWAY';
  } else {
    ui.missionTitle.textContent='MISJA UKOŃCZONA';
    ui.missionDetail.textContent='Dobra robota. Miasto jest teraz otwarte.';
    ui.missionKicker.textContent='KONIEC ZADANIA';
    ring.visible=false;beam.visible=false;
    ui.location.textContent='LEONIDA MARINA';
    showToast('ZADANIE UKOŃCZONE — MIASTO JEST TWOJE');
  }
}
function showToast(message){
  ui.toast.textContent=message;ui.toast.classList.add('show');toastTimer=2.6;
}
setMission(0);

function dist2(a,b){const dx=a.x-b.x,dz=a.z-b.z;return dx*dx+dz*dz;}
function collides(x,z,r,ignoreKind){
  if(Math.abs(x)>57-r||Math.abs(z)>57-r) return true;
  for(const c of colliders){
    if(ignoreKind&&c.kind===ignoreKind) continue;
    const dx=Math.max(Math.abs(x-c.x)-c.hx,0);
    const dz=Math.max(Math.abs(z-c.z)-c.hz,0);
    if(dx*dx+dz*dz<r*r) return true;
  }
  return false;
}
function moveCircle(pos,dx,dz,r){
  const nx=pos.x+dx;
  if(!collides(nx,pos.z,r))pos.x=nx;
  const nz=pos.z+dz;
  if(!collides(pos.x,nz,r))pos.z=nz;
}
function nearestObject(){
  if(mode==='car')return {type:'exit',distance:0};
  const bagD=Math.sqrt(dist2(playerPosition,bagGroup.position));
  const carD=Math.sqrt(dist2(playerPosition,playerCar.position));
  if(missionStage===0&&bagD<2.7)return {type:'bag',distance:bagD};
  if(carD<3.6)return {type:'car',distance:carD};
  return null;
}
function interact(){
  if(mode==='car'){
    mode='foot';
    playerRoot.visible=true;
    playerPosition.set(carState.x+Math.cos(carState.yaw)*2.1,0,carState.z+Math.sin(carState.yaw)*2.1);
    playerRoot.position.copy(playerPosition);
    carState.speed=0;
    showToast('WYSIADŁEŚ Z AUTA');
    return;
  }
  const near=nearestObject();
  if(!near){showToast('PODEJDŹ BLIŻEJ DO CELU');return;}
  if(near.type==='bag'){
    bagGroup.visible=false;bagGlow.visible=false;
    setMission(1);
    showToast('TORBA ZABRANA — TERAZ DO MARINY');
    return;
  }
  if(near.type==='car'){
    mode='car';playerRoot.visible=false;
    carState.x=playerCar.position.x;carState.z=playerCar.position.z;
    showToast('SIEDZISZ ZA KÓŁKIEM');
  }
}
function updateHint(){
  const near=nearestObject();
  if(mode==='car'){
    ui.hint.classList.remove('hidden');ui.hintText.textContent='WYSIĄDŹ Z AUTA';
  } else if(near){
    ui.hint.classList.remove('hidden');ui.hintText.textContent=near.type==='bag'?'ZABIERZ TORBĘ':'WEJDŹ DO AUTA';
  } else ui.hint.classList.add('hidden');
}

function updateFoot(dt){
  const ix=moveInput.x+(keys.KeyD?1:0)-(keys.KeyA?1:0);
  const iy=moveInput.y+(keys.KeyS?1:0)-(keys.KeyW?1:0);
  const inputLen=Math.min(1,Math.hypot(ix,iy));
  const sprint=sprintHeld||keys.ShiftLeft||keys.ShiftRight;
  const maxSpeed=sprint?7.2:4.15;
  const localX=ix/(Math.max(1,Math.hypot(ix,iy)));
  const localY=iy/(Math.max(1,Math.hypot(ix,iy)));
  const wx=Math.cos(cameraYaw)*localX+Math.sin(cameraYaw)*localY;
  const wz=-Math.sin(cameraYaw)*localX+Math.cos(cameraYaw)*localY;
  const wantedX=wx*maxSpeed*inputLen,wantedZ=wz*maxSpeed*inputLen;
  playerVelocity.x=THREE.MathUtils.damp(playerVelocity.x,wantedX,inputLen?11:8,dt);
  playerVelocity.z=THREE.MathUtils.damp(playerVelocity.z,wantedZ,inputLen?11:8,dt);
  moveCircle(playerPosition,playerVelocity.x*dt,playerVelocity.z*dt,PLAYER_RADIUS);
  if(jumpQueued&&onGround){verticalVelocity=6.6;onGround=false;}
  jumpQueued=false;
  verticalVelocity-=18*dt;
  playerPosition.y+=verticalVelocity*dt;
  if(playerPosition.y<=0){playerPosition.y=0;verticalVelocity=0;onGround=true;}
  playerRoot.position.copy(playerPosition);
  playerSpeed=Math.hypot(playerVelocity.x,playerVelocity.z);
  if(inputLen>.05){
    playerRoot.rotation.y=Math.atan2(wx,-wz);
    walkPhase+=dt*(sprint?13:9)*Math.max(.5,inputLen);
    const swing=Math.sin(walkPhase)*.72*(sprint?1.15:1);
    legL.rotation.x=swing;legR.rotation.x=-swing;
    armL.rotation.x=-swing*.72;armR.rotation.x=swing*.72;
    torso.position.y=1.08+Math.abs(Math.sin(walkPhase*2))*.035;
    torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,-ix*.045,7,dt);
  } else {
    legL.rotation.x=THREE.MathUtils.damp(legL.rotation.x,0,9,dt);
    legR.rotation.x=THREE.MathUtils.damp(legR.rotation.x,0,9,dt);
    armL.rotation.x=THREE.MathUtils.damp(armL.rotation.x,0,9,dt);
    armR.rotation.x=THREE.MathUtils.damp(armR.rotation.x,0,9,dt);
    torso.position.y=THREE.MathUtils.damp(torso.position.y,1.08,8,dt);
    torso.rotation.z=THREE.MathUtils.damp(torso.rotation.z,0,8,dt);
  }
  if(playerPosition.y>0){legL.rotation.x-=.4;legR.rotation.x+=.4;}
}

function updateCar(dt){
  const throttle=(keys.KeyW||moveInput.y<-.12?1:0)-(keys.KeyS||moveInput.y>.12?1:0);
  const steering=THREE.MathUtils.clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+moveInput.x,-1,1);
  carState.speed+=throttle*(carState.speed<0?8:11)*dt;
  if(throttle===0)carState.speed*=Math.exp(-1.8*dt);
  carState.speed=THREE.MathUtils.clamp(carState.speed,-8,21);
  const turn=steering*Math.min(1,Math.abs(carState.speed)/4)*1.55;
  carState.yaw+=turn*dt*(carState.speed>=0?1:-1);
  const dx=Math.sin(carState.yaw)*carState.speed*dt;
  const dz=-Math.cos(carState.yaw)*carState.speed*dt;
  const nx=carState.x+dx,nz=carState.z+dz;
  if(collides(nx,nz,1.18)){
    carState.speed*=-.13;
    showToast('UWAŻAJ NA PRZESZKODY');
  } else {carState.x=nx;carState.z=nz;}
  playerCar.position.set(carState.x,0,carState.z);
  playerCar.rotation.y=carState.yaw;
  for(const w of playerCar.userData.wheels)w.rotation.x-=carState.speed*dt*1.7;
  carGlow.position.set(carState.x,.8,carState.z);
  if(missionStage===1&&dist2(carState,destination)<16){
    setMission(2);
  }
  playerSpeed=Math.abs(carState.speed);
}

const cameraTarget=new THREE.Vector3();
const cameraPosition=new THREE.Vector3();
function updateCamera(dt){
  if(mode==='car'){
    cameraTarget.set(carState.x,1.15,carState.z);
    const distance=8.7;
    cameraPosition.set(carState.x+Math.sin(carState.yaw+cameraYaw*.35)*distance,
      3.2+cameraPitch*5,
      carState.z+Math.cos(carState.yaw+cameraYaw*.35)*distance);
  } else {
    cameraTarget.set(playerPosition.x,1.35+playerPosition.y,playerPosition.z);
    const distance=cameraDistance;
    const horizontal=Math.cos(cameraPitch)*distance;
    cameraPosition.set(
      playerPosition.x+Math.sin(cameraYaw)*horizontal,
      playerPosition.y+1.3+Math.sin(cameraPitch)*distance,
      playerPosition.z+Math.cos(cameraYaw)*horizontal
    );
  }
  camera.position.lerp(cameraPosition,1-Math.exp(-5.4*dt));
  worldTarget.lerp(cameraTarget,1-Math.exp(-8*dt));
  camera.lookAt(worldTarget);
}
function updateMissionObjects(dt,elapsed){
  ring.rotation.z+=dt*.7;
  ring.position.y=.16+Math.sin(elapsed*2.1)*.07;
  beam.material.opacity=.12+Math.sin(elapsed*2)*.045;
  if(missionStage===0&&bagGroup.visible){
    bagGroup.rotation.y=Math.sin(elapsed*1.2)*.16;
    bagGroup.position.y=.04+Math.sin(elapsed*2.2)*.06;
    bagGlow.intensity=2.1+Math.sin(elapsed*3)*.65;
  }
  carGlow.intensity=1.0+Math.sin(elapsed*2.8)*.25;
}
function drawMap(){
  const c=ui.map.getContext('2d'),w=ui.map.width,h=ui.map.height;
  c.clearRect(0,0,w,h);
  c.fillStyle='#101a1d';c.fillRect(0,0,w,h);
  c.strokeStyle='#46565a';c.lineWidth=7;
  for(const p of [-34,0,34]){
    c.beginPath();c.moveTo(0,h/2+p/120*h);c.lineTo(w,h/2+p/120*h);c.stroke();
    c.beginPath();c.moveTo(w/2+p/120*w,0);c.lineTo(w/2+p/120*w,h);c.stroke();
  }
  c.fillStyle='#596c62';
  for(const p of [[-18,-18],[-18,18],[18,-18],[18,18],[-49,-18],[-49,17],[48,17]]){
    const x=w/2+p[0]/120*w,y=h/2+p[1]/120*h;
    c.fillRect(x-7,y-7,14,14);
  }
  c.fillStyle='#267b83';c.fillRect(w*.76,0,w*.24,h);
  c.fillStyle='#c2aa7d';c.fillRect(w*.70,0,w*.06,h);
  let target=null;
  if(missionStage===0)target={x:-17,z:7};
  else if(missionStage===1)target=destination;
  if(target){
    const tx=w/2+target.x/120*w,ty=h/2+target.z/120*h;
    c.beginPath();c.arc(tx,ty,5,0,Math.PI*2);c.fillStyle='#d8ff69';c.fill();
    c.beginPath();c.arc(tx,ty,9,0,Math.PI*2);c.strokeStyle='rgba(216,255,105,.6)';c.lineWidth=1;c.stroke();
  }
  const px=mode==='car'?carState.x:playerPosition.x,pz=mode==='car'?carState.z:playerPosition.z;
  const mx=w/2+px/120*w,my=h/2+pz/120*h;
  c.save();c.translate(mx,my);c.rotate(mode==='car'?carState.yaw:playerRoot.rotation.y);
  c.fillStyle='#f6f7e9';c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill();c.restore();
  c.strokeStyle='rgba(222,239,222,.2)';c.lineWidth=2;c.strokeRect(1,1,w-2,h-2);
}
function updateHUD(dt){
  const nowH=Math.floor(gameMinutes/60)%24,nowM=Math.floor(gameMinutes%60);
  ui.clock.textContent=String(nowH).padStart(2,'0')+':'+String(nowM).padStart(2,'0');
  gameMinutes+=dt*1.15;
  const kmh=Math.round(playerSpeed*3.6);
  ui.speed.textContent=String(kmh).padStart(3,'0');
  ui.speedFill.style.width=Math.min(100,kmh/180*100)+'%';
  ui.gear.textContent=mode==='car'?(carState.speed<-.3?'R':carState.speed<.3?'N':'D'):'ON FOOT';
  updateHint();
  const x=mode==='car'?carState.x:playerPosition.x,z=mode==='car'?carState.z:playerPosition.z;
  ui.location.textContent=(x>35?'MARINA':Math.abs(x)<8?'DOWNTOWN':z>30?'PALM DISTRICT':'OCEAN DRIVE');
  drawMap();
  if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.remove('show');}
}
function togglePause(value){
  if(!gameStarted)return;
  paused=value===undefined?!paused:value;
  ui.pause.classList.toggle('hidden',!paused);
  ui.hud.classList.toggle('hidden',paused);
  ui.mobile.classList.toggle('hidden',paused||!isTouch());
  running=!paused;
}
function isTouch(){return window.matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;}

function startGame(){
  gameStarted=true;paused=false;running=true;
  ui.menu.classList.add('hidden');ui.pause.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.mobile.classList.toggle('hidden',!isTouch());
  showToast('LEONIDA — POWODZENIA');
}
ui.play.addEventListener('click',startGame);
ui.resume.addEventListener('click',()=>togglePause(false));
ui.pauseBtn.addEventListener('click',()=>togglePause(true));
ui.jump.addEventListener('pointerdown',(e)=>{e.preventDefault();jumpQueued=true;});
ui.run.addEventListener('pointerdown',(e)=>{e.preventDefault();sprintHeld=true;});
ui.run.addEventListener('pointerup',()=>sprintHeld=false);
ui.run.addEventListener('pointercancel',()=>sprintHeld=false);
ui.use.addEventListener('pointerdown',(e)=>{e.preventDefault();interact();});
window.addEventListener('keydown',(e)=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  keys[e.code]=true;
  if(e.code==='KeyE'&&!e.repeat)interact();
  if((e.code==='Escape'||e.code==='KeyP')&&!e.repeat)togglePause();
  if(e.code==='Space'&&!e.repeat)jumpQueued=true;
});
window.addEventListener('keyup',(e)=>{keys[e.code]=false;});
window.addEventListener('blur',()=>{sprintHeld=false;for(const k in keys)keys[k]=false;});

function updateStick(e){
  const rect=ui.stickBase.getBoundingClientRect();
  const cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  const max=rect.width*.36,dx=e.clientX-cx,dy=e.clientY-cy;
  const length=Math.hypot(dx,dy),scale=length>max?max/length:1;
  const x=dx*scale,y=dy*scale;
  ui.stickKnob.style.transform='translate(calc(-50% + '+x+'px),calc(-50% + '+y+'px))';
  moveInput.x=x/max;moveInput.y=y/max;
}
ui.stickZone.addEventListener('pointerdown',(e)=>{
  e.preventDefault();stickPointer=e.pointerId;ui.stickZone.setPointerCapture(e.pointerId);updateStick(e);
});
ui.stickZone.addEventListener('pointermove',(e)=>{if(e.pointerId===stickPointer)updateStick(e);});
function releaseStick(){stickPointer=null;moveInput={x:0,y:0};ui.stickKnob.style.transform='translate(-50%,-50%)';}
ui.stickZone.addEventListener('pointerup',releaseStick);
ui.stickZone.addEventListener('pointercancel',releaseStick);

ui.lookZone.addEventListener('pointerdown',(e)=>{
  e.preventDefault();lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  ui.lookZone.setPointerCapture(e.pointerId);
});
ui.lookZone.addEventListener('pointermove',(e)=>{
  if(!lookPointer||e.pointerId!==lookPointer.id)return;
  const dx=e.clientX-lookPointer.x,dy=e.clientY-lookPointer.y;
  cameraYaw-=dx*.006;
  cameraPitch=THREE.MathUtils.clamp(cameraPitch-dy*.004,-.05,.72);
  lookPointer.x=e.clientX;lookPointer.y=e.clientY;
});
ui.lookZone.addEventListener('pointerup',()=>lookPointer=null);
ui.lookZone.addEventListener('pointercancel',()=>lookPointer=null);
let mouseDrag=null;
renderer.domElement.addEventListener('pointerdown',(e)=>{
  if(e.pointerType==='mouse'&&e.button===0){mouseDrag={x:e.clientX,y:e.clientY};}
});
window.addEventListener('pointermove',(e)=>{
  if(!mouseDrag||e.pointerType!=='mouse')return;
  cameraYaw-=(e.clientX-mouseDrag.x)*.004;
  cameraPitch=THREE.MathUtils.clamp(cameraPitch-(e.clientY-mouseDrag.y)*.003,-.05,.72);
  mouseDrag={x:e.clientX,y:e.clientY};
});
window.addEventListener('pointerup',()=>mouseDrag=null);

function resize(){
  camera.aspect=window.innerWidth/window.innerHeight;camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));
}
window.addEventListener('resize',resize);

let elapsed=0;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.035);
  elapsed+=dt;
  if(running){
    if(mode==='foot')updateFoot(dt);else updateCar(dt);
    updateMissionObjects(dt,elapsed);
    updateTraffic(dt);
    updatePedestrians(dt,elapsed);
    updateCamera(dt);
    updateHUD(dt);
  } else {
    updateMissionObjects(dt,elapsed);
    updateCamera(dt);
  }
  renderer.render(scene,camera);
}
updateCamera(.016);
animate();

// Remove the loading layer only after the renderer has produced its first frame.
requestAnimationFrame(()=>{
  ui.boot.style.opacity='0';
  setTimeout(()=>ui.boot.classList.add('hidden'),550);
});
