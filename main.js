import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';

// ==========================================
// STATE & DATA
// ==========================================
let memories = JSON.parse(localStorage.getItem('mm_memories')) || [];
let currentMemory = null;
let currentImageSrc = null;
let isInGallery = false;

// DOM Elements
const uiEntry = document.getElementById('entry-screen');
const uiLoading = document.getElementById('loading-screen');
const uiGallery = document.getElementById('gallery-ui');
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const previewArea = document.getElementById('preview-area');
const imgPreview = document.getElementById('image-preview');

// ==========================================
// THREE.JS SETUP
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1c1914);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 5); // Eye level

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

let controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 + 0.1; // Don't look too far down
controls.minPolarAngle = 0.5; // Don't look too far up
controls.enablePan = false;

let deviceControls = null;
const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
if (isMobile) {
  document.getElementById('mobile-nav').classList.remove('hidden');
}

// Lighting
const ambientLight = new THREE.AmbientLight(0xffeedd, 0.3);
scene.add(ambientLight);

const spotLight = new THREE.SpotLight(0xfff5e6, 2);
spotLight.position.set(0, 5, 2);
spotLight.angle = Math.PI / 4;
spotLight.penumbra = 0.5;
spotLight.castShadow = true;
scene.add(spotLight);

// Groups
const environmentGroup = new THREE.Group();
const dioramaGroup = new THREE.Group();
scene.add(environmentGroup);
scene.add(dioramaGroup);

// Texture Loader
const textureLoader = new THREE.TextureLoader();

// Build Lobby
function buildLobby() {
  environmentGroup.clear();
  dioramaGroup.clear();
  
  // Floor
  const floorGeo = new THREE.PlaneGeometry(20, 20);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x2c1e16, roughness: 0.9 });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  environmentGroup.add(floor);

  // Pedestal
  const pedGeo = new THREE.BoxGeometry(1.5, 1, 0.5);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xf4eee1 });
  const pedestal = new THREE.Mesh(pedGeo, pedMat);
  pedestal.position.set(0, 0.5, 0);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  environmentGroup.add(pedestal);

  // Columns
  const colGeo = new THREE.CylinderGeometry(0.3, 0.3, 4, 32);
  const colMat = new THREE.MeshStandardMaterial({ color: 0xdddddd });
  [-2, 2].forEach(x => {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(x, 2, 2);
    col.castShadow = true;
    environmentGroup.add(col);
  });
  
  // Ropes
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2, 1, 2),
    new THREE.Vector3(0, 0.5, 2.5),
    new THREE.Vector3(2, 1, 2)
  ]);
  const ropeGeo = new THREE.TubeGeometry(curve, 20, 0.05, 8, false);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xaa0000 });
  const rope = new THREE.Mesh(ropeGeo, ropeMat);
  environmentGroup.add(rope);

  spotLight.target = pedestal;
  camera.position.set(0, 1.6, 5);
}

buildLobby();

// ==========================================
// AUDIO SYSTEM
// ==========================================
let audioCtx;
let masterGain;
let activeOscillators = [];
let isMuted = true;

function initAudio() {
  if (audioCtx) return;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  audioCtx = new AudioContext();
  masterGain = audioCtx.createGain();
  masterGain.connect(audioCtx.destination);
  masterGain.gain.value = 0;
}

function stopAudio() {
  activeOscillators.forEach(o => { o.stop(); o.disconnect(); });
  activeOscillators = [];
}

