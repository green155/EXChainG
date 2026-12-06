import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { radius, spacing, useTheme } from '../theme';

/**
 * Transient bar offering to undo the last removal.
 *
 * Swipe is easy to trigger by accident while scrolling a list, so the delete
 * it performs has to be reversible for a moment afterwards. Confirming every
 * swipe instead would undo the point of the gesture.
 *
 * The bar sits above the tab bar inside the screen, not over it, so the tabs
 * stay reachable while it is up.
 */

/** Long enough to notice and reach, short enough not to linger. */
const VISIBLE_MS = 6000;

export function UndoBar({
  message,
  onUndo,
  onDismiss,
}: {
  /** Null hides the bar. Changing it restarts the timer. */
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const shown = useRef(new Animated.Value(0)).current;

  const visible = message != null;

  useEffect(() => {
    Animated.timing(shown, {
      toValue: visible ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();

    if (!visible) return;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
    // `message` rather than `visible`, so a second removal restarts the clock.
  }, [message, visible, shown, onDismiss]);

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.bar,
        {
          backgroundColor: theme.surfaceAlt,
          borderColor: theme.border,
          opacity: shown,
          transform: [
            { translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) },
          ],
        },
      ]}
    >
      <Text style={[styles.message, { color: theme.text }]} numberOfLines={1}>
        {message}
      </Text>
      <Pressable
        onPress={onUndo}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Undo the removal"
        style={styles.action}
      >
        <Text style={[styles.actionText, { color: theme.accent }]}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.sm,
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  message: { flex: 1, fontSize: 14, fontWeight: '500' },
  action: {
    minHeight: 44,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  actionText: { fontSize: 15, fontWeight: '700' },
});
