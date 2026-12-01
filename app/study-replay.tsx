import { useContext, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { HeaderHeightContext } from 'expo-router/build/react-navigation/elements/Header/HeaderHeightContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { AppButton } from '@/components/common/AppButton';
import { HeaderCircleButton } from '@/components/common/HeaderCircleButton';
import { EmptyContent } from '@/components/common/EmptyContent';
import { EmptyState } from '@/components/common/EmptyState';
import { ClipboardList, Layers, MessagesSquare } from 'lucide-react-native';
import { MarkQuizCard, readMarkQuiz } from '@/components/mark/MarkQuizCard';
import { useLanguage } from '@/context/LanguageContext';
import { studyKindFromContext } from '@/lib/handbookStudy';
import { useLiquidGlassActive } from '@/lib/nativeTabBarPreference';
import { Mark } from '@/services/mark';
import { createGlobalStyles } from '@/theme/styles';
import { useTheme } from '@/theme/ThemeProvider';

export default function StudyReplayScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  return <StudyReplay key={conversationId} id={Number(conversationId)} />;
}

function StudyReplay({ id }: { id: number }) {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const g = createGlobalStyles(colors);
  const { bottom } = useSafeAreaInsets();
  const glass = useLiquidGlassActive();
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const [index, setIndex] = useState(0);
  const [replayId, setReplayId] = useState(randomUUID);
  const thread = useQuery({ queryKey: ['study-replay', id], queryFn: () => Mark.conversation(id), enabled: Number.isSafeInteger(id) && id > 0 });
  const cards = (thread.data?.messages ?? []).flatMap(message => {
    if (message.role !== 'assistant') return [];
    const quiz = readMarkQuiz(message.meta?.quiz);
    return quiz ? [{ id: message.id, quiz }] : [];
  });
  const current = cards[index];
  const kind = studyKindFromContext(thread.data?.context);
  const flashcards = kind === 'flashcards';
  const title = t(flashcards ? 'quiz.myCards' : 'quiz.myQuizzes');
  const headerOptions = {
    title,
    headerRight: cards.length ? () => (
      <HeaderCircleButton
        accessibilityRole="button"
        accessibilityLabel={t('quiz.openConversation')}
        hitSlop={10}
        onPress={() => router.push({ pathname: '/mark', params: { conversationId: String(id) } })}
      >
        <MessagesSquare size={21} color={colors.blue} />
      </HeaderCircleButton>
    ) : undefined,
  };

  if (!cards.length && !thread.isLoading && !thread.isError) {
    return (
      <View style={g.screen}>
        <Stack.Screen options={headerOptions} />
        <EmptyContent icon={kind === 'flashcards' ? Layers : ClipboardList} title={t('quiz.emptySavedSets')} />
      </View>
    );
  }

  const question = current ? (
    <>
      <View style={styles.heading}>
        <Text style={[styles.title, { color: colors.text }]}>{thread.data?.title}</Text>
        <Text style={{ color: colors.secondaryText }}>{index + 1}/{cards.length}</Text>
      </View>
      <MarkQuizCard
        key={`${replayId}:${current.id}`}
        messageId={current.id}
        quiz={current.quiz}
        replayId={replayId}
        fillFlashcard={flashcards}
        nextLabel={index === cards.length - 1 ? t('common.done') : undefined}
        onNext={() => setIndex(index + 1)}
      />
    </>
  ) : null;

  const content = question ?? (cards.length > 0 ? (
    <>
      <EmptyState title={t('quiz.replayComplete')} />
      <AppButton label={t('quiz.replay')} full glass rounded onPress={() => {
        setReplayId(randomUUID());
        setIndex(0);
      }} />
    </>
  ) : thread.isLoading ? <ActivityIndicator color={colors.blue} /> : thread.isError ? (
    <>
      <Text accessibilityRole="alert" style={{ color: colors.red }}>{thread.error.message}</Text>
      <AppButton label={t('common.retry')} tone="secondary" full onPress={() => void thread.refetch()} />
    </>
  ) : null);

  if (flashcards) {
    return (
      <View style={[g.screen, styles.flashcards, { paddingTop: (glass ? headerHeight : 0) + 16, paddingBottom: Math.max(bottom, 12) }]}>
        <Stack.Screen options={headerOptions} />
        {content}
      </View>
    );
  }

  return (
    <ScrollView
      style={g.screen}
      contentContainerStyle={g.headerScrollContent}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen options={headerOptions} />
      {content}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flashcards: { paddingHorizontal: 16, gap: 14 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, fontSize: 18, fontWeight: '700' },
});
