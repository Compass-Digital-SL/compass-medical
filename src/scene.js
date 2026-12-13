// Fernline 3D scene: a stethoscope whose ECG trace runs away into depth.
// Bundled to assets/js/scene.js with esbuild (see README). Driven by script.js:
// state.s goes 0 (hero) to 7 (end of the visit); 1..7 are the six chapters.
import {
  ACESFilmicToneMapping, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, DirectionalLight,
  DoubleSide, Fog, Group, HemisphereLight, LatheGeometry, LinearFilter, MathUtils, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  PMREMGenerator, RepeatWrapping, Scene, SphereGeometry, SRGBColorSpace, TextureLoader,
  TubeGeometry, CylinderGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const GROUND = 0x0e2a24;
export const CORAL = 0xff6f59;
export const SEG = 22;          // path length of one chapter (one heartbeat)
export const PHOTO_AT = 12.5;   // where the photo stands inside a chapter
export const PHOTO_W = 4.2;
export const PHOTO_H = 2.8;
export const PHOTO_BOTTOM = 0.25;
export const CAM_Y = PHOTO_BOTTOM + PHOTO_H / 2;
export const CHAPTERS = 6;
export const FRAME_DIST = 3.4;  // camera distance at which the photo fills the screen
export const LEAD_IN = -3;      // the trace starts at the chest piece, a little before chapter one

const UP = new Vector3(0, 1, 0);
export const DIR = new Vector3(0.42, 0, -1).normalize();   // the trace runs away and to the right
export const SIDE = new Vector3().crossVectors(DIR, UP).normalize();

export function pathPoint(a, out = new Vector3()) {
  return out.copy(DIR).multiplyScalar(a);
}

function gauss(x, mu, w) { const d = (x - mu) / w; return Math.exp(-0.5 * d * d); }

// One heartbeat over a chapter, u in 0..1. Heights in scene units.
export function ecg(u) {
  return 0.18 * gauss(u, 0.36, 0.022)
    - 0.16 * gauss(u, 0.488, 0.006)
    + 1.25 * gauss(u, 0.5, 0.0075)
    - 0.34 * gauss(u, 0.514, 0.007)
    + 0.32 * gauss(u, 0.66, 0.035);
}

export function traceHeight(a) {
  if (a < 0 || a >= SEG * CHAPTERS) return 0;
  const u = (a % SEG) / SEG;
  return ecg(u);
}

const smooth = (e0, e1, x) => { const t = MathUtils.clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const lerp = MathUtils.lerp;

// Where the pen (drawing tip) and the camera are on the path, for a chapter's local t.
export function chapterPose(i, t) {
  const a0 = i * SEG;
  let pen;
  if (t < 0.45) pen = a0 + lerp(0, 13.4, smooth(0, 0.45, t) * 0.5 + (t / 0.45) * 0.5);
  else pen = a0 + lerp(13.4, SEG, (t - 0.45) / 0.55);
  let cam;
  if (t < 0.45) cam = a0 + lerp(-7, 3, t / 0.45);
  else if (t < 0.8) cam = a0 + lerp(3, PHOTO_AT - FRAME_DIST, smooth(0.45, 0.8, t));
  else cam = a0 + lerp(PHOTO_AT - FRAME_DIST, SEG - 7, (t - 0.8) / 0.2);
  const rise = smooth(0.22, 0.46, t);            // photo stands up out of the line
  const focus = smooth(0.45, 0.78, t);           // camera lines up with the photo
  const through = smooth(0.84, 0.91, t);         // photo dissolves as the camera goes into it
  return { pen, cam, rise, focus, through };
}

function ecgPaperTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#0E2A24';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= 25; i++) {
    const p = Math.round((i / 25) * 512) + 0.5;
    g.strokeStyle = i % 5 === 0 ? 'rgba(120,200,170,0.20)' : 'rgba(120,200,170,0.07)';
    g.lineWidth = i % 5 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(24, 24);
  t.anisotropy = 4;
  t.colorSpace = SRGBColorSpace;
  return t;
}

function buildStethoscope(env) {
  const g = new Group();
  const steel = new MeshPhysicalMaterial({ color: 0xd9dfdf, metalness: 1, roughness: 0.22, envMap: env, envMapIntensity: 1.1 });
  const tubeMat = new MeshPhysicalMaterial({ color: CORAL, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.35, envMap: env, envMapIntensity: 0.6 });
  const dark = new MeshStandardMaterial({ color: 0x14201d, roughness: 0.55, envMap: env, envMapIntensity: 0.4 });

  // Chest piece: a turned steel bell with a dark diaphragm, facing the viewer.
  const profile = [
    [0, 0], [0.5, 0], [0.56, 0.03], [0.58, 0.1], [0.52, 0.17], [0.36, 0.22],
    [0.2, 0.27], [0.12, 0.34], [0.1, 0.48], [0.12, 0.56], [0.08, 0.62], [0, 0.62],
  ].map(([x, y]) => new Vector2(x, y));
  const bell = new Mesh(new LatheGeometry(profile, 72), steel);
  const diaphragm = new Mesh(new CylinderGeometry(0.53, 0.53, 0.035, 72), dark);
  diaphragm.position.y = -0.01;
  const rim = new Mesh(new TorusGeometry(0.545, 0.03, 12, 72), steel);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.01;
  const chest = new Group();
  chest.add(bell, diaphragm, rim);
  chest.rotation.x = Math.PI / 2 - 0.35;   // diaphragm turned toward the camera
  g.add(chest);

  // Rubber tubing from the stem up to the Y, then two tubes to the ear tubes.
  const stem = new Vector3(0, 0.55, -0.2);
  const main = new CatmullRomCurve3([
    stem, new Vector3(0.15, 1.1, -0.15), new Vector3(0.65, 1.8, 0.05),
    new Vector3(0.55, 2.55, 0.15), new Vector3(0.05, 3.05, 0.05), new Vector3(0, 3.3, 0),
  ]);
  g.add(new Mesh(new TubeGeometry(main, 160, 0.07, 16, false), tubeMat));
  const yJoint = new Mesh(new SphereGeometry(0.1, 24, 16), steel);
  yJoint.position.set(0, 3.3, 0);
  g.add(yJoint);
  for (const s of [-1, 1]) {
    const rubber = new CatmullRomCurve3([
      new Vector3(0, 3.3, 0), new Vector3(0.22 * s, 3.65, 0.02), new Vector3(0.42 * s, 4.05, 0),
    ]);
    g.add(new Mesh(new TubeGeometry(rubber, 40, 0.065, 14, false), tubeMat));
    const metal = new CatmullRomCurve3([
      new Vector3(0.42 * s, 4.05, 0), new Vector3(0.56 * s, 4.55, 0.04),
      new Vector3(0.52 * s, 4.95, 0.18), new Vector3(0.36 * s, 5.2, 0.34),
    ]);
    g.add(new Mesh(new TubeGeometry(metal, 48, 0.035, 10, false), steel));
    const tip = new Mesh(new SphereGeometry(0.085, 20, 14), dark);
    tip.position.set(0.36 * s, 5.2, 0.34);
    tip.scale.set(1, 0.8, 1.2);
    g.add(tip);
  }
  return g;
}

function buildTrace() {
  const pts = [];
  const end = SEG * CHAPTERS + 4;
  for (let a = LEAD_IN; a <= end; a += 0.045) {
    const p = pathPoint(a);
    p.y = traceHeight(a);
    pts.push(p);
  }
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  const tubular = 6000;
  const radial = 6;
  const geo = new TubeGeometry(curve, tubular, 0.028, radial, false);
  // Table from arc-length fraction to path distance, to reveal the tube up to the pen.
  const table = new Float32Array(tubular + 1);
  const tmp = new Vector3();
  for (let i = 0; i <= tubular; i++) {
    curve.getPointAt(i / tubular, tmp);
    table[i] = tmp.dot(DIR);
  }
  const mat = new MeshStandardMaterial({ color: CORAL, emissive: CORAL, emissiveIntensity: 0.85, roughness: 0.5 });
  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  const reveal = (a) => {
    let lo = 0, hi = tubular;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (table[mid] <= a) lo = mid; else hi = mid - 1; }
    geo.setDrawRange(0, lo * radial * 6);
  };
  return { mesh, reveal };
}

