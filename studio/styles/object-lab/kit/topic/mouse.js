import * as THREE from "../vendor/build/three.module.js";
import { palette } from "../look/palette.js";

export const subject = {
  title: "Inside a mouse",
  kicker: "OBJECT LAB / 001",
  subtitle: "A wireless mouse in four parts",
  timing: { open: 30, duration: 48, labels: 103, focus: 155, close: 344, frames: 450 },
  focus: [{ frame: 155, id: "wheel" }, { frame: 251, id: "board" }],
};

function matte(color) {
  return new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0 });
}

function mesh(group, geometry, material, x = 0, y = 0, z = 0) {
  const shape = new THREE.Mesh(geometry, material);
  shape.position.set(x, y, z);
  group.add(shape);
  return shape;
}

function slab(width, length, thickness, inner = false) {
  const ellipse = new THREE.Shape();
  ellipse.absellipse(0, 0, width, length, 0, Math.PI * 2);
  if (inner) {
    const inset = new THREE.Path();
    inset.absellipse(0, 0, width - .14, length - .16, 0, Math.PI * 2, true);
    ellipse.holes.push(inset);
  }
  return new THREE.ExtrudeGeometry(ellipse, {
    depth: thickness, curveSegments: 48, bevelEnabled: true,
    bevelThickness: .04, bevelSize: .04, bevelSegments: 3,
  }).rotateX(-Math.PI / 2);
}

function pointPath(parent, points, radius, material) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  mesh(parent, new THREE.TubeGeometry(curve, 24, radius, 6, false), material);
}

export function createParts() {
  const paper = matte(palette.paper);
  const slate = matte(palette.slate);
  const navy = matte(palette.navy);
  const metal = matte(palette.metal);
  const wheelMaterial = matte(palette.slate);
  const chipMaterial = matte(palette.navy);

  const shell = new THREE.Group();
  const cap = new THREE.SphereGeometry(1, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.scale(1.52, .91, 2.32);
  mesh(shell, cap, paper);
  mesh(shell, slab(1.51, 2.32, .095), paper, 0, -.10, 0);
  const seam = Array.from({ length: 17 }, (_, i) => {
    const z = .52 + 1.8 * Math.sin(i / 16 * Math.PI / 2);
    return [0, .91 * Math.sqrt(Math.max(0, 1 - (z / 2.32) ** 2)) + .009, z];
  });
  pointPath(shell, seam, .022, navy);

  const wheel = new THREE.Group();
  const tire = new THREE.CylinderGeometry(.29, .29, .37, 48).rotateZ(Math.PI / 2);
  mesh(wheel, tire, wheelMaterial);
  const axle = new THREE.CylinderGeometry(.108, .108, .54, 32).rotateZ(Math.PI / 2);
  mesh(wheel, axle, metal);
  const treadBlock = new THREE.BoxGeometry(.29, .021, .035);
  for (let i = 0; i < 30; i++) {
    const angle = i * Math.PI * 2 / 30;
    const tread = mesh(wheel, treadBlock, navy, 0, Math.cos(angle) * .29, Math.sin(angle) * .29);
    tread.rotation.x = angle;
  }

  const board = new THREE.Group();
  mesh(board, slab(1.20, 1.75, .10), slate);
  mesh(board, new THREE.BoxGeometry(.89, .17, .84), chipMaterial, -.26, .20, .06);
  mesh(board, new THREE.BoxGeometry(.43, .08, .39), metal, -.26, .31, .06);
  mesh(board, new THREE.BoxGeometry(.43, .15, .57), navy, .62, .20, -.91);
  for (const x of [-.68, .68]) {
    mesh(board, new THREE.BoxGeometry(.45, .17, .47), metal, x, .18, 1.00);
    mesh(board, new THREE.BoxGeometry(.22, .11, .27), navy, x, .31, 1.00);
  }
  const contact = new THREE.BoxGeometry(.14, .022, .09);
  for (let i = 0; i < 5; i++) {
    mesh(board, contact, metal, -.78 + i * .19, .125, -.54);
    pointPath(board, [
      [-.78 + i * .19, .119, -.58],
      [-.78 + i * .19, .119, -.90 - i * .055],
      [-.18 + i * .10, .119, -1.18 - i * .055],
    ], .011, metal);
  }

  const base = new THREE.Group();
  mesh(base, slab(1.52, 2.32, .23), navy);
  mesh(base, slab(1.49, 2.29, .16, true), slate, 0, .24, 0);
  mesh(base, slab(.79, 1.53, .08), slate, 0, .245, -.12);
  const screw = new THREE.CylinderGeometry(.056, .056, .08, 16);
  for (const z of [-1.48, 1.48]) {
    for (const x of [-.78, .78]) mesh(base, screw, metal, x, .31, z);
  }

  return [
    { id: "shell", label: "Top shell", note: "Buttons + cover", group: shell, anchor: [1.17, .32, .34],
      assembled: [0, .42, 0], exploded: [0, 4.25, 0], delay: 0 },
    { id: "wheel", label: "Scroll wheel", note: "Roll to scroll", group: wheel, anchor: [.25, .07, 0],
      assembled: [0, 1.27, .91], exploded: [0, 2.98, .65], delay: 9,
      highlight: (active) => wheelMaterial.color.set(active ? palette.rose : palette.slate) },
    { id: "board", label: "Circuit board", note: "Reads the inputs", group: board, anchor: [.99, .13, .55],
      assembled: [0, .22, 0], exploded: [0, 1.17, .04], delay: 17,
      highlight: (active) => chipMaterial.color.set(active ? palette.rose : palette.navy) },
    { id: "base", label: "Base", note: "Holds the parts", group: base, anchor: [1.22, .19, .50],
      assembled: [0, 0, 0], exploded: [0, -.52, 0], delay: 20 },
  ];
}
