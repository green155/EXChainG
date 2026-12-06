import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AssetGlyph } from '../../src/components/AssetGlyph';
import { AssetPicker } from '../../src/components/AssetPicker';
import { DraggableRows } from '../../src/components/DraggableRows';
import { ReorderButtons } from '../../src/components/ReorderButtons';
import { Screen } from '../../src/components/Screen';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { UndoBar } from '../../src/components/UndoBar';
import { requireAsset } from '../../src/domain/assets';
import { formatAmount, formatEnteredAmount, formatRate, parseAmount } from '../../src/domain/format';
import { Pair } from '../../src/domain/pair';
import { usePairQuotes } from '../../src/hooks/useRates';
import { useConverter } from '../../src/store/converter';
import { useSettings } from '../../src/store/settings';
import { DENSE_SCALE, TITLE_SCALE, radius, spacing, useTheme } from '../../src/theme';

const QUICK_AMOUNTS = [10, 100, 1000, 10000];

export default function ConvertScreen() {
  const theme = useTheme();
  const haptics = useSettings((s) => s.haptics);

  const base = useConverter((s) => s.base);
  const targets = useConverter((s) => s.targets);
  const setBase = useConverter((s) => s.setBase);
  const addTarget = useConverter((s) => s.addTarget);
  const removeTarget = useConverter((s) => s.removeTarget);
  const insertTarget = useConverter((s) => s.insertTarget);
  const moveTarget = useConverter((s) => s.moveTarget);

  const [input, setInput] = useState('100');
  const [picking, setPicking] = useState<'base' | 'target' | null>(null);
  const [editing, setEditing] = useState(false);
  // The last removal, kept only while the undo bar is up.
  const [undo, setUndo] = useState<{ id: string; index: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  // One quote per target, all derived from a single price fetch.
  const pairs = useMemo<Pair[]>(
    () => targets.map((quote) => ({ base, quote })),
    [base, targets],
  );
  const { quotes, query } = usePairQuotes(pairs);

  const amount = parseAmount(input);
  const baseAsset = requireAsset(base);

  const dropTarget = (id: string) => {
    const index = targets.indexOf(id);
    if (index === -1) return;
    if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    removeTarget(id);
    setUndo({ id, index });
  };

  /**
   * One converted-currency row.
   *
   * `standalone` is for editing, where the row is a card in its own right
   * rather than a band inside the grouped one: a row being dragged has to be
   * able to leave the stack, and inside the grouped card its border would cut
   * it off.
   */
  const targetRow = (quote: (typeof quotes)[number], index: number, standalone: boolean) => {
    const target = requireAsset(quote.pair.quote);
    const converted = amount != null && quote.rate != null ? amount * quote.rate : null;

    return (
      <Pressable
        onPress={() => (standalone ? undefined : tapRow(target.id, converted))}
        accessibilityRole="button"
        accessibilityLabel={`${formatAmount(converted, target)}. Tap to convert from ${target.name} instead.`}
        style={({ pressed }) => [
          styles.row,
          standalone && {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: StyleSheet.hairlineWidth,
            borderRadius: radius.lg,
          },
          !standalone &&
            index > 0 && {
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.border,
            },
          pressed && !standalone && { backgroundColor: theme.surfaceAlt },
        ]}
      >
        <AssetGlyph asset={target} size={34} />

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={[styles.rowCode, { color: theme.text }]}>{target.code}</Text>
          <Text style={[styles.rowRate, { color: theme.textMuted }]} numberOfLines={1}>
            1 {baseAsset.code} = {formatRate(quote.rate, target)}
          </Text>
        </View>

        {editing ? (
          // Same trade as the rates list: while arranging, the converted
          // figure yields its place to the controls.
          <ReorderButtons
            onUp={() => moveTarget(index, index - 1)}
            onDown={() => moveTarget(index, index + 1)}
            canUp={index > 0}
            canDown={index < targets.length - 1}
            label={target.code}
          />
        ) : (
          <Text
            style={[
              styles.rowAmount,
              { color: converted == null ? theme.textFaint : theme.text },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={DENSE_SCALE}
          >
            {query.isLoading ? '…' : formatAmount(converted, target)}
          </Text>
        )}

        {editing && (
          <Pressable
            onPress={() => dropTarget(target.id)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${target.code}`}
            style={[styles.remove, { backgroundColor: `${theme.danger}1F` }]}
          >
            <Text
              style={{ color: theme.danger, fontSize: 18, fontWeight: '700', lineHeight: 20 }}
            >
              −
            </Text>
          </Pressable>
        )}
      </Pressable>
    );
  };

  const tapRow = (targetId: string, converted: number | null) => {
    if (haptics) Haptics.selectionAsync().catch(() => {});
    // Carry the value across so the amount keeps meaning the same money.
    if (converted != null) setInput(String(Number(converted.toFixed(6))));
    setBase(targetId);
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
          keyboardShouldPersistTaps="handled"
          // A drag runs along the same axis as a scroll. Once a row has been
          // picked up this view has to stop scrolling, or it takes the
          // gesture back and the row is dropped mid-move.
          scrollEnabled={!dragging}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
              Convert
            </Text>
            <Pressable
              onPress={() => setEditing((v) => !v)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={editing ? 'Finish editing currencies' : 'Edit currencies'}
              style={[
                styles.headerButton,
                { backgroundColor: editing ? theme.accentSoft : 'transparent' },
              ]}
            >
              <Text style={{ color: editing ? theme.accent : theme.textMuted, fontWeight: '600' }}>
                {editing ? 'Done' : 'Edit'}
              </Text>
            </Pressable>
          </View>

          <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.panelLabel, { color: theme.textFaint }]}>AMOUNT</Text>
            <View style={styles.panelRow}>
              <TextInput
                value={input}
                onChangeText={setInput}
                keyboardType="decimal-pad"
                selectTextOnFocus
                accessibilityLabel="Amount to convert"
                placeholder="0"
                placeholderTextColor={theme.textFaint}
                maxFontSizeMultiplier={DENSE_SCALE}
                style={[styles.input, { color: theme.text }]}
              />

              <Pressable
                onPress={() => setPicking('base')}
                accessibilityRole="button"
                accessibilityLabel={`Change source currency, currently ${baseAsset.name}`}
                style={[styles.assetButton, { backgroundColor: theme.surfaceAlt }]}
              >
                <AssetGlyph asset={baseAsset} size={28} />
                <Text style={[styles.assetCode, { color: theme.text }]}>{baseAsset.code}</Text>
                <Ionicons name="chevron-down" size={14} color={theme.textMuted} />
              </Pressable>
            </View>
          </View>

          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((value) => (
              <Pressable
                key={value}
                onPress={() => setInput(String(value))}
                style={[styles.quick, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Text style={{ color: theme.textMuted, fontWeight: '600', fontSize: 13 }}>
                  {value.toLocaleString('en-US')}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { color: theme.textFaint }]}>
            {amount == null ? 'CONVERTS TO' : `${formatEnteredAmount(amount, baseAsset)} IS WORTH`}
          </Text>

          {targets.length === 0 ? (
            <View style={[styles.list, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.empty, { color: theme.textMuted }]}>
                No currencies yet — add one below.
              </Text>
            </View>
          ) : editing ? (
            // Each row becomes a card of its own while arranging. Inside the
            // grouped card a dragged row would be clipped by the very border
            // that groups it, so the grouping is what gives way.
            <DraggableRows
              data={quotes}
              keyExtractor={(quote) => quote.key}
              gap={spacing.sm}
              onMove={moveTarget}
              onDraggingChange={setDragging}
              renderItem={(quote, index) => targetRow(quote, index, true)}
            />
          ) : (
            <View style={[styles.list, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              {quotes.map((quote, index) => (
                <SwipeableRow
                  key={quote.key}
                  onDelete={() => dropTarget(requireAsset(quote.pair.quote).id)}
                  deleteLabel="Remove"
                  // These rows stack inside one card, so the backdrop stays
                  // square like its neighbours.
                  cornerRadius={0}
                >
                  {targetRow(quote, index, false)}
                </SwipeableRow>
              ))}
            </View>
          )}

          <Pressable
            onPress={() => setPicking('target')}
            style={[styles.add, { borderColor: theme.accent + '55' }]}
          >
            <Ionicons name="add" size={18} color={theme.accent} />
            <Text style={{ color: theme.accent, fontWeight: '700' }}>Add currency</Text>
          </Pressable>

          <Text style={[styles.hint, { color: theme.textFaint }]}>
            Tap any row to convert from that currency instead.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <UndoBar
        message={undo ? `${undo.id} removed` : null}
        onUndo={() => {
          if (!undo) return;
          insertTarget(undo.id, undo.index);
          setUndo(null);
        }}
        onDismiss={() => setUndo(null)}
      />

      <AssetPicker
        visible={picking !== null}
        title={picking === 'base' ? 'Convert from' : 'Add currency'}
        selected={picking === 'base' ? base : undefined}
        exclude={picking === 'base' ? targets : [...targets, base]}
        onClose={() => setPicking(null)}
        onSelect={(asset) => {
          if (picking === 'base') setBase(asset.id);
          else addTarget(asset.id);
          setPicking(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
  title: { flex: 1, fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  headerButton: {
    minWidth: 38,
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  panel: { padding: spacing.lg, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth },
  panelLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 0.8 },
  panelRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  assetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
  },
  assetCode: { fontSize: 15, fontWeight: '700' },
  input: {
    flex: 1,
    // Flex items default to min-width:auto and refuse to shrink below their
    // intrinsic width, which would let a long amount push the currency button
    // off the edge instead of staying inside the panel.
    minWidth: 0,
    fontSize: 30,
    fontWeight: '700',
    // The amount reads first, so it sits where the eye starts.
    textAlign: 'left',
    fontVariant: ['tabular-nums'],
    padding: 0,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
    justifyContent: 'center',
  },
  quick: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  list: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  rowCode: { fontSize: 16, fontWeight: '700' },
  rowRate: { fontSize: 11, marginTop: 2, fontVariant: ['tabular-nums'] },
  rowAmount: { fontSize: 18, fontWeight: '700', fontVariant: ['tabular-nums'] },
  remove: {
    width: 26,
    height: 26,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { padding: spacing.xl, textAlign: 'center', fontSize: 13 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  hint: { fontSize: 11, textAlign: 'center', marginTop: spacing.lg },
});
