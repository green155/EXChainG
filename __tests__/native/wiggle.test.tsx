/**
 * The edit-mode wiggle.
 *
 * It shipped once at an amplitude too small to see, so what is pinned here is
 * that the animation actually starts, and that it does not when the device
 * has asked for motion to be kept down.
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
    const loop = jest.spyOn(Animated, 'loop');

    await mountAndSettle();

    expect(loop.mock.calls.length).toBeGreaterThanOrEqual(3);
  });

  it('holds still when the device asks for less motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const loop = jest.spyOn(Animated, 'loop');

    await mountAndSettle();

    expect(loop).not.toHaveBeenCalled();
  });
});
