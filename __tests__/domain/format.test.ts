import { requireAsset } from '../../src/domain/assets';
import {
  decimalsFor,
  formatAmount,
  formatEnteredAmount,
  formatPct,
  formatRate,
  formatRelativeTime,
  moneyDecimalsFor,
  parseAmount,
} from '../../src/domain/format';

describe('money formatting', () => {
  it('uses the currency minor unit, not rate precision', () => {
    // A converted result is money: €91.82, not the rate-shaped €91.8200.
    expect(formatAmount(91.82, requireAsset('EUR'))).toBe('€91.82');
    expect(formatAmount(1234.5, requireAsset('USD'))).toBe('$1,234.50');
  });

  it('drops decimals for currencies that have no minor unit', () => {
    expect(moneyDecimalsFor(15523, requireAsset('JPY'))).toBe(0);
    expect(formatAmount(15523, requireAsset('JPY'))).toBe('¥15,523');
  });

  it('keeps significant digits below one whole unit, where minor units say nothing', () => {
    // 0.001557 BTC must not collapse to 0.0016, and never to 0.00.
    expect(formatAmount(0.001557, requireAsset('BTC'))).toBe('₿0.001557');
    expect(formatAmount(0.04115, requireAsset('XAU'))).toBe('0.04115 XAU');
  });

  it('holds four decimals for whole units of crypto and metal', () => {
    expect(moneyDecimalsFor(15.57, requireAsset('BTC'))).toBe(4);
    expect(moneyDecimalsFor(2.5, requireAsset('XAU'))).toBe(4);
  });
});

describe('formatEnteredAmount', () => {
  it('echoes what was typed without inventing decimals', () => {
    expect(formatEnteredAmount(100, requireAsset('USD'))).toBe('$100');
    expect(formatEnteredAmount(1234.5, requireAsset('USD'))).toBe('$1,234.5');
  });

  it('uses the ticker when the asset has no glyph', () => {
    expect(formatEnteredAmount(2, requireAsset('XAU'))).toBe('2 XAU');
  });

  it('handles missing input', () => {
    expect(formatEnteredAmount(null)).toBe('—');
  });
});

describe('decimalsFor', () => {
  it('keeps small rates readable without losing significant digits', () => {
    expect(decimalsFor(1.0842)).toBe(4);
    expect(decimalsFor(0.0000123)).toBeGreaterThanOrEqual(8);
  });

  it('trims decimals on large numbers', () => {
    expect(decimalsFor(60123.45)).toBe(2);
    expect(decimalsFor(151.32)).toBe(3);
  });

  it('quotes a sub-1 major to four places, like the pairs above it in the list', () => {
    // USD/CHF at 0.8802 must not render as 0.88020 beside EUR/USD at 1.0891.
    expect(decimalsFor(0.8802)).toBe(4);
    expect(decimalsFor(0.7854)).toBe(4);
  });

  it('adds places as the value shrinks, holding four significant digits', () => {
    expect(decimalsFor(0.02341)).toBe(5);
    expect(decimalsFor(0.00041152)).toBe(7);
  });
});

describe('formatRate', () => {
  it('formats a typical FX rate to four places', () => {
    expect(formatRate(1.08423)).toBe('1.0842');
  });

  it('groups thousands for crypto', () => {
    expect(formatRate(61234.5)).toBe('61,234.50');
  });

  it('renders a sub-1 major consistently with the rest of a watchlist', () => {
    expect(formatRate(0.8802)).toBe('0.8802');
  });

  it('keeps four significant digits on a tiny cross', () => {
    // DOGE/BTC style — rounding to 4 decimal places would render "0.0000".
    // Precision is held at four significant digits, so the trailing zero here
    // is padding for column alignment, not lost information.
    expect(formatRate(0.00000123)).toBe('0.000001230');
    expect(formatRate(0.00000123456)).toBe('0.000001235');
  });

  it('shows a dash instead of NaN', () => {
    expect(formatRate(null)).toBe('—');
    expect(formatRate(undefined)).toBe('—');
    expect(formatRate(Number.NaN)).toBe('—');
    expect(formatRate(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('formatPct', () => {
  it('signs the value', () => {
    expect(formatPct(1.234)).toBe('+1.23%');
    expect(formatPct(-1.235)).toBe('-1.24%');
    expect(formatPct(0)).toBe('0.00%');
  });

  it('handles missing data', () => {
    expect(formatPct(null)).toBe('—');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.UTC(2026, 0, 1, 12, 0, 0);

  it('describes recent updates', () => {
    expect(formatRelativeTime(now - 2_000, now)).toBe('just now');
    expect(formatRelativeTime(now - 30_000, now)).toBe('30s ago');
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe('5 min ago');
    expect(formatRelativeTime(now - 3 * 60 * 60_000, now)).toBe('3h ago');
    expect(formatRelativeTime(now - 50 * 60 * 60_000, now)).toBe('2d ago');
  });

  it('never reports a negative age from clock skew', () => {
    expect(formatRelativeTime(now + 10_000, now)).toBe('just now');
  });

  it('handles a missing timestamp', () => {
    expect(formatRelativeTime(null, now)).toBe('never');
  });
});

describe('parseAmount', () => {
  it('parses plain numbers', () => {
    expect(parseAmount('100')).toBe(100);
    expect(parseAmount('1.5')).toBe(1.5);
  });

  it('accepts a comma as a decimal separator', () => {
    expect(parseAmount('1,5')).toBe(1.5);
    expect(parseAmount('0,25')).toBe(0.25);
  });

  it('treats a comma before exactly three digits as a thousands separator', () => {
    expect(parseAmount('1,234')).toBe(1234);
  });

  it('resolves mixed separators by which one comes last', () => {
    expect(parseAmount('1,234.56')).toBe(1234.56);
    expect(parseAmount('1.234,56')).toBe(1234.56);
  });

  it('ignores spaces used for grouping', () => {
    expect(parseAmount('1 234.56')).toBe(1234.56);
  });

  it('returns null for empty or nonsense input', () => {
    expect(parseAmount('')).toBeNull();
    expect(parseAmount('abc')).toBeNull();
  });
});
