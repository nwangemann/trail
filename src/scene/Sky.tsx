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
import { SKY_RADIUS, SKY_STOPS, STARS, SUN, createStarfield, sunDirection } from '../core/sky.ts';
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
varying vec3 vDirection;

void main() {
  vec3 d = normalize(vDirection);
  vec3 colour = uColours[0];
  for (int i = 1; i < STOPS; i++) {
    colour = mix(colour, uColours[i], smoothstep(uStops[i - 1], uStops[i], d.y));
  }

  float bearing = atan(d.x, -d.z) / uSunSpread;
  float elevation = asin(clamp(d.y, -1.0, 1.0)) - uSunElevation;
  float away = length(vec2(bearing, elevation)) / uSunRadius;
  colour = mix(colour, uSunColour, uSunStrength * exp(-4.0 * away * away));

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
varying float vAlpha;

void main() {
  float height = smoothstep(uFloor, uFull, position.y);
  float twinkle = 1.0 - uTwinkleDepth * (0.5 + 0.5 * sin(uTime * uTwinkleRate + aPhase));
  vAlpha = height * twinkle;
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

  useFrame(({ camera, gl }, delta) => {
    root.current?.position.copy(camera.getWorldPosition(scratch));
    const uniforms = starsMaterial.current?.uniforms;
    if (!uniforms) return;
    uniforms.uPixelRatio!.value = gl.getPixelRatio();
    if (!prefersReducedMotion()) uniforms.uTime!.value += delta;
  });

  return (
    <group ref={root}>
      <mesh renderOrder={-2} frustumCulled={false}>
        <sphereGeometry args={[SKY_RADIUS, 32, 16]} />
        <shaderMaterial args={[sky]} />
      </mesh>
      <points geometry={stars} scale={SKY_RADIUS * 0.98} renderOrder={-1} frustumCulled={false}>
        <shaderMaterial ref={starsMaterial} args={[star]} />
      </points>
    </group>
  );
}
