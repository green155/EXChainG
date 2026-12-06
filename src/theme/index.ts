import { useColorScheme } from 'react-native';
import { useSettings } from '../store/settings';

export type Theme = {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentSoft: string;
  up: string;
  down: string;
  flat: string;
  danger: string;
  /** Per-asset-class accent, used for the small class badges. */
  classFiat: string;
  classCrypto: string;
  classMetal: string;
};

const dark: Theme = {
  dark: true,
  bg: '#0B0E14',
  surface: '#141922',
  surfaceAlt: '#1C2330',
  border: '#252D3B',
  text: '#F2F5FA',
  textMuted: '#93A1B8',
  // Lifted from #5D6B82, which sat at 3.3:1 on the card surface and so failed
  // WCAG AA for the 11-12px type it is used on.
  textFaint: '#7E8CA2',
  accent: '#4C8DFF',
  accentSoft: 'rgba(76,141,255,0.16)',
  up: '#2ECC8F',
  down: '#FF5C6C',
  flat: '#93A1B8',
  danger: '#FF5C6C',
  classFiat: '#4C8DFF',
  classCrypto: '#B478FF',
  classMetal: '#F0B429',
};

const light: Theme = {
  dark: false,
  bg: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF1F7',
  border: '#DDE3EC',
  text: '#0F1723',
  // Both greys moved down together: lifting textFaint to pass AA on white put
  // it almost on top of the old textMuted, which would have flattened the two
  // levels of secondary text into one.
  textMuted: '#4B5569',
  textFaint: '#5E6D86',
  accent: '#1564E8',
  accentSoft: 'rgba(21,100,232,0.10)',
  // The change percentage is the number this app exists to show, and at
  // #0F9D63 the green read 3.5:1 on a white card — below AA.
  up: '#0C7C4E',
  down: '#CF283A',
  flat: '#4B5569',
  danger: '#CF283A',
  classFiat: '#1564E8',
  classCrypto: '#7B3FE4',
  classMetal: '#B7791F',
};

/** Both palettes, exposed so the contrast test can check the real values. */
export const themes = { dark, light } as const;

export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = useSettings((s) => s.themePreference);
  const resolved = preference === 'system' ? system ?? 'dark' : preference;
  return resolved === 'light' ? light : dark;
}

/** Direction colour, honouring the green-up / red-up setting. */
export function useDirectionColor() {
  const theme = useTheme();
  const greenUp = useSettings((s) => s.greenUp);
  return (change: number | null | undefined): string => {
    if (change == null || !Number.isFinite(change) || Math.abs(change) < 0.0001) return theme.flat;
    const positive = change > 0;
    if (greenUp) return positive ? theme.up : theme.down;
    return positive ? theme.down : theme.up;
  };
}

export const radius = { sm: 8, md: 14, lg: 20, pill: 999 };
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

/**
 * Scaling cap for type that cannot reflow out of trouble.
 *
 * Body text should follow the system font size wherever it can, and most of
 * this app's does. These two are the exceptions. A rate and its change sit on
 * one line beside the pair they belong to, so past a point they stop growing
 * and start colliding; a 30px screen title at full scale eats the list it is
 * labelling. Both still scale, just not without limit.
 */
export const DENSE_SCALE = 1.4;
export const TITLE_SCALE = 1.4;
