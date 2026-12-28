import * as THREE from "../vendor/build/three.module.js";
import {
  FPS, SPILL, THEME, terrainAt, machineAt, drumParticleAt, screwParticleAt,
  stalkFallAt, leakPointAt, seepParticleAt, spillStreakAt, hash, lerp,
} from "./state.js";
import { matte as mat, contactShadow, waterSurface } from "./texture.js";

const LIGHT = { key: 2.6, fill: 0.61, rim: 0.66 };

/* ------------------------------- helpers ------------------------------- */

function box(w, h, d, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function cyl(r1, r2, h, material, x = 0, y = 0, z = 0, parent, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

/** Cylinder whose axis runs along X. */
function cylX(r, len, material, x, y, z, parent, seg = 24) {
  const m = cyl(r, r, len, material, x, y, z, parent, seg);
  m.rotation.z = Math.PI / 2;
  return m;
}

/* ------------------------------ terrain ------------------------------ */

function addStrata(group) {
  const levels = [0, -0.45, -1.24, -2.12, -3.2];
  const colors = [THEME.lowerRose, THEME.rose, THEME.lightSlate, THEME.slate];
  const edge = (level, index) => {
    const x = index / 3 - 5;
    const bend = level === 0 || level === 4 ? 0 :
      0.09 * Math.sin(x * 1.46 + level) + 0.055 * Math.sin(x * 3.3 + level * 2);
    return new THREE.Vector2(x, levels[level] + bend);
  };
  for (const [layer, color] of colors.entries()) {
    const top = Array.from({ length: 31 }, (_, index) => edge(layer, index));
    const bottom = Array.from({ length: 31 }, (_, index) => edge(layer + 1, 30 - index));
    const geometry = new THREE.ExtrudeGeometry(new THREE.Shape([...top, ...bottom]),
      { depth: 4.4, bevelEnabled: false });
    const material = mat(color, { surface: "soil", repeat: [0.65, 1.45], tooth: 0.15, flatShading: true });
    const layerMesh = new THREE.Mesh(geometry, material);
    layerMesh.position.z = -2.2;
    layerMesh.castShadow = layerMesh.receiveShadow = true;
    group.add(layerMesh);
  }
}

function buildTerrain() {
  const g = new THREE.Group();
  const C = THEME;
  const navy = mat(C.navy);
  const slate = mat(C.slate);
  const rose = mat(C.rose);
  const cream = mat(C.cream, { surface: "concrete", tooth: 0.15, repeat: 3 });

  // The plinth casts a long shadow onto the studio floor.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(38, 48),
    mat(C.lowerRose, { surface: "concrete", tooth: 0.08, repeat: 12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.56;
  floor.receiveShadow = true;
  g.add(floor);
  const blockShadow = contactShadow(5.4, 0.52);
  blockShadow.scale.y = 0.56;
  blockShadow.position.set(0.25, -3.548, 0.2);
  g.add(blockShadow);

  addStrata(g);

  const m4 = new THREE.Matrix4();
  const pv = new THREE.Vector3();
  const zeroQ = new THREE.Quaternion();
  const scatterAngles = new THREE.Euler();
  const scatterRotation = new THREE.Quaternion();

  // Varied aggregate embedded in the cut face, concentrated in two beds.
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.10),
    mat(C.lilacGrey, { surface: "soil", tooth: 0.055, flatShading: true }), 190);
  for (let i = 0; i < stones.count; i++) {
    const bed = i % 2 ? -0.96 : -2.25;
    const x = -4.92 + hash(i, 62) * 9.84;
    const y = bed + Math.sin(x * 0.82 + bed) * 0.21 + (hash(i, 63) - 0.5) * 0.81;
    const s = 0.24 + hash(i, 61) ** 2 * 1.54;
    scatterAngles.set(hash(i, 64), hash(i, 65), hash(i, 66) * Math.PI);
    scatterRotation.setFromEuler(scatterAngles);
    m4.compose(new THREE.Vector3(x, y, 2.175), scatterRotation, new THREE.Vector3(s, s * 0.64, s * 0.55));
    stones.setMatrixAt(i, m4);
    stones.setColorAt(i, new THREE.Color().setScalar(0.46 + hash(i, 67) * 0.55));
  }
  stones.castShadow = stones.receiveShadow = true;
  g.add(stones);

  // The lake has a level free surface. The shader supplies the moving ripple normals.
  const lake = waterSurface();
  const waterBody = box(3.6, 0.66, 4.4, mat(C.water,
    { surface: "concrete", roughness: 0.35, tooth: 0.035 }), -3.2, 0.33, 0, g);
  waterBody.castShadow = false;
  const lakeSurface = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), lake.material);
  lakeSurface.rotation.x = -Math.PI / 2;
  lakeSurface.position.set(-3.2, 0.664, 0);
  lakeSurface.receiveShadow = true;
  g.add(lakeSurface);
  // A narrow, wet tide mark makes the liquid/cut-face boundary visible.
  box(3.6, 0.031, 0.018, mat(C.lightSlate, { tooth: 0 }), -3.2, 0.63, 2.207, g).castShadow = false;

  // Dam wall, navy cap, rose gate towers, railing, ladder.
  // The buried foundation is narrower in depth so it cannot z-fight the cut face.
  box(0.7, 0.85, 4.37, cream, -1.05, -0.425, 0, g);
  box(0.7, 1.75, 4.4, cream, -1.05, 0.875, 0, g);
  for (const z of [-1.73, -0.95, 1.54]) {
    box(0.22, 1.66, 0.16, cream, -0.64, 0.83, z, g);
    box(0.31, 0.13, 0.27, cream, -0.63, 0.065, z, g);
  }
  box(1.0, 0.22, 4.5, navy, -1.05, 1.85, 0, g);
  for (const sz of [-1.4, 1.4]) box(0.55, 0.5, 0.55, rose, -1.05, 2.2, sz, g);
  // Ladder on the front face of the wall.
  for (let i = 0; i < 7; i++) box(0.22, 0.03, 0.07, navy, -1.05, 0.2 + i * 0.24, 2.22, g);
  box(0.03, 1.55, 0.03, navy, -1.16, 0.92, 2.22, g);
  box(0.03, 1.55, 0.03, navy, -0.94, 0.92, 2.22, g);
  // Railing posts and top rail along the cap.
  for (const sz of [-2.05, -0.7, 0.7, 2.05]) box(0.06, 0.42, 0.06, navy, -1.05, 2.12, sz, g);
  box(0.06, 0.06, 4.3, navy, -1.05, 2.32, 0, g);

  // Contact shadow under the dam body.
  const damShadow = contactShadow(2.35, 0.46);
  damShadow.scale.x = 0.52;
  damShadow.position.set(-0.52, 0.012, 0);
  g.add(damShadow);

  // Tiny scale figure standing on the dam cap (rose torso, cream head).
  const figure = new THREE.Group();
  figure.position.set(-1.05, 1.96, 0.74);
  figure.scale.setScalar(0.72);
  box(0.13, 0.34, 0.13, navy, 0, 0.17, -0.08, figure);
  box(0.13, 0.34, 0.13, navy, 0, 0.17, 0.08, figure);
  box(0.31, 0.44, 0.22, rose, 0, 0.56, 0, figure);
  for (const side of [-1, 1]) {
    const arm = box(0.10, 0.35, 0.11, rose, side * 0.205, 0.53, 0, figure);
    arm.rotation.z = side * 0.12;
  }
  box(0.31, 0.065, 0.23, cream, 0, 0.51, 0, figure);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), cream);
  head.position.y = 0.92;
  head.castShadow = true;
  figure.add(head);
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.08, 12), navy);
  capTop.position.y = 1.04;
  figure.add(capTop);
  g.add(figure);

  // Grass tufts in natural clusters + bank pebbles.
  const tufts = new THREE.InstancedMesh(new THREE.ConeGeometry(0.027, 0.21, 4), mat(C.slate, { surface: "soil", tooth: 0.04 }), 216);
  const patches = [
    [1.2, -1.25], [3.4, -0.9], [4.3, 1.35], [2.3, 1.6],
  ];
  for (let i = 0; i < tufts.count; i++) {
    const [cx, cz] = patches[i % 4];
    const x = cx + (hash(i, 81) - 0.5) * 1.35;
    const z = cz + (hash(i, 82) - 0.5) * 0.9;
    const s = 0.7 + hash(i, 83) * 0.8;
    scatterAngles.set((hash(i, 140) - 0.5) * 0.85, hash(i, 141) * Math.PI, (hash(i, 142) - 0.5) * 0.95);
    scatterRotation.setFromEuler(scatterAngles);
    m4.compose(new THREE.Vector3(x, 0.095 * s, z), scatterRotation, new THREE.Vector3(s, s, s));
    tufts.setMatrixAt(i, m4);
  }
  tufts.castShadow = true;
  g.add(tufts);

  const pebbles = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.09, 0), mat(C.lilacGrey, { tooth: 0.04, repeat: 3 }), 54);
  for (let i = 0; i < 54; i++) {
    const s = 0.55 + hash(i, 86) * 1.05;
    m4.compose(new THREE.Vector3(-0.55 + hash(i, 84) * 5.35, 0.035, 1.0 + hash(i, 85) * 1.1), zeroQ, new THREE.Vector3(s, s * 0.6, s));
    pebbles.setMatrixAt(i, m4);
  }
  pebbles.castShadow = true;
  pebbles.receiveShadow = true;
  g.add(pebbles);

  // Trees: navy trunks, slate canopies, deterministic scatter.
  const trunkMat = mat(C.navy, { tooth: 0.03 });
  const leafMat = mat(C.slate, { tooth: 0.05, repeat: 3 });
  const leafMat2 = mat(C.lightSlate, { tooth: 0.05, repeat: 3 });
  const treeAt = (x, z, s, m) => {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.4, 7), trunkMat);
    trunk.position.y = 0.2;
    trunk.castShadow = true;
    t.add(trunk);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.34 * s, 0.95 * s, 8), m);
    c1.position.y = 0.75 * s;
    c1.castShadow = true;
    t.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.23 * s, 0.7 * s, 8), m);
    c2.position.y = 1.25 * s;
    c2.castShadow = true;
    t.add(c2);
    g.add(t);
  };
  for (let i = 0; i < 12; i++) treeAt(-0.38 + hash(i, 71) * 5.1, -2.0 + hash(i, 72) * 0.85, 0.56 + hash(i, 73) * 0.6, i % 2 ? leafMat : leafMat2);
  for (let i = 0; i < 4; i++) treeAt(3.4 + hash(i, 74) * 1.4, 1.2 + hash(i, 75) * 0.6, 0.7 + hash(i, 76) * 0.35, i % 2 ? leafMat2 : leafMat);

  // Village houses on the right bank: chimney, lit windows at night, contact shadow.
  const windowMats = [];
  const porchLights = [];
  const house = (x, z, rot) => {
    const h = new THREE.Group();
    h.position.set(x, 0, z);
    h.rotation.y = rot;
    const cs = contactShadow(0.9, 0.44);
    cs.position.y = 0.015;
    h.add(cs);
    box(0.95, 0.72, 0.85, cream, 0, 0.36, 0, h);
    box(0.08, 0.45, 0.08, slate, 0.34, 0.95, -0.2, h);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.52, 4), slate);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.98;
    roof.castShadow = true;
    h.add(roof);
    const wm = new THREE.MeshStandardMaterial({ color: C.cream, emissive: C.cream, emissiveIntensity: 0, roughness: 0.6 });
    windowMats.push(wm);
    for (const wx of [-0.24, 0.24]) {
      box(0.235, 0.278, 0.025, navy, wx, 0.4, 0.429, h);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.22), wm);
      win.position.set(wx, 0.4, 0.447);
      h.add(win);
      box(0.014, 0.24, 0.011, navy, wx, 0.4, 0.449, h);
    }
    box(0.17, 0.33, 0.032, slate, 0, 0.165, 0.44, h);
    const porch = new THREE.PointLight(C.roseTint, 0, 2.1, 2);
    porch.position.set(0, 0.33, 0.76);
    h.add(porch);
    porchLights.push(porch);
    g.add(h);
  };
  house(2.4, -0.7, 0.15);
  house(3.6, 0.5, -0.1);
  house(4.4, -1.1, 0.3);

  // Spillway chute down the dam's right face with rails and flow streaks.
  const slopeAng = Math.atan2(-1.55, 1.4);
  const chute = box(2.2, 0.09, 0.95, mat(C.lightSlate, { tooth: 0.03 }), 0.15, 0.68, 0.55, g);
  chute.rotation.z = slopeAng;
  for (const sz of [0.08, 1.02]) {
    const rail = box(2.2, 0.16, 0.08, rose, 0.15, 0.73, sz, g);
    rail.rotation.z = slopeAng;
  }
  const apron = mat(C.lightSlate, { surface: "concrete", tooth: 0.16 });
  box(1.18, 0.091, 1.09, apron, 1.25, 0.049, 0.55, g);
  for (const z of [0.055, 1.045]) box(1.2, 0.16, 0.11, cream, 1.25, 0.13, z, g);
  for (let i = 0; i < 4; i++) {
    box(0.115, 0.075, 0.73, apron, 1.09 + i * 0.17, 0.12, 0.55, g);
  }
  const runoff = waterSurface(true);
  const flowLength = Math.hypot(SPILL.bottom[0] - SPILL.top[0], SPILL.bottom[1] - SPILL.top[1]);
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(0.83, flowLength), runoff.material);
  stream.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-Math.cos(slopeAng), -Math.sin(slopeAng), 0),
    new THREE.Vector3(-Math.sin(slopeAng), Math.cos(slopeAng), 0),
  ));
  stream.position.set(0.19, 0.738, 0.55);
  stream.receiveShadow = true;
  g.add(stream);
  const basin = waterSurface();
  const receivingPool = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.87), basin.material);
  receivingPool.rotation.x = -Math.PI / 2;
  receivingPool.position.set(1.29, 0.143, 0.55);
  receivingPool.receiveShadow = true;
  g.add(receivingPool);
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.095, 0.012, 0.019), mat(C.paper, { tooth: 0 }), 32);
  g.add(streaks);
  const slopeQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, slopeAng));

  // Leak path spheres tracing the route under the dam on the front strata face.
  const traceMat = new THREE.MeshStandardMaterial({ color: C.roseTint, emissive: C.rose, emissiveIntensity: 0.28 });
  const leak = new THREE.InstancedMesh(new THREE.SphereGeometry(0.044, 9, 7), traceMat, 85);
  const traceSteps = leak.count;
  for (let i = 0; i < traceSteps; i++) {
    const [x, y] = leakPointAt(i / (traceSteps - 1));
    leak.setMatrixAt(i, m4.makeTranslation(x, y, 2.26));
  }
  leak.instanceMatrix.needsUpdate = true;
  leak.frustumCulled = false;
  g.add(leak);

  // Pressure extras: seepage grains along the leak path + pulsing push arrows.
  const seep = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), mat(C.water, { tooth: 0 }), 54);
  seep.castShadow = false;
  const pressureGroup = new THREE.Group();
  pressureGroup.add(seep);
  const arrows = [];
  for (let i = 0; i < 3; i++) {
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.093, 0.26, 10), rose);
    a.rotation.z = -Math.PI / 2 - 0.35;
    a.position.set(-0.9 + i * 0.7, -1.15 - i * 0.12, 2.35);
    a.castShadow = false;
    pressureGroup.add(a);
    arrows.push({ mesh: a, x0: a.position.x });
  }
  g.add(pressureGroup);

  return {
    group: g,
    pose(local, fixture) {
      const st = terrainAt(local, fixture);
      for (const wm of windowMats) wm.emissiveIntensity = st.nightMix * 1.45;
      for (const porch of porchLights) porch.intensity = st.nightMix * 0.75;
      lake.clock.value = runoff.clock.value = basin.clock.value = local / FPS;

      // Leak trace draws itself along the path.
      leak.count = Math.round(st.leakProgress * traceSteps);

      // Pressure scene: seep grains and pulsing arrows.
      pressureGroup.visible = fixture.kind === "pressure";
      if (pressureGroup.visible) {
        for (let i = 0; i < seep.count; i++) {
          const p = seepParticleAt(i, local);
          pv.set(p.position[0], p.position[1], p.position[2]);
          m4.compose(pv, zeroQ, new THREE.Vector3(p.scale, p.scale, p.scale));
          seep.setMatrixAt(i, m4);
        }
        seep.instanceMatrix.needsUpdate = true;
        for (const a of arrows) {
          a.mesh.position.x = a.x0 + st.arrowPulse * 0.28;
          const s = 0.85 + st.arrowPulse * 0.35;
          a.mesh.scale.set(s, s, s);
        }
      }

      // Night scene: spillway flow streaks accelerate down the chute.
      stream.visible = receivingPool.visible = streaks.visible = fixture.kind === "night" && st.t >= 0.22;
      if (streaks.visible) {
        for (let i = 0; i < streaks.count; i++) {
          const p = spillStreakAt(i, local);
          pv.set(p.position[0], p.position[1] + 0.101, p.position[2]);
          m4.compose(pv, slopeQ, new THREE.Vector3(p.scale, 1, 1));
          streaks.setMatrixAt(i, m4);
        }
        streaks.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

/* ----------------------------- mechanisms ----------------------------- */

function ground(parent) {
  const g = new THREE.Mesh(new THREE.CircleGeometry(31, 48), mat(THEME.lowerRose,
    { surface: "soil", repeat: 14, tooth: 0.23 }));
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  parent.add(g);

  // Two staggered trails of shallow tread impressions under the wheel line.
  const tracks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.004, 0.045),
    mat(THEME.rose, { surface: "soil", tooth: 0.055 }), 64);
  const tm = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const unit = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < tracks.count; i++) {
    const wheelSide = i < 32 ? -1 : 1;
    const treadSide = i % 2 ? -1 : 1;
    rotation.setFromAxisAngle(up, treadSide * 0.42);
    tm.compose(new THREE.Vector3(wheelSide * 1.65 + treadSide * 0.082, 0.002, -2.4 + (i % 32) * 0.16),
      rotation, unit);
    tracks.setMatrixAt(i, tm);
  }
  tracks.receiveShadow = true;
  parent.add(tracks);

  // Soft contact shadow under the machine.
  const cs = contactShadow(3.4, 0.48);
  cs.scale.y = 0.59;
  cs.position.set(0, 0.015, 0.38);
  parent.add(cs);

  // Cut bits scattered on the ground.
  const bits = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 5), mat(THEME.grain, { tooth: 0.02 }), 220);
  const e = new THREE.Euler();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 220; i++) {
    e.set(Math.PI / 2, 0, hash(i, 13) * Math.PI);
    q.setFromEuler(e);
    const length = 0.32 + hash(i, 15) * 0.75;
    s.set(0.5, length, 0.5);
    tm.compose(new THREE.Vector3((hash(i, 11) - 0.5) * 12, 0.011, (hash(i, 12) - 0.5) * 9 + 1), q, s);
    bits.setMatrixAt(i, tm);
  }
  bits.castShadow = bits.receiveShadow = true;
  parent.add(bits);
}

