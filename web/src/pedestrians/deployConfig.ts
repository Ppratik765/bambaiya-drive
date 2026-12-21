export const DEFAULT_ISSUE_REPORT_URL = 'https://github.com/Ppratik765/bambaiya-drive/issues/new';

/**
 * Strip trailing slashes from a URL or path prefix without touching protocol slashes.
 */
function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

/**
 * Resolve the world asset base URL with priority:
 * 1. Explicit `?world=` query parameter (full http/https URL or local dir name like `world` / `world-fixture`)
 * 2. `VITE_WORLD_BASE_URL` environment variable
 * 3. Build-time default directory (`/world` or `/world-fixture`)
 */
export function resolveWorldBaseUrl(
  search: string,
  envBaseUrl?: string,
  defaultDir = 'world-fixture',
): string {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const queryWorld = params.get('world')?.trim();

  if (queryWorld) {
    if (/^https?:\/\//i.test(queryWorld)) {
      return trimTrailingSlash(queryWorld);
    }
    const clean = queryWorld.replace(/^\/+/, '');
    return `/${trimTrailingSlash(clean)}`;
  }

  const cleanEnv = envBaseUrl?.trim();
  if (cleanEnv) {
    if (/^https?:\/\//i.test(cleanEnv)) {
      return trimTrailingSlash(cleanEnv);
    }
    const clean = cleanEnv.replace(/^\/+/, '');
    return `/${trimTrailingSlash(clean)}`;
  }

  const cleanDefault = defaultDir.replace(/^\/+/, '');
  return `/${trimTrailingSlash(cleanDefault)}`;
}

/**
 * Derive the sibling `/map` base URL from a resolved world base URL.
 * - `https://cdn.example.com/world` -> `https://cdn.example.com/map`
 * - `https://cdn.example.com`       -> `https://cdn.example.com/map`
 * - `/world` or `/world-fixture`    -> `/map`
 */
export function resolveMapBaseUrl(worldBaseUrl: string): string {
  const trimmed = trimTrailingSlash(worldBaseUrl.trim());
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const pathParts = parsed.pathname.split('/').filter(Boolean);
      if (pathParts.length > 0 && /^world(-fixture)?$/i.test(pathParts[pathParts.length - 1]!)) {
        pathParts.pop();
      }
      pathParts.push('map');
      parsed.pathname = `/${pathParts.join('/')}`;
      return trimTrailingSlash(parsed.toString());
    } catch {
      return '/map';
    }
  }
  return '/map';
}
