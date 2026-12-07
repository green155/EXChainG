import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, PanResponder, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useSettings } from '../store/settings';

/**
 * A list whose rows can be dragged into a new order.
 *
 * Used only while editing, and deliberately so: the ordinary list stays a
 * FlatList and is not touched by any of this. Dragging shares its axis with
 * scrolling, which is the hard part of the problem, and confining it to edit
 * mode means a misbehaving drag cannot spoil reading rates.
 *
 * Built on PanResponder, like the swipe-to-delete, because the project
 * carries neither gesture-handler nor reanimated.
 *
 * Rows are absolutely positioned by index and nudged with transforms, so the
 * list needs them all the same height. It measures the first one rather than
 * assuming a number, which keeps it right when the system font grows.
 *
 * Dragging is a pointing gesture and invisible to a screen reader, so the
 * arrows stay. This is the quick way, not the only way.
 */

/**
 * How far a wiggling row travels sideways from centre, in dp.
 *
 * This is the amplitude people actually see; see the note on Wiggle for why
 * it carries the motion rather than the rotation does.
 *
 * Measured on a phone at 5dp: 31px peak to peak on a 1080px screen, which is
 * the 10dp it should be. That read as working but heavier than wanted, so the
 * travel came down and the rate went up to pay for it — see WIGGLE_HALF_MS.
 */
export const WIGGLE_SHIFT = 3.5;

/**
 * How far a wiggling row rocks from level, in degrees.
 *
 * Kept small on purpose: on something this wide, rotation past about two
 * degrees stops looking loose and starts looking like a seesaw.
 */
export const WIGGLE_DEGREES = 1.1;

/**
 * Half a wiggle, in milliseconds: centre to one side, or back again.
 *
 * Amplitude and rate are not independent. What makes a small movement
 * noticeable is how fast it happens, so trading one for the other keeps the
 * row about as easy to see while changing how it feels: wider and slower
 * reads as heavy, narrower and quicker as alert. Dropping the travel from 5dp
 * to 3.5 without this would have put the wiggle back towards the amplitudes
 * that went unnoticed, so the two were changed together and the tests check
 * the pair rather than either number alone.
 */
export const WIGGLE_HALF_MS = 90;

/** Hold this long on a row to pick it up. */
const PICK_UP_MS = 300;
/** Moving further than this before the hold completes means a scroll. */
const SCROLL_SLOP = 10;

