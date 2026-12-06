/**
 * Reordering a list.
 *
 * The watchlist's move() had been written but never wired to anything and
 * never tested, so its edges were unexamined. The converter's is new. What
 * these pin down is that a move shifts exactly one row and leaves the rest in
 * their order, and that an index off either end changes nothing rather than
 * dropping or duplicating a row.
 */

import { DEFAULT_TARGETS, useConverter } from '../../src/store/converter';
import { DEFAULT_WATCHLIST, Pair, pairKey } from '../../src/domain/pair';
import { useWatchlist } from '../../src/store/watchlist';

const keys = (pairs: Pair[]) => pairs.map(pairKey);
const watch = () => keys(useWatchlist.getState().pairs);
const targets = () => useConverter.getState().targets;

beforeEach(() => {
  useWatchlist.setState({ pairs: [...DEFAULT_WATCHLIST] });
  useConverter.setState({ base: 'USD', targets: [...DEFAULT_TARGETS] });
});

describe('watchlist move', () => {
  it('swaps a row with the one above it', () => {
    const before = watch();
    useWatchlist.getState().move(2, 1);

    const after = watch();
    expect(after[1]).toBe(before[2]);
    expect(after[2]).toBe(before[1]);
    expect([...after].sort()).toEqual([...before].sort());
  });

  it('carries a row from the bottom to the top without disturbing the rest', () => {
    const before = watch();
    const last = before.length - 1;
    useWatchlist.getState().move(last, 0);

    const after = watch();
    expect(after[0]).toBe(before[last]);
    // Everything else keeps its relative order, just shifted down one.
    expect(after.slice(1)).toEqual(before.slice(0, last));
  });

  it('never loses or duplicates a row, whatever the move', () => {
    const before = watch();
    for (let from = 0; from < before.length; from++) {
      for (let to = 0; to < before.length; to++) {
        useWatchlist.setState({ pairs: [...DEFAULT_WATCHLIST] });
        useWatchlist.getState().move(from, to);
        const after = watch();
        expect(after).toHaveLength(before.length);
        expect(new Set(after).size).toBe(before.length);
      }
    }
  });

  it('ignores an index past either end', () => {
    const before = watch();
    for (const [from, to] of [
      [0, -1],
      [-1, 0],
      [0, 99],
      [99, 0],
    ]) {
      useWatchlist.getState().move(from, to);
      expect(watch()).toEqual(before);
    }
  });

  it('treats moving a row onto itself as nothing', () => {
    const before = watch();
    useWatchlist.getState().move(1, 1);
    expect(watch()).toEqual(before);
  });
});

describe('converter move', () => {
  it('reorders targets', () => {
    const before = [...targets()];
    useConverter.getState().moveTarget(0, 2);

    const after = targets();
    expect(after[2]).toBe(before[0]);
    expect([...after].sort()).toEqual([...before].sort());
  });

  it('ignores an index past either end', () => {
    const before = [...targets()];
    useConverter.getState().moveTarget(0, 99);
    useConverter.getState().moveTarget(-3, 1);
    expect(targets()).toEqual(before);
  });
});
