import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyLearningLedger, learningDay, recordActivity, summarizeLearning } from '../lib/learningProgress.ts';

test('retrying an activity does not award XP again and levels carry surplus XP forward', () => {
  const ledger = emptyLearningLedger();
  const now = new Date(2026, 11, 1, 12);
  const day = learningDay(now);
  for (let id = 0; id < 50; id++) recordActivity(ledger, 'answers', id, day);
  assert.equal(recordActivity(ledger, 'answers', 0, day), false);
  recordActivity(ledger, 'questions', 0, day);
  recordActivity(ledger, 'flashcards', 0, day);

  const summary = summarizeLearning(ledger, now);
  assert.deepEqual(summary.counts, { questions: 1, answers: 50, flashcards: 1 });
  assert.equal(summary.xp, 103);
  assert.equal(summary.level, 2);
  assert.equal(summary.xpInLevel, 3);
  assert.equal(summary.levelGoal, 200);
});

test('XP accrues on the Sarajevo challenge day across midnight', () => {
  const ledger = emptyLearningLedger();
  const before = new Date('2026-11-30T22:59:00Z');
  const after = new Date('2026-11-30T23:00:00Z');
  recordActivity(ledger, 'answers', 1, learningDay(before));
  assert.equal(summarizeLearning(ledger, before).todayXp, 2);
  assert.equal(summarizeLearning(ledger, after).todayXp, 0);
});

test('new rates preserve XP previously credited to an activity day', () => {
  const ledger = emptyLearningLedger();
  const now = new Date(2026, 11, 1, 12);
  const day = learningDay(now);
  ledger.days[day] = 10;
  ledger.counts.answers = 1;
  recordActivity(ledger, 'answers', 2, day);

  assert.equal(summarizeLearning(ledger, now).xp, 12);
});
