/**
 * Undoing a removal.
 *
 * Swipe deletes without asking, so the undo path is the only thing standing
 * between an accidental swipe and a lost row. What matters is that undo puts
 * the row back where it was, not merely back somewhere: a watchlist that
 * reorders itself every time a swipe is reversed is its own kind of broken.
 */

import { DEFAULT_TARGETS, useConverter } from '../../src/store/converter';
import { DEFAULT_WATCHLIST, Pair, pairKey } from '../../src/domain/pair';
import { useWatchlist } from '../../src/store/watchlist';

const keys = (pairs: Pair[]) => pairs.map(pairKey);

beforeEach(() => {
  useWatchlist.setState({ pairs: [...DEFAULT_WATCHLIST] });
  useConverter.setState({ base: 'USD', targets: [...DEFAULT_TARGETS] });
});

describe('watchlist undo', () => {
  it('puts a removed pair back at its own index', () => {
    const before = keys(useWatchlist.getState().pairs);
    const index = 2;
    const pair = useWatchlist.getState().pairs[index];

    useWatchlist.getState().remove(pair);
    expect(keys(useWatchlist.getState().pairs)).not.toContain(pairKey(pair));

    useWatchlist.getState().insert(pair, index);
    expect(keys(useWatchlist.getState().pairs)).toEqual(before);
  });

  it('restores the first and last positions too', () => {
    for (const index of [0, useWatchlist.getState().pairs.length - 1]) {
      const before = keys(useWatchlist.getState().pairs);
      const pair = useWatchlist.getState().pairs[index];

      useWatchlist.getState().remove(pair);
      useWatchlist.getState().insert(pair, index);

      expect(keys(useWatchlist.getState().pairs)).toEqual(before);
    }
  });

  it('keeps anything added between the removal and the undo', () => {
    // The undo bar stays up for a few seconds, which is long enough to add a
    // pair. Undo should reverse the removal, not the whole interval.
    const removed = useWatchlist.getState().pairs[1];
    const added: Pair = { base: 'CHF', quote: 'JPY' };

    useWatchlist.getState().remove(removed);
    useWatchlist.getState().add(added);
    useWatchlist.getState().insert(removed, 1);

    const after = keys(useWatchlist.getState().pairs);
    expect(after[1]).toBe(pairKey(removed));
    expect(after).toContain(pairKey(added));
  });

  it('refuses to insert a duplicate', () => {
    const pair = useWatchlist.getState().pairs[0];
    const before = keys(useWatchlist.getState().pairs);

    useWatchlist.getState().insert(pair, 3);

    expect(keys(useWatchlist.getState().pairs)).toEqual(before);
  });

  it('clamps an index past either end', () => {
    const pair: Pair = { base: 'CHF', quote: 'JPY' };

    useWatchlist.getState().insert(pair, 999);
    expect(keys(useWatchlist.getState().pairs).at(-1)).toBe(pairKey(pair));

    useWatchlist.getState().remove(pair);
    useWatchlist.getState().insert(pair, -5);
    expect(keys(useWatchlist.getState().pairs)[0]).toBe(pairKey(pair));
  });
});

describe('converter undo', () => {
  it('puts a removed target back at its own index', () => {
    const before = [...useConverter.getState().targets];
    const index = 1;
    const id = before[index];

    useConverter.getState().removeTarget(id);
    expect(useConverter.getState().targets).not.toContain(id);

    useConverter.getState().insertTarget(id, index);
    expect(useConverter.getState().targets).toEqual(before);
  });

  it('refuses to insert a duplicate or the base currency', () => {
    const before = [...useConverter.getState().targets];

    useConverter.getState().insertTarget(before[0], 2);
    useConverter.getState().insertTarget('USD', 0); // USD is the base

    expect(useConverter.getState().targets).toEqual(before);
  });
});