function playEraMusic(era) {
  if (!audioCtx || isMuted) return;
  stopAudio();
  masterGain.gain.setTargetAtTime(0.5, audioCtx.currentTime, 1);

  if (era.includes('50') || era.includes('60')) {
    // 50s/60s: Walking bass
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(masterGain);
    
    let step = 0;
    const notes = [65.41, 73.42, 82.41, 98.00];
    const intv = setInterval(() => {
      if(!audioCtx) return clearInterval(intv);
      const t = audioCtx.currentTime;
      osc.frequency.setValueAtTime(notes[step%4], t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.4, t + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.4);
      step++;
    }, 500);
    osc.start();
    activeOscillators.push(osc);
    
  } else if (era.includes('80')) {
    // 80s: Synth Arp
    const osc = audioCtx.createOscillator();
    osc.type = 'square';
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 800;
    const gain = audioCtx.createGain();
    
    osc.connect(filter); filter.connect(gain); gain.connect(masterGain);
    
    let step = 0;
    const notes = [220, 277.18, 329.63, 440];
    const intv = setInterval(() => {
      if(!audioCtx) return clearInterval(intv);
      const t = audioCtx.currentTime;
      osc.frequency.setValueAtTime(notes[step%4], t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      step++;
    }, 250);
    osc.start();
    activeOscillators.push(osc);
  } else {
    // Modern / Default: Ambient Piano-ish
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    const gain = audioCtx.createGain();
    osc.connect(gain); gain.connect(masterGain);
    
    let step = 0;
    const notes = [261.63, 392.00, 329.63, 523.25];
    const intv = setInterval(() => {
      if(!audioCtx) return clearInterval(intv);
      const t = audioCtx.currentTime;
      osc.frequency.setValueAtTime(notes[step%4], t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.3, t + 1);
      gain.gain.linearRampToValueAtTime(0, t + 3);
      step++;
    }, 3000);
    osc.start();
    activeOscillators.push(osc);
  }
}

function playFootstep() {
  if (!audioCtx || isMuted || !isInGallery) return;
  
  // Noise burst
  const bufferSize = audioCtx.sampleRate * 0.1; 
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 400; // Muffled shoe sound
  
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
  
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  
  noise.start();
}

document.getElementById('btn-audio').addEventListener('click', (e) => {
  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  isMuted = !isMuted;
  masterGain.gain.value = isMuted ? 0 : 0.5;
  e.target.textContent = isMuted ? '🔇 MUTED' : '🔊 UNMUTE';
  if(!isMuted && currentMemory) playEraMusic(currentMemory.musicEra);
});


// ==========================================
// UPLOAD & AI MOCK
// ==========================================
dropZone.addEventListener('click', () => fileInput.click());
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
});
fileInput.addEventListener('change', (e) => {
  if (e.target.files.length) handleFile(e.target.files[0]);
});

function handleFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    currentImageSrc = e.target.result;
    imgPreview.src = currentImageSrc;
    dropZone.classList.add('hidden');
    previewArea.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

document.getElementById('btn-analyze').addEventListener('click', async () => {
  uiEntry.classList.add('hidden');
  uiLoading.classList.remove('hidden');
  
  // MOCK CLAUDE VISION API
  const msgs = ["Detecting era...", "Analyzing mood...", "Identifying objects..."];
  for(let i=0; i<3; i++) {
    document.getElementById('loading-text').textContent = msgs[i];
    await new Promise(r => setTimeout(r, 1000));
  }
  
  const mockEras = ['1950s', '1970s', '1980s', '1990s', '2010s'];
  const era = mockEras[Math.floor(Math.random()*mockEras.length)];
  
  const result = {
    era: era,
    setting: Math.random() > 0.5 ? 'indoor' : 'outdoor',
    sceneType: 'home memory',
    objects: ['chair', 'table', 'lamp', 'plant'],
    mood: 'nostalgic',
    colorPalette: ['#8b4513', '#f5deb3', '#d2b48c'],
    musicEra: era
  };
  
  currentMemory = result;
  currentMemory.imgData = currentImageSrc;
  currentMemory.note = "";
  currentMemory.id = Date.now().toString();
  
  memories.push(currentMemory);
  if(memories.length > 6) memories.shift();
  localStorage.setItem('mm_memories', JSON.stringify(memories));
  
  buildDiorama(currentMemory);
  
  uiLoading.classList.add('hidden');
  uiGallery.classList.remove('hidden');
  isInGallery = true;
  
  populateRooms();
});

