import { useCallback, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Check, Layers, ListChecks, MessageCircle } from 'lucide-react-native';
import { useLanguage } from '@/context/LanguageContext';
import { activityXp, dailyXpGoal, levelForXp } from '@/lib/learningProgress';
import { useDailyChallenge } from '@/hooks/useDailyChallenge';
import { readLearningProgress, subscribeToLearningProgress } from '@/stores/learningActivity';
import { useTheme } from '@/theme/ThemeProvider';
import { AppCard } from './AppCard';
import { StudyStats } from './StudyStats';

const activities = [
  { key: 'questions', icon: MessageCircle, tone: 'blue' },
  { key: 'answers', icon: ListChecks, tone: 'green' },
  { key: 'flashcards', icon: Layers, tone: 'indigo' },
] as const;

export function LearningProgress() {
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const daily = useDailyChallenge();
  const server = daily.data?.progress;
  const [progress, setProgress] = useState(readLearningProgress);
  useFocusEffect(useCallback(() => {
    const refresh = () => setProgress(readLearningProgress());
    refresh();
    const appState = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    const activity = subscribeToLearningProgress(refresh);
    return () => { appState.remove(); activity.remove(); };
  }, []));

  const weekdays = new Intl.DateTimeFormat(language, { weekday: 'short', timeZone: 'UTC' });
  const dates = new Intl.DateTimeFormat(language, { dateStyle: 'full', timeZone: 'UTC' });
  const xp = Math.max(server?.xp ?? 0, progress.xp);
  const { level, xpInLevel, levelGoal } = levelForXp(xp);
  const week = server?.week.map(day => ({ ...day, date: new Date(day.day * 86_400_000) }))
    ?? progress.week.map(day => ({ ...day, active: false }));

  function meter(label: string, value: number, goal: number, color: string) {
    const fraction = Math.min(1, value / goal);
    return (
      <View style={styles.meter} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: goal, now: Math.min(value, goal) }}>
        <View style={styles.line}>
          <Text style={[styles.body, { color: colors.text }]}>{label}</Text>
          <Text style={[styles.note, { color: colors.muted }]}>{value} / {goal} XP</Text>
        </View>
        <View style={[styles.track, { backgroundColor: colors.input }]}>
          <View style={[styles.fill, { backgroundColor: color, width: `${fraction * 100}%` }]} />
        </View>
      </View>
    );
  }

  return (
    <>
      <StudyStats streak={server?.streak ?? 0} />
      <AppCard>
        <View style={styles.card}>
          <View style={styles.line}>
            <Text accessibilityRole="header" style={[styles.level, { color: colors.text }]}>{t('learning.level', { level })}</Text>
            <Text style={[styles.xp, { color: colors.blue }]}>{xp} XP</Text>
          </View>
          {meter(t('learning.nextLevel'), xpInLevel, levelGoal, colors.blue)}
          {meter(t('learning.dailyGoal'), Math.max(server?.today_xp ?? 0, progress.todayXp), dailyXpGoal, colors.green)}
          <Text style={[styles.note, { color: colors.muted }]}>{t('challenge.status', {
            xp: Math.min(dailyXpGoal, Math.max(server?.today_xp ?? 0, progress.todayXp)), goal: dailyXpGoal,
            challenge: t(daily.data?.completed_today ? 'challenge.quizDone' : 'challenge.quizPending'),
          })}</Text>

          <View style={styles.line}>
            <Text style={[styles.body, { color: colors.text }]}>{t('learning.lastSeven')}</Text>
            <Text style={[styles.note, { color: colors.muted }]}>{t('learning.bestStreak', { days: server?.best_streak ?? 0 })}</Text>
          </View>
          <View style={styles.week}>
            {week.map(day => (
              <View key={day.date.getTime()} accessible accessibilityLabel={`${dates.format(day.date)}, ${t(day.active ? 'learning.activeDay' : 'learning.inactiveDay')}`} style={styles.day}>
                <Text numberOfLines={1} style={[styles.note, { color: day.today ? colors.text : colors.muted }]}>{weekdays.format(day.date)}</Text>
                <View style={[styles.dayMark, { backgroundColor: day.active ? colors.orange + '22' : colors.input, borderColor: day.today ? colors.orange : 'transparent' }]}>
                  {day.active ? <Check size={15} color={colors.orange} /> : null}
                </View>
              </View>
            ))}
          </View>

          <View style={[styles.activity, { borderColor: colors.separator }]}>
            {activities.map(({ key, icon: Icon, tone }) => (
              <View key={key} style={styles.line}>
                <Icon size={17} color={colors[tone]} />
                <Text style={[styles.body, styles.activityLabel, { color: colors.text }]}>{t(`learning.${key}`)}</Text>
                <Text style={[styles.note, { color: colors.muted }]}>+{activityXp[key]} XP</Text>
                <Text style={[styles.count, { color: colors.text }]}>{progress.counts[key]}</Text>
              </View>
            ))}
          </View>
        </View>
      </AppCard>
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: 13 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  level: { fontSize: 21, fontWeight: '800' },
  xp: { fontSize: 15, fontWeight: '800' },
  meter: { gap: 5 },
  body: { fontSize: 13, fontWeight: '600', flexShrink: 1 },
  note: { fontSize: 11, fontWeight: '600' },
  track: { height: 7, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  week: { flexDirection: 'row', justifyContent: 'space-between', gap: 3 },
  day: { flexShrink: 1, minWidth: 27, alignItems: 'center', gap: 4 },
  dayMark: { width: 27, height: 27, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  activity: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, gap: 11 },
  activityLabel: { flex: 1 },
  count: { fontSize: 14, fontWeight: '800', minWidth: 27, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
