import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  ShaderMaterial,
} from 'three';
import { PROFILE } from '../content/resume.ts';
import { grow } from '../core/glyphs.ts';
import { NAME, afar, nameFit, nameLetters, type NameFit, type NameLetter } from '../core/layout.ts';
import { PALETTE, type PaletteKey } from '../core/palette.ts';
import { REVEAL, lettersClock, shaftLight } from '../core/reveal.ts';
import { GOLDEN, sunDirection } from '../core/sky.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { revealSeconds } from '../state/reveal.ts';

const WORDS = PROFILE.name.toUpperCase().split(/\s+/);

/** The letters' own measures, for each metre of their height unless a line says metres. */
const LETTER = {
  /** How thick a letter is, front to back. */
  depth: 0.2,
  /** How far the light spills round a letter's edge. */
  rim: 0.085,
  /** The lit edge: a bright line this wide round the face, set this far behind it. */
  edge: 0.028,
  edgeInset: 0.012,
  /** Where up the face the gold has turned to rose. */
  rose: 0.42,
  /**
   * The share of the land's haze the letters take: less from the rim, so their colour carries
   * that far, and nearly all of it from the camp, where they are a landmark in the distance.
   */
  haze: 0.34,
  hazeNear: 0.85,
} as const;

/** The shafts of light through the gaps between the letters. */
const SHAFTS = {
  /** How far a shaft reaches toward the rim, metres. */
  length: 200,
  /** A gap wider than this share of the letter height gets a shaft at each side of it. */
  wide: 0.3,
  strength: 0.5,
} as const;

const linear = (key: PaletteKey) => new Color(PALETTE[key]);

interface Paint {
  /** The face toward the camp: at a letter's foot, part-way up (`LETTER.rose`), at its head. */
  low: Color;
  mid: Color;
  high: Color;
  /** The lit edge round the face. */
  edge: Color;
  /** The walls: those that face up, those that face down and the rest. */
  up: Color;
  down: Color;
  side: Color;
}

const MONUMENT: Paint = {
  low: linear('nameFoot'),
  mid: linear('nameSide'),
  high: linear('nameHead'),
  edge: linear('nameRim'),
  up: linear('nameHead'),
  down: linear('nameRim'),
  side: linear('nameSide'),
};

/** Collects triangles with a colour at each corner. */
class Soup {
  readonly xyz: number[] = [];
  readonly rgb: number[] = [];
  readonly order: number[] = [];
  /** Which letter the corners that follow belong to, counted in reading order. */
  letter = 0;
  corner(x: number, y: number, z: number, c: Color, gain = 1): void {
    this.xyz.push(x, y, z);
    this.rgb.push(c.r * gain, c.g * gain, c.b * gain);
    this.order.push(this.letter);
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.xyz), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.rgb), 3));
    g.setAttribute('aOrder', new BufferAttribute(new Float32Array(this.order), 1));
    return g;
  }
}

/** Every piece of every letter, in metres from the middle of the last line's foot. */
function pieces(letters: readonly NameLetter[], h: number) {
  return letters.flatMap((l, order) =>
    l.glyph.polygons.map((polygon) => ({
      letter: l,
      order,
      polygon,
      at: (p: readonly [number, number]) => [l.x + p[0] * h, l.y + p[1] * h] as const,
    })),
  );
}

/** The letters as solid slabs `depth` thick: one geometry for the whole name. */
function solidLetters(fit: NameFit, depth: number, paint: Paint): BufferGeometry {
  const h = fit.height;
  const soup = new Soup();
  const z = (depth * h) / 2;
  const shade = new Color();
  for (const { letter, order, polygon, at } of pieces(nameLetters(fit), h)) {
    soup.letter = order;
    const points = polygon.map(at);
    const tint = (y: number) => {
      const t = (y - letter.y) / h;
      return t < LETTER.rose
        ? shade.lerpColors(paint.low, paint.mid, t / LETTER.rose)
        : shade.lerpColors(paint.mid, paint.high, (t - LETTER.rose) / (1 - LETTER.rose));
    };
    // The lit edge: the piece grown a little, just behind the face, so only its border shows.
    const border = grow(polygon, LETTER.edge).map(at);
    const zEdge = z - LETTER.edgeInset * h;
    for (let i = 1; i + 1 < border.length; i++)
      for (const j of [0, i, i + 1]) soup.corner(border[j]![0], border[j]![1], zEdge, paint.edge);
    for (let i = 1; i + 1 < points.length; i++) {
      for (const j of [0, i, i + 1])
        soup.corner(points[j]![0], points[j]![1], z, tint(points[j]![1]));
      for (const j of [0, i + 1, i])
        soup.corner(points[j]![0], points[j]![1], -z, tint(points[j]![1]));
    }
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]!;
      // The wall under this edge faces the way the edge's outward normal does.
      const ny = -(b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
      const c = ny > 0.5 ? paint.up : ny < -0.5 ? paint.down : paint.side;
      soup.corner(a[0], a[1], z, c);
      soup.corner(a[0], a[1], -z, c);
      soup.corner(b[0], b[1], -z, c);
      soup.corner(a[0], a[1], z, c);
      soup.corner(b[0], b[1], -z, c);
      soup.corner(b[0], b[1], z, c);
    });
  }
  return soup.geometry();
}

