/** The keyboard controls, as the key list shows them (docs/world.md, "Controls"). */
export const KEY_LIST: readonly { keys: readonly string[]; does: string }[] = [
  { keys: ['1', '2', '3', '4'], does: 'Home, Career (the current role), Projects, Contact' },
  { keys: ['←', 'A'], does: 'Previous: back in time to the role before, or the previous project' },
  { keys: ['→', 'D'], does: 'Next: the role after this one, or the next project' },
  { keys: ['Esc'], does: 'Up one level: an item, then its section, then home' },
  { keys: ['H'], does: 'Home' },
  { keys: ['Tab'], does: 'Move between the links and buttons' },
  { keys: ['?'], does: 'Show this list' },
];

/** The other ways to move, listed under the keys. */
export const OTHER_WAYS: readonly string[] = [
  'Scroll, or swipe, to step through stops and projects. At home, scroll down to open the career.',
  'Click or tap a building, a wagon, a signpost arm or the telegraph office to open it.',
  'Drag with the mouse to look around a little.',
];
