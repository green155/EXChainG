/**
 * The asset catalog.
 *
 * Everything the app can price lives here. Adding a new instrument — another
 * fiat currency, a coin, a metal — means adding a row to this file and nothing
 * else, as long as some source in `src/sources` knows how to price it.
 */

export type AssetClass = 'fiat' | 'crypto' | 'metal';

export type Asset = {
  /** Stable identifier used in watchlists and deep links. Uppercase ticker. */
  id: string;
  /** Ticker shown in pair labels, e.g. "EUR", "BTC", "XAU". */
  code: string;
  name: string;
  assetClass: AssetClass;
  /** Currency glyph, when the asset has a conventional one. Prefixes amounts. */
  symbol?: string;
  /**
   * Mark for the asset's tile, when neither a flag, a symbol nor the code
   * would tell it apart. Display only — it never prefixes an amount, which is
   * why it is not just a `symbol`.
   */
  glyph?: string;
  /** Preferred display precision when this asset is the quote side of a pair. */
  decimals: number;
  /** CoinGecko coin id — required for crypto, unused elsewhere. */
  coingeckoId?: string;
  /**
   * CoinGecko `vs_currency` code. Set this for anything CoinGecko must price
   * through its bridge: the metals, and currencies the ECB does not publish.
   */
  coingeckoVs?: string;
  /** Unit label for metals, which are priced per troy ounce. */
  unit?: string;
  /** Caveat shown on the pair screen when the price needs one. */
  note?: string;
};

/**
 * Currencies priced off crypto markets rather than a central bank carry real
 * basis risk against the rate a bank would give you, so we say so.
 */
const CRYPTO_MARKET_NOTE =
  'Not published by the ECB, so this rate comes from crypto markets and can ' +
  'differ from official or bank rates.';

