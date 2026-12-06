/**
 * Flag derivation.
 *
 * The flags are computed from the currency code rather than stored per asset,
 * so these lock in the rule and the cases where it must produce nothing.
 */

import {
  ASSETS,
  assetFlag,
  assetGlyph,
  compareForPicker,
  requireAsset,
} from '../../src/domain/assets';

describe('assetFlag', () => {
  it('maps a currency code to its country flag', () => {
    expect(assetFlag(requireAsset('USD'))).toBe('🇺🇸');
    expect(assetFlag(requireAsset('JPY'))).toBe('🇯🇵');
    expect(assetFlag(requireAsset('ZAR'))).toBe('🇿🇦');
    expect(assetFlag(requireAsset('BRL'))).toBe('🇧🇷');
  });

  it('gives the euro the EU flag', () => {
    // "EUR" has no country of its own, but its first two letters are the EU's
    // own regional indicator pair, so the general rule already covers it.
    expect(assetFlag(requireAsset('EUR'))).toBe('🇪🇺');
  });

  it('gives crypto and metals no flag', () => {
    expect(assetFlag(requireAsset('BTC'))).toBeUndefined();
    expect(assetFlag(requireAsset('USDT'))).toBeUndefined();
    expect(assetFlag(requireAsset('XAU'))).toBeUndefined();
  });

  it('produces a flag for every currency in the catalog', () => {
    const fiat = ASSETS.filter((a) => a.assetClass === 'fiat');
    expect(fiat.length).toBeGreaterThan(0);

    for (const asset of fiat) {
      const flag = assetFlag(asset);
      // Two regional indicators, which is four UTF-16 code units.
      expect(flag).toHaveLength(4);
      expect([...flag!].every((c) => c.codePointAt(0)! >= 0x1f1e6)).toBe(true);
    }
  });
});

describe('assetGlyph', () => {
  it('gives a currency its flag', () => {
    expect(assetGlyph(requireAsset('GBP'))).toBe('🇬🇧');
  });

  it('gives crypto and metals their symbol', () => {
    expect(assetGlyph(requireAsset('BTC'))).toBe('₿');
    expect(assetGlyph(requireAsset('XAU'))).toBe('Au');
    expect(assetGlyph(requireAsset('XAG'))).toBe('Ag');
  });

  it('never shows the same mark for two assets', () => {
    // This is the whole point of the tile. Ten currencies used to share "$",
    // both metals showed "XA", and two letters of the code put USDT on USDC
    // and DOGE on DOT.
    const seen = new Map<string, string>();
    for (const asset of ASSETS) {
      const glyph = assetGlyph(asset);
      expect({ glyph, owner: seen.get(glyph) ?? asset.id }).toEqual({ glyph, owner: asset.id });
      seen.set(glyph, asset.id);
    }
    expect(seen.size).toBe(ASSETS.length);
  });
});

describe('compareForPicker', () => {
  const sorted = () => [...ASSETS].sort(compareForPicker).map((a) => a.id);

  it('opens with the currencies people reach for', () => {
    expect(sorted().slice(0, 4)).toEqual(['USD', 'EUR', 'GBP', 'JPY']);
  });

  it('sorts the rest alphabetically rather than by when it was added', () => {
    // The tail is what went wrong before: anything added later sat at the
    // bottom whatever it was, so TWD ranked below ISK and GEL was past row 40.
    const tail = sorted().filter((id) => !['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CNY', 'AUD', 'CAD',
      'BTC', 'ETH', 'USDT', 'SOL', 'XAU', 'XAG'].includes(id));
    expect(tail).toEqual([...tail].sort());
  });

  it('puts the lari within reach instead of near the end', () => {
    const fiat = [...ASSETS].filter((a) => a.assetClass === 'fiat').sort(compareForPicker);
    const position = fiat.findIndex((a) => a.id === 'GEL');
    expect(position).toBeLessThan(fiat.length / 2);
  });
});
