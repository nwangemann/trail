/**
 * Switches read once from the address's query, for work that is being tried beside the site as
 * it stands: `?overlook` makes home the overlook on the rim, and `?name=` picks how the name
 * on the horizon is drawn.
 */
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

export const OVERLOOK_ON = params?.has('overlook') ?? false;

export const NAME_STYLES = ['monument', 'sky', 'rays'] as const;
export type NameStyle = (typeof NAME_STYLES)[number];

const asked = params?.get('name');
export const NAME_STYLE: NameStyle = NAME_STYLES.find((s) => s === asked) ?? 'monument';

/** `?fx` adds the screen passes (rays and bloom) to the overlook. */
export const FX_ON = params?.has('fx') ?? false;
