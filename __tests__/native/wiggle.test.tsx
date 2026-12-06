/**
 * The edit-mode wiggle.
 *
 * It has now failed three times for reasons the tests of the day could not
 * see: once at an amplitude too small to notice; once because the animation
 * was held back until the reduce-motion preference had been read while a
 * failed read was swallowed, so nothing ever moved; and once because the
 * preference itself came back true on a phone nobody had configured that way,
 * Android deriving it from the transition animation scale that battery saver
 * sets to zero.
 *
 * The lesson of the third is that an invisible condition on a visible feature
 * is a bug waiting to happen, however correct the condition is. So the system
 * preference no longer decides anything here, and what is pinned below is that
 * it cannot: rows animate whatever it says, and only the switch in Settings
 * stops them.
 */

import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import { DraggableRows } from '../../src/components/DraggableRows';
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
