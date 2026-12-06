import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ReactNode, useRef } from 'react';
import { Animated, LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useSettings } from '../store/settings';
import { radius, spacing, useTheme } from '../theme';

/**
 * Swipe a row left to delete it.
 *
 * Built on PanResponder rather than react-native-gesture-handler: the app
 * carries neither gesture-handler nor reanimated today, and pulling both in,
 * with the babel plugin and root view they need, is a lot of native surface to
 * add for one gesture on one kind of row.
 *
 * The animation is JS-driven. A native driver cannot be fed by PanResponder
 * anyway, and this matches the flash animation already in PairCard.
 *
 * Swipe is an addition, not a replacement: it is invisible to a screen reader
 * and undiscoverable until tried, so the Edit-mode remove button stays as the
 * route that is labelled and reachable without the gesture.
 */

/** How far left the row must travel before releasing it deletes. */
const THRESHOLD_FRACTION = 0.3;
const MIN_THRESHOLD = 88;
/** A flick deletes even when short of the distance. */
const FLICK_VELOCITY = -0.6;

export function SwipeableRow({
  children,
  onDelete,
  deleteLabel = 'Delete',
  enabled = true,
  cornerRadius = radius.lg,
}: {
  children: ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
  enabled?: boolean;
  /**
   * Corner radius of the revealed backdrop. Rows that are cards of their own
   * want the card radius; rows stacked inside one card want none, or the
   * backdrop shows rounded corners against square neighbours.
   */
  cornerRadius?: number;
}) {
  const theme = useTheme();
  const haptics = useSettings((s) => s.haptics);

  const translateX = useRef(new Animated.Value(0)).current;
  const width = useRef(0);
  // Whether the drag has already passed the point of no return, so the tick
  // fires once on crossing rather than on every frame beyond it.
  const armed = useRef(false);

  const threshold = () => Math.max(MIN_THRESHOLD, width.current * THRESHOLD_FRACTION);

  const responder = useRef(
    PanResponder.create({
      // Claim the gesture only once it is clearly horizontal, otherwise the
      // list can no longer be scrolled past this row.
      onMoveShouldSetPanResponder: (_, g) =>
        enabled && Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,

      onPanResponderMove: (_, g) => {
        // Left only. Rightward drag would reveal nothing.
        const dx = Math.min(0, g.dx);
        translateX.setValue(dx);

        const past = -dx >= threshold();
        if (past !== armed.current) {
          armed.current = past;
          if (past && haptics) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          }
        }
      },

      onPanResponderRelease: (_, g) => {
        const shouldDelete = -g.dx >= threshold() || g.vx <= FLICK_VELOCITY;
        armed.current = false;

        if (shouldDelete) {
          // Carry the row the rest of the way out before it leaves the list,
          // so the gap closing is the only motion the eye has to follow.
          Animated.timing(translateX, {
            toValue: -(width.current || 400),
            duration: 160,
            useNativeDriver: false,
          }).start(() => {
            onDelete();
            translateX.setValue(0);
          });
          return;
        }

        Animated.spring(translateX, {
          toValue: 0,
          bounciness: 6,
          useNativeDriver: false,
        }).start();
      },

      onPanResponderTerminate: () => {
        armed.current = false;
        Animated.spring(translateX, { toValue: 0, useNativeDriver: false }).start();
      },
    }),
  ).current;

  const onLayout = (e: LayoutChangeEvent) => {
    width.current = e.nativeEvent.layout.width;
  };

  // The backdrop only appears once the row has actually moved, so a row at
  // rest shows no stray colour at its edge.
  const backdropOpacity = translateX.interpolate({
    inputRange: [-MIN_THRESHOLD, -1, 0],
    outputRange: [1, 0.35, 0],
    extrapolate: 'clamp',
  });

  return (
    <View onLayout={onLayout} style={[styles.root, { borderRadius: cornerRadius }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.backdrop,
          { backgroundColor: theme.danger, opacity: backdropOpacity, borderRadius: cornerRadius },
        ]}
      >
        <Ionicons name="trash-outline" size={20} color="#fff" />
        <Text style={styles.backdropText}>{deleteLabel}</Text>
      </Animated.View>

      <Animated.View style={{ transform: [{ translateX }] }} {...responder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden' },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingRight: spacing.lg,
  },
  backdropText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
