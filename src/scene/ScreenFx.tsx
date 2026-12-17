import { useFrame } from '@react-three/fiber';
import { useEffect } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  FramebufferTexture,
  LinearFilter,
  Mesh,
  NoBlending,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { afar } from '../core/layout.ts';
import { GOLDEN, SUN, sunDirection } from '../core/sky.ts';

/**
 * The screen passes, `?fx`: rays from the sun and a soft bloom, for a camera out on the rim.
 * Written here, with no library (ADR 2). The scene is drawn to the screen as always; the
 * finished frame is then copied, its bright parts are kept at half resolution, smeared toward
 * the sun (the rays) and blurred at quarter resolution (the bloom), and both are added back
 * over the frame. So the picture underneath is the one the scene draws without them, and
 * anything dark between the camera and the sun, the letters of the name above all, cuts the
 * rays.
 */
const FX = {
  /** A pixel is kept from this brightness (0 to 1), and wholly from the second. */
  knee: [0.8, 1],
  /** How far toward the sun a ray is gathered, as a share of the way there, and how strong. */
  reach: 0.62,
  rays: 0.85,
  bloom: 0.4,
  /** Samples along a ray in each of the two smears, and what each further one counts for. */
  samples: 14,
  falloff: 0.92,
} as const;

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const KEEP_BRIGHT = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uKnee;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uMap, vUv).rgb;
  float light = dot(c, vec3(0.2126, 0.7152, 0.0722));
  gl_FragColor = vec4(c * smoothstep(uKnee.x, uKnee.y, light), 1.0);
}
`;

const SMEAR = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uSun;
uniform float uReach;
varying vec2 vUv;
void main() {
  vec2 stride = (uSun - vUv) * uReach / float(SAMPLES);
  vec2 uv = vUv;
  vec3 sum = vec3(0.0);
  float weight = 1.0;
  float total = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    sum += texture2D(uMap, uv).rgb * weight;
    total += weight;
    weight *= FALLOFF;
    uv += stride;
  }
  gl_FragColor = vec4(sum / total, 1.0);
}
`;

