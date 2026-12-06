import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getAsset } from '../domain/assets';

/** Targets shown on first launch — one of each class, so the range is obvious. */
export const DEFAULT_TARGETS = ['EUR', 'GBP', 'JPY', 'BTC', 'XAU'];

type ConverterState = {
  base: string;
  targets: string[];
  /**
   * Make `id` the base currency.
   *
   * If it is already a target, the outgoing base takes its slot rather than
   * being dropped: tapping EUR while converting from USD leaves you converting
   * USD-from-EUR with the list otherwise intact, and tapping again undoes it.
   */
  setBase: (id: string) => void;
  addTarget: (id: string) => void;
  removeTarget: (id: string) => void;
  /** Put a target back where it was. Used to undo a removal. */
  insertTarget: (id: string, index: number) => void;
  /** Reorder the target list. */
  moveTarget: (from: number, to: number) => void;
  reset: () => void;
};

export const useConverter = create<ConverterState>()(
  persist(
    (set) => ({
      base: 'USD',
      targets: DEFAULT_TARGETS,

      setBase: (id) =>
        set((state) => {
          if (id === state.base) return state;
          const index = state.targets.indexOf(id);
          if (index === -1) {
            // Not currently a target; just swap the base and keep the list.
            return { base: id, targets: state.targets.filter((t) => t !== id) };
          }
          const targets = [...state.targets];
          targets[index] = state.base;
          return { base: id, targets };
        }),

      addTarget: (id) =>
        set((state) =>
          state.targets.includes(id) || id === state.base
            ? state
            : { targets: [...state.targets, id] },
        ),

      removeTarget: (id) => set((state) => ({ targets: state.targets.filter((t) => t !== id) })),

      moveTarget: (from, to) =>
        set((state) => {
          if (from === to) return state;
          const targets = [...state.targets];
          if (from < 0 || from >= targets.length || to < 0 || to >= targets.length) return state;
          const [moved] = targets.splice(from, 1);
          targets.splice(to, 0, moved);
          return { targets };
        }),

      // Restores position rather than appending, so undoing a removal leaves
      // the list exactly as it was.
      insertTarget: (id, index) =>
        set((state) => {
          if (state.targets.includes(id) || id === state.base) return state;
          const targets = [...state.targets];
          targets.splice(Math.max(0, Math.min(index, targets.length)), 0, id);
          return { targets };
        }),

      reset: () => set({ base: 'USD', targets: DEFAULT_TARGETS }),
    }),
    {
      name: 'exchaing.converter.v1',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Drop assets that left the catalog, plus any duplicate of the base.
        const seen = new Set<string>();
        const targets = state.targets.filter((id) => {
          if (seen.has(id) || id === state.base || !getAsset(id)) return false;
          seen.add(id);
          return true;
        });
        const base = getAsset(state.base) ? state.base : 'USD';
        if (targets.length !== state.targets.length || base !== state.base) {
          useConverter.setState({ base, targets });
        }
      },
    },
  ),
);
