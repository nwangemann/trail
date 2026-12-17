import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CustomBlending,
  DoubleSide,
  MaxEquation,
  MeshBasicMaterial,
  OneFactor,
  ShaderMaterial,
} from 'three';
import { PROFILE } from '../content/resume.ts';
import { grow } from '../core/glyphs.ts';
import {
  NAME,
  afar,
  nameFit,
  nameLetters,
  overlookStation,
  type NameFit,
  type NameLetter,
} from '../core/layout.ts';
import { PALETTE, type PaletteKey } from '../core/palette.ts';
import { GOLDEN, sunDirection } from '../core/sky.ts';
import { FX_ON, NAME_STYLE } from '../state/flags.ts';
import { prefersReducedMotion } from '../state/motion.ts';

const WORDS = PROFILE.name.toUpperCase().split(/\s+/);

/** The letters' own measures, for each metre of their height unless a line says metres. */
const LETTER = {
  /** How thick a letter is, front to back. */
  depth: 0.2,
  /** How far the light spills round a letter's edge. */
  rim: 0.085,
  /** The sky letters float this many letter heights above the mesa, and are this thick. */
  skyLift: 1.75,
  skyDepth: 0.2,
  /** The letters of light stand this many letter heights above the mesa. */
  raysLift: 0.95,
} as const;

/** The shafts of light through the gaps between the letters. */
const SHAFTS = {
  /** How far a shaft reaches toward the rim, metres. */
  length: 200,
  /** A gap wider than this share of the letter height gets a shaft at each side of it. */
  wide: 0.3,
  strength: 0.5,
} as const;

/** The streaks that pour from the letters of light, away from the sun. */
const STREAKS = { reach: 0.55, strength: 0.8 } as const;

/**
 * The bank of cloud the letters of light break through: solid out to `inner` beyond the name
 * and gone by `outer`, as [sideways, up and down] in letter heights.
 */
const BANK = { inner: [0.5, 0.3], outer: [2.4, 1.1], cover: 0.88 } as const;

const linear = (key: PaletteKey) => new Color(PALETTE[key]);

interface Paint {
  /** The face toward the camp, at a letter's foot and at its head. */
  low: Color;
  high: Color;
  /** The walls: those that face up, those that face down and the rest. */
  up: Color;
  down: Color;
  side: Color;
}

const MONUMENT: Paint = {
  low: linear('nameFace'),
  high: linear('nameFace'),
  up: linear('nameEdge'),
  down: linear('nameFace'),
  side: linear('nameSide'),
};

const AFLOAT: Paint = {
  low: linear('cloudGold'),
  high: linear('cloudDusk'),
  up: linear('skyMid'),
  down: linear('sunDisc'),
  side: linear('cloudRose'),
};

/** Collects triangles with a colour at each corner. */
class Soup {
  readonly xyz: number[] = [];
  readonly rgb: number[] = [];
  corner(x: number, y: number, z: number, c: Color, gain = 1): void {
    this.xyz.push(x, y, z);
    this.rgb.push(c.r * gain, c.g * gain, c.b * gain);
  }
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.xyz), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.rgb), 3));
    return g;
  }
}

