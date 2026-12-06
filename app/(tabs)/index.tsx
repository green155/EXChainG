import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { DraggableRows } from '../../src/components/DraggableRows';
import { PairCard } from '../../src/components/PairCard';
import { Screen } from '../../src/components/Screen';
import { SwipeableRow } from '../../src/components/SwipeableRow';
import { UndoBar } from '../../src/components/UndoBar';
import { formatRelativeTime } from '../../src/domain/format';
import { Pair, pairKey } from '../../src/domain/pair';
import { usePairQuotes } from '../../src/hooks/useRates';
import { useSettings } from '../../src/store/settings';
import { useWatchlist } from '../../src/store/watchlist';
import { TITLE_SCALE, radius, spacing, useTheme } from '../../src/theme';

export default function RatesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const pairs = useWatchlist((s) => s.pairs);
  const remove = useWatchlist((s) => s.remove);
  const insert = useWatchlist((s) => s.insert);
  const move = useWatchlist((s) => s.move);
  const haptics = useSettings((s) => s.haptics);

  const [editing, setEditing] = useState(false);
  // The last removal, kept only while the undo bar is up.
  const [undo, setUndo] = useState<{ pair: Pair; index: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const { quotes, query } = usePairQuotes(pairs);

  // Re-render the "updated Xs ago" stamp without refetching.
  const [, forceTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => forceTick((n) => n + 1), 15_000);
    return () => clearInterval(timer);
  }, []);

  // A gentle tick when new numbers land, so a glance is not required.
  //
  // Keyed on the prices themselves, not on the fetch. A refresh that returns
  // the same figures is not news, and the ECB publishes once a working day --
  // buzzing every ten minutes to report that nothing moved trains the user to
  // ignore the one buzz that meant something.
  const lastPrices = useRef<string | null>(null);
  useEffect(() => {
    const prices = query.data?.prices;
    if (!prices) return;

    const fingerprint = JSON.stringify(
      Object.keys(prices)
        .sort()
        .map((id) => [id, prices[id]]),
    );
    const changed = lastPrices.current !== null && lastPrices.current !== fingerprint;
    lastPrices.current = fingerprint;

    if (changed && haptics) Haptics.selectionAsync().catch(() => {});
  }, [query.data?.prices, haptics]);

  const onRemove = useCallback(
    (index: number) => {
      const pair = pairs[index];
      if (!pair) return;
      if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      remove(pair);
      setUndo({ pair, index });
    },
    [pairs, remove, haptics],
  );

  const onUndo = useCallback(() => {
    if (!undo) return;
    insert(undo.pair, undo.index);
    setUndo(null);
  }, [undo, insert]);

  const dismissUndo = useCallback(() => setUndo(null), []);

  const errors = query.data?.errors ?? [];
  const hasRates = quotes.some((q) => q.rate != null);

  return (
    <Screen>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: theme.text }]} maxFontSizeMultiplier={TITLE_SCALE}>
            Rates
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {query.isFetching && !query.data
              ? 'Loading…'
              : `Updated ${formatRelativeTime(query.data?.fetchedAt)}`}
          </Text>
        </View>

        <Pressable
          onPress={() => setEditing((v) => !v)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Finish editing watchlist' : 'Edit watchlist'}
          style={[styles.headerButton, { backgroundColor: editing ? theme.accentSoft : 'transparent' }]}
        >
          <Text style={{ color: editing ? theme.accent : theme.textMuted, fontWeight: '600' }}>
            {editing ? 'Done' : 'Edit'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => router.push('/add-pair')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Add a pair"
          style={[styles.headerButton, { backgroundColor: theme.accentSoft }]}
        >
          <Ionicons name="add" size={22} color={theme.accent} />
        </Pressable>
      </View>

      {errors.length > 0 && hasRates && (
        <View style={[styles.banner, { backgroundColor: `${theme.danger}14`, borderColor: `${theme.danger}33` }]}>
          <Ionicons name="warning-outline" size={16} color={theme.danger} />
          <Text style={[styles.bannerText, { color: theme.danger }]} numberOfLines={2}>
            {errors.map((e) => e.sourceId).join(', ')} unavailable — showing last known values.
          </Text>
        </View>
      )}

      {editing ? (
        // Editing swaps the list for a draggable one. The FlatList stays
        // exactly as it was for reading rates, so nothing about dragging can
        // reach the screen people actually spend their time on.
        <ScrollView contentContainerStyle={styles.list} scrollEnabled={!dragging}>
          <DraggableRows
            data={quotes}
            keyExtractor={(item) => item.key}
            gap={spacing.sm}
            onMove={move}
            onDraggingChange={setDragging}
            renderItem={(item, index) => (
              <PairCard
                quote={item}
                editing
                loading={query.isLoading}
                // Tapping is off while arranging: the whole row is the thing
                // being dragged, so it cannot also be a link.
                onPress={() => {}}
                onRemove={() => onRemove(index)}
                onMoveUp={() => move(index, index - 1)}
                onMoveDown={() => move(index, index + 1)}
                canMoveUp={index > 0}
                canMoveDown={index < quotes.length - 1}
              />
            )}
          />
        </ScrollView>
      ) : (
      <FlatList
        data={quotes}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: spacing.sm }} />}
        refreshControl={
          <RefreshControl
            refreshing={query.isFetching && !!query.data}
            onRefresh={() => query.refetch()}
            tintColor={theme.textMuted}
            colors={[theme.accent]}
            progressBackgroundColor={theme.surface}
          />
        }
        renderItem={({ item, index }) => (
          <SwipeableRow onDelete={() => onRemove(index)} deleteLabel="Remove">
            <PairCard
              quote={item}
              loading={query.isLoading}
              onPress={() => router.push(`/pair/${encodeURIComponent(pairKey(item.pair))}`)}
            />
          </SwipeableRow>
        )}
        ListEmptyComponent={
          query.isLoading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={theme.accent} />
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="albums-outline" size={40} color={theme.textFaint} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>No pairs yet</Text>
              <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
                Add a currency, crypto or metal pair to start watching it.
              </Text>
              <Pressable
                onPress={() => router.push('/add-pair')}
                style={[styles.cta, { backgroundColor: theme.accent }]}
              >
                <Text style={styles.ctaText}>Add a pair</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          query.isError && !hasRates ? (
            <View style={styles.empty}>
              <Ionicons name="cloud-offline-outline" size={36} color={theme.textFaint} />
              <Text style={[styles.emptyTitle, { color: theme.text }]}>Can’t reach the rate feeds</Text>
              <Text style={[styles.emptyBody, { color: theme.textMuted }]}>
                Check your connection and pull down to retry.
              </Text>
            </View>
          ) : null
        }
      />
      )}

      <UndoBar
        message={undo ? `${pairKey(undo.pair)} removed` : null}
        onUndo={onUndo}
        onDismiss={dismissUndo}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { fontSize: 12, marginTop: 2, fontVariant: ['tabular-nums'] },
  headerButton: {
    minWidth: 38,
    // minHeight, not height: at a large system font size a fixed box clips its
    // own label instead of growing with it.
    minHeight: 38,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  bannerText: { flex: 1, fontSize: 12, fontWeight: '500' },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    ...Platform.select({ default: {} }),
  },
  empty: { alignItems: 'center', paddingTop: spacing.xxl * 2, gap: spacing.sm },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginTop: spacing.sm },
  emptyBody: { fontSize: 13, textAlign: 'center', maxWidth: 260, lineHeight: 19 },
  cta: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.pill,
  },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
