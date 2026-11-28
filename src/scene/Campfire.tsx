import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Matrix4,
  type Mesh,
  type ShaderMaterial,
} from 'three';
import { createEmbers, stepEmbers, type Embers } from '../core/embers.ts';
import { flicker } from '../core/flicker.ts';
import { CAMP } from '../core/layout.ts';
import { PALETTE } from '../core/palette.ts';
import { HOME } from '../core/route.ts';
import { prefersReducedMotion } from '../state/motion.ts';
import { LIT, merge, part, type Part } from './build.ts';
import { opens } from './clickable.ts';

// Shapes are made once and shared. Sizes are in metres (the campfire's parts, built facing +Z).
const STONE = new DodecahedronGeometry(0.14, 0);
const LOG = new CylinderGeometry(0.09, 0.09, 1.1, 6);
/** A cone one metre tall and one across, standing on its base, so a flame scales from its foot. */
const FLAME = new ConeGeometry(0.5, 1, 7, 1, true).translate(0, 0.5, 0);

const STONE_RING = 0.75;
/** Eight stones round the ring, each turned and sized a little differently. */
const STONES = Array.from({ length: 8 }, (_, i) => {
  const bearing = (i / 8) * 2 * Math.PI + 0.2;
  const size = 1 + 0.25 * Math.sin(i * 2.4);
  return {
    position: [Math.sin(bearing) * STONE_RING, 0.08 * size, Math.cos(bearing) * STONE_RING],
    rotation: [i * 1.3, i * 2.1, i * 0.7],
    scale: [size, 0.7 * size, size],
  } as const;
});

// Three logs stand like the poles of a tipi: feet 0.6 m out, crossing over the centre at
// y = 0.55, with the last of each log reaching past the crossing.
const LOG_FOOT = 0.6;
const LOG_CROSS = 0.55;
const LOG_TILT = -Math.atan2(LOG_FOOT, LOG_CROSS);
const LOG_REACH = Math.hypot(LOG_FOOT, LOG_CROSS);
const LOG_CENTRE: [number, number, number] = [
  0,
  (LOG_CROSS / LOG_REACH) * 0.55,
  LOG_FOOT - (LOG_FOOT / LOG_REACH) * 0.55,
];
const LOG_BEARINGS = [0.5, 0.5 + (2 * Math.PI) / 3, 0.5 + (4 * Math.PI) / 3];

/** The stones and the logs never move: one shape, one draw call. */
const HEARTH = merge([
  ...STONES.map((stone) => part(STONE, stone.position, 'mesaNear', stone.rotation, stone.scale)),
  ...LOG_BEARINGS.map((bearing): Part => ({
    geometry: LOG,
    // Tilt the log, carry it out to its place, then turn it round the fire.
    matrix: new Matrix4()
      .makeRotationY(bearing)
      .multiply(new Matrix4().makeTranslation(LOG_CENTRE[0], LOG_CENTRE[1], LOG_CENTRE[2]))
      .multiply(new Matrix4().makeRotationX(LOG_TILT)),
    color: 'wood',
  })),
]);

/** The flames, outermost first: width, height, colour, and where each is in the flicker. */
const FLAMES = [
  { width: 0.5, height: 1.1, colour: PALETTE.ember, phase: 0, opacity: 0.55 },
  { width: 0.36, height: 0.85, colour: PALETTE.fire, phase: 2.1, opacity: 0.75 },
  { width: 0.2, height: 0.55, colour: PALETTE.fireCore, phase: 4.2, opacity: 0.9 },
] as const;
const FLAME_FOOT = 0.12;

const HALO = { size: 3, height: 0.7, opacity: 0.25 } as const;
const EMBER_SIZE = 0.045;

/** A soft round glow, white at the centre and clear at the edge; the material tints it. */
function glowTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(canvas);
}

// An ember is a small square whose size on screen follows its distance, within limits: never
// too small to see from the overview, never a large block when it drifts close to the camera.
const EMBER_VERTEX = /* glsl */ `
attribute float aFade;
uniform float uSize;
uniform float uViewHeight;
uniform float uPixelRatio;
varying float vFade;

void main() {
  vFade = aFade;
  vec4 view = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * view;
  float pixels = uSize * projectionMatrix[1][1] * uViewHeight * 0.5 / max(-view.z, 0.01);
  gl_PointSize = clamp(pixels, 1.5, 5.0) * uPixelRatio;
}
`;

