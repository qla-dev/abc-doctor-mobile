import { useCallback, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ClipboardList, Layers, MessageSquare, Mic, Play } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguage } from '@/context/LanguageContext';
import { createGlobalStyles } from '@/theme/styles';
import { AppCard } from '@/components/common/AppCard';
import { EmptyContent } from '@/components/common/EmptyContent';
import { Badge } from '@/components/common/Badge';
import { ApiError } from '@/lib/api';
import { Mark, type MarkConversation } from '@/services/mark';
import { formatDateLabel, localeFor, toDateString } from '@/lib/dateLabel';
import { isStudyKind, studyKindFromContext, studyKindLabels, type StudyKind } from '@/lib/handbookStudy';

/**
 * Every thread Mark has held, newest first, and a way back into any of them.
 *
 * Re-reads on focus rather than once on mount: a consultation started, backed out of, and looked
 * for here a second later has to be in the list, and it was not there when this screen first ran.
 */
export default function HistoryScreen() {
  const { studyKind } = useLocalSearchParams<{ studyKind?: string }>();
  const kind = isStudyKind(studyKind) ? studyKind : undefined;
  return <HistoryList key={kind ?? 'all'} kind={kind} />;
}

function HistoryList({ kind }: { kind?: StudyKind }) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const g = createGlobalStyles(colors);

  const [threads, setThreads] = useState<MarkConversation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await Mark.conversations(kind);
      setThreads(kind ? list.filter(thread => studyKindFromContext(thread.context) === kind) : list);
      setError(null);
    } catch (e) {
      setError((e as ApiError).message);
    }
  }, [kind]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  /**
   * Every thread goes back to the same screen. The simulator used to have a room of its own for
   * the vitals and the two action buttons; the chat carries those itself now, so a case is just
   * a conversation with a patient in it.
   */
  const reopen = (thread: MarkConversation) => {
    router.push({ pathname: kind ? '/study-replay' : '/mark', params: { conversationId: String(thread.id) } });
  };

  const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 11 },
    title: { color: colors.text, fontSize: 15, fontWeight: '700' },
    meta: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
    error: { color: colors.red, fontSize: 13.5 },
  });

  return (
    <View style={g.screen}>
      <Stack.Screen options={{ title: t(kind === 'flashcards' ? 'quiz.myCards' : kind ? 'quiz.myQuizzes' : 'history.title') }} />
      {threads?.length === 0 && !error ? (
        <EmptyContent
          icon={kind === 'flashcards' ? Layers : kind ? ClipboardList : MessageSquare}
          title={t(kind ? 'quiz.emptySavedSets' : 'history.empty')}
        />
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ padding: 16, gap: 12 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.blue}
              onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }}
            />
          }
        >
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {threads === null && !error ? <ActivityIndicator color={colors.blue} /> : null}

          {threads?.map(thread => {
            const day = thread.last_message_at
              ? formatDateLabel(toDateString(new Date(thread.last_message_at)), t, localeFor(language))
              : null;
            const spoken = thread.modality === 'voice';
            const skillName = thread.patient ? t('skills.patient_simulator') : thread.skill?.name;
            const format = studyKindFromContext(thread.context);

            return (
              <AppCard key={thread.id} onPress={() => reopen(thread)}>
                <View style={styles.row}>
                  {kind === 'flashcards' ? <Layers size={19} color={colors.blue} /> : kind ? <ClipboardList size={19} color={colors.blue} /> : spoken
                    ? <Mic size={19} color={colors.indigo} />
                    : <MessageSquare size={19} color={colors.blue} />}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.title} numberOfLines={1}>
                      {thread.patient?.name ?? thread.title ?? skillName ?? `#${thread.id}`}
                    </Text>
                    <Text style={styles.meta} numberOfLines={1}>
                      {[format ? t(studyKindLabels[format]) : skillName, day, format ? null : thread.context].filter(Boolean).join(' · ')}
                    </Text>
                  </View>
                  {kind ? <Play size={18} color={colors.blue} /> : <Badge label={spoken ? t('setup.modeVoice') : t('setup.modeText')} tone={spoken ? 'indigo' : 'blue'} />}
                </View>
              </AppCard>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