// ==========================================
// DIORAMA CONSTRUCTION
// ==========================================
function buildDiorama(mem) {
  dioramaGroup.clear();
  environmentGroup.clear();

  // Floor
  const floorGeo = new THREE.PlaneGeometry(30, 30);
  const floorMat = new THREE.MeshStandardMaterial({ 
    color: mem.setting === 'indoor' ? 0x3e2723 : 0x2e7d32, 
    roughness: 0.8 
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  environmentGroup.add(floor);

  // Walls (if indoor)
  if (mem.setting === 'indoor') {
    const wallGeo = new THREE.PlaneGeometry(30, 10);
    const wallMat = new THREE.MeshStandardMaterial({ color: parseInt(mem.colorPalette[1].replace('#','0x')) || 0xf4eee1 });
    
    const backWall = new THREE.Mesh(wallGeo, wallMat);
    backWall.position.set(0, 5, -15);
    backWall.receiveShadow = true;
    environmentGroup.add(backWall);

    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-15, 5, 0);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    environmentGroup.add(leftWall);

    const rightWall = new THREE.Mesh(wallGeo, wallMat);
    rightWall.position.set(15, 5, 0);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    environmentGroup.add(rightWall);
    
    scene.background = new THREE.Color(0x111111);
  } else {
    scene.background = new THREE.Color(0x87CEEB); // Sky blue
  }

  // Pedestal
  const pedGeo = new THREE.BoxGeometry(2, 1.2, 0.5);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  const pedestal = new THREE.Mesh(pedGeo, pedMat);
  pedestal.position.set(0, 0.6, 0);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  dioramaGroup.add(pedestal);

  // Photo
  textureLoader.load(mem.imgData, (tex) => {
    const aspect = tex.image.width / tex.image.height;
    const w = aspect > 1 ? 2 : 2 * aspect;
    const h = aspect > 1 ? 2 / aspect : 2;
    
    const photoGeo = new THREE.PlaneGeometry(w, h);
    const photoMat = new THREE.MeshBasicMaterial({ map: tex });
    const photo = new THREE.Mesh(photoGeo, photoMat);
    photo.position.set(0, 1.2 + h/2, 0.26);
    dioramaGroup.add(photo);
    
    // Frame
    const frameGeo = new THREE.BoxGeometry(w+0.1, h+0.1, 0.05);
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3e2723 });
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.position.set(0, 1.2 + h/2, 0.23);
    dioramaGroup.add(frame);
  });

  // Scatter Objects based on AI tags
  mem.objects.forEach((obj, i) => {
    const angle = (i / mem.objects.length) * Math.PI * 2;
    const radius = 2 + Math.random() * 3;
    const ox = Math.cos(angle) * radius;
    const oz = Math.sin(angle) * radius;

    let mesh;
    const mat = new THREE.MeshStandardMaterial({ color: parseInt(mem.colorPalette[i%3].replace('#','0x')) || 0xcccccc });

    if (obj.includes('chair') || obj.includes('table')) {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), mat);
      mesh.position.set(ox, 0.4, oz);
    } else if (obj.includes('lamp')) {
      mesh = new THREE.Group();
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 1.5), mat);
      stand.position.y = 0.75;
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.5), new THREE.MeshBasicMaterial({color:0xffffee}));
      shade.position.y = 1.5;
      mesh.add(stand, shade);
      mesh.position.set(ox, 0, oz);
      
      const pl = new THREE.PointLight(0xffaa55, 1, 5);
      pl.position.set(ox, 1.5, oz);
      dioramaGroup.add(pl);
    } else if (obj.includes('plant') || obj.includes('tree')) {
      mesh = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5), new THREE.MeshStandardMaterial({color:0x2e7d32}));
      mesh.position.set(ox, 0.75, oz);
    } else {
      mesh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat);
      mesh.position.set(ox, 0.25, oz);
    }
    
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    dioramaGroup.add(mesh);
  });

  // Camera & Lighting
  camera.position.set(0, 1.6, 6);
  controls.target.set(0, 1.5, 0);
  spotLight.target = pedestal;
  
  // UI Update
  document.getElementById('p-era').textContent = `The ${mem.era}`;
  document.getElementById('p-setting').textContent = mem.setting;
  document.getElementById('p-type').textContent = mem.sceneType;
  document.getElementById('p-mood').textContent = mem.mood;
  document.getElementById('p-objects').textContent = mem.objects.join(', ');
  
  updateNoteUI();
  playEraMusic(mem.musicEra);
}

function updateNoteUI() {
  const display = document.getElementById('note-display');
  const input = document.getElementById('note-input-area');
  
  if (currentMemory.note) {
    display.querySelector('.p-note').textContent = `"${currentMemory.note}"`;
    display.querySelector('.p-note').classList.remove('italic');
  } else {
    display.querySelector('.p-note').textContent = `"No note attached."`;
    display.querySelector('.p-note').classList.add('italic');
  }
  
  input.classList.add('hidden');
  display.classList.remove('hidden');
}