export function DraggableRows<T>({
  data,
  keyExtractor,
  renderItem,
  onMove,
  onDraggingChange,
  gap = 0,
}: {
  data: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number, dragging: boolean) => ReactNode;
  onMove: (from: number, to: number) => void;
  /**
   * Raised while a row is held. The scroll view around this list has to stop
   * scrolling for the duration, or it takes the gesture back mid-drag.
   */
  onDraggingChange?: (dragging: boolean) => void;
  /** Vertical space between rows, matched to the list it replaces. */
  gap?: number;
}) {
  const haptics = useSettings((s) => s.haptics);

  const [rowHeight, setRowHeight] = useState(0);
  const [dragging, setDragging] = useState<number | null>(null);

  const slot = rowHeight + gap;

  // One offset per row. The dragged row follows the finger; the rest step
  // aside by exactly one slot.
  const offsets = useRef<Animated.Value[]>([]);
  if (offsets.current.length !== data.length) {
    offsets.current = data.map((_, i) => offsets.current[i] ?? new Animated.Value(0));
  }

  // Read inside the responder, which is created once and would otherwise
  // close over the first render's values.
  const live = useRef({ data, slot, onMove, haptics });
  live.current = { data, slot, onMove, haptics };

  const dragIndex = useRef<number | null>(null);
  const lastTarget = useRef<number | null>(null);

  /**
   * Which row the finger has held long enough to pick up.
   *
   * This list sits inside a scroll view, and a drag runs along the same axis
   * as a scroll, so the two cannot both read a plain downward swipe. A hold
   * separates them: swipe to scroll, hold to pick up. Nothing is claimed from
   * the scroll view until the hold completes.
   */
  const armed = useRef<number | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStart = useRef({ x: 0, y: 0 });

  const cancelHold = useCallback(() => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = null;
    if (armed.current !== null && dragIndex.current === null) {
      armed.current = null;
      setDragging(null);
      onDraggingChange?.(false);
    }
  }, [onDraggingChange]);

  const beginHold = useCallback(
    (index: number, x: number, y: number) => {
      touchStart.current = { x, y };
      if (holdTimer.current) clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        armed.current = index;
        setDragging(index);
        onDraggingChange?.(true);
        if (live.current.haptics) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        }
      }, PICK_UP_MS);
    },
    [onDraggingChange],
  );

  const targetFor = (from: number, dy: number) => {
    const { data: rows, slot: s } = live.current;
    if (s <= 0) return from;
    return Math.max(0, Math.min(rows.length - 1, from + Math.round(dy / s)));
  };

  /** Shift every row that the dragged one has passed over. */
  const layOut = useCallback((from: number, target: number) => {
    const { slot: s } = live.current;
    offsets.current.forEach((value, j) => {
      if (j === from) return;
      let shift = 0;
      if (j > from && j <= target) shift = -s;
      else if (j < from && j >= target) shift = s;
      Animated.spring(value, {
        toValue: shift,
        useNativeDriver: true,
        bounciness: 0,
        speed: 20,
      }).start();
    });
  }, []);

  // Built once per row position and kept. Handing a view a freshly built
  // responder on every render risks pulling it out from under a gesture that
  // is already in progress.
  const responders = useRef<ReturnType<typeof PanResponder.create>[]>([]);

  const makeResponder = (index: number) =>
    PanResponder.create({
      // Only once the row has been held. Before that the gesture belongs to
      // the scroll view, and claiming it would stop the list scrolling.
      onMoveShouldSetPanResponder: () => armed.current === index,
      onMoveShouldSetPanResponderCapture: () => armed.current === index,

      onPanResponderGrant: () => {
        dragIndex.current = index;
        lastTarget.current = index;
      },

      onPanResponderMove: (_, g) => {
        const from = dragIndex.current;
        if (from == null) return;
        offsets.current[from]?.setValue(g.dy);

        const target = targetFor(from, g.dy);
        if (target !== lastTarget.current) {
          lastTarget.current = target;
          layOut(from, target);
          // A tick each time the row crosses into a new slot, so the order
          // can be felt without watching it.
          if (live.current.haptics) Haptics.selectionAsync().catch(() => {});
        }
      },

      onPanResponderRelease: (_, g) => {
        const from = dragIndex.current;
        dragIndex.current = null;
        armed.current = null;
        setDragging(null);
        onDraggingChange?.(false);
        if (from == null) return;

        const target = targetFor(from, g.dy);
        // Clear every offset before the data reorders, or the rows would
        // animate from their shifted positions into their new ones.
        offsets.current.forEach((v) => v.setValue(0));
        lastTarget.current = null;
        if (target !== from) live.current.onMove(from, target);
      },

      onPanResponderTerminate: () => {
        dragIndex.current = null;
        lastTarget.current = null;
        armed.current = null;
        setDragging(null);
        onDraggingChange?.(false);
        offsets.current.forEach((v) =>
          Animated.spring(v, { toValue: 0, useNativeDriver: true }).start(),
        );
      },
    });

  const responderFor = (index: number) => {
    responders.current[index] ??= makeResponder(index);
    return responders.current[index];
  };

  const measure = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && Math.abs(h - rowHeight) > 0.5) setRowHeight(h);
  };

  // Before the first measurement the rows are laid out normally, which is
  // also what renders them so they can be measured.
  const positioned = rowHeight > 0;

  return (
    <View style={positioned ? { height: slot * data.length - gap } : undefined}>
      {data.map((item, index) => {
        const isDragged = dragging === index;
        return (
          <Animated.View
            key={keyExtractor(item, index)}
            testID={`draggable-row-${index}`}
            onLayout={index === 0 ? measure : undefined}
            // Touch events arrive whoever ends up owning the gesture, which
            // is what lets the hold be timed without taking it from the
            // scroll view first.
            onTouchStart={(e) =>
              beginHold(index, e.nativeEvent.pageX, e.nativeEvent.pageY)
            }
            onTouchMove={(e) => {
              if (armed.current !== null) return;
              const { pageX, pageY } = e.nativeEvent;
              const moved =
                Math.abs(pageX - touchStart.current.x) +
                Math.abs(pageY - touchStart.current.y);
              // Moving before the hold completes means a scroll, not a pick-up.
              if (moved > SCROLL_SLOP) cancelHold();
            }}
            onTouchEnd={cancelHold}
            onTouchCancel={cancelHold}
            {...responderFor(index).panHandlers}
            style={[
              positioned && { position: 'absolute', left: 0, right: 0, top: index * slot },
              !positioned && index > 0 && { marginTop: gap },
              {
                transform: [{ translateY: offsets.current[index] ?? new Animated.Value(0) }],
                // The dragged row rides above the others.
                zIndex: isDragged ? 2 : 1,
                elevation: isDragged ? 6 : 0,
              },
            ]}
          >
            <Wiggle index={index} paused={isDragged}>
              {renderItem(item, index, isDragged)}
            </Wiggle>
          </Animated.View>
        );
      })}
    </View>
  );
}