const fiat: Asset[] = [
  { id: 'USD', code: 'USD', name: 'US Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'EUR', code: 'EUR', name: 'Euro', assetClass: 'fiat', symbol: '€', decimals: 4 },
  { id: 'GBP', code: 'GBP', name: 'British Pound', assetClass: 'fiat', symbol: '£', decimals: 4 },
  { id: 'JPY', code: 'JPY', name: 'Japanese Yen', assetClass: 'fiat', symbol: '¥', decimals: 2 },
  { id: 'CHF', code: 'CHF', name: 'Swiss Franc', assetClass: 'fiat', decimals: 4 },
  { id: 'AUD', code: 'AUD', name: 'Australian Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'CAD', code: 'CAD', name: 'Canadian Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'NZD', code: 'NZD', name: 'New Zealand Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'CNY', code: 'CNY', name: 'Chinese Yuan', assetClass: 'fiat', symbol: '¥', decimals: 4 },
  { id: 'HKD', code: 'HKD', name: 'Hong Kong Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'SGD', code: 'SGD', name: 'Singapore Dollar', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'SEK', code: 'SEK', name: 'Swedish Krona', assetClass: 'fiat', decimals: 4 },
  { id: 'NOK', code: 'NOK', name: 'Norwegian Krone', assetClass: 'fiat', decimals: 4 },
  { id: 'DKK', code: 'DKK', name: 'Danish Krone', assetClass: 'fiat', decimals: 4 },
  { id: 'PLN', code: 'PLN', name: 'Polish Zloty', assetClass: 'fiat', decimals: 4 },
  { id: 'CZK', code: 'CZK', name: 'Czech Koruna', assetClass: 'fiat', decimals: 4 },
  { id: 'HUF', code: 'HUF', name: 'Hungarian Forint', assetClass: 'fiat', decimals: 2 },
  { id: 'RON', code: 'RON', name: 'Romanian Leu', assetClass: 'fiat', decimals: 4 },
  { id: 'BGN', code: 'BGN', name: 'Bulgarian Lev', assetClass: 'fiat', decimals: 4 },
  { id: 'TRY', code: 'TRY', name: 'Turkish Lira', assetClass: 'fiat', symbol: '₺', decimals: 4 },
  { id: 'ILS', code: 'ILS', name: 'Israeli Shekel', assetClass: 'fiat', symbol: '₪', decimals: 4 },
  { id: 'ISK', code: 'ISK', name: 'Icelandic Krona', assetClass: 'fiat', decimals: 2 },
  { id: 'INR', code: 'INR', name: 'Indian Rupee', assetClass: 'fiat', symbol: '₹', decimals: 4 },
  { id: 'IDR', code: 'IDR', name: 'Indonesian Rupiah', assetClass: 'fiat', decimals: 2 },
  { id: 'KRW', code: 'KRW', name: 'South Korean Won', assetClass: 'fiat', symbol: '₩', decimals: 2 },
  { id: 'MYR', code: 'MYR', name: 'Malaysian Ringgit', assetClass: 'fiat', decimals: 4 },
  { id: 'PHP', code: 'PHP', name: 'Philippine Peso', assetClass: 'fiat', symbol: '₱', decimals: 4 },
  { id: 'THB', code: 'THB', name: 'Thai Baht', assetClass: 'fiat', symbol: '฿', decimals: 4 },
  { id: 'ZAR', code: 'ZAR', name: 'South African Rand', assetClass: 'fiat', decimals: 4 },
  { id: 'MXN', code: 'MXN', name: 'Mexican Peso', assetClass: 'fiat', symbol: '$', decimals: 4 },
  { id: 'BRL', code: 'BRL', name: 'Brazilian Real', assetClass: 'fiat', symbol: 'R$', decimals: 4 },

  // Outside the ECB reference set: the ECB suspended RUB in March 2022 and has
  // never published UAH. CoinGecko quotes both, so they are priced through its
  // bridge instead — see src/sources/coingecko.ts.
  {
    id: 'UAH',
    code: 'UAH',
    name: 'Ukrainian Hryvnia',
    assetClass: 'fiat',
    symbol: '₴',
    decimals: 4,
    coingeckoVs: 'uah',
    note: CRYPTO_MARKET_NOTE,
  },
  {
    id: 'RUB',
    code: 'RUB',
    name: 'Russian Ruble',
    assetClass: 'fiat',
    symbol: '₽',
    decimals: 4,
    coingeckoVs: 'rub',
    note: CRYPTO_MARKET_NOTE,
  },

  // Also outside the ECB set, and priced through the same CoinGecko bridge.
  // Each was checked against the live endpoint before being listed here: the
  // pegged ones land on their peg to four decimal places, which is what says
  // the bridge is returning a real market rather than noise.
  //
  // Currencies with hundreds or thousands to the dollar are shown to two
  // decimals, like the yen and the won already are; four would be digits
  // nobody reads.
  { id: 'TWD', code: 'TWD', name: 'New Taiwan Dollar', assetClass: 'fiat', symbol: '$', decimals: 4, coingeckoVs: 'twd', note: CRYPTO_MARKET_NOTE },
  { id: 'AED', code: 'AED', name: 'UAE Dirham', assetClass: 'fiat', decimals: 4, coingeckoVs: 'aed', note: CRYPTO_MARKET_NOTE },
  { id: 'SAR', code: 'SAR', name: 'Saudi Riyal', assetClass: 'fiat', decimals: 4, coingeckoVs: 'sar', note: CRYPTO_MARKET_NOTE },
  { id: 'VND', code: 'VND', name: 'Vietnamese Dong', assetClass: 'fiat', symbol: '₫', decimals: 2, coingeckoVs: 'vnd', note: CRYPTO_MARKET_NOTE },
  { id: 'PKR', code: 'PKR', name: 'Pakistani Rupee', assetClass: 'fiat', symbol: '₨', decimals: 2, coingeckoVs: 'pkr', note: CRYPTO_MARKET_NOTE },
  { id: 'BDT', code: 'BDT', name: 'Bangladeshi Taka', assetClass: 'fiat', symbol: '৳', decimals: 2, coingeckoVs: 'bdt', note: CRYPTO_MARKET_NOTE },
  { id: 'LKR', code: 'LKR', name: 'Sri Lankan Rupee', assetClass: 'fiat', decimals: 2, coingeckoVs: 'lkr', note: CRYPTO_MARKET_NOTE },
  { id: 'NGN', code: 'NGN', name: 'Nigerian Naira', assetClass: 'fiat', symbol: '₦', decimals: 2, coingeckoVs: 'ngn', note: CRYPTO_MARKET_NOTE },
  { id: 'CLP', code: 'CLP', name: 'Chilean Peso', assetClass: 'fiat', symbol: '$', decimals: 2, coingeckoVs: 'clp', note: CRYPTO_MARKET_NOTE },
  { id: 'GEL', code: 'GEL', name: 'Georgian Lari', assetClass: 'fiat', symbol: '₾', decimals: 4, coingeckoVs: 'gel', note: CRYPTO_MARKET_NOTE },
  { id: 'KWD', code: 'KWD', name: 'Kuwaiti Dinar', assetClass: 'fiat', decimals: 4, coingeckoVs: 'kwd', note: CRYPTO_MARKET_NOTE },
  { id: 'BHD', code: 'BHD', name: 'Bahraini Dinar', assetClass: 'fiat', decimals: 4, coingeckoVs: 'bhd', note: CRYPTO_MARKET_NOTE },
  {
    id: 'MMK',
    code: 'MMK',
    name: 'Myanmar Kyat',
    assetClass: 'fiat',
    symbol: 'K',
    decimals: 2,
    coingeckoVs: 'mmk',
    // The bridge returns the central bank's reference rate here, near 2100 to
    // the dollar, while the rate actually paid on the street has sat well away
    // from it for years. Worth saying outright rather than leaving under the
    // general caveat.
    note:
      'Priced from crypto markets rather than a central bank. Myanmar’s ' +
      'official reference rate and the rate available in practice differ ' +
      'substantially, so this may not be what a transaction would cost.',
  },
  {
    id: 'ARS',
    code: 'ARS',
    name: 'Argentine Peso',
    assetClass: 'fiat',
    symbol: '$',
    decimals: 2,
    coingeckoVs: 'ars',
    // The general caveat understates this one. Argentina has run an official
    // rate alongside a parallel one for years, and a crypto-market quote
    // tracks the latter, so the gap here can be large rather than marginal.
    note:
      'Priced from crypto markets rather than a central bank. Argentina’s ' +
      'official and parallel rates can differ widely, so treat this as the ' +
      'market rate, not the official one.',
  },
];

const crypto: Asset[] = [
  { id: 'BTC', code: 'BTC', name: 'Bitcoin', assetClass: 'crypto', symbol: '₿', decimals: 2, coingeckoId: 'bitcoin' },
  { id: 'ETH', code: 'ETH', name: 'Ethereum', assetClass: 'crypto', symbol: 'Ξ', decimals: 2, coingeckoId: 'ethereum' },
  { id: 'USDT', code: 'USDT', name: 'Tether', assetClass: 'crypto', decimals: 4, coingeckoId: 'tether' },
  { id: 'USDC', code: 'USDC', name: 'USD Coin', assetClass: 'crypto', decimals: 4, coingeckoId: 'usd-coin' },
  { id: 'BNB', code: 'BNB', name: 'BNB', assetClass: 'crypto', decimals: 2, coingeckoId: 'binancecoin' },
  { id: 'SOL', code: 'SOL', name: 'Solana', assetClass: 'crypto', decimals: 2, coingeckoId: 'solana' },
  { id: 'XRP', code: 'XRP', name: 'XRP', assetClass: 'crypto', decimals: 4, coingeckoId: 'ripple' },
  { id: 'ADA', code: 'ADA', name: 'Cardano', assetClass: 'crypto', decimals: 4, coingeckoId: 'cardano' },
  { id: 'DOGE', code: 'DOGE', name: 'Dogecoin', assetClass: 'crypto', decimals: 6, coingeckoId: 'dogecoin' },
  { id: 'TRX', code: 'TRX', name: 'TRON', assetClass: 'crypto', decimals: 6, coingeckoId: 'tron' },
  { id: 'TON', code: 'TON', name: 'Toncoin', assetClass: 'crypto', decimals: 4, coingeckoId: 'the-open-network' },
  { id: 'AVAX', code: 'AVAX', name: 'Avalanche', assetClass: 'crypto', decimals: 2, coingeckoId: 'avalanche-2' },
  { id: 'DOT', code: 'DOT', name: 'Polkadot', assetClass: 'crypto', decimals: 4, coingeckoId: 'polkadot' },
  { id: 'MATIC', code: 'MATIC', name: 'Polygon', assetClass: 'crypto', decimals: 4, coingeckoId: 'matic-network' },
  { id: 'LINK', code: 'LINK', name: 'Chainlink', assetClass: 'crypto', decimals: 2, coingeckoId: 'chainlink' },
  { id: 'LTC', code: 'LTC', name: 'Litecoin', assetClass: 'crypto', decimals: 2, coingeckoId: 'litecoin' },
  { id: 'BCH', code: 'BCH', name: 'Bitcoin Cash', assetClass: 'crypto', decimals: 2, coingeckoId: 'bitcoin-cash' },
  { id: 'ATOM', code: 'ATOM', name: 'Cosmos', assetClass: 'crypto', decimals: 2, coingeckoId: 'cosmos' },
  { id: 'XLM', code: 'XLM', name: 'Stellar', assetClass: 'crypto', decimals: 6, coingeckoId: 'stellar' },
  { id: 'ETC', code: 'ETC', name: 'Ethereum Classic', assetClass: 'crypto', decimals: 2, coingeckoId: 'ethereum-classic' },
];

// The ISO codes for both metals begin "XA", so without a symbol of their own
// their tiles were identical. The chemical symbols separate them and are the
// marks the metals are actually known by.
const metals: Asset[] = [
  {
    id: 'XAU',
    code: 'XAU',
    name: 'Gold',
    assetClass: 'metal',
    glyph: 'Au',
    decimals: 2,
    coingeckoVs: 'xau',
    unit: 'troy oz',
  },
  {
    id: 'XAG',
    code: 'XAG',
    name: 'Silver',
    assetClass: 'metal',
    glyph: 'Ag',
    decimals: 2,
    coingeckoVs: 'xag',
    unit: 'troy oz',
  },
];

export const ASSETS: Asset[] = [...fiat, ...crypto, ...metals];

const BY_ID = new Map(ASSETS.map((a) => [a.id, a]));

export function getAsset(id: string): Asset | undefined {
  return BY_ID.get(id);
}

/** Throws for unknown ids — use when the id is known to come from the catalog. */
export function requireAsset(id: string): Asset {
  const asset = BY_ID.get(id);
  if (!asset) throw new Error(`Unknown asset: ${id}`);
  return asset;
}

export function assetsByClass(assetClass: AssetClass): Asset[] {
  return ASSETS.filter((a) => a.assetClass === assetClass);
}

/**
 * Flag emoji for a currency, or undefined when the asset has no country.
 *
 * ISO 4217 builds a currency code from the issuing country's ISO 3166 code
 * plus one letter for the currency itself, so the first two characters map
 * straight onto the regional indicator pair that renders as a flag. That holds
 * for every currency in the catalog, the euro included: "EU" gives 🇪🇺.
 *
 * Crypto and metals have no issuing country, so they get nothing and callers
 * fall back to showing just the name.
 */
export function assetFlag(asset: Asset): string | undefined {
  if (asset.assetClass !== 'fiat') return undefined;

  const country = asset.code.slice(0, 2).toUpperCase();
  if (!/^[A-Z]{2}$/.test(country)) return undefined;

  // 'A' (65) maps to REGIONAL INDICATOR SYMBOL LETTER A (U+1F1E6).
  const REGIONAL_INDICATOR_A = 0x1f1e6;
  return String.fromCodePoint(
    ...[...country].map((letter) => REGIONAL_INDICATOR_A + letter.charCodeAt(0) - 65),
  );
}

/**
 * The mark shown on an asset's tile.
 *
 * A currency gets its flag: the symbol used to go here, but ten currencies
 * share "$" and two share "¥", so the tile told you nothing for a third of
 * the catalogue. Everything else gets its symbol, or as much of its code as
 * is needed to stay distinct — two letters put USDT on top of USDC and DOGE
 * on top of DOT.
 */
export function assetGlyph(asset: Asset): string {
  return assetFlag(asset) ?? asset.glyph ?? asset.symbol ?? asset.code.slice(0, 4);
}

/**
 * The handful people reach for most, in the order they expect them.
 *
 * Everything else sorts alphabetically behind these. Catalogue order used to
 * decide the picker, which was tolerable while the list was short but stopped
 * being so at 47 currencies: anything added later landed at the bottom
 * regardless of how common it is, so the Taiwan dollar sat below the Icelandic
 * krona and the lari was somewhere past the fortieth row.
 */
const PICKER_HEAD = [
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CNY', 'AUD', 'CAD',
  'BTC', 'ETH', 'USDT', 'SOL',
  'XAU', 'XAG',
];

const HEAD_RANK = new Map(PICKER_HEAD.map((id, i) => [id, i]));

/**
 * Order for lists people search in: the common ones first, then alphabetical.
 *
 * Alphabetical throughout would bury the dollar and the euro in the middle;
 * popularity throughout would be a ranking nobody can predict. The pairing is
 * what makes a list this long both quick to start on and possible to scan.
 */
export function compareForPicker(a: Asset, b: Asset): number {
  const ra = HEAD_RANK.get(a.id);
  const rb = HEAD_RANK.get(b.id);
  if (ra != null && rb != null) return ra - rb;
  if (ra != null) return -1;
  if (rb != null) return 1;
  return a.code.localeCompare(b.code);
}

export const ASSET_CLASS_LABEL: Record<AssetClass, string> = {
  fiat: 'Currencies',
  crypto: 'Crypto',
  metal: 'Metals',
};

/** The numeraire every source prices against. See `src/sources/types.ts`. */
export const NUMERAIRE = 'USD';
