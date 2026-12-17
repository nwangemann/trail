import { useThree } from '@react-three/fiber';
import { useMemo } from 'react';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from 'three';
import { PROFILE } from '../content/resume.ts';
import { NAME, OVERLOOK, nameFit } from '../core/layout.ts';
import { slabTriangles } from '../core/mesa.ts';
import { PALETTE } from '../core/palette.ts';

/** How far the rim's plateau runs to either side and back from its edge, metres. */
const PLATEAU = { half: 260, depth: 120 } as const;

function rimGeometry() {
  const { edgeZ, height, spur } = OVERLOOK;
  const plateau = [
    [-PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ],
    [PLATEAU.half, edgeZ + PLATEAU.depth],
    [-PLATEAU.half, edgeZ + PLATEAU.depth],
  ] as const;
  const geometry = new BufferGeometry();
  const xyz = [...slabTriangles(plateau, height), ...slabTriangles(spur, height)];
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(xyz), 3));
  geometry.computeVertexNormals();
  return geometry;
}

const RIM = rimGeometry();
const ROCK = new MeshLambertMaterial({ color: PALETTE.mesaNear, side: DoubleSide });
const UNIT = new BoxGeometry(1, 1, 1);
const SLAB = new MeshBasicMaterial({ color: PALETTE.mesaNear, fog: false });
const MESA = new MeshBasicMaterial({ color: PALETTE.mesaNear });

const WORDS = PROFILE.name.toUpperCase().split(/\s+/);

/**
 * The overlook in grey boxes: the rim and its spur, a box where the rider sits his horse, the
 * mesa the name stands on and a slab for each word of it.
 */
export function Overlook() {
  const aspect = useThree((s) => s.size.width / Math.max(s.size.height, 1));
  const slabs = useMemo(() => wordSlabs(aspect), [aspect]);
  const [rx, ry, rz] = OVERLOOK.rider;
  return (
    <>
      <mesh geometry={RIM} material={ROCK} />
      <mesh
        geometry={UNIT}
        material={SLAB}
        position={[rx, ry + 1.3, rz]}
        rotation={[0, OVERLOOK.riderFacing, 0]}
        scale={[0.8, 2.6, 2.4]}
      />
      <mesh
        geometry={UNIT}
        material={MESA}
        position={[NAME.x, NAME.baseY / 2, NAME.z - 12]}
        scale={[NAME.mesaWidth, NAME.baseY, 20]}
      />
      {slabs.map((s) => (
        <mesh
          key={s.key}
          geometry={UNIT}
          material={SLAB}
          position={[s.x, s.y, NAME.z]}
          scale={[s.width, s.height, s.height * 0.3]}
        />
      ))}
    </>
  );
}

/** One slab for each word, laid out as `nameFit` sets the name for this window. */
function wordSlabs(aspect: number) {
  const fit = nameFit(WORDS, aspect);
  const h = fit.height;
  return fit.lines.flatMap((words, line) => {
    const total =
      words.reduce((n, w) => n + w.length * NAME.advance * h, 0) +
      (words.length - 1) * NAME.space * h;
    let x = NAME.x - total / 2;
    const y = NAME.baseY + (fit.lines.length - 1 - line) * h * (1 + NAME.lineGap) + h / 2;
    return words.map((w) => {
      const width = w.length * NAME.advance * h;
      const slab = { key: w, x: x + width / 2, y, width: width - 0.18 * h, height: h };
      x += width + NAME.space * h;
      return slab;
    });
  });
}
