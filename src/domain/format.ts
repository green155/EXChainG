/**
 * Display formatting. Pure and unit tested.
 *
 * Rates in this app span roughly fourteen orders of magnitude — DOGE/BTC is
 * ~0.0000012 while BTC/IDR is in the billions — so a fixed decimal count is not
 * an option. We pick precision from the magnitude of the number instead.
 */

import { Asset } from './assets';

/** Decimal places that keep a number readable at any magnitude. */
export function decimalsFor(value: number, hint?: number): number {
  const abs = Math.abs(value);
  if (!Number.isFinite(abs)) return hint ?? 2;
  if (abs === 0) return hint ?? 2;
  if (abs >= 1000) return 2;
  if (abs >= 100) return Math.min(hint ?? 3, 3);
  if (abs >= 1) return hint ?? 4;
  // Below 1, hold four significant digits by counting the leading zeros:
  // 0.8802 -> 4 places, 0.02341 -> 5, 0.00012345 -> 7. Anything coarser either
  // breaks the four-decimal FX convention on sub-1 pairs like USD/CHF or
  // collapses a small cross to "0.0000".
  const leadingZeros = Math.floor(-Math.log10(abs));
  return Math.min(leadingZeros + 4, 12);
}

export function formatRate(value: number | null | undefined, quote?: Asset): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const decimals = decimalsFor(value, quote?.decimals);
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Currencies whose smallest unit is the unit itself — ¥100 has no cents.
 */
const ZERO_DECIMAL_FIAT = new Set(['JPY', 'KRW', 'IDR', 'HUF', 'ISK', 'CLP', 'VND']);

/**
 * Decimals for an amount of money, which is not the same question as decimals
 * for a rate. A rate wants significant digits; money wants the currency's minor
 * unit — €91.82, not €91.8200.
 *
 * Below one whole unit the minor unit is too coarse to say anything (0.00 BTC),
 * so we fall back to the significant-digit rule.
 */
export function moneyDecimalsFor(value: number, asset?: Asset): number {
  if (!asset) return decimalsFor(value);
  if (Math.abs(value) < 1) return decimalsFor(value, asset.decimals);
  if (asset.assetClass === 'fiat') return ZERO_DECIMAL_FIAT.has(asset.code) ? 0 : 2;
  return 4; // Crypto and metals are held in fractions far below a minor unit.
}

/** Money with the quote asset's glyph or ticker, for the converter result. */
export function formatAmount(value: number | null | undefined, asset?: Asset): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const decimals = Math.min(moneyDecimalsFor(value, asset), 8);
  const body = value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  if (!asset) return body;
  return asset.symbol ? `${asset.symbol}${body}` : `${body} ${asset.code}`;
}

/**
 * Echo back an amount the user typed. Unlike a converted result, this should
 * not gain decimals the user did not enter — "$100", never "$100.00".
 */
export function formatEnteredAmount(value: number | null | undefined, asset?: Asset): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const body = value.toLocaleString('en-US', { maximumFractionDigits: 8 });
  if (!asset) return body;
  return asset.symbol ? `${asset.symbol}${body}` : `${body} ${asset.code}`;
}

export function formatPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

/** Compact "2 min ago" style stamp for the last successful refresh. */
export function formatRelativeTime(timestamp: number | null | undefined, now = Date.now()): string {
  if (timestamp == null || !Number.isFinite(timestamp)) return 'never';
  const seconds = Math.max(0, Math.round((now - timestamp) / 1000));
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function formatAxisDate(timestamp: number, rangeDays: number): string {
  const date = new Date(timestamp);
  if (rangeDays <= 2) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  if (rangeDays <= 365) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

/** Parse converter input tolerantly: accepts "1 234,56" and "1,234.56". */
export function parseAmount(input: string): number | null {
  const cleaned = input.replace(/\s/g, '');
  if (cleaned === '') return null;
  // If both separators appear, the last one is the decimal separator.
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;
  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (lastComma >= 0) {
    // A lone comma is a decimal separator unless it groups thousands (1,234).
    const decimals = cleaned.length - lastComma - 1;
    normalized = decimals === 3 ? cleaned.replace(/,/g, '') : cleaned.replace(',', '.');
  }
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}
