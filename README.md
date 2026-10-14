# EXChainG

A mobile app for live exchange rates — currency pairs today, with crypto, gold
and silver already wired in.

Built with Expo (React Native) and TypeScript. No API keys, no signup, no
backend to run.

## Running it on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. On your computer:

   ```bash
   npm install
   npm start
   ```

3. Scan the QR code in the terminal with your phone's camera (iOS) or from
   inside Expo Go (Android). The app opens on your phone.

Your computer and phone need to be on the same Wi-Fi. If they aren't, run
`npx expo start --tunnel` instead.

## What it does

- **Rates** — a watchlist of pairs with the live rate and its change. Pull to
  refresh; tap *Edit* to remove pairs, *+* to add one.
- **Pair detail** — tap any pair for a 1D–1Y chart, the high/low for the range,
  and the inverse rate.
- **Convert** — type an amount once and see it in every currency you follow at
  the same time: euros, yen, bitcoin and gold side by side. Tap any row to
  convert *from* that currency instead, carrying the value with you. Add or
  remove target currencies freely.
- **Settings** — light/dark theme, auto-refresh, haptics, and a toggle for
  whether green means up (the East Asian convention is the reverse).

Currencies, crypto and metals mix freely: `XAU/EUR` (gold in euros) and
`BTC/XAU` (bitcoin in ounces of gold) are ordinary pairs, not special cases.

## How prices work

Every price source answers exactly one question: *what does this asset cost in
USD?* Any pair is then a division:

```
EUR/GBP = usd(EUR) / usd(GBP)
BTC/XAU = usd(BTC) / usd(XAU)
```

That single numeraire is why fiat, crypto and metals are interchangeable
throughout the app, and why adding an asset class later touches one file
instead of every screen. It also keeps requests cheap — prices are fetched per
*asset*, so a watchlist of twenty pairs built from eight assets still costs two
network calls, and the converter and charts read the same cache.

### Sources

| Source | Covers | Refresh | Key needed |
| --- | --- | --- | --- |
| [Frankfurter](https://frankfurter.dev) (ECB) | The ECB reference currencies | 10 min | No |
| [CoinGecko](https://www.coingecko.com) | Crypto, gold, silver, and currencies outside the ECB set | 60 s | No |

Routing is per asset, not per asset class, because coverage does not split
along class lines. The ECB reference set is narrower than people expect — it
suspended **RUB** in March 2022 and has never published **UAH** — so those two
are priced by CoinGecko instead. The first source in `SOURCES` that can price
an asset wins, and the central bank is listed first.

A source failing degrades only its own asset class — if CoinGecko is down, the
currency pairs still update, and the app says which feed is stale rather than
blanking the screen.

**On the metals prices.** CoinGecko has no metals endpoint, but it does quote
`xau` and `xag` among its `vs_currencies`. So the app prices a bridge coin in
both USD and XAU and divides, cancelling the coin out:

```
USD per troy oz of gold = (BTC priced in USD) / (BTC priced in XAU)
```

The same division prices the ruble and the hryvnia, using `rub` and `uah` in
place of `xau`.

That yields a real price from a keyless endpoint. The caveat is provenance
rather than arithmetic: these rates come off crypto markets, so they can drift
from official or bank rates — materially so for a currency under capital
controls. Assets priced this way carry a `note` that the app shows on the pair
screen, so the number is never presented as something it isn't. If you later
want a dedicated feed (Metals-API, Twelve Data, a bank FX API), replace
`src/sources/coingecko.ts` and nothing above the source layer changes.

Rates are indicative mid-market prices. They exclude any spread or fees, so
they are not what you would actually be dealt.

## Adding a new asset

Add a row to `src/domain/assets.ts`:

```ts
{ id: 'XPT', code: 'XPT', name: 'Platinum', assetClass: 'metal', decimals: 2, ... }
```

If an existing source can price it, you are done — it appears in the picker,
the converter and the charts. Otherwise implement `PriceSource`
(`src/sources/types.ts`) and register it in `src/sources/registry.ts`.

## Layout

```
app/                    Screens (expo-router: file path = route)
  (tabs)/               Rates, Convert, Settings
  pair/[id].tsx         Pair detail with chart
  add-pair.tsx          Add-pair modal
src/
  domain/               Pure logic: rate math, formatting, chart geometry
  sources/              Price feeds + the registry that batches across them
  hooks/                react-query bindings
  store/                Persisted watchlist and settings (zustand)
  components/           Shared UI
  theme/                Light and dark palettes
__tests__/              Unit and render tests
```

`src/domain` is pure — no React, no network — which is why the rate math is
covered by fast tests that run anywhere.

## Development

```bash
npm test          # 92 tests: rate math, formatting, source adapters, rendering
npm run typecheck # tsc --noEmit
npm start         # dev server + QR code
```

Tests are split by what they need at runtime: `__tests__/domain` runs the pure
logic on plain Node, `__tests__/native` uses the Expo preset for components and
the AsyncStorage-backed stores.

If your phone can't load the app, start with `npx expo start --tunnel`. The
default LAN address is unreachable from mobile data, and also from a phone on
the same Wi-Fi when the dev server runs under WSL2.

The source adapters are tested against recorded response shapes, so if
CoinGecko or Frankfurter change their JSON, `__tests__/sources.test.ts` is what
fails first.

## Building an APK

Expo Go is fine for development, but an APK is a real installable app that
runs without a dev server. The build happens on Expo's servers, so no Android
SDK is needed locally:

```bash
npm install -g eas-cli
eas login                              # a free Expo account
eas build --platform android --profile preview
```

The `preview` profile in `eas.json` emits an **APK** rather than an AAB, which
is what you want for sideloading. When the build finishes the CLI prints a
download link — open it on the phone and install (Android will ask you to allow
installs from that source). The first build takes 10–20 minutes in the free
queue and prompts to generate a signing keystore; let it.

## Shipping to the app stores

```bash
eas build --platform android --profile production   # AAB for Play
eas build --platform ios --profile production
eas submit
```

Bundle identifiers are set to `com.exchaing.app` in `app.json` — change these
to your own before submitting.

## Ideas for later

- Price alerts ("tell me when EUR/USD passes 1.10") — needs push notifications.
- Home-screen widgets.
- Offline cache of the last known rates, so the list is populated on launch
  before the first request returns.
- Drag to reorder the watchlist (`move()` already exists in the store).