/**
 * The light that spills round the letters: a band round every piece, bright at the letter's
 * edge and gone `LETTER.rim` out. It lies in the middle of the slab, so the slab hides the part
 * of it that falls inside the letter.
 */
function rimLight(fit: NameFit, colour: Color): BufferGeometry {
  const h = fit.height;
  const soup = new Soup();
  for (const { order, polygon, at } of pieces(nameLetters(fit), h)) {
    soup.letter = order;
    const inner = polygon.map(at);
    const outer = grow(polygon, LETTER.rim).map(at);
    inner.forEach((a, i) => {
      const j = (i + 1) % inner.length;
      const b = inner[j]!;
      soup.corner(a[0], a[1], 0, colour);
      soup.corner(b[0], b[1], 0, colour);
      soup.corner(outer[j]![0], outer[j]![1], 0, colour, 0);
      soup.corner(a[0], a[1], 0, colour);
      soup.corner(outer[j]![0], outer[j]![1], 0, colour, 0);
      soup.corner(outer[i]![0], outer[i]![1], 0, colour, 0);
    });
  }
  return soup.geometry();
}

/** Where the light gets past the letters: each line's ends and the gaps between its letters. */
function gaps(fit: NameFit): { x: number; y: number }[] {
  const h = fit.height;
  const out: { x: number; y: number }[] = [];
  const letters = nameLetters(fit);
  letters.forEach((l, i) => {
    const before = letters[i - 1];
    const left = l.x;
    if (!before || before.line !== l.line) out.push({ x: left - 0.05 * h, y: l.y });
    else {
      const from = before.x + before.glyph.width * h;
      if (left - from > SHAFTS.wide * h) out.push({ x: from, y: l.y }, { x: left, y: l.y });
      else out.push({ x: (from + left) / 2, y: l.y });
    }
    const after = letters[i + 1];
    if (!after || after.line !== l.line) out.push({ x: left + (l.glyph.width + 0.05) * h, y: l.y });
  });
  return out;
}

/**
 * The shafts: an upright sheet of light from each gap, running with the sunlight toward the
 * rim. The sheets are parallel, so from the rim they fan out from where the sun stands.
 */
