import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ThemePreference = 'system' | 'light' | 'dark';

type SettingsState = {
  themePreference: ThemePreference;
  /** Auto-refresh while the Rates screen is open. */
  autoRefresh: boolean;
  /** Haptic tick when a rate updates on screen. */
  haptics: boolean;
  /** Colour direction: true = green up (Western), false = red up (East Asian). */
  greenUp: boolean;
  /**
   * The rocking motion on rows while the list is being edited.
   *
   * This is a setting rather than a reading of the system's reduce-motion
   * preference because that reading turned the feature off for someone who
   * had never asked for it: on Android the preference is the transition
   * animation scale, which battery saver sets to zero. The feature then did
   * not exist for them and nothing on screen said why. The system preference
   * is now shown next to this switch instead of acting behind it.
   */
  wiggle: boolean;
  setThemePreference: (value: ThemePreference) => void;
  setAutoRefresh: (value: boolean) => void;
  setHaptics: (value: boolean) => void;
  setGreenUp: (value: boolean) => void;
  setWiggle: (value: boolean) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'system',
      autoRefresh: true,
      haptics: true,
      greenUp: true,
      wiggle: true,
      setThemePreference: (themePreference) => set({ themePreference }),
      setAutoRefresh: (autoRefresh) => set({ autoRefresh }),
      setHaptics: (haptics) => set({ haptics }),
      setGreenUp: (greenUp) => set({ greenUp }),
      setWiggle: (wiggle) => set({ wiggle }),
    }),
    {
      name: 'exchaing.settings.v1',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
