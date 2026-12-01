import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api';
import { readLearningXpDays, subscribeToLearningProgress } from '@/stores/learningActivity';

type QuizQuestion = { prompt: string; options: string[] };
export type ChallengeListing = { id: number; day: string; title: string };
export type DailyChallenge = ChallengeListing & { topic_id: string; revision: string; questions: QuizQuestion[] };
export type ChallengeReview = { title: string; day: string; questions: (QuizQuestion & { answer: number; correct: number; explanation: string | null })[] };
export type ChallengeStatus = {
  challenge: DailyChallenge | null;
  completed_today: boolean;
  history: ChallengeListing[];
  progress: { xp: number; level: number; today_xp: number; xp_goal: number; streak: number; best_streak: number; week: { day: number; active: boolean; today: boolean }[] };
};
type Rank = { rank: number; alias: string; self: boolean; xp: number; level: number; best_streak: number };

export const dailyStatusQuery = queryOptions({
  queryKey: ['daily-challenge'],
  queryFn: ({ signal }) => apiRequest<ChallengeStatus>('/daily-challenge', { signal }),
  staleTime: 15_000,
});

export const challengeReviewQuery = (id: number) => queryOptions({
  queryKey: ['daily-challenge-review', id],
  queryFn: ({ signal }) => apiRequest<ChallengeReview>(`/daily-challenge/${id}/review`, { signal }),
  staleTime: Infinity,
});

export const leaderboardQuery = queryOptions({
  queryKey: ['learning-leaderboard'],
  queryFn: ({ signal }) => apiRequest<{ streak: Rank[]; level: Rank[] }>('/learning/leaderboard', { signal }),
  staleTime: 15_000,
});

export function useDailyChallenge() {
  const client = useQueryClient();
  useFocusEffect(useCallback(() => { void client.prefetchQuery(dailyStatusQuery); }, [client]));
  return useQuery(dailyStatusQuery);
}

export function submitDailyChallenge(challenge: DailyChallenge, answers: number[]) {
  return apiRequest<ChallengeReview>(`/daily-challenge/${challenge.id}/submit`, {
    method: 'POST', body: JSON.stringify({ revision: challenge.revision, answers }),
  });
}

export function useLearningXpSync(userId: number | undefined) {
  const client = useQueryClient();
  useEffect(() => {
    if (!userId) return;
    let synced = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    const abort = new AbortController();
    const sync = async () => {
      const days = readLearningXpDays();
      const body = JSON.stringify({ days });
      if (synced === body || Object.keys(days).length === 0) return;
      try {
        await apiRequest('/learning/xp', { method: 'POST', body, signal: abort.signal });
        if (abort.signal.aborted) return;
        synced = body;
        void client.invalidateQueries({ queryKey: dailyStatusQuery.queryKey });
        void client.invalidateQueries({ queryKey: leaderboardQuery.queryKey });
      } catch {
        // The local ledger remains available for the next foreground or activity sync.
      }
    };
    const schedule = () => { clearTimeout(timer); timer = setTimeout(() => void sync(), 1200); };
    void sync();
    const activity = subscribeToLearningProgress(schedule);
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        void sync();
        void client.invalidateQueries({ queryKey: dailyStatusQuery.queryKey });
      }
    });
    return () => { abort.abort(); clearTimeout(timer); activity.remove(); appState.remove(); };
  }, [client, userId]);
}