function buildPhotos(urls, loader, maxAniso) {
  const list = [];
  const frameMat = new MeshBasicMaterial({ color: 0xdcebe4, transparent: true, toneMapped: false });
  urls.forEach((url, i) => {
    const pivot = new Group();
    const base = pathPoint(i * SEG + PHOTO_AT);
    base.y = PHOTO_BOTTOM;
    pivot.position.copy(base);
    pivot.lookAt(base.clone().sub(DIR));               // +z faces the approaching camera
    const hinge = new Group();
    pivot.add(hinge);
    const mat = new MeshBasicMaterial({ color: 0x1d3f37, transparent: true, toneMapped: false, side: DoubleSide });
    const plane = new Mesh(new PlaneGeometry(PHOTO_W, PHOTO_H), mat);
    plane.position.y = PHOTO_H / 2;
    const frame = new Mesh(new PlaneGeometry(PHOTO_W + 0.09, PHOTO_H + 0.09), frameMat.clone());
    frame.position.set(0, PHOTO_H / 2, -0.01);
    hinge.add(frame, plane);
    loader.load(url, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.minFilter = LinearFilter;
      mat.map = tex;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
    });
    list.push({ pivot, hinge, mat, frame });
  });
  return list;
}

export function start({ canvas, state, photos, onReady }) {
  const small = Math.min(innerWidth, innerHeight) < 700;
  const renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color(GROUND);
  scene.fog = new Fog(GROUND, 9, 34);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new PerspectiveCamera(40, 1, 0.05, 80);

  scene.add(new HemisphereLight(0xcfeee3, 0x0e2a24, 0.7));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-4, 7, 6);
  scene.add(key);
  const rimLight = new DirectionalLight(0xffb3a6, 1.1);
  rimLight.position.set(5, 3, -6);
  scene.add(rimLight);

  // ECG paper floor running under the whole trace.
  const floor = new Mesh(new PlaneGeometry(260, 260), new MeshStandardMaterial({ map: ecgPaperTexture(), roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(40, -0.9, -60);
  scene.add(floor);

  const steth = buildStethoscope(env);
  const chestAt = pathPoint(LEAD_IN);
  steth.position.set(chestAt.x, 0.05, chestAt.z);
  steth.scale.setScalar(0.62);
  steth.rotation.set(0.12, -0.5, -0.32);
  scene.add(steth);

  const trace = buildTrace();
  scene.add(trace.mesh);

  const pen = new Mesh(new SphereGeometry(0.075, 24, 16), new MeshBasicMaterial({ color: 0xffd2c9, toneMapped: false }));
  scene.add(pen);

  const loader = new TextureLoader();
  loader.setCrossOrigin('anonymous');
  const cards = buildPhotos(photos, loader, renderer.capabilities.getMaxAnisotropy());
  cards.forEach((c) => scene.add(c.pivot));

  const camPos = new Vector3();
  const look = new Vector3();
  const tmp = new Vector3();
  const tmp2 = new Vector3();
  let drag = 0;
  let spin = 0;
  let w = 0, h = 0;

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function heroPose(out, lookOut) {
    const portrait = camera.aspect < 0.9;
    const dist = portrait ? 10.5 : 7.6;
    out.copy(chestAt).addScaledVector(DIR, -dist).addScaledVector(SIDE, portrait ? -0.2 : -1.9);
    out.y = portrait ? 2.4 : 1.9;
    lookOut.copy(chestAt).addScaledVector(SIDE, portrait ? -0.15 : -2.1);
    lookOut.y = portrait ? 2.9 : 1.55;
  }

  function storyPose(i, t, out, lookOut) {
    const p = chapterPose(i, t);
    const side = lerp(1.7, 0, p.focus);
    pathPoint(p.cam, out).addScaledVector(SIDE, side);
    out.y = lerp(CAM_Y + 0.55, CAM_Y, p.focus);
    // Look ahead down the trace, then square up on the photo.
    pathPoint(p.cam + 9, tmp).addScaledVector(SIDE, side * 0.25);
    tmp.y = 0.5;
    pathPoint(i * SEG + PHOTO_AT, tmp2); tmp2.y = CAM_Y;
    lookOut.copy(tmp).lerp(tmp2, p.focus * (1 - p.through));
    if (p.through > 0) { pathPoint(p.cam + 9, tmp); tmp.y = CAM_Y * 0.7; lookOut.lerp(tmp, p.through); }
    return p;
  }

  const heroCam = new Vector3(), heroLook = new Vector3();
  const storyCam = new Vector3(), storyLook = new Vector3();

  function frame(time) {
    const s = MathUtils.clamp(state.s, 0, CHAPTERS + 1);
    let penA;
    if (s < 1) {
      heroPose(heroCam, heroLook);
      storyPose(0, 0, storyCam, storyLook);
      const k = smooth(0, 1, s);
      camPos.copy(heroCam).lerp(storyCam, k);
      look.copy(heroLook).lerp(storyLook, k);
      penA = LEAD_IN + (0 - LEAD_IN) * k;
      cards.forEach((c) => { c.hinge.rotation.x = -Math.PI / 2; c.pivot.visible = false; });
    } else {
      const g = Math.min(s - 1, CHAPTERS - 1e-4);
      const i = Math.floor(g);
      const t = g - i;
      const p = storyPose(i, t, camPos, look);
      penA = p.pen;
      cards.forEach((c, j) => {
        let rise = j < i ? 1 : j > i ? 0 : p.rise;
        let fade = j < i ? 1 : j > i ? 0 : p.through;
        c.pivot.visible = rise > 0.001 && fade < 0.999;
        c.hinge.rotation.x = -Math.PI / 2 * (1 - rise);
        c.mat.opacity = 1 - fade;
        c.frame.material.opacity = 1 - fade;
      });
    }
    // Small pointer parallax, never while lined up on a photo.
    camPos.x += state.px * 0.22;
    camPos.y += state.py * 0.14;
    camera.position.copy(camPos);
    camera.lookAt(look);

    trace.reveal(penA);
    pathPoint(penA, pen.position);
    pen.position.y = traceHeight(penA);
    pen.scale.setScalar(1 + 0.25 * Math.sin(time * 0.006));

    spin += (drag - spin) * 0.08;
    steth.rotation.y = -0.5 + spin + Math.sin(time * 0.0004) * 0.08;
    steth.rotation.z = -0.32 + Math.sin(time * 0.0007) * 0.03;
    renderer.render(scene, camera);
  }

  let running = false;
  let raf = 0;
  const loop = (time) => { frame(time); raf = requestAnimationFrame(loop); };
  const api = {
    play() { if (!running) { running = true; raf = requestAnimationFrame(loop); } },
    pause() { running = false; cancelAnimationFrame(raf); },
    turn(dx) { drag = MathUtils.clamp(drag + dx * 0.006, -1.4, 1.4); },
    resize,
    dispose() { api.pause(); renderer.dispose(); pmrem.dispose(); },
  };
  resize();
  addEventListener('resize', resize);
  frame(0);
  if (onReady) onReady(api);
  return api;
}
