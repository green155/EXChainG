import { StyleSheet, Text, View } from 'react-native';
import { Asset, AssetClass, assetFlag, assetGlyph } from '../domain/assets';
import { Theme, radius, useTheme } from '../theme';

export function classColor(theme: Theme, assetClass: AssetClass): string {
  if (assetClass === 'crypto') return theme.classCrypto;
  if (assetClass === 'metal') return theme.classMetal;
  return theme.classFiat;
}

/**
 * Rounded tile identifying an asset, tinted by asset class.
 *
 * Currencies show their flag. The currency symbol used to go here, but ten of
 * them are "$" and two are "¥", so a third of the catalogue had a tile that
 * said nothing — and the code is already written in bold beside it. A flag is
 * the one mark that differs for every currency.
 *
 * Crypto and metals have no country, so they keep a glyph.
 */
export function AssetGlyph({ asset, size = 40 }: { asset: Asset; size?: number }) {
  const theme = useTheme();
  const color = classColor(theme, asset.assetClass);
  const flag = assetFlag(asset);
  const glyph = assetGlyph(asset);

  // An emoji carries its own colours and wants the room. A letterform is
  // tinted, and shrinks as it lengthens so four characters still fit.
  const LETTER_SCALE: Record<number, number> = { 1: 0.46, 2: 0.36, 3: 0.3, 4: 0.24 };
  const fontSize = flag ? size * 0.56 : size * (LETTER_SCALE[glyph.length] ?? 0.24);

  return (
    <View
      // Decorative: the code and name sit right beside it, so a screen reader
      // announcing "flag of Georgia" first would only add noise.
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: radius.md,
          backgroundColor: `${color}22`,
          borderColor: `${color}44`,
        },
      ]}
    >
      <Text style={[styles.glyph, { color, fontSize }]} numberOfLines={1}>
        {glyph}
      </Text>
    </View>
  );
}

/** Overlapping pair of glyphs — base in front, quote behind. */
export function PairGlyph({ base, quote, size = 40 }: { base: Asset; quote: Asset; size?: number }) {
  const theme = useTheme();
  return (
    <View style={{ width: size * 1.45, height: size }}>
      <View style={styles.behind}>
        <View style={{ borderRadius: radius.md, borderWidth: 2, borderColor: theme.bg }}>
          <AssetGlyph asset={quote} size={size} />
        </View>
      </View>
      <View style={styles.front}>
        <AssetGlyph asset={base} size={size} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  glyph: { fontWeight: '700' },
  behind: { position: 'absolute', right: 0, top: 0 },
  front: { position: 'absolute', left: 0, top: 0 },
});
