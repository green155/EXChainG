/**
 * Picking a row up.
 *
 * This list lives inside a scroll view, and a drag travels along the same
 * axis as a scroll, so the first version lost every gesture to the scroll
 * view and dragging did nothing at all on the converter — the screen whose
 * content is long enough to scroll. A hold is what separates the two, and the
 * scroll view has to be told to stop while the hold is in force.
 */

import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { DraggableRows } from '../../src/components/DraggableRows';

const touch = (x: number, y: number) => ({ nativeEvent: { pageX: x, pageY: y } });

/**
 * Invoke the row's own touch handlers.
 *
 * These are plain props on the row, and calling them is what the platform
 * does; going through the library's event dispatch adds its own rules about
 * which element owns a touch, which is not what is under test here.
 */
const fire = (row: { props: Record<string, (e: unknown) => void> }, name: string, x: number, y: number) =>
  act(() => {
    row.props[name]?.(touch(x, y));
  });

function setup() {
  const onDraggingChange = jest.fn();
  const view = render(
    <DraggableRows
      data={['a', 'b', 'c']}
      keyExtractor={(s) => s}
      onMove={() => {}}
      onDraggingChange={onDraggingChange}
      renderItem={(s) => <Text>{s}</Text>}
    />,
  );
  return { view, onDraggingChange, row: view.getByTestId('draggable-row-1') };
}

describe('picking a row up', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('takes the gesture only after the row has been held', () => {
    const { onDraggingChange, row } = setup();

    fire(row, 'onTouchStart', 100, 200);
    // Still the scroll view's gesture at this point.
    expect(onDraggingChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(onDraggingChange).toHaveBeenCalledWith(true);
  });

  it('waits out the hold rather than grabbing on the next tick', () => {
    // Without this the tests above still pass when the hold is zero, and a
    // row picked up the instant a finger lands takes scrolling with it.
    const { onDraggingChange, row } = setup();

    fire(row, 'onTouchStart', 100, 200);
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(onDraggingChange).not.toHaveBeenCalled();

    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(onDraggingChange).toHaveBeenCalledWith(true);
  });

  it('leaves the gesture alone when the finger moves first', () => {
    const { onDraggingChange, row } = setup();

    fire(row, 'onTouchStart', 100, 200);
    // A scroll: moving well before the hold would have completed.
    fire(row, 'onTouchMove', 100, 260);
    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(onDraggingChange).not.toHaveBeenCalledWith(true);
  });

  it('tolerates the small wobble of a finger resting still', () => {
    const { onDraggingChange, row } = setup();

    fire(row, 'onTouchStart', 100, 200);
    fire(row, 'onTouchMove', 102, 203);
    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(onDraggingChange).toHaveBeenCalledWith(true);
  });

  it('lets go when the touch ends before the hold completes', () => {
    const { onDraggingChange, row } = setup();

    fire(row, 'onTouchStart', 100, 200);
    fire(row, 'onTouchEnd', 100, 200);
    act(() => {
      jest.advanceTimersByTime(400);
    });

    expect(onDraggingChange).not.toHaveBeenCalledWith(true);
  });
});
