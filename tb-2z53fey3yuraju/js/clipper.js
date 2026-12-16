// The Blakk – 3D barber strojek (procedurální model, Three.js r160)
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('gl');
const labelsEl = document.getElementById('labels');
const mobile = matchMedia('(max-width: 820px)');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
renderer.setPixelRatio(Math.min(devicePixelRatio, weak ? 1 : mobile.matches ? 1.5 : 1.75));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
camera.position.set(0, 0.2, 10.5);

const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0xfff1c9, 1.1); rim.position.set(-4, 2, -3); scene.add(rim);

// ---------- materiály ----------
const NEON = 0xf2d46b; // akcent z neonového loga provozovny
function bodyTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#18181a'; g.fillRect(0, 0, 1024, 1024);
  // jemná textura eloxu
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 1, 1 + Math.random() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function knurl() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#fff'; g.lineWidth = 3;
  for (let i = -256; i < 512; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3); return t;
}
const M = {
  body: new THREE.MeshPhysicalMaterial({ map: bodyTexture(), metalness: 0.55, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.18 }),
  inner: new THREE.MeshStandardMaterial({ color: 0x2a2a2c, metalness: 0.4, roughness: 0.6, side: THREE.BackSide }),
  chrome: new THREE.MeshPhysicalMaterial({ color: 0xf2f2f2, metalness: 1, roughness: 0.08, clearcoat: 0.6 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc9c9cb, metalness: 1, roughness: 0.22 }),
  darkSteel: new THREE.MeshStandardMaterial({ color: 0x55565a, metalness: 1, roughness: 0.3 }),
  grip: (() => { const k = knurl(); return new THREE.MeshStandardMaterial({ color: 0x2b2b2d, metalness: 0.9, roughness: 0.42, bumpMap: k, bumpScale: 1.6, roughnessMap: k }); })(),
  copper: new THREE.MeshStandardMaterial({ color: 0xc27a4a, metalness: 1, roughness: 0.28 }),
  pcb: new THREE.MeshStandardMaterial({ color: 0x14231b, metalness: 0.2, roughness: 0.55 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.25 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x111112, metalness: 0, roughness: 0.75 }),
  neon: new THREE.MeshStandardMaterial({ color: NEON, emissive: NEON, emissiveIntensity: 2.2 }),
  battery: new THREE.MeshPhysicalMaterial({ color: 0x1d1d1f, metalness: 0.3, roughness: 0.45, clearcoat: 0.8 }),
};

// ---------- model ----------
const root = new THREE.Group(); scene.add(root);
const clip = new THREE.Group(); root.add(clip);
const SQ = 0.74; // oválný průřez

const prof = [[0, -1.66], [0.26, -1.65], [0.4, -1.6], [0.47, -1.5], [0.49, -1.3], [0.5, -0.9], [0.53, -0.2], [0.57, 0.5], [0.61, 1.05], [0.63, 1.3], [0.62, 1.44], [0.56, 1.52], [0.4, 1.56], [0, 1.57]]
  .map(([r, y]) => new THREE.Vector2(r, y));
function half(phiStart) {
  const g = new THREE.LatheGeometry(prof, 96, phiStart, Math.PI);
  const outer = new THREE.Mesh(g, M.body);
  const inner = new THREE.Mesh(g, M.inner); inner.scale.setScalar(0.985);
  const h = new THREE.Group(); h.add(outer, inner); h.scale.z = SQ; return h;
}
const front = half(-Math.PI / 2); const back = half(Math.PI / 2);
clip.add(front, back);

// rýhovaný úchop
const gripG = new THREE.LatheGeometry([[0.505, -1.28], [0.515, -1.2], [0.52, -0.6], [0.53, -0.45], [0.525, -0.38]].map(([r, y]) => new THREE.Vector2(r, y)), 96);
const grip = new THREE.Mesh(gripG, M.grip); grip.scale.z = SQ * 1.01; grip.userData.ring = true; clip.add(grip);

// chromové prstence
for (const y of [-1.32, -0.34, 1.12]) {
  const r = y > 1 ? 0.625 : y > 0 ? 0.535 : 0.5;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.018, 12, 96), M.chrome);
  ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.scale.y = SQ; ring.scale.x = 1;
  const rg = new THREE.Group(); rg.add(ring); rg.scale.z = 1; clip.add(rg); rg.userData.ring = true;
}

