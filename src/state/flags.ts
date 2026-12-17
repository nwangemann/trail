/**
 * Switches read once from the address's query, for work that is being tried beside the site as
 * it stands: `?overlook` makes home the overlook on the rim.
 */
const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

export const OVERLOOK_ON = params?.has('overlook') ?? false;
