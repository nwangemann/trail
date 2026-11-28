import { useEffect, useMemo } from 'react';
import { MeshBasicMaterial, MeshLambertMaterial, type Material } from 'three';
import { figureLayout } from '../core/figure.ts';
import { CONFIG } from '../core/config.ts';

/**
 * The materials of one figure and everything it wears or rides, kept together so the whole of
 * it can fade in and out as one (`setOpacity`). Each figure has its own set.
 */
export interface FigureMaterials {
  skin: MeshLambertMaterial;
  ink: MeshLambertMaterial;
  /** Lit, coloured per vertex: the kit and the horse (`build.ts` geometry). */
  kit: MeshLambertMaterial;
  /** Unlit, coloured per vertex: lantern glass. */
  glow: MeshBasicMaterial;
  all: readonly Material[];
}

export function useFigureMaterials(): FigureMaterials {
  const materials = useMemo<FigureMaterials>(() => {
    const f = figureLayout(CONFIG.character.radius, CONFIG.character.height);
    const skin = new MeshLambertMaterial({ color: f.skin.color });
    const ink = new MeshLambertMaterial({ color: f.ink.color });
    const kit = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const glow = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    return { skin, ink, kit, glow, all: [skin, ink, kit, glow] };
  }, []);
  useEffect(() => () => materials.all.forEach((m) => m.dispose()), [materials]);
  return materials;
}

/** Shows the figure at `opacity` (0 to 1). Fully shown, its materials are plain opaque ones. */
export function setOpacity(materials: FigureMaterials, opacity: number): void {
  const solid = opacity > 0.995;
  for (const m of materials.all) {
    if (m.transparent === solid) {
      m.transparent = !solid;
      m.needsUpdate = true;
    }
    m.opacity = solid ? 1 : opacity;
  }
}
