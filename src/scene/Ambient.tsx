import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Line,
  LineBasicMaterial,
  PlaneGeometry,
  type Group,
  type ShaderMaterial,
} from 'three';
import {
  MOTES,
  SHOOTING,
  SMOKE,
  STREAK_PATHS,
  createMotes,
  shootingStar,
  streakBrightness,
  streakDirection,
} from '../core/ambient.ts';
import { CAMP } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { prefersReducedMotion } from '../state/motion.ts';

// A mote rises slowly and wanders; it is brightest near the fire and fades at the top and the
// bottom of its climb. All of it is worked out on the GPU from the time.
const MOTE_VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aSpeed;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
uniform float uHeight;
uniform float uRadius;
uniform float uRise;
uniform float uWander;
varying float vAlpha;

void main() {
  vec3 p = position;
  p.y = mod(position.y + uTime * uRise * aSpeed, uHeight);
  p.x += uWander * sin(uTime * 0.21 * aSpeed + aPhase);
  p.z += uWander * cos(uTime * 0.17 * aSpeed + aPhase * 1.7);
  float ends = smoothstep(0.0, 0.3, p.y) * (1.0 - smoothstep(uHeight - 0.7, uHeight, p.y));
  float near = 1.0 - smoothstep(1.5, uRadius, length(p.xz));
  float glint = 0.6 + 0.4 * sin(uTime * 0.9 + aPhase * 3.0);
  vAlpha = ends * (0.2 + 0.8 * near) * glint;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * uPixelRatio;
}
`;

const MOTE_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
varying float vAlpha;

void main() {
  gl_FragColor = vec4(uColour * vAlpha * 0.6, 1.0);
  #include <colorspace_fragment>
}
`;

// The smoke is a ribbon that widens and thins as it rises, with a sway that travels up it.
const SMOKE_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uHeight;
uniform float uFoot;
uniform float uTop;
uniform float uSway;
uniform float uRate;
varying vec2 vUv;

