/**
 * Flag derivation.
 *
 * The flags are computed from the currency code rather than stored per asset,
 * so these lock in the rule and the cases where it must produce nothing.
 */

import { ASSETS, assetFlag, assetNameWithFlag, requireAsset } from '../../src/domain/assets';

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

describe('assetNameWithFlag', () => {
  it('puts the flag ahead of the name', () => {
    expect(assetNameWithFlag(requireAsset('GBP'))).toBe('🇬🇧 British Pound');
  });

  it('falls back to the bare name when there is no flag', () => {
    expect(assetNameWithFlag(requireAsset('BTC'))).toBe('Bitcoin');
    expect(assetNameWithFlag(requireAsset('XAG'))).toBe('Silver');
  });
});
