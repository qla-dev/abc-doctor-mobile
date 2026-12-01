export const activityXp = { questions: 1, answers: 2, flashcards: 2 } as const;
export type LearningActivity = keyof typeof activityXp;

export const dailyXpGoal = 10;
const DAY_MS = 86_400_000;
const dayFormat = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: 'numeric', day: 'numeric' });

export type LearningLedger = {
  events: Record<string, true>;
  counts: Record<LearningActivity, number>;
  days: Record<number, number>;
};

export function emptyLearningLedger(): LearningLedger {
  return { events: {}, counts: { questions: 0, answers: 0, flashcards: 0 }, days: {} };
}

export function learningDay(date: Date) {
  const parts = dayFormat.formatToParts(date);
  const year = Number(parts.find(part => part.type === 'year')?.value);
  const month = Number(parts.find(part => part.type === 'month')?.value);
  const day = Number(parts.find(part => part.type === 'day')?.value);
  return Date.UTC(year, month - 1, day) / DAY_MS;
}

export function recordActivity(ledger: LearningLedger, kind: LearningActivity, id: string | number, day: number) {
  const key = `${kind}:${id}`;
  if (ledger.events[key]) return false;
  ledger.events[key] = true;
  ledger.counts[kind] += 1;
  ledger.days[day] = (ledger.days[day] ?? 0) + activityXp[kind];
  return true;
}

export function levelForXp(xp: number) {
  let xpInLevel = xp;
  let level = 1;
  while (xpInLevel >= level * 100) {
    xpInLevel -= level * 100;
    level += 1;
  }
  return { level, xpInLevel, levelGoal: level * 100 };
}

export function summarizeLearning(ledger: LearningLedger, now = new Date()) {
  const today = learningDay(now);
  const xp = Object.values(ledger.days).reduce((total, earned) => total + earned, 0);
  return {
    counts: ledger.counts, xp, ...levelForXp(xp),
    todayXp: ledger.days[today] ?? 0,
    week: Array.from({ length: 7 }, (_, index) => {
      const day = today - 6 + index;
      return { date: new Date(day * DAY_MS), today: day === today };
    }),
  };
}