function flange(parent, x, y, z, radius, rim, bolts) {
  cylX(radius, 0.082, rim, x, y, z, parent, 32);
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    cylX(radius * 0.072, 0.12, bolts, x, y + Math.cos(angle) * radius * 0.75,
      z + Math.sin(angle) * radius * 0.75, parent, 6);
  }
}

function wheel(parent, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.58, z);
  const tire = cyl(0.58, 0.58, 0.3, mat(THEME.navy), 0, 0, 0, g, 24);
  tire.rotation.z = Math.PI / 2;
  for (let i = 0; i < 20; i++) {
    const a = i * Math.PI / 10;
    const lug = box(0.32, 0.045, 0.105, mat(THEME.darkSlate),
      0, Math.cos(a) * 0.566, Math.sin(a) * 0.566, g);
    lug.rotation.x = a;
  }
  const hub = cyl(0.3, 0.3, 0.34, mat(THEME.cream), 0, 0, 0, g, 20);
  hub.rotation.z = Math.PI / 2;
  const cap = cyl(0.13, 0.13, 0.38, mat(THEME.rose), 0, 0, 0, g, 14);
  cap.rotation.z = Math.PI / 2;
  parent.add(g);
}

function buildCutter(theme) {
  const g = new THREE.Group();
  ground(g);
  const slate = mat(theme.slate);
  const navy = mat(theme.navy);
  const rose = mat(theme.rose);
  const cream = mat(theme.cream);

  // Chassis and housing (header faces +Z, toward the camera).
  box(3.4, 1.0, 1.7, slate, 0, 1.3, -0.4, g);
  box(3.0, 0.85, 1.5, navy, 0, 2.2, -0.5, g);
  box(3.05, 0.16, 1.55, rose, 0, 1.92, -0.5, g);
  box(1.18, 0.65, 0.05, slate, 0.82, 2.25, 0.267, g);
  for (let i = 0; i < 5; i++) box(0.94, 0.035, 0.06, navy, 0.82, 2.07 + i * 0.09, 0.294, g);
  cyl(0.09, 0.09, 0.7, navy, 1.2, 2.9, -0.9, g);
  wheel(g, -1.65, 0.5);
  wheel(g, 1.65, 0.5);
  wheel(g, -1.55, -1.15);
  wheel(g, 1.55, -1.15);

  // Header platform, cutter bar, reciprocating teeth.
  box(3.7, 0.12, 1.0, slate, 0, 0.5, 1.35, g);
  box(3.5, 0.17, 0.32, navy, 0, 0.6, 1.95, g);
  const teeth = new THREE.Group();
  const toothMat = mat(THEME.lightSlate);
  for (let i = 0; i < 16; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 4), i % 2 ? toothMat : cream);
    tooth.rotation.x = Math.PI / 2;
    tooth.rotation.y = Math.PI / 4;
    tooth.position.set(-1.6 + i * 0.215, 0, 0.3);
    tooth.castShadow = true;
    tooth.receiveShadow = true;
    teeth.add(tooth);
    cyl(0.027, 0.027, 0.046, rose, -1.6 + i * 0.215, 0.71, 2.03, g, 6);
  }
  teeth.position.set(0, 0.6, 2.0);
  g.add(teeth);

  // Reel: shaft plus six bats, spinning about X.
  const reel = new THREE.Group();
  reel.position.set(0, 1.55, 1.85);
  cylX(0.07, 3.5, navy, 0, 0, 0, reel);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bat = box(3.4, 0.05, 0.18, rose, 0, Math.cos(a) * 0.46, Math.sin(a) * 0.46, reel);
    bat.rotation.x = -a;
    for (const x of [-1.56, 1.56]) {
      const spoke = box(0.055, 0.48, 0.055, slate, x,
        Math.cos(a) * 0.25, Math.sin(a) * 0.25, reel);
      spoke.rotation.x = a;
    }
  }
  for (const sx of [-1.75, 1.75]) flange(reel, sx, 0, 0, 0.49, cream, navy);
  g.add(reel);

  // Divider points at the header ends.
  for (const sx of [-1.9, 1.9]) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.8, 4), slate);
    p.rotation.x = Math.PI / 2;
    p.position.set(sx, 0.65, 2.1);
    p.castShadow = true;
    g.add(p);
  }

  // Standing stalks in a front row; each pivots at its base.
  const stalks = [];
  const stemMat = mat(THEME.grain);
  const headMat = mat(THEME.roseTint);
  const kernel = new THREE.SphereGeometry(0.046, 7, 5);
  for (let i = 0; i < 26; i++) {
    const x = -1.7 + hash(i, 21) * 3.4;
    const size = 0.75 + hash(i, 24) * 0.25;
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.025, 2.47 + (hash(i, 22) - 0.5) * 0.36);
    pivot.scale.setScalar(size);
    pivot.rotation.y = (hash(i, 23) - 0.5) * 0.55;
    cyl(0.022, 0.026, 1.54, stemMat, 0, 0.77, 0, pivot, 6);
    const head = new THREE.InstancedMesh(kernel, headMat, 10);
    const matrix = new THREE.Matrix4();
    for (let j = 0; j < head.count; j++) {
      matrix.makeScale(0.72, 1.44, 0.78);
      matrix.setPosition((j % 2 ? -1 : 1) * (0.042 - j * 0.002), 1.44 + j * 0.024, 0);
      head.setMatrixAt(j, matrix);
    }
    head.castShadow = head.receiveShadow = true;
    pivot.add(head);
    g.add(pivot);
    stalks.push({ pivot, x });
  }

  return {
    group: g,
    pose(local, fixture) {
      const st = machineAt(local, fixture);
      teeth.position.x = st.toothOffset;
      reel.rotation.x = st.reelAngle;
      for (const s of stalks) s.pivot.rotation.x = -stalkFallAt(s.x, local, fixture, s.x).angle;
    },
  };
}

