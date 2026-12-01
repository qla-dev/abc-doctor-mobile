import { useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { FallbackTabHeader, useTabScrollPadding } from '@/components/common/TabHeader';
import { useScreenHeader } from '@/hooks/useScreenHeader';
import { useLeaderboardControl } from '@/hooks/useLeaderboardControl';
import { BookOpen, MessagesSquare, Search, CircleUserRound } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguage } from '@/context/LanguageContext';
import { createGlobalStyles } from '@/theme/styles';
import { GlassPanel } from '@/components/common/GlassPanel';
import { List } from '@/components/common/List';
import { ListItem } from '@/components/common/ListItem';
import { Badge } from '@/components/common/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionHeader } from '@/components/common/SectionHeader';
import { AppButton } from '@/components/common/AppButton';
import { HandbookFieldIcon } from '@/components/common/HandbookFieldIcon';
import { useHandbook } from '@/hooks/useHandbook';

export default function HandbookScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const bottomPad = useTabScrollPadding();
  const leaderboard = useLeaderboardControl();
  const usesNativeHeader = useScreenHeader({ title: t('tabs.handbook'),
    left: [leaderboard.native],
    right: [
      { sfSymbol: 'bubble.left.and.bubble.right', accessibilityLabel: t('history.title'), identifier: 'history', onPress: () => router.push('/history') },
      { sfSymbol: 'person.crop.circle', accessibilityLabel: t('common.profile'), identifier: 'profile', onPress: () => router.push('/settings') }],
  });
  const g = createGlobalStyles(colors);
  // Seeded by Home's specialty row, so tapping a branch there lands here already filtered.
  const { q, field } = useLocalSearchParams<{ q?: string; field?: string }>();
  const [query, setQuery] = useState(q ?? '');
  const [fieldId, setFieldId] = useState(field);
  const handbook = useHandbook();
  const fields = handbook.data?.fields;
  const topics = handbook.data?.topics;

  useEffect(() => { setQuery(q ?? ''); setFieldId(field); }, [q, field]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (topics ?? []).filter(topic => {
      if (fieldId && topic.fieldId !== fieldId) return false;
      if (!needle) return true;
      return [
        topic.title, topic.subtitle, topic.category, topic.overview, topic.definitions, topic.mechanisms,
        ...Object.values(topic.clinicalPresentation ?? {}).flat(),
        ...Object.values(topic.diagnosis ?? {}).flat(), ...Object.values(topic.treatment ?? {}).flat(),
        ...(topic.clinicalPearls ?? []), ...(topic.keyPoints ?? []),
      ].join(' ').toLowerCase().includes(needle);
    });
  }, [topics, query, fieldId]);

  const styles = StyleSheet.create({
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 13, paddingVertical: 11 },
    input: { flex: 1, color: colors.text, fontSize: 15, padding: 0 },
    count: { color: colors.muted, fontSize: 12.5 },
    fields: { gap: 8, paddingHorizontal: 16, paddingVertical: 8 },
    field: { minHeight: 36, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 18, paddingHorizontal: 14 },
    fieldLabel: { fontSize: 13, fontWeight: '600' },
  });

  return (
    <View style={g.screen} collapsable={false}>
      <FallbackTabHeader
        title={t('tabs.handbook')}
        left={[leaderboard.fallback]}
        right={[{
          icon: <MessagesSquare size={21} color={colors.blue} />,
          accessibilityLabel: t('history.title'),
          onPress: () => router.push('/history'),
        }, {
          icon: <CircleUserRound size={21} color={colors.blue} />,
          accessibilityLabel: t('common.profile'),
          onPress: () => router.push('/settings'),
        }]}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior={usesNativeHeader ? 'automatic' : 'never'}
        automaticallyAdjustsScrollIndicatorInsets={usesNativeHeader}
        contentContainerStyle={{ paddingBottom: bottomPad }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: 16, paddingBottom: 4 }}>
          <GlassPanel radius={14}>
            <View style={styles.searchRow}>
              <Search size={17} color={colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('handbook.search')}
                placeholderTextColor={colors.muted}
                style={styles.input}
                returnKeyType="search"
                clearButtonMode="while-editing"
              />
            </View>
          </GlassPanel>
        </View>

        {fields?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fields}>
            {[{ id: undefined, name: t('handbook.allCategories'), icon: null }, ...fields].map(item => {
              const selected = fieldId === item.id;
              return (
                <Pressable
                  key={item.id ?? 'all-fields'}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setFieldId(item.id)}
                  style={[styles.field, { backgroundColor: selected ? colors.blue : colors.card }]}
                >
                  {item.id ? <HandbookFieldIcon icon={item.icon} size={15} color={selected ? '#FFF' : colors.blue} /> : null}
                  <Text style={[styles.fieldLabel, { color: selected ? '#FFF' : colors.text }]}>{item.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        <View style={g.scrollContent}>
          {handbook.data ? <SectionHeader
            title={fields?.find(item => item.id === fieldId)?.name ?? t('handbook.title')}
            action={<Text style={styles.count}>{results.length}</Text>}
          /> : null}
          {handbook.isPending ? <ActivityIndicator color={colors.blue} /> : handbook.isError && !handbook.data ? (
            <>
              <Text accessibilityRole="alert" style={{ color: colors.red }}>{handbook.error.message}</Text>
              <AppButton label={t('common.retry')} tone="secondary" full onPress={() => void handbook.refetch()} />
            </>
          ) : results.length === 0 ? (
            <EmptyState icon={<BookOpen size={34} color={colors.muted} />} title={t('handbook.empty')} />
          ) : (
            <List>
              {results.map((topic, index) => (
                <ListItem
                  key={topic.id}
                  title={topic.title}
                  subtitle={topic.subtitle}
                  trailing={<Badge label={topic.category} tone="indigo" />}
                  onPress={() => router.push(`/topic/${topic.id}`)}
                  last={index === results.length - 1}
                />
              ))}
            </List>
          )}
        </View>
      </ScrollView>
      {/* No footer here. A quiz or a set of cards is made OF something, and on this screen
          nothing has been chosen yet — the same two commands sit at the foot of every topic,
          where they know what they are about. */}
    </View>
  );
}