// The points add their colour to what is behind them, so a dimmer colour is a fainter ember.
const EMBER_FRAGMENT = /* glsl */ `
uniform vec3 uColour;
varying float vFade;

void main() {
  gl_FragColor = vec4(uColour * vFade, 1.0);
  #include <colorspace_fragment>
}
`;

function emberMaterial() {
  return {
    uniforms: {
      uColour: { value: new Color(PALETTE.ember) },
      uSize: { value: EMBER_SIZE },
      uViewHeight: { value: 1 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: EMBER_VERTEX,
    fragmentShader: EMBER_FRAGMENT,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  };
}

/** The points read the simulation's own arrays, so a step needs no copying. */
function emberGeometry(embers: Embers): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(embers.positions, 3));
  geometry.setAttribute('aFade', new BufferAttribute(embers.fade, 1));
  return geometry;
}

/** Marks the embers' buffers for upload after a step. */
function uploadEmbers(geometry: BufferGeometry): void {
  geometry.getAttribute('position').needsUpdate = true;
  geometry.getAttribute('aFade').needsUpdate = true;
}

/**
 * The campfire at the centre of the camp: a ring of stones, three crossed logs, three flames
 * that glow through one another, a soft halo, and embers that rise and fade (`core/embers.ts`).
 * The flames move with the same flicker as the fire's light (`Lights.tsx`). Its light is not
 * here: the glowing parts are unlit colours. Clicking the fire goes home. Under reduced motion
 * the flames and embers hold still.
 */
export function Campfire() {
  const flames = useRef<(Mesh | null)[]>([]);
  const embers = useMemo(() => createEmbers(), []);
  const emberPoints = useMemo(() => emberGeometry(embers), [embers]);
  const emberLook = useMemo(() => emberMaterial(), []);
  const emberShader = useRef<ShaderMaterial>(null);
  const glow = useMemo(() => glowTexture(), []);
  useEffect(
    () => () => {
      emberPoints.dispose();
      glow.dispose();
    },
    [emberPoints, glow],
  );

  useFrame(({ clock, gl, size }, delta) => {
    const still = prefersReducedMotion();
    for (let i = 0; i < FLAMES.length; i++) {
      const flame = FLAMES[i]!;
      const f = still ? 1 : flicker(clock.elapsedTime, flame.phase);
      // A flame that stretches also narrows.
      const width = flame.width / Math.sqrt(f);
      flames.current[i]?.scale.set(width, flame.height * f, width);
    }

    if (!still) {
      stepEmbers(embers, Math.min(delta, 0.1));
      uploadEmbers(emberPoints);
    }
    const uniforms = emberShader.current?.uniforms;
    if (uniforms) {
      uniforms.uViewHeight!.value = size.height;
      uniforms.uPixelRatio!.value = gl.getPixelRatio();
    }
  });

  return (
    <group position={CAMP.fire}>
      <mesh geometry={HEARTH} material={LIT} />
      {FLAMES.map((flame, i) => (
        <mesh
          key={flame.colour}
          ref={(mesh) => {
            flames.current[i] = mesh;
          }}
          geometry={FLAME}
          position={[0, FLAME_FOOT, 0]}
          scale={[flame.width, flame.height, flame.width]}
          renderOrder={1}
        >
          <meshBasicMaterial
            color={flame.colour}
            transparent
            opacity={flame.opacity}
            blending={AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      ))}
      <sprite position={[0, HALO.height, 0]} scale={HALO.size} renderOrder={1}>
        <spriteMaterial
          map={glow}
          color={PALETTE.fire}
          opacity={HALO.opacity}
          blending={AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </sprite>
      <points geometry={emberPoints} frustumCulled={false} renderOrder={1}>
        <shaderMaterial ref={emberShader} args={[emberLook]} />
      </points>
      {/* The click target: one box round the whole fire, so thin flames are easy to hit. */}
      <mesh position={[0, 0.7, 0]} visible={false} {...opens(HOME)}>
        <boxGeometry args={[1.9, 1.4, 1.9]} />
      </mesh>
    </group>
  );
}
