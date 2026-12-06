/**
 * Contrast floor for the palettes.
 *
 * Every colour the app paints text with has to clear WCAG AA against every
 * surface it can land on. This is a real risk rather than a theoretical one:
 * the greys and the light-theme green all shipped below the line and had to be
 * corrected, so the floor is pinned here to stop the next colour tweak from
 * quietly dropping back under it.
 */

import { Theme, themes } from '../../src/theme';

/** WCAG 2.1 relative luminance. */
function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const linear = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Colours used to paint text, as opposed to borders or tints. */
const TEXT_TOKENS = [
  'text',
  'textMuted',
  'textFaint',
  'accent',
  'up',
  'down',
  'flat',
  'danger',
] as const satisfies readonly (keyof Theme)[];

/** Every background that text can sit on. */
const SURFACES = ['bg', 'surface', 'surfaceAlt'] as const satisfies readonly (keyof Theme)[];

// AA for body text. Nothing here is large enough to claim the 3:1 allowance:
// the biggest of these is a 13px change percentage.
const AA_NORMAL = 4.5;

// One case per colour/surface pair, so a failure names the pair rather than
// just the colour.
const PAIRS = Object.entries(themes).flatMap(([name, theme]) =>
  TEXT_TOKENS.flatMap((token) =>
    SURFACES.map((surface) => ({ name, theme, token, surface })),
  ),
);

it.each(PAIRS)('$name: $token on $surface clears AA', ({ theme, token, surface }) => {
  const ratio = contrast(theme[token] as string, theme[surface] as string);
  expect(ratio).toBeGreaterThanOrEqual(AA_NORMAL);
});

describe('text hierarchy', () => {
  // Lifting textFaint to pass AA once pushed it onto textMuted in the light
  // theme, collapsing two levels of secondary text into one. They have to stay
  // visibly apart, not merely both legible.
  it.each(Object.entries(themes))('%s keeps muted and faint apart', (_name, theme) => {
    const gap = Math.abs(luminance(theme.textMuted) - luminance(theme.textFaint));
    expect(gap).toBeGreaterThan(0.03);
  });
});