document.getElementById('btn-add-note').addEventListener('click', () => {
  document.getElementById('note-display').classList.add('hidden');
  document.getElementById('note-input-area').classList.remove('hidden');
  document.getElementById('note-text').value = currentMemory.note;
});

document.getElementById('btn-save-note').addEventListener('click', () => {
  currentMemory.note = document.getElementById('note-text').value;
  localStorage.setItem('mm_memories', JSON.stringify(memories));
  updateNoteUI();
});

// ==========================================
// NAVIGATION & CONTROLS
// ==========================================
const keys = { w:false, a:false, s:false, d:false };
window.addEventListener('keydown', e => { if(keys.hasOwnProperty(e.key)) { keys[e.key] = true; playFootstep(); }});
window.addEventListener('keyup', e => { if(keys.hasOwnProperty(e.key)) keys[e.key] = false; });

let hasOrientationPermission = false;
function requestDeviceOrientation() {
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    DeviceOrientationEvent.requestPermission().then(response => {
      if (response == 'granted') {
        hasOrientationPermission = true;
        controls.enabled = false;
      }
    }).catch(console.error);
  } else {
    hasOrientationPermission = true;
    controls.enabled = false;
  }
}

// Simple Gyro logic
window.addEventListener('deviceorientation', (e) => {
  if(!hasOrientationPermission || !isInGallery) return;
  const alpha = e.alpha ? THREE.MathUtils.degToRad(e.alpha) : 0; // Z
  const beta = e.beta ? THREE.MathUtils.degToRad(e.beta) : 0; // X'
  const gamma = e.gamma ? THREE.MathUtils.degToRad(e.gamma) : 0; // Y''

  const euler = new THREE.Euler();
  euler.set(beta, alpha, -gamma, 'YXZ');
  camera.quaternion.setFromEuler(euler);
});

document.getElementById('btn-walk-forward').addEventListener('click', () => {
  if(!hasOrientationPermission) requestDeviceOrientation();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0; dir.normalize();
  camera.position.addScaledVector(dir, 1);
  playFootstep();
});

document.getElementById('btn-walk-back').addEventListener('click', () => {
  if(!hasOrientationPermission) requestDeviceOrientation();
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0; dir.normalize();
  camera.position.addScaledVector(dir, -1);
  playFootstep();
});

// Capture
document.getElementById('btn-capture').addEventListener('click', () => {
  renderer.render(scene, camera);
  const dataURL = renderer.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = `memory-${currentMemory.era}.png`;
  a.click();
});

document.getElementById('btn-exit').addEventListener('click', () => {
  isInGallery = false;
  uiGallery.classList.add('hidden');
  uiEntry.classList.remove('hidden');
  dropZone.classList.remove('hidden');
  previewArea.classList.add('hidden');
  imgPreview.src = '';
  stopAudio();
  buildLobby();
  populateRooms();
});

function populateRooms() {
  const list = document.getElementById('room-list');
  list.innerHTML = '';
  if (memories.length > 0) {
    document.getElementById('gallery-rooms').classList.remove('hidden');
    memories.forEach(mem => {
      const img = document.createElement('img');
      img.src = mem.imgData;
      img.className = 'room-thumb';
      img.addEventListener('click', () => {
        currentMemory = mem;
        uiEntry.classList.add('hidden');
        uiGallery.classList.remove('hidden');
        isInGallery = true;
        buildDiorama(mem);
      });
      list.appendChild(img);
    });
  }
}
populateRooms();

// ==========================================
// RENDER LOOP
// ==========================================
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const time = clock.getElapsedTime();
  
  if (isInGallery) {
    // WASD Movement
    const speed = 3 * delta;
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    dir.y = 0; dir.normalize();
    const right = new THREE.Vector3().crossVectors(camera.up, dir).normalize();
    
    if (keys.w) camera.position.addScaledVector(dir, speed);
    if (keys.s) camera.position.addScaledVector(dir, -speed);
    if (keys.a) camera.position.addScaledVector(right, speed);
    if (keys.d) camera.position.addScaledVector(right, -speed);

    if (!hasOrientationPermission) controls.update();
  } else {
    controls.update();
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
