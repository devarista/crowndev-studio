// Grayscale wear masks change value, roughness and relief over the palette.
import * as THREE from "../vendor/build/three.module.js";
import { THEME, hash } from "./state.js";

function noise(x, y, width, height, seed) {
  const column = Math.floor(x);
  const row = Math.floor(y);
  const at = (dx, dy) => hash((column + dx) % width + ((row + dy) % height) * width, seed);
  const fade = (t) => t * t * (3 - 2 * t);
  const u = fade(x - column);
  const v = fade(y - row);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(at(0, 0), at(1, 0), u),
    THREE.MathUtils.lerp(at(0, 1), at(1, 1), u),
    v,
  );
}

const SURFACES = {
  concrete: { seed: 11, ribs: 5, grain: 0.23, contrast: 0.72 },
  soil: { seed: 32, ribs: 27, grain: 0.37, contrast: 1.04 },
  steel: { seed: 59, ribs: 79, grain: 0.16, contrast: 0.73 },
};

function wearTexture(surface, repeat) {
  const size = 256;
  const pixels = new Uint8Array(size * size * 4);
  const { seed, ribs, grain } = SURFACES[surface];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      const patches = noise(u * 7, v * 7, 7, 7, seed) - 0.5;
      const grooves = noise(u * 9, v * ribs, 9, ribs, seed + 1) - 0.5;
      const pores = noise(u * 48, v * 48, 48, 48, seed + 2) - 0.5;
      const flecks = hash(x + y * size, seed + 3) - 0.5;
      const wear = 0.5 + patches * 0.55 + grooves * 0.38 + pores * 0.38 + flecks * grain;
      pixels[i] = pixels[i + 1] = pixels[i + 2] = Math.round(255 * THREE.MathUtils.clamp(wear, 0, 1));
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.repeat.set(...(Array.isArray(repeat) ? repeat : [repeat, repeat]));
  texture.needsUpdate = true;
  return texture;
}

const bumpByRepeat = new Map();
const cache = new Map();

function bumpFor(surface, repeat) {
  const key = `${surface}:${repeat}`;
  if (!bumpByRepeat.has(key)) {
    bumpByRepeat.set(key, wearTexture(surface, repeat));
  }
  return bumpByRepeat.get(key);
}

export function matte(color, opts = {}) {
  const { tooth = 0.12, repeat = 2, surface = "steel", ...rest } = opts;
  const key = `${color}|${surface}|${tooth}|${repeat}|${JSON.stringify(rest)}`;
  if (cache.has(key)) return cache.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: surface === "steel" ? 0.57 : 0.91,
    metalness: surface === "steel" ? 0.22 : 0,
    bumpMap: tooth > 0 ? bumpFor(surface, repeat) : null,
    bumpScale: tooth,
    ...rest,
  });
  if (m.bumpMap) {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.wearContrast = { value: SURFACES[surface].contrast };
      shader.fragmentShader = `uniform float wearContrast;\n${shader.fragmentShader}`
        .replace("#include <color_fragment>", `
          #include <color_fragment>
          float wear = texture2D(bumpMap, vBumpMapUv).r - 0.5;
          diffuseColor.rgb *= 1.0 + wear * wearContrast;
        `)
        .replace("#include <roughnessmap_fragment>", `
          #include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor - wear * 0.46, 0.15, 1.0);
        `);
    };
  }
  cache.set(key, m);
  return m;
}

/** Frame-driven ripples on a fixed plane; retains the standard shadow receiver. */
export function waterSurface(flow = false) {
  const material = new THREE.MeshStandardMaterial({ color: THEME.water, roughness: 0.24, metalness: 0.08 });
  const clock = { value: 0 };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      waterTime: clock,
      waterFlow: { value: Number(flow) },
      waterHighlight: { value: new THREE.Color(THEME.paper) },
      waterDepth: { value: new THREE.Color(THEME.navy) },
    });
    shader.vertexShader = `varying vec2 waterUv;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nwaterUv = uv;",
    );
    shader.fragmentShader = `
      varying vec2 waterUv;
      uniform float waterTime;
      uniform float waterFlow;
      uniform vec3 waterHighlight;
      uniform vec3 waterDepth;
      ${shader.fragmentShader}
    `.replace("#include <normal_fragment_maps>", `
      #include <normal_fragment_maps>
      vec2 p = waterUv;
      float down = 1.0 - p.y;
      float swept = mix(p.x * 19.0 + p.y * 54.0,
                        sqrt(down + 0.12) * 61.0, waterFlow);
      float chop = sin(p.x * 33.0 + p.y * 19.0 + waterTime * 2.2);
      float wave = sin(swept - waterTime * mix(3.4, 25.0, waterFlow) + chop * 1.65);
      float interference = sin(p.x * 91.0 - p.y * 30.0 + waterTime * 3.1);
      float ridge = smoothstep(0.60, 0.99, wave * 0.78 + interference * 0.22);
      float wake = smoothstep(0.50, 0.92, chop * 0.5 + 0.5);
      float shore = (1.0 - smoothstep(0.008, 0.052, min(p.x, 1.0 - p.x))) * wake;
      float foam = max(ridge * mix(0.64, 0.88, waterFlow), shore * 0.55);
      float viewEdge = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
      normal = normalize(normal + vec3(0.085 * chop, 0.095 * wave, 0.0));
      diffuseColor.rgb = mix(waterDepth, diffuseColor.rgb, 0.57 + wave * 0.19);
      diffuseColor.rgb = mix(diffuseColor.rgb, waterHighlight, foam * 0.66 + viewEdge * 0.18);
    `).replace("#include <emissivemap_fragment>", `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += waterHighlight * foam * mix(0.025, 0.13, waterFlow);
    `);
  };
  return { material, clock };
}

/** Soft navy contact-shadow decal laid flat on the ground under an object. */
export function contactShadow(radius = 1, opacity = 0.22) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, `rgba(26,29,70,${opacity})`);
  g.addColorStop(0.55, `rgba(26,29,70,${opacity * 0.45})`);
  g.addColorStop(1, "rgba(26,29,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.renderOrder = 1;
  return plane;
}