function buildDrum(theme) {
  const g = new THREE.Group();
  ground(g);
  const slate = mat(theme.slate);
  const navy = mat(theme.navy);
  const rose = mat(theme.rose);
  const cream = mat(theme.cream);

  // Frame legs and floor plate.
  for (const sx of [-1.85, 1.85]) for (const sz of [-0.85, 0.85]) box(0.22, 1.1, 0.22, slate, sx, 0.55, sz, g);
  box(4.0, 0.18, 2.0, slate, 0, 0.35, 0, g);

  // Open housing shell over the drum.
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(1.42, 1.42, 3.9, 28, 1, true, 0.87, 4.54),
    mat(theme.navy, { side: THREE.DoubleSide, tooth: 0.03 }),
  );
  shell.rotation.z = Math.PI / 2;
  shell.position.y = 2.05;
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);
  for (const x of [-1.73, 0, 1.73]) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.44, 0.068, 40, 1, true, 0.87, 4.54), rose);
    rib.rotation.z = Math.PI / 2;
    rib.position.set(x, 2.05, 0);
    rib.castShadow = rib.receiveShadow = true;
    g.add(rib);
  }

  // Drum with spikes and a bullseye end disc.
  const drum = new THREE.Group();
  drum.position.y = 2.05;
  cylX(0.95, 3.2, rose, 0, 0, 0, drum, 48);
  for (const x of [-0.89, 0.89]) cylX(0.975, 0.087, navy, x, 0, 0, drum, 48);
  const spikeMat = mat(THEME.darkSlate);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + (i % 2) * 0.2;
    const x = -1.4 + (i % 10) * 0.31;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), spikeMat);
    spike.position.set(x, Math.cos(a) * 1.0, Math.sin(a) * 1.0);
    spike.rotation.x = -a + Math.PI / 2;
    spike.castShadow = true;
    drum.add(spike);
  }
  flange(drum, -1.68, 0, 0, 1.03, navy, cream);
  flange(drum, 1.65, 0, 0, 0.95, slate, cream);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.09, 10, 36), rose);
  ring.rotation.y = Math.PI / 2;
  ring.position.x = -1.76;
  drum.add(ring);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), cream);
  boss.position.x = -1.78;
  drum.add(boss);
  g.add(drum);

  // Curved sieve under the drum with dark holes.
  const sieve = new THREE.Mesh(
    new THREE.CylinderGeometry(1.28, 1.28, 3.1, 24, 1, true, 4.01, 1.57),
    mat(theme.slate, { side: THREE.DoubleSide }),
  );
  sieve.rotation.z = Math.PI / 2;
  sieve.position.y = 1.95;
  sieve.castShadow = true;
  sieve.receiveShadow = true;
  g.add(sieve);

  const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 8), mat(theme.navy), 72);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 72; i++) {
    const a = 4.1 + hash(i, 31) * 1.4;
    const x = -1.4 + hash(i, 32) * 2.8;
    e.set(0, 0, a + Math.PI / 2);
    q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, 1.95 + Math.sin(a) * 1.28, Math.cos(a) * 1.28), q, one);
    holes.setMatrixAt(i, m4);
  }
  g.add(holes);

  // Sloped bottom chute.
  const chute = box(3.4, 0.12, 0.9, slate, 0.4, 0.5, 0.55, g);
  chute.rotation.z = -0.07;

  // Grain particles on deterministic paths.
  const grainMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), mat(THEME.grain, { tooth: 0.02 }), 90);
  grainMesh.castShadow = true;
  g.add(grainMesh);
  const pm = new THREE.Matrix4();
  const pv = new THREE.Vector3();
  const pq = new THREE.Quaternion();

  return {
    group: g,
    pose(local, fixture) {
      const st = machineAt(local, fixture);
      drum.rotation.x = st.drumAngle;
      for (let i = 0; i < 90; i++) {
        const p = drumParticleAt(i, local);
        pv.set(p.position[0], p.position[1], p.position[2]);
        pm.compose(pv, pq, new THREE.Vector3(p.scale, p.scale, p.scale));
        grainMesh.setMatrixAt(i, pm);
      }
      grainMesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildScrew(theme) {
  const g = new THREE.Group();
  ground(g);
  const slate = mat(theme.slate);
  const navy = mat(theme.navy);
  const cream = mat(theme.cream);

  // Supports and open half-pipe housing.
  for (const sx of [-1.9, 1.9]) box(0.24, 1.5, 0.9, slate, sx, 0.75, 0, g);
  box(4.6, 0.16, 1.1, slate, 0, 0.35, 0, g);
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.52, 4.5, 24, 1, true, 1.92, 4.36),
    mat(theme.slate, { side: THREE.DoubleSide }),
  );
  housing.rotation.z = Math.PI / 2;
  housing.position.y = 1.55;
  housing.castShadow = true;
  housing.receiveShadow = true;
  g.add(housing);
  for (const x of [-2.22, 2.22]) {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.545, 0.545, 0.12, 32, 1, true, 1.92, 4.36),
      mat(theme.rose, { side: THREE.DoubleSide }));
    collar.position.set(x, 1.55, 0);
    collar.rotation.z = Math.PI / 2;
    collar.castShadow = collar.receiveShadow = true;
    g.add(collar);
  }

  // The helical flight runs all the way from the shaft to the housing.
  const screw = new THREE.Group();
  screw.position.y = 1.55;
  cylX(0.13, 4.5, navy, 0, 0, 0, screw);
  const flight = new THREE.BufferGeometry();
  const flightPositions = [];
  const flightUvs = [];
  const flightIndices = [];
  const steps = 224;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = t * 7 * Math.PI * 2;
    for (const radius of [0.121, 0.421]) {
      flightPositions.push(-2.1 + t * 4.2, Math.cos(a) * radius, Math.sin(a) * radius);
      flightUvs.push(t * 7, (radius - 0.121) / 0.3);
    }
    if (i < steps) {
      const offset = i * 2;
      flightIndices.push(offset, offset + 1, offset + 2, offset + 1, offset + 3, offset + 2);
    }
  }
  flight.setAttribute("position", new THREE.Float32BufferAttribute(flightPositions, 3));
  flight.setAttribute("uv", new THREE.Float32BufferAttribute(flightUvs, 2));
  flight.setIndex(flightIndices);
  flight.computeVertexNormals();
  const helix = new THREE.Mesh(flight, mat(THEME.paper,
    { side: THREE.DoubleSide, tooth: 0.075, roughness: 0.48 }));
  helix.castShadow = helix.receiveShadow = true;
  screw.add(helix);
  g.add(screw);

  // Inlet hopper and outlet drop pipe.
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.24, 0.7, 4), slate);
  hopper.rotation.y = Math.PI / 4;
  hopper.position.set(-2.1, 2.35, 0);
  hopper.castShadow = true;
  g.add(hopper);
  const outlet = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.47, 24, 1, true),
    mat(theme.rose, { side: THREE.DoubleSide }));
  outlet.position.set(2.43, 1.47, 0.03);
  outlet.rotation.z = 0.9;
  outlet.castShadow = outlet.receiveShadow = true;
  g.add(outlet);

  // Bin with a growing grain cone.
  const bin = new THREE.Group();
  bin.position.set(3.05, 0, 0.25);
  box(1.5, 0.12, 1.5, slate, 0, 0.06, 0, bin);
  // Lower front wall exposes the pile growing inside the bin.
  box(1.5, 0.62, 0.10, slate, 0, 0.35, 0.72, bin);
  box(1.5, 1.1, 0.1, slate, 0, 0.6, -0.72, bin);
  box(0.1, 1.1, 1.5, navy, -0.72, 0.6, 0, bin);
  box(0.1, 1.1, 1.5, navy, 0.72, 0.6, 0, bin);
  for (const x of [-0.53, 0.53]) {
    box(0.06, 0.58, 0.065, cream, x, 0.38, 0.795, bin);
  }
  box(1.54, 0.055, 0.16, mat(theme.rose), 0, 0.668, 0.72, bin);
  const fill = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.75, 24),
    mat(THEME.grain, { surface: "soil", tooth: 0.12, repeat: 4 }));
  fill.position.y = 0.42;
  fill.castShadow = true;
  bin.add(fill);
  g.add(bin);

  // Grain particles along the screw and through the pour arc.
  const grainMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), mat(THEME.grain, { tooth: 0.02 }), 70);
  grainMesh.castShadow = true;
  g.add(grainMesh);
  const pm = new THREE.Matrix4();
  const pv = new THREE.Vector3();
  const pq = new THREE.Quaternion();

  return {
    group: g,
    pose(local, fixture) {
      const st = machineAt(local, fixture);
      screw.rotation.x = st.screwAngle;
      const height = Math.max(0.06, st.binFill);
      fill.scale.set(0.65 + height * 0.32, height, 0.65 + height * 0.32);
      fill.position.y = 0.12 + 0.375 * height;
      for (let i = 0; i < 70; i++) {
        const p = screwParticleAt(i, local);
        pv.set(p.position[0], p.position[1], p.position[2]);
        pm.compose(pv, pq, new THREE.Vector3(p.scale, p.scale, p.scale));
        grainMesh.setMatrixAt(i, pm);
      }
      grainMesh.instanceMatrix.needsUpdate = true;
    },
  };
}