void main() {
  vUv = uv;
  float h = uv.y;
  vec3 p = vec3(0.0);
  p.x = (uv.x - 0.5) * mix(uFoot, uTop, h)
    + uSway * h * h * sin(uTime * uRate * 6.2832 - h * 3.2)
    + uSway * 0.4 * h * sin(uTime * uRate * 2.7 + h * 5.0);
  p.y = h * uHeight;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const SMOKE_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uOpacity;
varying vec2 vUv;

void main() {
  float across = smoothstep(0.0, 0.7, 1.0 - abs(vUv.x - 0.5) * 2.0);
  float up = (1.0 - vUv.y) * smoothstep(0.0, 0.1, vUv.y);
  gl_FragColor = vec4(uColour, uOpacity * across * up);
  #include <colorspace_fragment>
}
`;

function moteGeometry(): BufferGeometry {
  const field = createMotes();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(field.positions, 3));
  geometry.setAttribute('aPhase', new BufferAttribute(field.phases, 1));
  geometry.setAttribute('aSpeed', new BufferAttribute(field.speeds, 1));
  geometry.setAttribute('aSize', new BufferAttribute(field.sizes, 1));
  return geometry;
}

function moteMaterial() {
  return {
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uHeight: { value: MOTES.height },
      uRadius: { value: MOTES.radius },
      uRise: { value: MOTES.rise },
      uWander: { value: MOTES.wander },
      uColour: { value: new Color(PALETTE.fire) },
    },
    vertexShader: MOTE_VERTEX,
    fragmentShader: MOTE_FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  };
}

function smokeMaterial() {
  return {
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: SMOKE.height },
      uFoot: { value: SMOKE.footWidth },
      uTop: { value: SMOKE.topWidth },
      uSway: { value: SMOKE.sway },
      uRate: { value: SMOKE.swayRate },
      uOpacity: { value: SMOKE.opacity },
      uColour: { value: new Color(PALETTE.skyLight) },
    },
    vertexShader: SMOKE_VERTEX,
    fragmentShader: SMOKE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
    toneMapped: false,
  };
}

/** How far away the streak is drawn: inside the sky sphere, far beyond everything else. */
const STREAK_DISTANCE = 240;

function streakLine(): Line<BufferGeometry, LineBasicMaterial> {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(6), 3));
  const material = new LineBasicMaterial({
    color: PALETTE.star,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
  const line = new Line(geometry, material);
  line.frustumCulled = false;
  line.visible = false;
  return line;
}

const head: [number, number, number] = [0, 0, 0];
const tail: [number, number, number] = [0, 0, 0];

/** Moves the streak to where the shooting star is at `time`, or hides it. */
function placeStreak(
  line: Line<BufferGeometry, LineBasicMaterial>,
  time: number,
  camera: { x: number; y: number; z: number },
): void {
  const star = shootingStar(time);
  line.visible = star !== null;
  if (!star) return;
  const path = STREAK_PATHS[star.path]!;
  streakDirection(path, star.progress, head);
  streakDirection(path, star.progress - SHOOTING.tail, tail);
  const position = line.geometry.getAttribute('position');
  position.setXYZ(
    0,
    camera.x + tail[0] * STREAK_DISTANCE,
    camera.y + tail[1] * STREAK_DISTANCE,
    camera.z + tail[2] * STREAK_DISTANCE,
  );
  position.setXYZ(
    1,
    camera.x + head[0] * STREAK_DISTANCE,
    camera.y + head[1] * STREAK_DISTANCE,
    camera.z + head[2] * STREAK_DISTANCE,
  );
  position.needsUpdate = true;
  line.material.opacity = streakBrightness(star.progress);
}

const SMOKE_PLANE = new PlaneGeometry(1, 1, 1, 14);

/**
 * Ambient life, in three draw calls: dust motes in the firelight, a wisp of smoke over the
 * fire that always faces the camera, and a rare shooting star over the town
 * (`core/ambient.ts`). Under reduced motion the motes and the smoke hold still and no star
 * falls.
 */
export function Ambient() {
  const motes = useMemo(() => moteGeometry(), []);
  const moteLook = useMemo(() => moteMaterial(), []);
  const smokeLook = useMemo(() => smokeMaterial(), []);
  const streak = useMemo(() => streakLine(), []);
  const moteShader = useRef<ShaderMaterial>(null);
  const smokeShader = useRef<ShaderMaterial>(null);
  const smoke = useRef<Group>(null);
  useEffect(
    () => () => {
      motes.dispose();
      streak.geometry.dispose();
      streak.material.dispose();
    },
    [motes, streak],
  );

  useFrame(({ clock, camera, gl }) => {
    const time = prefersReducedMotion() ? 0 : clock.elapsedTime;
    const m = moteShader.current?.uniforms;
    if (m) {
      m.uTime!.value = time;
      m.uPixelRatio!.value = gl.getPixelRatio();
    }
    const s = smokeShader.current?.uniforms;
    if (s) s.uTime!.value = time;
    // The ribbon turns about its own height to face the camera, so it is never seen edge-on.
    if (smoke.current) {
      smoke.current.rotation.y = Math.atan2(
        camera.position.x - CAMP.fire[0],
        camera.position.z - CAMP.fire[2],
      );
    }
    placeStreak(streak, time, camera.position);
  });

  return (
    <>
      <group position={[...CAMP.fire]}>
        <points geometry={motes} frustumCulled={false} renderOrder={1}>
          <shaderMaterial ref={moteShader} args={[moteLook]} />
        </points>
        <group ref={smoke} position={[0, SMOKE.base, 0]}>
          <mesh geometry={SMOKE_PLANE} frustumCulled={false} renderOrder={2}>
            <shaderMaterial ref={smokeShader} args={[smokeLook]} />
          </mesh>
        </group>
      </group>
      <primitive object={streak} />
    </>
  );
}
