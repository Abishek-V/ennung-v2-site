// EnNunG line icons: inner SVG markup for a 24x24 viewBox.
// Wrap in <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"
// stroke-linecap="round" stroke-linejoin="round">…</svg>.
export const ICONS: Record<string, string> = {
  "mic-wave": "<rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M6 11a6 6 0 0 0 12 0M12 17v3.5M2.8 10v3M21.2 10v3\"/>",
  "notch": "<rect x=\"2.8\" y=\"4\" width=\"18.4\" height=\"15\" rx=\"3\"/><path d=\"M8.5 4v.6a2 2 0 0 0 2 2h3a2 2 0 0 0 2-2V4\"/><rect x=\"8\" y=\"10\" width=\"8\" height=\"3.6\" rx=\"1.8\"/>",
  "shield-levels": "<path d=\"M12 3l7 2.8v5.6c0 4.4-2.9 7.9-7 9.6-4.1-1.7-7-5.2-7-9.6V5.8z\"/><path d=\"M9 15v-1.5M12 15v-4M15 15v-6.5\"/>",
  "floppy-disk": "<path d=\"M4 6.5A2.5 2.5 0 0 1 6.5 4h10.2L20 7.3v10.2a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5z\"/><path d=\"M8 4v4h7V4M13 5.6v.8M7.5 20v-4.5a1.5 1.5 0 0 1 1.5-1.5h6a1.5 1.5 0 0 1 1.5 1.5V20\"/>",
  "terminal": "<rect x=\"2.8\" y=\"4.5\" width=\"18.4\" height=\"15\" rx=\"3.5\"/><path d=\"M7 10l3 2-3 2M12.5 15.2h4.5\"/>",
  "wifi-off": "<path d=\"M2.5 9a13.5 13.5 0 0 1 19 0M5.5 12.4a9 9 0 0 1 13 0M8.6 15.7a4.6 4.6 0 0 1 6.8 0M12 19.2h.01M3.5 3.5l17 17\"/>",
  "option-key": "<path d=\"M3 7h5.2l7.4 10H21M14.2 7H21\"/>",
  "eye": "<path d=\"M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z\"/><rect x=\"10.4\" y=\"8.8\" width=\"3.2\" height=\"6.4\" rx=\"1.6\"/>",
  "hold-ring": "<path d=\"M12 3.5A8.5 8.5 0 1 1 3.5 12\"/><path d=\"M15.4 9v3.1H8.8M10.8 10.1l-2 2 2 2\"/>",
  "menu-bar": "<rect x=\"2.8\" y=\"3.5\" width=\"18.4\" height=\"5\" rx=\"2.5\"/><path d=\"M17.3 6h.01M5.6 6h3\"/><rect x=\"10.5\" y=\"11\" width=\"10.7\" height=\"9.5\" rx=\"2.5\"/><path d=\"M13.2 14.4h5.3M13.2 17.2h3.2\"/>",
  "lock": "<path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/><rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"3\"/><path d=\"M12 14.6v2.6\"/>",
  "trash": "<path d=\"M4 6.8h16M9.4 6.8V5a1.5 1.5 0 0 1 1.5-1.5h2.2A1.5 1.5 0 0 1 14.6 5v1.8M6 6.8l.8 11.4a2.5 2.5 0 0 0 2.5 2.3h5.4a2.5 2.5 0 0 0 2.5-2.3L18 6.8M10 10.8v5.8M14 10.8v5.8\"/>",
  "undo": "<path d=\"M8.5 5L4.5 9l4 4M4.5 9h10a5 5 0 0 1 0 10H11\"/>",
  "code": "<path d=\"M8 7l-5 5 5 5M16 7l5 5-5 5M13.6 5l-3.2 14\"/>",
  "play": "<rect x=\"2.8\" y=\"6\" width=\"18.4\" height=\"12\" rx=\"6\"/><path d=\"M10.4 9.6v4.8l4-2.4z\"/>",
  "check-capsule": "<rect x=\"2.8\" y=\"6\" width=\"18.4\" height=\"12\" rx=\"6\"/><path d=\"M8.6 12.2l2.3 2.3 4.6-4.7\"/>",
};

export type IconName = keyof typeof ICONS;
