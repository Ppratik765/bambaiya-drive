/**
 * Automated/direct-link URL flags bypass the interactive title screen
 * so Playwright benches, bookmarks, autodrive routes, and radio-demo start immediately.
 */
export function shouldBypassTitleScreen(search: string): boolean {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  return (
    params.has('bench') ||
    params.has('bm') ||
    params.has('autodrive') ||
    params.has('radio-demo') ||
    params.get('bypassTitle') === '1' ||
    params.get('autostart') === '1'
  );
}