function shaftSheets(fit: NameFit): BufferGeometry {
  const h = fit.height;
  const [, sy, sz] = sunDirection(GOLDEN.elevationDeg);
  const xyz: number[] = [];
  const shaft: number[] = [];
  gaps(fit).forEach((gap, i) => {
    const seed = (i * 0.618034) % 1;
    const corner = (along: number, up: number) => {
      const reach = along * SHAFTS.length;
      xyz.push(gap.x, gap.y + up * h - sy * reach, -sz * reach);
      shaft.push(along, up, seed);
    };
    corner(0, 0);
    corner(1, 0);
    corner(1, 1);
    corner(0, 0);
    corner(1, 1);
    corner(0, 1);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  g.setAttribute('aShaft', new BufferAttribute(new Float32Array(shaft), 3));
  return g;
}

const SHAFT_VERTEX = /* glsl */ `
attribute vec3 aShaft;
varying vec3 vShaft;
void main() {
  vShaft = aShaft;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// A sheet is brightest at the letters and fades toward the rim; across its height it is broken
// into rays by a slow noise, so no two sheets match.
const SHAFT_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uStrength;
uniform float uTime;
varying vec3 vShaft;

float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(hash(i), hash(i + 1.0), f);
}

void main() {
  float along = vShaft.x;
  float up = vShaft.y;
  float seed = vShaft.z;
  float rays = noise(up * 7.0 + seed * 61.0 + 0.6 * sin(uTime * 0.21 + seed * 6.3));
  rays = mix(0.15, 1.0, rays * rays);
  float fade = pow(1.0 - along, 1.7) * smoothstep(0.0, 0.03, along);
  float edge = smoothstep(0.0, 0.1, up) * (1.0 - smoothstep(0.7, 1.0, up));
  gl_FragColor = vec4(uColour * (uStrength * rays * fade * edge), 1.0);
  #include <colorspace_fragment>
}
`;

/**
 * The reveal (`core/reveal.ts`): seconds since the letters began to light. Each letter comes
 * up from `unlit` of its colour in its turn (`aOrder`), in the vertex shader of both the slabs
 * and the light round them; at any other time the number is large and every letter is lit.
 */
const LIT = { value: lettersClock(Infinity) };
const lit =
  (unlit: number) => (shader: { uniforms: Record<string, unknown>; vertexShader: string }) => {
    shader.uniforms.uLit = LIT;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform float uLit;\nattribute float aOrder;\nvoid main() {')
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
      float lit = clamp((uLit - aOrder * ${REVEAL.letters.each.toFixed(3)}) / ${REVEAL.letters.rise.toFixed(3)}, 0.0, 1.0);
      vColor.rgb *= mix(${unlit.toFixed(3)}, 1.0, lit * lit * (3.0 - 2.0 * lit));`,
      );
  };

/** Light added to what is behind it; its `color` is its strength. */
function lightMaterial() {
  return new MeshBasicMaterial({
    vertexColors: true,
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
    toneMapped: false,
  });
}

/**
 * The monument's slabs: unlit, coloured per corner and hazed with the land. They are drawn
 * after the shafts, which lie between them and the rim, so the light never washes the letters
 * out.
 */
const SLAB = new MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true });
const HAZE = { value: LETTER.hazeNear as number };
SLAB.onBeforeCompile = (shader) => {
  lit(REVEAL.unlit)(shader);
  shader.uniforms.uHaze = HAZE;
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform float uHaze;\nvoid main() {')
    .replace(
      '#include <fog_fragment>',
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, uHaze * smoothstep(fogNear, fogFar, vFogDepth));',
    );
};
const RIM_LIGHT = lightMaterial();
RIM_LIGHT.onBeforeCompile = lit(0);
const BEAM = new ShaderMaterial({
  uniforms: {
    uColour: { value: linear('sun') },
    uStrength: { value: 0 },
    uTime: { value: 0 },
  },
  vertexShader: SHAFT_VERTEX,
  fragmentShader: SHAFT_FRAGMENT,
  blending: AdditiveBlending,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  fog: false,
  toneMapped: false,
});

/** How far out of the camp the camera is this frame (`afar`): the name's light follows it. */
function useAfar(apply: (amount: number, dt: number) => void) {
  useFrame(({ camera }, delta) => {
    apply(afar(Math.hypot(camera.position.x, camera.position.z)), delta);
  });
}

/**
 * Monument letters on the far mesa, the sun behind them: dark slabs, light spilling round
 * their edges, and shafts of it through the gaps between them.
 */
function Monument({ fit }: { fit: NameFit }) {
  const solid = useMemo(() => solidLetters(fit, LETTER.depth, MONUMENT), [fit]);
  const rim = useMemo(() => rimLight(fit, linear('nameRim')), [fit]);
  const shafts = useMemo(() => shaftSheets(fit), [fit]);
  useEffect(
    () => () => {
      solid.dispose();
      rim.dispose();
      shafts.dispose();
    },
    [solid, rim, shafts],
  );
  const count = useMemo(() => nameLetters(fit).length, [fit]);
  useAfar((amount, dt) => {
    const seconds = revealSeconds();
    LIT.value = lettersClock(seconds);
    RIM_LIGHT.color.setScalar(amount);
    HAZE.value = LETTER.hazeNear + (LETTER.haze - LETTER.hazeNear) * amount;
    BEAM.uniforms.uStrength!.value = SHAFTS.strength * amount * shaftLight(seconds, count);
    if (!prefersReducedMotion()) BEAM.uniforms.uTime!.value += dt;
    BEAM.visible = RIM_LIGHT.visible = amount > 0.003;
  });
  return (
    <group position={[NAME.x, NAME.baseY, NAME.z]}>
      <mesh geometry={shafts} material={BEAM} renderOrder={1} frustumCulled={false} />
      <mesh geometry={rim} material={RIM_LIGHT} renderOrder={2} />
      <mesh geometry={solid} material={SLAB} renderOrder={3} />
    </group>
  );
}

/**
 * The name on the horizon, built from the slab face (`core/glyphs.ts`) and set for this
 * window by `nameFit`.
 */
export function NameMonument() {
  const aspect = useThree((s) => s.size.width / Math.max(s.size.height, 1));
  const fit = useMemo(() => nameFit(WORDS, aspect), [aspect]);
  return <Monument fit={fit} />;
}
