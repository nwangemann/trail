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
  Vector3,
  type Group,
  type Mesh,
  type Points,
  type ShaderMaterial,
} from 'three';
import {
  BIRDS,
  FAR_SMOKE,
  MOTES,
  RIM_DUST,
  SHOOTING,
  SMOKE,
  STREAK_PATHS,
  createFlock,
  createMotes,
  createRimDust,
  flockProgress,
  flockShown,
  shootingStar,
  streakBrightness,
  streakDirection,
} from '../core/ambient.ts';
import { CAMP, RIM_DUST_FROM, afar } from '../core/layout.ts';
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
uniform float uLean;
varying vec2 vUv;

void main() {
  vUv = uv;
  float h = uv.y;
  vec3 p = vec3(0.0);
  p.x = (uv.x - 0.5) * mix(uFoot, uTop, h)
    + uLean * h * h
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

/** The wisp over the fire, or the tall column seen from afar: one ribbon, two sets of numbers. */
function smokeMaterial(smoke: typeof SMOKE | typeof FAR_SMOKE) {
  return {
    uniforms: {
      uTime: { value: 0 },
      uHeight: { value: smoke.height },
      uFoot: { value: smoke.footWidth },
      uTop: { value: smoke.topWidth },
      uSway: { value: smoke.sway },
      uRate: { value: smoke.swayRate },
      uLean: { value: 'lean' in smoke ? smoke.lean : 0 },
      uOpacity: { value: smoke.opacity },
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

// Dust off the rim: each mote drifts down the wind (+X) through its box and starts again at the
// windward end, lifting as it goes. It fades in and out at the ends, so nothing pops.
const DUST_VERTEX = /* glsl */ `
attribute float aPhase;
attribute float aSpeed;
attribute float aSize;
uniform float uTime;
uniform float uPixelRatio;
uniform float uSpan;
uniform float uWind;
uniform float uLift;
uniform float uWander;
uniform float uFade;
varying float vAlpha;

void main() {
  vec3 p = position;
  float along = mod(position.x + uTime * uWind * aSpeed, uSpan);
  float t = along / uSpan;
  p.x = along;
  p.y += uLift * t + uWander * sin(uTime * 0.31 * aSpeed + aPhase);
  p.z += uWander * cos(uTime * 0.23 * aSpeed + aPhase * 1.7);
  float ends = smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.7, 1.0, t));
  float glint = 0.55 + 0.45 * sin(uTime * 1.1 + aPhase * 3.0);
  vAlpha = ends * glint * uFade;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = aSize * uPixelRatio;
}
`;

// A bird far off is two wings: a flat shape in the plane that faces the viewer, the tips
// rising and falling about the body.
const BIRD_VERTEX = /* glsl */ `
attribute vec2 aCorner;
attribute float aPhase;
attribute float aSpeed;
uniform float uTime;
uniform float uSpan;
uniform float uBody;
uniform float uFlap;
uniform float uRate;

void main() {
  float beat = sin(uTime * uRate * 6.2832 * aSpeed + aPhase);
  float tip = abs(aCorner.x);
  vec3 p = position;
  p.x += aCorner.x * uSpan * 0.5;
  // The tips beat; the body rides a little the other way.
  p.y += aCorner.y * uSpan * uBody + uSpan * uFlap * (tip * (0.35 + beat) - 0.25 * beat);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;

const BIRD_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
uniform float uOpacity;

void main() {
  gl_FragColor = vec4(uColour, uOpacity);
  #include <colorspace_fragment>
}
`;

function dustGeometry(): BufferGeometry {
  const field = createRimDust();
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(field.positions, 3));
  geometry.setAttribute('aPhase', new BufferAttribute(field.phases, 1));
  geometry.setAttribute('aSpeed', new BufferAttribute(field.speeds, 1));
  geometry.setAttribute('aSize', new BufferAttribute(field.sizes, 1));
  return geometry;
}

function dustMaterial() {
  return {
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uSpan: { value: RIM_DUST.span },
      uWind: { value: RIM_DUST.wind },
      uLift: { value: RIM_DUST.lift },
      uWander: { value: RIM_DUST.wander },
      uFade: { value: 0 },
      uColour: { value: new Color(PALETTE.cloudGold) },
    },
    vertexShader: DUST_VERTEX,
    fragmentShader: MOTE_FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  };
}

/** Every bird in one geometry: two triangles each, a wing either side of the body. */
function flockGeometry(): BufferGeometry {
  const flock = createFlock();
  const count = flock.phases.length;
  // Per bird: the body's top and bottom, then the left and right wing tips.
  const corners = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
  ] as const;
  const positions = new Float32Array(count * 4 * 3);
  const corner = new Float32Array(count * 4 * 2);
  const phases = new Float32Array(count * 4);
  const speeds = new Float32Array(count * 4);
  const index: number[] = [];
  for (let i = 0; i < count; i++) {
    corners.forEach(([cx, cy], k) => {
      const v = i * 4 + k;
      positions.set(flock.offsets.subarray(i * 3, i * 3 + 3), v * 3);
      corner[v * 2] = cx;
      corner[v * 2 + 1] = cy;
      phases[v] = flock.phases[i]!;
      speeds[v] = flock.speeds[i]!;
    });
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 1, i * 4 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('aCorner', new BufferAttribute(corner, 2));
  geometry.setAttribute('aPhase', new BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new BufferAttribute(speeds, 1));
  geometry.setIndex(index);
  return geometry;
}

function flockMaterial() {
  return {
    uniforms: {
      uTime: { value: 0 },
      uSpan: { value: BIRDS.span },
      uBody: { value: BIRDS.body },
      uFlap: { value: BIRDS.flap },
      uRate: { value: BIRDS.flapRate },
      uOpacity: { value: 0 },
      uColour: { value: new Color(PALETTE.mesaNear) },
    },
    vertexShader: BIRD_VERTEX,
    fragmentShader: BIRD_FRAGMENT,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    fog: false,
    toneMapped: false,
  };
}

const toFlock: [number, number, number] = [0, 0, 0];
const viewer = new Vector3();

/** Puts the flock where it is in the sky at `time`, facing the viewer, or hides it. */
function placeFlock(
  birds: Mesh,
  opacity: { value: number },
  time: number,
  far: number,
  camera: Vector3,
): void {
  const progress = flockProgress(time);
  const shown = progress === null ? 0 : flockShown(progress) * far;
  birds.visible = shown > 0.02;
  if (progress === null || !birds.visible) return;
  streakDirection(BIRDS.path, progress, toFlock);
  birds.position.set(
    camera.x + toFlock[0] * BIRDS.distance,
    camera.y + toFlock[1] * BIRDS.distance,
    camera.z + toFlock[2] * BIRDS.distance,
  );
  birds.lookAt(viewer.copy(camera));
  opacity.value = shown * 0.85;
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
 * Ambient life (`core/ambient.ts`). In every view, three draw calls: dust motes in the
 * firelight, a wisp of smoke over the fire that always faces the camera, and a rare shooting
 * star over the town. For a camera outside the camp (`afar`), three more that fade in on the
 * way out to the rim: a flock of birds crossing above the sun, dust blown off the rim rock,
 * and the camp's smoke as a tall column. Under reduced motion everything holds still, the
 * flock where it is part-way across, and no star falls.
 */
export function Ambient() {
  const motes = useMemo(() => moteGeometry(), []);
  const moteLook = useMemo(() => moteMaterial(), []);
  const smokeLook = useMemo(() => smokeMaterial(SMOKE), []);
  const columnLook = useMemo(() => smokeMaterial(FAR_SMOKE), []);
  const dust = useMemo(() => dustGeometry(), []);
  const dustLook = useMemo(() => dustMaterial(), []);
  const flock = useMemo(() => flockGeometry(), []);
  const flockLook = useMemo(() => flockMaterial(), []);
  const streak = useMemo(() => streakLine(), []);
  const moteShader = useRef<ShaderMaterial>(null);
  const smokeShader = useRef<ShaderMaterial>(null);
  const smoke = useRef<Group>(null);
  const columnShader = useRef<ShaderMaterial>(null);
  const column = useRef<Mesh>(null);
  const dustShader = useRef<ShaderMaterial>(null);
  const dustPoints = useRef<Points>(null);
  const flockShader = useRef<ShaderMaterial>(null);
  const birds = useRef<Mesh>(null);
  useEffect(
    () => () => {
      motes.dispose();
      dust.dispose();
      flock.dispose();
      streak.geometry.dispose();
      streak.material.dispose();
    },
    [motes, dust, flock, streak],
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

    // What is seen only from outside the camp fades in on the way out to the rim.
    const far = afar(
      Math.hypot(camera.position.x - CAMP.fire[0], camera.position.z - CAMP.fire[2]),
    );
    const seen = far > 0.02;
    const c = columnShader.current?.uniforms;
    if (c) {
      c.uTime!.value = time;
      c.uOpacity!.value = FAR_SMOKE.opacity * far;
    }
    if (column.current) column.current.visible = seen;
    const d = dustShader.current?.uniforms;
    if (d) {
      d.uTime!.value = time;
      d.uPixelRatio!.value = gl.getPixelRatio();
      d.uFade!.value = far;
    }
    if (dustPoints.current) dustPoints.current.visible = seen;
    const f = flockShader.current?.uniforms;
    if (f) f.uTime!.value = time;
    if (birds.current && f) placeFlock(birds.current, f.uOpacity!, time, far, camera.position);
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
          <mesh
            ref={column}
            geometry={SMOKE_PLANE}
            position={[0, FAR_SMOKE.base - SMOKE.base, 0]}
            frustumCulled={false}
            renderOrder={2}
          >
            <shaderMaterial ref={columnShader} args={[columnLook]} />
          </mesh>
        </group>
      </group>
      {/* These three are hidden by the frame loop, not here: mounted visible, their shaders
          compile ahead with the rest (`CompileAhead`). */}
      <points
        ref={dustPoints}
        geometry={dust}
        position={[RIM_DUST_FROM[0], RIM_DUST_FROM[1], RIM_DUST_FROM[2]]}
        frustumCulled={false}
        renderOrder={1}
      >
        <shaderMaterial ref={dustShader} args={[dustLook]} />
      </points>
      <mesh ref={birds} geometry={flock} frustumCulled={false} renderOrder={1}>
        <shaderMaterial ref={flockShader} args={[flockLook]} />
      </mesh>
      <primitive object={streak} />
    </>
  );
}