// vypínač + LED (neonový akcent)
const sw = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.36, 0.08, 4, 0.04), M.chrome);
sw.position.set(0, 0.62, 0.6); sw.rotation.x = -0.07; front.add(sw); sw.scale.z = 1 / SQ;
const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), M.neon);
led.position.set(0, 0.93, 0.615); front.add(led); led.scale.z = 1 / SQ;

// hlava se střihacími noži
const head = new THREE.Group(); clip.add(head); head.position.y = 1.56;
const housing = new THREE.Mesh(new RoundedBoxGeometry(1.22, 0.2, 0.82, 5, 0.08), M.darkSteel); housing.position.y = 0.06; head.add(housing);
const blades = new THREE.Group(); head.add(blades);
const fixed = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.34, 0.05, 2, 0.02), M.chrome); fixed.position.set(0, 0.3, 0.14); fixed.rotation.x = -0.22; blades.add(fixed);
const moving = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.22, 0.04, 2, 0.015), M.steel); moving.position.set(0, 0.26, 0.2); moving.rotation.x = -0.22; blades.add(moving);
const toothG = new THREE.BoxGeometry(0.026, 0.13, 0.045);
for (let i = 0; i < 30; i++) { const t = new THREE.Mesh(toothG, M.chrome); t.position.set(-0.62 + i * (1.24 / 29), 0.5, 0.1); t.rotation.x = -0.22; blades.add(t); }
for (let i = 0; i < 24; i++) { const t = new THREE.Mesh(toothG, M.steel); t.scale.y = 0.7; t.position.set(-0.5 + i * (1 / 23), 0.4, 0.17); t.rotation.x = -0.22; moving.parent.add(t); t.userData.mv = true; }
const screws = [-0.38, 0.38].map(x => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 20), M.darkSteel); s.rotation.x = Math.PI / 2 - 0.22; s.position.set(x, 0.24, 0.17); blades.add(s); return s; });

// páčka nastavení délky
const lever = new THREE.Group(); clip.add(lever); lever.position.set(0.6, 1.22, 0);
const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 28), M.chrome); pivot.rotation.z = Math.PI / 2; lever.add(pivot);
const arm = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.5, 0.09, 3, 0.025), M.chrome); arm.position.set(0.05, -0.26, 0.05); arm.rotation.x = 0.25; lever.add(arm);

// spodní krytka (strojek je bezdrátový – uvnitř akumulátor)
const endcap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.08, 40), M.chrome); endcap.position.y = -1.68; endcap.scale.z = SQ; clip.add(endcap);
const port = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20), M.rubber); port.position.y = -1.73; clip.add(port);

// vnitřek: motor, elektronika, akumulátor
const inside = new THREE.Group(); clip.add(inside);
const motor = new THREE.Group(); inside.add(motor); motor.position.y = 0.55;
motor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.62, 40), M.steel));
for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 10, 48), M.copper); c.rotation.x = Math.PI / 2; c.position.y = -0.24 + i * 0.08; motor.add(c); }
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 16), M.chrome); shaft.position.y = 0.45; motor.add(shaft);
const pcb = new THREE.Group(); inside.add(pcb); pcb.position.y = -0.25;
pcb.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.9, 0.04), M.pcb));
for (let i = 0; i < 6; i++) { const tr = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5 + Math.random() * 0.3, 0.045), M.gold); tr.position.x = -0.22 + i * 0.09; pcb.add(tr); }
const chip = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.07), M.rubber); chip.position.set(0.08, 0.2, 0.02); pcb.add(chip);
const pled = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), M.neon); pled.position.set(-0.2, 0.36, 0.04); pcb.add(pled);
const batt = new THREE.Group(); inside.add(batt); batt.position.y = -1.0;
batt.add(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 40), M.battery));
const band = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.305, 0.1, 40), M.neon.clone()); band.material.emissiveIntensity = 0.6; band.position.y = 0.25; batt.add(band);
const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 24), M.chrome); cap.position.y = 0.48; batt.add(cap);

// měkký stín
const shTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.2), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.5; root.add(shadow);

// ---------- popisky ----------
const LBL = [
  { el: 'l-blade', obj: blades, at: new THREE.Vector3(0.66, 0.45, 0.1) },
  { el: 'l-lever', obj: lever, at: new THREE.Vector3(0.1, -0.4, 0.05) },
  { el: 'l-motor', obj: motor, at: new THREE.Vector3(0.34, 0.1, 0) },
  { el: 'l-pcb', obj: pcb, at: new THREE.Vector3(-0.31, 0, 0) },
  { el: 'l-batt', obj: batt, at: new THREE.Vector3(0.3, -0.1, 0) },
].map(l => ({ ...l, node: document.getElementById(l.el) }));

