import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Vector3,
  type Group,
  type ShaderMaterial,
} from 'three';
import { PALETTE } from '../core/palette.ts';
import { afar } from '../core/layout.ts';
import {
  GOLDEN,
  SKY_RADIUS,
  SKY_STOPS,
  STARS,
  SUN,
  createSkyState,
  createStarfield,
  skyAt,
  sunDirection,
  type SkyState,
} from '../core/sky.ts';
import { prefersReducedMotion } from '../state/motion.ts';

const RAD = Math.PI / 180;

const SKY_VERTEX = /* glsl */ `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// The gradient eases from each stop to the next by the height of the view direction. The sun's
// glow is measured in degrees of bearing and elevation from the sun, with bearing counted for
// less, so it lies along the horizon. A little noise hides the steps of 8-bit colour.
const SKY_FRAGMENT = /* glsl */ `
uniform vec3 uColours[STOPS];
uniform float uStops[STOPS];
uniform vec3 uSunColour;
uniform float uSunElevation;
uniform float uSunRadius;
uniform float uSunSpread;
uniform float uSunStrength;
uniform float uGolden;
uniform float uDiscRadius;
uniform vec3 uDiscColour;
uniform vec3 uCloudGold;
uniform vec3 uCloudRose;
uniform vec3 uCloudDusk;
uniform vec3 uCloudBand;
uniform float uTime;
varying vec3 vDirection;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0;
  float gain = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += gain * noise(p);
    p = p * 2.03 + 17.0;
    gain *= 0.5;
  }
  return sum;
}

void main() {
  vec3 d = normalize(vDirection);
  vec3 colour = uColours[0];
  for (int i = 1; i < STOPS; i++) {
    colour = mix(colour, uColours[i], smoothstep(uStops[i - 1], uStops[i], d.y));
  }

  float around = atan(d.x, -d.z);
  float bearing = around / uSunSpread;
  float up = asin(clamp(d.y, -1.0, 1.0));
  float elevation = up - uSunElevation;
  float away = length(vec2(bearing, elevation)) / uSunRadius;
  colour = mix(colour, uSunColour, uSunStrength * exp(-4.0 * away * away));

  if (uGolden > 0.0) {
    // Long clouds, lit from beneath: gold near the sun, rose further round, dusk at the top.
    vec2 at = vec2(around * 2.6 + uTime * 0.004, up * 21.0);
    float streaks = fbm(at + 3.0 * fbm(at * 0.5 + 9.0));
    float band = smoothstep(uCloudBand.x, uCloudBand.x + 0.07, d.y) *
                 (1.0 - smoothstep(uCloudBand.y * 0.55, uCloudBand.y, d.y));
    float cloud = smoothstep(1.0 - uCloudBand.z, 1.0 - uCloudBand.z + 0.2, streaks) * band;
    vec3 lit = mix(uCloudGold, uCloudRose, smoothstep(0.1, 0.9, abs(around)));
    lit = mix(lit, uCloudDusk, smoothstep(0.1, 0.4, d.y));
    // Brighter along each cloud's lower edge.
    float under = smoothstep(0.0, 0.25, streaks - fbm(at + vec2(0.0, 0.45) + 3.0 * fbm(at * 0.5 + 9.0)));
    colour = mix(colour, lit + 0.12 * under, cloud * 0.9 * uGolden);

    // The sun's disc, with the faintest band of cloud across it.
    float off = length(vec2(around, elevation));
    float disc = 1.0 - smoothstep(uDiscRadius * 0.94, uDiscRadius, off);
    colour = mix(colour, uDiscColour, disc * uGolden * (1.0 - 0.35 * cloud));
    colour += uSunColour * 0.22 * uGolden * exp(-off * off / (uDiscRadius * uDiscRadius * 6.0));
  }

  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
  vec3 p = fract(gl_FragCoord.xyx * 0.1031);
  p += dot(p, p.yzx + 33.33);
  gl_FragColor.rgb += (fract((p.x + p.y) * p.z) - 0.5) / 255.0;
}
`;

// A star brightens with its height in the sky and dims a little as it twinkles.
const STAR_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uPixelRatio;
uniform float uFloor;
uniform float uFull;
uniform float uTwinkleRate;
uniform float uTwinkleDepth;
uniform float uDim;
varying float vAlpha;

void main() {
  float height = smoothstep(uFloor, uFull, position.y);
  float twinkle = 1.0 - uTwinkleDepth * (0.5 + 0.5 * sin(uTime * uTwinkleRate + aPhase));
  vAlpha = height * twinkle * uDim;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPixelRatio;
}
`;

const STAR_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
varying float vAlpha;

