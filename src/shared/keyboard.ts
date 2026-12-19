/**
 * True when a key press belongs to the browser or to a focused control, not to the game:
 * shortcuts such as Ctrl+R, and Enter/Space on a focused button (e.g. in the top bar).
 */
export function isReservedKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey) return true;
  const activates = e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space';
  return activates && e.target instanceof Element && e.target.closest('button, a, input, select') !== null;
}
