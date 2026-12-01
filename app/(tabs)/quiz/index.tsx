import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { FallbackTabHeader, useTabScrollPadding } from '@/components/common/TabHeader';
import { useScreenHeader } from '@/hooks/useScreenHeader';
import { CheckCheck, Clock, Crosshair, GraduationCap, Layers, ListChecks, MessageSquareText, MessagesSquare, CircleUserRound, Shuffle, Sliders } from 'lucide-react-native';
import { useLeaderboardControl } from '@/hooks/useLeaderboardControl';
import { useTheme } from '@/theme/ThemeProvider';
import { useLanguage } from '@/context/LanguageContext';
import { createGlobalStyles } from '@/theme/styles';
import { AppCard } from '@/components/common/AppCard';
import { Badge } from '@/components/common/Badge';
import { SectionHeader } from '@/components/common/SectionHeader';
import { SectionIntro } from '@/components/common/SectionIntro';
import { ChoiceCards, type Choice } from '@/components/common/ChoiceCards';
import { AppButton } from '@/components/common/AppButton';
import { QUIZ_QUESTIONS_DATA } from '@/data/quizzesData';
import { DailyChallengeEntry } from '@/components/common/DailyChallengeEntry';

type TestKind = 'flashcards' | 'multiple' | 'truefalse' | 'open';

export default function QuizScreen() {
  const { colors } = useTheme();
  const { t } = useLanguage();

  const bottomPad = useTabScrollPadding();
  const leaderboard = useLeaderboardControl();
  const usesNativeHeader = useScreenHeader({ title: t('tabs.tests'),
    left: [leaderboard.native],
    right: [
      { sfSymbol: 'bubble.left.and.bubble.right', accessibilityLabel: t('history.title'), identifier: 'history', onPress: () => router.push('/history') },
      { sfSymbol: 'person.crop.circle', accessibilityLabel: t('common.profile'), identifier: 'profile', onPress: () => router.push('/settings') }],
  });
  const g = createGlobalStyles(colors);

  const [kind, setKind] = useState<TestKind>('flashcards');

  const kinds: Choice<TestKind>[] = [
    { value: 'flashcards', label: t('quiz.flashcards'), hint: t('quiz.flashcardsHint'), tone: 'blue',
      icon: p => <Layers {...p} /> },
    { value: 'multiple', label: t('quiz.multipleChoice'), hint: t('quiz.multipleChoiceHint'), tone: 'indigo',
      icon: p => <ListChecks {...p} /> },
    { value: 'truefalse', label: t('quiz.trueFalse'), hint: t('quiz.trueFalseHint'), tone: 'green',
      icon: p => <CheckCheck {...p} /> },
    { value: 'open', label: t('quiz.openQuestion'), hint: t('quiz.openQuestionHint'), tone: 'orange',
      icon: p => <MessageSquareText {...p} /> },
  ];

  const modes = [
    { key: 'quick', label: t('quiz.quickFire'), icon: Shuffle, tint: colors.blue, count: 10 },
    { key: 'topic', label: t('quiz.byTopic'), icon: GraduationCap, tint: colors.indigo, count: 20 },
    { key: 'exam', label: t('quiz.examMode'), icon: Clock, tint: colors.orange, count: 40 },
    { key: 'weak', label: t('quiz.weakAreas'), icon: Crosshair, tint: colors.red, count: 15 },
    { key: 'custom', label: t('quiz.custom'), icon: Sliders, tint: colors.green, count: 0 },
  ];

  const styles = StyleSheet.create({
    formatScroller: { marginTop: 2, marginHorizontal: -g.scrollContent.paddingHorizontal },
    modeRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
    iconWrap: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
    modeLabel: { color: colors.text, fontSize: 15.5, fontWeight: '700' },
    modeSub: { color: colors.muted, fontSize: 12.5, marginTop: 2 },
    bankNote: { color: colors.muted, fontSize: 12.5, lineHeight: 18 },
  });

  return (
    <View style={g.screen} collapsable={false}>
      <FallbackTabHeader
        title={t('tabs.tests')}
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
        <View style={g.scrollContent}>
          <SectionIntro subtitle={t('quiz.subtitle')} />
          <DailyChallengeEntry />
          <SectionHeader title={t('quiz.chooseType')} />

          <View style={styles.formatScroller}>
            <ChoiceCards options={kinds} value={kind} onChange={setKind} horizontalPadding={g.scrollContent.paddingHorizontal} singleLineLabels />
          </View>

          <SectionHeader title={t('quiz.start')} />
          <AppCard onPress={() => router.push({ pathname: '/history', params: { studyKind: kind } })}>
            <View style={styles.modeRow}>
              <View style={[styles.iconWrap, { backgroundColor: colors.blue + '22' }]}>
                {kind === 'flashcards' ? <Layers size={21} color={colors.blue} /> : <ListChecks size={21} color={colors.blue} />}
              </View>
              <Text style={styles.modeLabel}>{t(kind === 'flashcards' ? 'quiz.myCards' : 'quiz.myQuizzes')}</Text>
            </View>
          </AppCard>
          {modes.map(mode => {
            const Icon = mode.icon;
            return (
              <AppCard
                key={mode.key}
                onPress={() => router.push(kind === 'flashcards'
                  ? { pathname: '/flashcards', params: { mode: mode.key } }
                  : { pathname: '/quiz/player', params: { mode: mode.key, kind } })}
              >
                <View style={styles.modeRow}>
                  <View style={[styles.iconWrap, { backgroundColor: mode.tint + '22' }]}>
                    <Icon size={21} color={mode.tint} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modeLabel}>{mode.label}</Text>
                    <Text style={styles.modeSub}>
                      {mode.count > 0 ? `${mode.count} ${t('quiz.title').toLowerCase()}` : t('quiz.custom')}
                    </Text>
                  </View>
                  {mode.count > 0 ? <Badge label={String(mode.count)} tone="blue" /> : null}
                </View>
              </AppCard>
            );
          })}

          <SectionHeader title={t('progress.recentQuizzes')} />
          <AppCard>
            <Text style={styles.bankNote}>
              {QUIZ_QUESTIONS_DATA.length} vignettes in the bank across{' '}
              {new Set(QUIZ_QUESTIONS_DATA.map(q => q.category)).size} categories.
            </Text>
          </AppCard>
        </View>
      </ScrollView>
    </View>
  );
}