const BLUR = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uStep;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(uMap, vUv).rgb * 0.227;
  sum += (texture2D(uMap, vUv + uStep * 1.385).rgb + texture2D(uMap, vUv - uStep * 1.385).rgb) * 0.316;
  sum += (texture2D(uMap, vUv + uStep * 3.231).rgb + texture2D(uMap, vUv - uStep * 3.231).rgb) * 0.070;
  gl_FragColor = vec4(sum, 1.0);
}
`;

const ADD = /* glsl */ `
uniform sampler2D uRays;
uniform sampler2D uBloom;
uniform vec2 uAmount;
varying vec2 vUv;
void main() {
  vec3 light = texture2D(uRays, vUv).rgb * uAmount.x + texture2D(uBloom, vUv).rgb * uAmount.y;
  gl_FragColor = vec4(light, 1.0);
}
`;

function pass(fragmentShader: string, uniforms: ShaderMaterial['uniforms'], add = false) {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms,
    defines: { SAMPLES: FX.samples, FALLOFF: FX.falloff },
    blending: add ? AdditiveBlending : NoBlending,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

function target() {
  const t = new WebGLRenderTarget(1, 1, { depthBuffer: false });
  t.texture.minFilter = t.texture.magFilter = LinearFilter;
  return t;
}

/** Everything the passes hold on the GPU, made when first needed and sized to the canvas. */
function createFx() {
  const triangle = new BufferGeometry();
  triangle.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
  );
  const keep = pass(KEEP_BRIGHT, {
    uMap: { value: null },
    uKnee: { value: new Vector2(...FX.knee) },
  });
  const smear = pass(SMEAR, {
    uMap: { value: null },
    uSun: { value: new Vector2(0.5, 0.5) },
    uReach: { value: FX.reach },
  });
  const blur = pass(BLUR, { uMap: { value: null }, uStep: { value: new Vector2() } });
  const add = pass(
    ADD,
    { uRays: { value: null }, uBloom: { value: null }, uAmount: { value: new Vector2() } },
    true,
  );
  return {
    quad: new Mesh(triangle, keep),
    camera: new Camera(),
    frame: null as FramebufferTexture | null,
    half: [target(), target(), target()] as const,
    quarter: [target(), target()] as const,
    keep,
    smear,
    blur,
    add,
    size: new Vector2(),
    sun: new Vector3(),
    ahead: new Vector3(),
  };
}

type Fx = ReturnType<typeof createFx>;
let fx: Fx | null = null;

function disposeFx(): void {
  if (!fx) return;
  fx.frame?.dispose();
  for (const t of [...fx.half, ...fx.quarter]) t.dispose();
  for (const m of [fx.keep, fx.smear, fx.blur, fx.add]) m.dispose();
  fx.quad.geometry.dispose();
  fx = null;
}

/** The renderer whose draw calls this component counts by the frame. */
let counted: WebGLRenderer | null = null;

/** Hands drawing back as it was, and frees what the passes held. */
function release(): void {
  if (counted) counted.info.autoReset = true;
  counted = null;
  disposeFx();
}

/** Keeps the copy of the frame and the small targets at the canvas's size in pixels. */
function fit(f: Fx, gl: WebGLRenderer): void {
  const { width, height } = gl.getDrawingBufferSize(f.size);
  if (f.frame?.image.width === width && f.frame.image.height === height) return;
  f.frame?.dispose();
  f.frame = new FramebufferTexture(width, height);
  f.frame.minFilter = f.frame.magFilter = LinearFilter;
  for (const t of f.half) t.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
  for (const t of f.quarter) t.setSize(Math.ceil(width / 4), Math.ceil(height / 4));
}

/** Draws one pass over the whole of `into` (the screen when null). */
function draw(f: Fx, gl: WebGLRenderer, material: ShaderMaterial, into: WebGLRenderTarget | null) {
  f.quad.material = material;
  gl.setRenderTarget(into);
  gl.render(f.quad, f.camera);
}

const from = (material: ShaderMaterial, map: Texture) => {
  material.uniforms.uMap!.value = map;
  return material;
};

/**
 * Draws the scene, then the passes over it. It takes over drawing from React Three Fiber (a
 * frame callback with a positive priority), and draws the scene exactly as that would. The
 * passes run only while the camera is outside the camp (`afar`): in every section the frame
 * is the scene's own and costs nothing more.
 */
export function ScreenFx() {
  useEffect(() => release, []);

  useFrame(({ gl, scene, camera }) => {
    // Draw calls are counted over the whole frame, not over its last pass.
    gl.info.autoReset = false;
    counted = gl;
    gl.info.reset();
    gl.setRenderTarget(null);
    gl.render(scene, camera);
    const amount = afar(Math.hypot(camera.position.x, camera.position.z));
    if (amount < 0.003) return;
    const f = (fx ??= createFx());
    fit(f, gl);
    if (!f.frame) return;

    // Where the sun stands on the screen; no rays once it is behind the camera.
    const elevation = SUN.elevationDeg + (GOLDEN.elevationDeg - SUN.elevationDeg) * amount;
    const [sx, sy, sz] = sunDirection(elevation);
    camera.getWorldDirection(f.ahead);
    const facing = f.ahead.x * sx + f.ahead.y * sy + f.ahead.z * sz;
    f.sun.set(sx, sy, sz).multiplyScalar(500).add(camera.position).project(camera);
    f.smear.uniforms.uSun!.value.set(f.sun.x * 0.5 + 0.5, f.sun.y * 0.5 + 0.5);

    gl.copyFramebufferToTexture(f.frame);
    draw(f, gl, from(f.keep, f.frame), f.half[0]);
    // Two smears, the second a sample's width long, fill the gaps between the first one's samples.
    f.smear.uniforms.uReach!.value = FX.reach;
    draw(f, gl, from(f.smear, f.half[0].texture), f.half[1]);
    f.smear.uniforms.uReach!.value = FX.reach / FX.samples;
    draw(f, gl, from(f.smear, f.half[1].texture), f.half[2]);
    f.blur.uniforms.uStep!.value.set(1 / f.half[0].width, 0);
    draw(f, gl, from(f.blur, f.half[0].texture), f.quarter[0]);
    f.blur.uniforms.uStep!.value.set(0, 1 / f.quarter[0].height);
    draw(f, gl, from(f.blur, f.quarter[0].texture), f.quarter[1]);

    f.add.uniforms.uRays!.value = f.half[2].texture;
    f.add.uniforms.uBloom!.value = f.quarter[1].texture;
    f.add.uniforms.uAmount!.value.set(facing > 0.2 ? FX.rays * amount : 0, FX.bloom * amount);
    const clear = gl.autoClear;
    gl.autoClear = false;
    draw(f, gl, f.add, null);
    gl.autoClear = clear;
  }, 1);
  return null;
}