/**
 * The small rocking motion that says a row can be picked up.
 *
 * Amplitude is the whole difference between this reading as an invitation and
 * not reading at all, and it has been got wrong twice by reasoning about the
 * wrong axis. Rotation is the obvious way to jiggle an app icon, but an icon
 * is a small square and a row is a wide bar: rotating a bar moves its middle
 * hardly at all, and the corners that do move have no straight edge nearby to
 * be seen against. 0.55 degrees moved the far edge of a 330dp row about 1.6dp
 * and read as nothing at all; 1.4 degrees moved it about 4dp and still read as
 * almost nothing.
 *
 * So the carrying signal here is the sideways travel, which moves the whole
 * row at once and is seen against the screen edge, and the rotation is what
 * keeps it from reading as a flat slide. The numbers below are in that order
 * of importance, and SHIFT is the one to change first if this ever needs to be
 * more or less insistent.
 *
 * Phase is derived from the index so neighbours are out of step; in unison it
 * reads as the whole list vibrating rather than each row being loose. Only the
 * row under the finger holds still, since it is already following the finger;
 * an earlier version stilled the whole list for the length of a drag, so the
 * one moment someone is most likely to be watching closely was the one moment
 * nothing moved.
 *
 * Both transforms sit on their own view and are driven natively, so they
 * compose with the JS-driven translation on the view outside.
 */
function Wiggle({
  index,
  paused,
  children,
}: {
  index: number;
  paused: boolean;
  children: ReactNode;
}) {
  const t = useRef(new Animated.Value(0)).current;
  // A setting, not the system's reduce-motion preference: see the note on
  // `wiggle` in the settings store for why that preference is shown to the
  // person rather than acted on here.
  const enabled = useSettings((s) => s.wiggle);
  const still = paused || !enabled;

  useEffect(() => {
    if (still) {
      t.stopAnimation();
      Animated.timing(t, { toValue: 0, duration: 90, useNativeDriver: true }).start();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: WIGGLE_HALF_MS, useNativeDriver: true }),
        Animated.timing(t, { toValue: -1, duration: WIGGLE_HALF_MS, useNativeDriver: true }),
      ]),
    );
    // A third of a half-swing apart, so neighbours stay out of step as the
    // rate changes rather than at some duration this was once tuned against.
    const delay = setTimeout(() => loop.start(), (index % 3) * (WIGGLE_HALF_MS / 3));
    return () => {
      clearTimeout(delay);
      loop.stop();
    };
  }, [still, index, t]);

  const rotate = t.interpolate({
    inputRange: [-1, 1],
    outputRange: [`-${WIGGLE_DEGREES}deg`, `${WIGGLE_DEGREES}deg`],
  });
  const translateX = t.interpolate({
    inputRange: [-1, 1],
    outputRange: [-WIGGLE_SHIFT, WIGGLE_SHIFT],
  });

  return (
    <Animated.View style={{ transform: [{ rotate }, { translateX }] }}>{children}</Animated.View>
  );
}
