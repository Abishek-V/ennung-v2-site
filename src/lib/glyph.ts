/** The EnNunG mark: a rounded capsule with an N inside, stroked in currentColor. */
export function markSvg(width = 22, cls = ""): string {
  const height = Math.round((width * 12) / 20 * 10) / 10;
  const c = cls ? ` class="${cls}"` : "";
  return (
    `<svg${c} width="${width}" height="${height}" viewBox="0 0 20 12" fill="none" ` +
    `stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" ` +
    `aria-hidden="true" focusable="false">` +
    `<rect x=".7" y=".7" width="18.6" height="10.6" rx="5.3"/>` +
    `<path d="M7.4 8.4V3.6l5.2 4.8V3.6"/></svg>`
  );
}