// ---------- stav ----------
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
let s = 0, sSmooth = 0, mx = 0, my = 0, tmx = 0, tmy = 0, visible = true, intro = 1;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

function scrollProgress() {
  const r = stage.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}
// vykreslujeme jen když se něco děje: šetří baterii a slabší zařízení
let wakeUntil = performance.now() + 7000;
const wake = (ms = 4000) => { const was = performance.now() > wakeUntil; wakeUntil = Math.max(wakeUntil, performance.now() + ms); if (was) { last = performance.now(); loop(); } };
addEventListener('scroll', () => { s = scrollProgress(); wake(); }, { passive: true });
addEventListener('pointermove', e => { tmx = (e.clientX / innerWidth) * 2 - 1; tmy = (e.clientY / innerHeight) * 2 - 1; wake(3000); }, { passive: true });
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(stage);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.position.z = w / h < 0.8 ? 13.5 : 10.5; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas); resize();

const v = new THREE.Vector3();
let last = performance.now(), raf = 0;
function loop() {
  cancelAnimationFrame(raf);
  if (!visible || performance.now() > wakeUntil) return;
  raf = requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  intro = Math.min(1, intro + dt * 0.7);
  sSmooth += (s - sSmooth) * (reduced ? 1 : Math.min(1, dt * 6));
  mx += (tmx - mx) * dt * 3; my += (tmy - my) * dt * 3;
  const mob = mobile.matches;

  // fáze: 0–0.18 hero, 0.18–0.38 přesun do středu, 0.38–0.62 rozklad, 0.62–0.85 drží, 0.85–1 složení
  const move = ease(clamp((sSmooth - 0.12) / 0.26));
  const ex = ease(clamp((sSmooth - 0.36) / 0.24)) * (1 - ease(clamp((sSmooth - 0.86) / 0.14)));
  const t = now / 1000;

  const heroX = mob ? 0.15 : 1.75, heroY = mob ? 1.55 : 0.05, heroS = mob ? 0.6 : 0.92;
  const midX = mob ? 0 : 1.2, midS = mob ? 0.62 : 0.78;
  root.position.x = lerp(heroX, midX, move);
  root.position.y = lerp(heroY, mob ? -1.0 : 0.1, move) - ex * (mob ? 0.1 : 0.55) + (1 - intro) * -0.6 + (reduced ? 0 : Math.sin(t * 1.1) * 0.04) * (1 - ex);
  root.scale.setScalar(lerp(heroS, midS, move) * (1 - ex * 0.2) * (0.85 + 0.15 * ease(intro)));
  clip.rotation.z = lerp(-0.42, -0.05, move) + mx * 0.06 * (1 - move);
  clip.rotation.y = lerp(0.55 + mx * 0.35 + (reduced ? 0 : Math.sin(t * 0.4) * 0.12), 0.9 + ex * 0.25, move) + (1 - ease(intro)) * -1.2;
  clip.rotation.x = lerp(0.12 + my * 0.12, 0.18, move);
  shadow.material.opacity = 1 - ex * 0.7;

  // rozklad
  front.position.set(0, 0, ex * 1.25); back.position.set(0, 0, -ex * 1.25);
  front.rotation.y = -ex * 0.25; back.rotation.y = ex * 0.25;
  clip.children.filter(c => c.userData.ring).forEach(r => (r.visible = ex < 0.05));
  head.position.y = 1.56 + ex * 1.05;
  blades.position.y = ex * 0.45;
  lever.position.set(0.6 + ex * 0.95, 1.22 + ex * 0.55, 0);
  motor.position.set(ex * 1.35, 0.55 + ex * 0.25, 0);
  pcb.position.set(-ex * 1.35, -0.25 + ex * 0.15, 0);
  pcb.rotation.y = ex * 0.6;
  batt.position.set(ex * 1.1, -1.0 - ex * 0.55, 0);
  endcap.position.y = -1.68 - ex * 0.5; port.position.y = -1.73 - ex * 0.5;
  inside.visible = ex > 0.01;
  // pohyb nože (jemná vibrace jen v hero)
  moving.position.x = Math.sin(t * 60) * 0.004 * (1 - move);

  renderer.render(scene, camera);

  // popisky
  const showL = ex > 0.75;
  labelsEl.classList.toggle('on', showL);
  if (showL) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    for (const l of LBL) {
      v.copy(l.at); l.obj.localToWorld(v); v.project(camera);
      l.node.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px)`;
    }
  }
}
document.documentElement.classList.add('gl-ready');
s = scrollProgress(); loop();