const BUILDERS = {
  wall: buildTerrain,
  pressure: buildTerrain,
  night: buildTerrain,
  cutter: buildCutter,
  drum: buildDrum,
  screw: buildScrew,
};

/* ------------------------------- stage ------------------------------- */

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(1080, 1920, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(THEME.cream, 14, 42);
  const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 140);

  const hemi = new THREE.HemisphereLight(THEME.cream, THEME.roseTint, LIGHT.fill);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(THEME.paper, LIGHT.key);
  sun.position.set(-7.5, 8.3, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 0.5, far: 28 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 2.25;
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00022;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(THEME.roseTint, LIGHT.rim);
  rim.position.set(5, 4, -5);
  scene.add(rim);

  return {
    scene,
    camera,
    gpu: true,
    draw(background, nightMix) {
      canvas.parentElement.style.setProperty("--sky", background);
      canvas.parentElement.style.setProperty("--night", String(nightMix));
      scene.fog.color.set(background);
      sun.intensity = lerp(LIGHT.key, 0.92, nightMix);
      hemi.intensity = lerp(LIGHT.fill, 0.34, nightMix);
      rim.intensity = lerp(LIGHT.rim, 1.0, nightMix);
      renderer.render(scene, camera);
      return 0;
    },
    memory() {
      return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    },
  };
}

export function createPicture(fixture, theme) {
  const built = BUILDERS[fixture.kind](theme);
  return {
    picture: built.group,
    pose(local) {
      built.pose(local, fixture);
    },
  };
}
