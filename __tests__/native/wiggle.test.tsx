/**
 * The edit-mode wiggle.
 *
 * It has now been reported as not working three times: once at 0.55 degrees
 * with no sideways travel, once because the animation was held back until the
 * reduce-motion preference had been read while a failed read was swallowed so
 * nothing ever moved, and once at 1.4 degrees with 1.5dp of travel, which did
 * run and simply could not be seen.
 *
 * Twice out of three the amplitude was the fault, and the middle one was the
 * only real condition bug — but on the third report that condition was blamed
 * again, because a silent condition is the first thing anyone suspects. It no
 * longer decides anything: rows animate whatever the preference says, a switch
 * in Settings stops them, and the amplitude is pinned further down.
 */

import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import {
  DraggableRows,
  WIGGLE_DEGREES,
  WIGGLE_HALF_MS,
  WIGGLE_SHIFT,
} from '../../src/components/DraggableRows';
import { useSettings } from '../../src/store/settings';

const rows = () => (
  <DraggableRows
    data={['a', 'b', 'c']}
    keyExtractor={(s) => s}
    onMove={() => {}}
    renderItem={(s) => <Text>{s}</Text>}
  />
);

/**
 * Watch the loops, keeping the real ones running.
 *
 * Rows animate by default now, so "went still" means the loop was stopped
 * rather than never created.
 */
function watchLoops() {
  const original = Animated.loop;
  const stops: jest.Mock[] = [];

  jest.spyOn(Animated, 'loop').mockImplementation((...args) => {
    const anim = original(...(args as Parameters<typeof Animated.loop>));
    const realStop = anim.stop.bind(anim);
    anim.stop = jest.fn(realStop);
    stops.push(anim.stop as jest.Mock);
    return anim;
  });

  return {
    get started() {
      return stops.length;
    },
    get stoppedCount() {
      return stops.filter((s) => s.mock.calls.length > 0).length;
    },
    get allStopped() {
      return stops.length > 0 && stops.every((s) => s.mock.calls.length > 0);
    },
    /**
     * Nothing is moving — whether because no loop was built or because every
     * one built has been stopped. Switched off from the first render there is
     * nothing to stop, so asking only about stops would read as "still
     * animating".
     */
    get nothingRunning() {
      return stops.every((s) => s.mock.calls.length > 0);
    },
    wasStopped: (i: number) => stops[i]?.mock.calls.length > 0,
  };
}

/** Render, let the asynchronous preference read land, then run the timers. */
async function mountAndSettle() {
  const view = render(rows());
  await act(async () => {
    jest.advanceTimersByTime(300);
  });
  return view;
}

