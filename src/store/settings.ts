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
   * A setting rather than a reading of the system's reduce-motion preference.
   * Not because that reading was ever shown to misfire here — it was blamed
   * for an invisible wiggle that turned out to be merely too small — but
   * because on Android the preference is the transition animation scale, which
   * battery saver and several makers' power modes set to zero. It therefore
   * answers "is this phone saving power" at least as often as "does this
   * person want less movement", which is too weak a signal to switch a
   * feature off behind someone's back. The preference is shown beside this
   * switch instead, so turning it off stays the person's own choice.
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
