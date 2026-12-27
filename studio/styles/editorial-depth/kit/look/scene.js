import * as THREE from "../vendor/build/three.module.js";
import { HEIGHT, WIDTH } from "./layout.js";

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, WIDTH, HEIGHT, 0, 1, 4000);
  camera.position.z = 1800;
  const gl = renderer.getContext();
  const extension = gl.getExtension("WEBGL_debug_renderer_info");

  return {
    scene,
    gpu: extension ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL) : "WebGL",
    draw(theme) {
      renderer.setClearColor(theme.background);
      renderer.render(scene, camera);
      return gl.getError();
    },
    memory: () => ({ ...renderer.info.memory, calls: renderer.info.render.calls }),
  };
}

function box(parent, dimensions, position, colors) {
  const geometry = new THREE.BoxGeometry(...dimensions);
  const mesh = new THREE.Mesh(geometry, colors.map((color) => new THREE.MeshBasicMaterial({ color })));
  mesh.position.set(...position);
  parent.add(mesh);
  return mesh;
}

export function createPicture(fixture, layout, theme) {
  const picture = new THREE.Group();
  let detail;
  const visual = layout.blocks.find(({ id }) => id === "image" || id === "code" || id === "mechanism");
  if (visual) {
    const { id, x, y, width, height } = visual;
    const center = x + width / 2;
    if (id === "mechanism") {
      const stack = new THREE.Group();
      stack.position.set(center, HEIGHT - y - height / 2 - 28, 0);
      stack.rotation.set(.40, -.43, .04);
      picture.add(stack);

      const { layers, channels = [], plants = [], drops = [] } = fixture.mechanism;
      let top = layers.reduce((sum, layer) => sum + layer.height, 0) / 2;
      for (const layer of layers) {
        const { height: depth, face, edge, surface } = layer;
        box(stack, [536, depth, 260], [0, top - depth / 2, 0], [
          theme[edge], theme[edge], theme[surface], theme[edge], theme[face], theme[face],
        ]);
        top -= depth + 4;
      }
      const topEdge = layers.reduce((sum, layer) => sum + layer.height, 0) / 2;
      box(stack, [315, 11, 136], [0, topEdge + 3, 9], Array(6).fill(theme.accent));
      for (const plant of plants) {
        const colors = Array(6).fill(theme.side);
        box(stack, [7, plant.height, 7], [plant.x, topEdge + plant.height / 2, plant.z], colors);
        const left = box(stack, [12, 41, 12], [plant.x - 15, topEdge + plant.height * .66, plant.z], colors);
        const right = box(stack, [12, 41, 12], [plant.x + 15, topEdge + plant.height * .77, plant.z], colors);
        left.rotation.z = .91;
        right.rotation.z = -.91;
      }
      for (const { x, y } of drops) {
        const drop = box(stack, [12, 25, 10], [x, y, 28], Array(6).fill(theme.ink));
        drop.rotation.z = -.34;
      }
      detail = new THREE.Group();
      stack.add(detail);
      for (const channel of channels) {
        box(detail, [16, channel.depth, 12], [channel.x, channel.y, 140], Array(6).fill(theme.accent));
        const point = box(detail, [22, 22, 14], [channel.x, channel.y - channel.depth / 2, 141], Array(6).fill(theme.accent));
        point.rotation.z = Math.PI / 4;
      }
    } else {
      const code = id === "code";
      const panelY = code ? 540 : y;
      const panelHeight = code ? 460 : height;
      const block = box(
        picture, [width - 3, panelHeight - 3, 60], [center + 14, HEIGHT - panelY - panelHeight / 2 - 14, 0],
        [theme.side, theme.ink, theme.secondary, theme.ink, theme.side, theme.ink],
      );
      block.rotation.set(.07, -.13, 0);
    }
  }
  return {
    picture,
    pose(state) {
      if (detail) {
        detail.visible = state.travel > 0;
        detail.scale.y = .35 + .65 * state.travel;
      }
    },
  };
}
