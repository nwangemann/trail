/**
 * Every colour in the world and the interface, in one place. The scene is dusk: a warm band at
 * the horizon under a cooling sky, dark silhouettes, and firelight as the one bright accent.
 * Hex strings, so both three.js (`new Color(hex)`) and CSS can use them.
 */
export const PALETTE = {
  /** Sky gradient, from the horizon up. */
  skyHorizon: '#ffb25e',
  skyLow: '#f2674a',
  skyMid: '#7d3f7a',
  skyHigh: '#1c1f4a',
  sun: '#ffd9a0',
  /** The light the sky casts on the ground: a pale tint of the upper sky. */
  skyLight: '#a99ad6',
  star: '#fff4e0',
  /** Golden hour, seen from the rim: the sun's own disc, and clouds lit from beneath. */
  sunDisc: '#fff3cf',
  cloudGold: '#ffc66e',
  cloudRose: '#ff7d68',
  cloudDusk: '#a04f86',

  /** Ground and far scenery. Mesas are flat silhouettes, darker when nearer. */
  sand: '#5a3b33',
  sandLit: '#b8683f',
  mesaFar: '#6b3a55',
  mesaNear: '#3a2238',
  /** The top of a mesa, seen from above: the last light lies along it. */
  mesaTop: '#8c4a4e',
  /** The rim rock under the overlook, the darkest thing in its view. */
  rimRock: '#1f1524',
  /** Its top and the tops of its ledges and blocks, which hold a little of the last light. */
  rimTop: '#33213a',
  /**
   * The name on the horizon: rock that holds the sunset, amber at a letter's foot, rose (`nameSide`,
   * also its sides) above it and dusk at its head, and the light on and round its edges.
   */
  nameFoot: '#f5a04a',
  nameHead: '#a04f86',
  nameSide: '#ff7d68',
  nameRim: '#ffe3a3',
  /** The river, holding the colour of the low sky. */
  river: '#ffb877',

  /** Things: wood, canvas, plants, the figure. */
  wood: '#4a3028',
  woodLit: '#8a5a3c',
  canvas: '#e8d9bf',
  cactus: '#3f6b4f',
  window: '#ffc977',

  /** The figure: elemental's warm off-white skin, and its eyes. */
  figure: '#f5ead6',
  figureEye: '#11151c',

  /** Fire and its light. */
  fireCore: '#fff1c2',
  fire: '#ff9a3c',
  ember: '#ff5a1f',

  /** Interface: panels and text over the scene. Text on panel passes WCAG AA. */
  panel: '#1b1526',
  panelEdge: '#4a3a52',
  text: '#f6ecdd',
  textMuted: '#c9b8a8',
  accent: '#ffb25e',
} as const;

export type PaletteKey = keyof typeof PALETTE;

/** The figure's colours under the names solar and elemental use (`core/figure.ts`). */
export const CHARACTER_COLOR = PALETTE.figure;
export const EYE_COLOR = PALETTE.figureEye;

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of a `#rrggbb` colour (WCAG 2). */
export function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** WCAG contrast ratio between two `#rrggbb` colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * How opaque the `panel` colour is behind text laid straight over the scene (the home title
 * block). High enough that `text` passes WCAG AA over the brightest thing the scene can show.
 * `styles/page.css` repeats it as `--scrim`.
 */
export const SCRIM_ALPHA = 0.8;

/** The `#rrggbb` colour seen when `top` at opacity `alpha` lies over `under` (sRGB blending, as CSS does). */
export function over(top: string, alpha: number, under: string): string {
  const t = Number.parseInt(top.slice(1), 16);
  const u = Number.parseInt(under.slice(1), 16);
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const c = Math.round(((t >> shift) & 255) * alpha + ((u >> shift) & 255) * (1 - alpha));
    out |= c << shift;
  }
  return `#${out.toString(16).padStart(6, '0')}`;
}
