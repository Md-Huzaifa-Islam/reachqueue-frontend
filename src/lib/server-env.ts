/** Server-only settings, read at runtime so one image works anywhere. */
export const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4050';
/** The API as the browser reaches it (Bull Board link). */
export const PUBLIC_API_URL = process.env.PUBLIC_API_URL ?? 'http://localhost:4050';