void main() {
  gl_FragColor = vec4(uColour, vAlpha);
  #include <colorspace_fragment>
}
`;

function skyMaterial() {
  return {
    defines: { STOPS: SKY_STOPS.length },
    uniforms: {
      uColours: { value: SKY_STOPS.map((s) => new Color(PALETTE[s.colour])) },
      uStops: { value: SKY_STOPS.map((s) => s.h) },
      uSunColour: { value: new Color(PALETTE[SUN.colour]) },
      uSunElevation: { value: Math.asin(sunDirection()[1]) },
      uSunRadius: { value: (SUN.widthDeg / 2) * RAD },
      uSunSpread: { value: SUN.spread },
      uSunStrength: { value: SUN.strength },
      uGolden: { value: 0 },
      uDiscRadius: { value: GOLDEN.discDeg * RAD },
      uDiscColour: { value: new Color(PALETTE.sunDisc) },
      uCloudGold: { value: new Color(PALETTE.cloudGold) },
      uCloudRose: { value: new Color(PALETTE.cloudRose) },
      uCloudDusk: { value: new Color(PALETTE.cloudDusk) },
      uCloudBand: { value: new Vector3(GOLDEN.cloudFloor, GOLDEN.cloudCeiling, GOLDEN.cloudCover) },
      uTime: { value: 0 },
    },
    vertexShader: SKY_VERTEX,
    fragmentShader: SKY_FRAGMENT,
    side: BackSide,
    depthWrite: false,
    // A backdrop: land beyond the sphere's radius is drawn over it.
    depthTest: false,
    fog: false,
    toneMapped: false,
  };
}

function starMaterial() {
  return {
    uniforms: {
      uColour: { value: new Color(PALETTE[STARS.colour]) },
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uFloor: { value: Math.sin(STARS.minElevationDeg * RAD) },
      uFull: { value: Math.sin(STARS.fullElevationDeg * RAD) },
      uTwinkleRate: { value: (2 * Math.PI) / STARS.twinklePeriod },
      uTwinkleDepth: { value: STARS.twinkleDepth },
      uDim: { value: 1 },
    },
    vertexShader: STAR_VERTEX,
    fragmentShader: STAR_FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  };
}

/** Writes the hour of the sky (`skyAt`) to the sky's uniforms, and moves its clouds on. */
function setSky(uniforms: ShaderMaterial['uniforms'], state: SkyState, dt: number): void {
  const stops = uniforms.uStops!.value as number[];
  for (let i = 0; i < stops.length; i++) stops[i] = state.stops[i]!;
  uniforms.uSunElevation!.value = state.sunElevationDeg * RAD;
  uniforms.uSunRadius!.value = (state.sunWidthDeg / 2) * RAD;
  uniforms.uSunStrength!.value = state.sunStrength;
  uniforms.uGolden!.value = state.golden;
  uniforms.uTime!.value += dt;
}

function starGeometry() {
  const field = createStarfield();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(field.positions, 3));
  geometry.setAttribute('aSize', new BufferAttribute(field.sizes, 1));
  geometry.setAttribute('aPhase', new BufferAttribute(field.phases, 1));
  return geometry;
}

/**
 * The dusk sky (`core/sky.ts`): a gradient from the warm horizon to deep blue overhead, the
 * glow of the sun just set toward −Z, and stars that come out higher up. It is drawn on a
 * sphere that moves with the camera, so it shows no parallax, and it ignores fog and tone
 * mapping, so its colours are the palette's own. Under reduced motion the stars do not twinkle.
 */
export function Sky() {
  const root = useRef<Group>(null);
  const starsMaterial = useRef<ShaderMaterial>(null);
  const sky = useMemo(() => skyMaterial(), []);
  const star = useMemo(() => starMaterial(), []);
  const stars = useMemo(() => starGeometry(), []);
  useEffect(() => () => stars.dispose(), [stars]);
  const scratch = useMemo(() => new Vector3(), []);

  const skyMaterialRef = useRef<ShaderMaterial>(null);
  const state = useMemo(() => createSkyState(), []);

  useFrame(({ camera, gl }, delta) => {
    root.current?.position.copy(camera.getWorldPosition(scratch));
    const still = prefersReducedMotion();
    skyAt(afar(Math.hypot(scratch.x, scratch.z)), state);
    const above = skyMaterialRef.current?.uniforms;
    if (above) setSky(above, state, still ? 0 : delta);
    const uniforms = starsMaterial.current?.uniforms;
    if (!uniforms) return;
    uniforms.uPixelRatio!.value = gl.getPixelRatio();
    uniforms.uDim!.value = state.stars;
    if (!still) uniforms.uTime!.value += delta;
  });

  return (
    <group ref={root}>
      <mesh renderOrder={-2} frustumCulled={false}>
        <sphereGeometry args={[SKY_RADIUS, 32, 16]} />
        <shaderMaterial ref={skyMaterialRef} args={[sky]} />
      </mesh>
      <points geometry={stars} scale={SKY_RADIUS * 0.98} renderOrder={-1} frustumCulled={false}>
        <shaderMaterial ref={starsMaterial} args={[star]} />
      </points>
    </group>
  );
}