/** Every piece of every letter, in metres from the middle of the last line's foot. */
function pieces(letters: readonly NameLetter[], h: number) {
  return letters.flatMap((l) =>
    l.glyph.polygons.map((polygon) => ({
      letter: l,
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
  for (const { letter, polygon, at } of pieces(nameLetters(fit), h)) {
    const points = polygon.map(at);
    const tint = (y: number) => shade.lerpColors(paint.low, paint.high, (y - letter.y) / h);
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
  for (const { polygon, at } of pieces(nameLetters(fit), h)) {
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

/**
 * The letters as light: each piece's face, and a streak from every edge of it, drawn away
 * from the point `sun` (in the letters' own plane) and fading as it goes.
 */
function lightLetters(fit: NameFit, sun: readonly [number, number]) {
  const h = fit.height;
  const faces = new Soup();
  const streaks = new Soup();
  const face = linear('sunDisc');
  const glow = linear('cloudGold');
  for (const { polygon, at } of pieces(nameLetters(fit), h)) {
    const points = polygon.map(at);
    for (let i = 1; i + 1 < points.length; i++) {
      for (const j of [0, i, i + 1]) faces.corner(points[j]![0], points[j]![1], 0, face);
    }
    const far = points.map(
      (p) =>
        [p[0] + (p[0] - sun[0]) * STREAKS.reach, p[1] + (p[1] - sun[1]) * STREAKS.reach] as const,
    );
    points.forEach((a, i) => {
      const j = (i + 1) % points.length;
      const b = points[j]!;
      streaks.corner(a[0], a[1], 0, glow, STREAKS.strength);
      streaks.corner(b[0], b[1], 0, glow, STREAKS.strength);
      streaks.corner(far[j]![0], far[j]![1], 0, glow, 0);
      streaks.corner(a[0], a[1], 0, glow, STREAKS.strength);
      streaks.corner(far[j]![0], far[j]![1], 0, glow, 0);
      streaks.corner(far[i]![0], far[i]![1], 0, glow, 0);
    });
  }
  return { faces: faces.geometry(), streaks: streaks.geometry() };
}

/** The cloud bank behind the letters of light: a dusk sheet that thins out to nothing. */
function cloudBank(fit: NameFit): BufferGeometry {
  const h = fit.height;
  const top = h * (fit.lines.length + (fit.lines.length - 1) * NAME.lineGap);
  const ring = ([dx, dy]: readonly [number, number]) => {
    const x = fit.width / 2 + dx * h;
    return [
      [-x, -dy * h],
      [x, -dy * h],
      [x, top + dy * h],
      [-x, top + dy * h],
    ] as const;
  };
  const inner = ring(BANK.inner);
  const outer = ring(BANK.outer);
  const c = linear('skyMid');
  const xyz: number[] = [];
  const rgba: number[] = [];
  const corner = (p: readonly [number, number], alpha: number) => {
    xyz.push(p[0], p[1], -0.5);
    rgba.push(c.r, c.g, c.b, alpha);
  };
  for (const i of [0, 1, 2, 0, 2, 3]) corner(inner[i]!, BANK.cover);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    corner(inner[i]!, BANK.cover);
    corner(outer[i]!, 0);
    corner(outer[j]!, 0);
    corner(inner[i]!, BANK.cover);
    corner(outer[j]!, 0);
    corner(inner[j]!, BANK.cover);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(rgba), 4));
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
const RIM_LIGHT = lightMaterial();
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

/** The letters in the sky: unlit, clear of the haze, and fading in as the camera climbs. */
const CLOUD = new MeshBasicMaterial({
  vertexColors: true,
  toneMapped: false,
  transparent: true,
  fog: false,
});
const UNDER_LIGHT = lightMaterial();

/** Light that only ever brightens to its own colour, however many pieces overlap. */
const BRIGHT = new MeshBasicMaterial({
  vertexColors: true,
  blending: CustomBlending,
  blendEquation: MaxEquation,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  transparent: true,
  depthWrite: false,
  side: DoubleSide,
  fog: false,
  toneMapped: false,
});
const STREAK = new MeshBasicMaterial().copy(BRIGHT);
/** The cloud bank: coloured and thinned per corner. */
const BANK_CLOUD = new MeshBasicMaterial({
  vertexColors: true,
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
  useAfar((amount, dt) => {
    RIM_LIGHT.color.setScalar(amount);
    BEAM.uniforms.uStrength!.value = SHAFTS.strength * amount;
    if (!prefersReducedMotion()) BEAM.uniforms.uTime!.value += dt;
    RIM_LIGHT.visible = amount > 0.003;
    // With the screen passes on, the rays come from them.
    BEAM.visible = !FX_ON && amount > 0.003;
  });
  return (
    <group position={[NAME.x, NAME.baseY, NAME.z]}>
      <mesh geometry={shafts} material={BEAM} renderOrder={1} frustumCulled={false} />
      <mesh geometry={rim} material={RIM_LIGHT} renderOrder={2} />
      <mesh geometry={solid} material={SLAB} renderOrder={3} />
    </group>
  );
}

/** The letters afloat in the upper sky, lit from beneath by the sun on the horizon. */
function Afloat({ fit }: { fit: NameFit }) {
  const solid = useMemo(() => solidLetters(fit, LETTER.skyDepth, AFLOAT), [fit]);
  const rim = useMemo(() => rimLight(fit, linear('cloudGold')), [fit]);
  useEffect(
    () => () => {
      solid.dispose();
      rim.dispose();
    },
    [solid, rim],
  );
  useAfar((amount) => {
    CLOUD.opacity = amount;
    UNDER_LIGHT.color.setScalar(0.45 * amount);
    CLOUD.visible = UNDER_LIGHT.visible = amount > 0.003;
  });
  return (
    <group position={[NAME.x, NAME.baseY + LETTER.skyLift * fit.height, NAME.z]}>
      <mesh geometry={rim} material={UNDER_LIGHT} renderOrder={1} />
      <mesh geometry={solid} material={CLOUD} renderOrder={2} />
    </group>
  );
}

/** The name as shapes in the light: bright letters above the sun, streaming away from it. */
function InLight({ fit, aspect }: { fit: NameFit; aspect: number }) {
  const lift = LETTER.raysLift * fit.height;
  const shapes = useMemo(() => {
    // Where the sun stands in the letters' plane, as the overlook camera sees it.
    const eye = overlookStation(aspect).position;
    const [, sy, sz] = sunDirection(GOLDEN.elevationDeg);
    const reach = (eye[2] - NAME.z) / -sz;
    return lightLetters(fit, [eye[0] - NAME.x, eye[1] + sy * reach - NAME.baseY - lift]);
  }, [fit, aspect, lift]);
  const bank = useMemo(() => cloudBank(fit), [fit]);
  useEffect(
    () => () => {
      shapes.faces.dispose();
      shapes.streaks.dispose();
      bank.dispose();
    },
    [shapes, bank],
  );
  useAfar((amount) => {
    BRIGHT.color.setScalar(amount);
    STREAK.color.setScalar(amount);
    BANK_CLOUD.opacity = amount;
    BRIGHT.visible = STREAK.visible = BANK_CLOUD.visible = amount > 0.003;
  });
  return (
    <group position={[NAME.x, NAME.baseY + lift, NAME.z]}>
      <mesh geometry={bank} material={BANK_CLOUD} renderOrder={1} />
      <mesh geometry={shapes.streaks} material={STREAK} renderOrder={2} />
      <mesh geometry={shapes.faces} material={BRIGHT} renderOrder={3} />
    </group>
  );
}

/**
 * The name on the horizon, built from the slab face (`core/glyphs.ts`) and set for this
 * window by `nameFit`. `?name=` picks how it is drawn.
 */
export function NameMonument() {
  const aspect = useThree((s) => s.size.width / Math.max(s.size.height, 1));
  const fit = useMemo(() => nameFit(WORDS, aspect), [aspect]);
  if (NAME_STYLE === 'sky') return <Afloat fit={fit} />;
  if (NAME_STYLE === 'rays') return <InLight fit={fit} aspect={aspect} />;
  return <Monument fit={fit} />;
}
