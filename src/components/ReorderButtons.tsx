import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSettings } from '../store/settings';
import { radius, spacing, useTheme } from '../theme';

/**
 * Up and down arrows for moving a row within its list.
 *
 * Arrows rather than drag-to-reorder. Dragging would need a gesture library
 * the project does not carry, would have to share the row with the swipe that
 * already deletes it, and is invisible to a screen reader. Two labelled
 * buttons are none of those things.
 *
 * They sit side by side rather than stacked: a 44pt target cannot be stacked
 * twice inside a list row, and stacking them with padded hit areas would make
 * the two overlap and a tap ambiguous.
 */

/** 40pt of button plus 2pt of slop each side reaches the 44pt minimum. */
const SLOP = { top: 6, bottom: 6, left: 2, right: 2 };

export function ReorderButtons({
  onUp,
  onDown,
  canUp,
  canDown,
  label,
}: {
  onUp: () => void;
  onDown: () => void;
  canUp: boolean;
  canDown: boolean;
  /** What is being moved, for the screen reader: "EUR/USD". */
  label: string;
}) {
  const theme = useTheme();
  const haptics = useSettings((s) => s.haptics);

  const press = (action: () => void, enabled: boolean) => () => {
    if (!enabled) return;
    if (haptics) Haptics.selectionAsync().catch(() => {});
    action();
  };

  const arrow = (dir: 'up' | 'down', enabled: boolean, action: () => void) => (
    <Pressable
      onPress={press(action, enabled)}
      disabled={!enabled}
      hitSlop={SLOP}
      accessibilityRole="button"
      accessibilityLabel={`Move ${label} ${dir}`}
      accessibilityState={{ disabled: !enabled }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed && enabled ? theme.accentSoft : theme.surfaceAlt,
          opacity: enabled ? 1 : 0.35,
        },
      ]}
    >
      <Ionicons
        name={dir === 'up' ? 'chevron-up' : 'chevron-down'}
        size={18}
        color={enabled ? theme.accent : theme.textFaint}
      />
    </Pressable>
  );

  return (
    <View style={styles.row}>
      {arrow('up', canUp, onUp)}
      {arrow('down', canDown, onDown)}
    </View>
  );
}

const styles = StyleSheet.create({
  // The gap keeps the two slop areas from meeting.
  row: { flexDirection: 'row', gap: spacing.sm },
  button: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