describe('wiggle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useSettings.setState({ wiggle: true, haptics: false });
  });
  // The store is reset in beforeEach rather than here: by then the previous
  // test's tree has been unmounted, so setting it does not re-render anything
  // outside act().
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('animates every row once editing begins', async () => {
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.started).toBeGreaterThanOrEqual(3);
    expect(loops.allStopped).toBe(false);
  });

  it('goes still when the switch in Settings is off', async () => {
    useSettings.setState({ wiggle: false });
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.nothingRunning).toBe(true);
  });

  // One case per way the system preference can behave. None of them may reach
  // the animation: that reading is the bug this feature keeps dying of, and it
  // now only chooses the wording of a hint in Settings.
  const preferences: [string, () => void][] = [
    ['says nothing is wrong', () => mockPreference.resolve(false)],
    ['asks for less motion', () => mockPreference.resolve(true)],
    ['cannot be read', () => mockPreference.reject()],
    ['never answers', () => mockPreference.hang()],
  ];

  const mockPreference = {
    resolve: (value: boolean) =>
      jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(value),
    reject: () =>
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockRejectedValue(new Error('unavailable')),
    hang: () =>
      jest
        .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
        .mockReturnValue(new Promise<boolean>(() => {})),
  };

  preferences.forEach(([name, mock]) => {
    it(`keeps animating when the device ${name}`, async () => {
      mock();
      const loops = watchLoops();

      await mountAndSettle();

      expect(loops.started).toBeGreaterThanOrEqual(3);
      expect(loops.allStopped).toBe(false);
    });
  });

  /**
   * A tripwire on how noticeable the motion is, and openly nothing more.
   *
   * It cannot see pixels: the animation is driven natively, so the transform
   * in the rendered tree stays at rest no matter how long the timers run, and
   * no assertion from here can tell a visible wiggle from an invisible one.
   * What it can do is remember the settings that shipped and were reported as
   * not visible, so that later tuning cannot quietly arrive back at them.
   *
   * What it checks is speed, not amplitude, because amplitude alone is not
   * what makes a small movement noticeable: a row can be made to travel less
   * as long as it travels faster, and that trade has already been asked for
   * once. A floor under amplitude alone would have forbidden it; a floor under
   * speed alone would allow a twitch too small to see however fast it is. So
   * both are pinned, loosely enough to leave the feel open and tightly enough
   * to exclude every setting known to have failed.
   */
  describe('how noticeable the motion is', () => {
    /** Roughly a row on a 360dp-wide phone, less the screen margins. */
    const ROW_WIDTH = 330;
    const edgeLift = (deg: number) => (ROW_WIDTH / 2) * Math.tan((deg * Math.PI) / 180);
    /** How far the end of a row moves from centre, travel plus rocking. */
    const reach = (shift: number, deg: number) => shift + edgeLift(deg);
    /** dp per second on the way out, which is what the eye is caught by. */
    const speed = (shift: number, deg: number, halfMs: number) =>
      reach(shift, deg) / (halfMs / 1000);

    // Every configuration that was shipped and reported as not visible.
    const failures: [string, number, number, number][] = [
      ['0.55deg with no travel', 0, 0.55, 130],
      ['1.4deg with 1.5dp', 1.5, 1.4, 130],
    ];

    it('moves faster than anything reported as invisible', () => {
      const current = speed(WIGGLE_SHIFT, WIGGLE_DEGREES, WIGGLE_HALF_MS);
      failures.forEach(([, shift, deg, halfMs]) => {
        expect(current).toBeGreaterThan(speed(shift, deg, halfMs) * 1.3);
      });
      expect(current).toBeGreaterThanOrEqual(60);
    });

    it('still moves far enough to be a movement rather than a twitch', () => {
      // Speed alone would let the travel shrink towards nothing, so long as
      // the duration shrank with it.
      expect(reach(WIGGLE_SHIFT, WIGGLE_DEGREES) * 2).toBeGreaterThanOrEqual(10);
      expect(WIGGLE_SHIFT).toBeGreaterThan(1.5);
    });

    it('keeps the rocking small enough not to read as a seesaw', () => {
      expect(WIGGLE_DEGREES).toBeGreaterThan(0.55);
      expect(WIGGLE_DEGREES).toBeLessThanOrEqual(2);
    });

    it('stays a wiggle rather than a buzz', () => {
      expect(WIGGLE_HALF_MS).toBeGreaterThanOrEqual(60);
      expect(WIGGLE_HALF_MS).toBeLessThanOrEqual(200);
    });
  });

  it('stills only the row under the finger while it is dragged', async () => {
    const loops = watchLoops();
    const view = await mountAndSettle();

    const before = loops.started;
    const touch = { nativeEvent: { pageX: 10, pageY: 20 } };
    await act(async () => {
      view.getByTestId('draggable-row-0').props.onTouchStart(touch);
      jest.advanceTimersByTime(400);
    });

    // The held row stops. The rest carry on, because the moment someone is
    // watching a drag is the worst moment for the list to look inert.
    expect(loops.wasStopped(0)).toBe(true);
    expect(loops.stoppedCount).toBe(1);
    expect(loops.started).toBe(before);
  });
});
