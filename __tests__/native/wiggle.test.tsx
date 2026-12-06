/**
 * The edit-mode wiggle.
 *
 * It has now failed twice for reasons the tests of the day could not see:
 * once at an amplitude too small to notice, and once because the animation
 * was held back until the reduce-motion preference had been read while a
 * failed read was swallowed, so nothing ever moved. Both earlier tests passed
 * throughout, because both mocked a preference that answers.
 *
 * So what is pinned here is every way the preference can behave, not just the
 * one that works: answering no, answering yes, failing, and never answering.
 */

import { act, render } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import { DraggableRows } from '../../src/components/DraggableRows';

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
    get allStopped() {
      return stops.length > 0 && stops.every((s) => s.mock.calls.length > 0);
    },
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
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('animates every row once editing begins', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.started).toBeGreaterThanOrEqual(3);
    expect(loops.allStopped).toBe(false);
  });

  it('goes still when the device asks for less motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.allStopped).toBe(true);
  });

  it('keeps animating when the preference cannot be read', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockRejectedValue(new Error('unavailable'));
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.started).toBeGreaterThanOrEqual(3);
    expect(loops.allStopped).toBe(false);
  });

  it('keeps animating when the preference never answers', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockReturnValue(new Promise<boolean>(() => {}));
    const loops = watchLoops();

    await mountAndSettle();

    expect(loops.started).toBeGreaterThanOrEqual(3);
    expect(loops.allStopped).toBe(false);
  });
});
