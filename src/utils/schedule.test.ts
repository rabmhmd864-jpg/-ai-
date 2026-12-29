import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSeedTasks,
  computeStorageStats,
  computeStudyStats,
  formatHourToArabic,
  formatTaskCountArabic,
  getDateForTimeframe,
  getSubjectEmoji,
  sortTasksByPriority,
} from './schedule';

test('sortTasksByPriority puts incomplete tasks first, then timeframe, then priority, then hour', () => {
  const tasks = buildSeedTasks('user_1', new Date('2026-12-28T12:00:00Z'));
  const updated = tasks.map((t) => (t.id === 'seed_bio_1' ? { ...t, completed: true } : t));
  const sorted = sortTasksByPriority(updated);

  assert.equal(sorted[0].id, 'seed_eng_2');
  assert.equal(sorted[1].id, 'seed_chem_3');
  assert.equal(sorted[sorted.length - 1].id, 'seed_bio_1');
});

test('formatHourToArabic formats morning, noon, and evening hours correctly', () => {
  assert.equal(formatHourToArabic(0), '12 ص');
  assert.equal(formatHourToArabic(9), '9 صباحاً');
  assert.equal(formatHourToArabic(12), '12 ظهراً');
  assert.equal(formatHourToArabic(17), '5 مساءً');
  assert.equal(formatHourToArabic(21), '9 مساءً');
});

test('formatTaskCountArabic handles Arabic grammar cases', () => {
  assert.equal(formatTaskCountArabic(0), 'لا توجد مهام');
  assert.equal(formatTaskCountArabic(1), 'مهمة واحدة');
  assert.equal(formatTaskCountArabic(2), 'مهمتان');
  assert.equal(formatTaskCountArabic(3), '3 مهام');
  assert.equal(formatTaskCountArabic(12), '12 مهمة');
});

test('computeStudyStats calculates completion ratio and subject totals accurately', () => {
  const base = buildSeedTasks('user_1', new Date('2026-12-28T12:00:00Z')).slice(0, 4);
  base[0].completed = true;
  base[1].completed = true;
  const stats = computeStudyStats(base);

  assert.equal(stats.totalTasks, 4);
  assert.equal(stats.completedTasks, 2);
  assert.equal(stats.remainingTasks, 2);
  assert.equal(stats.completionRate, 50);
  assert.equal(stats.timeframeBreakdown.today.total, 3);
  assert.equal(stats.timeframeBreakdown.today.completed, 2);
  assert.equal(stats.subjectBreakdown.length, 4);
});

test('computeStorageStats calculates used bytes and quota percentage', () => {
  const tasks = buildSeedTasks('user_1');
  const storage = computeStorageStats(tasks, []);
  assert.ok(storage.usedBytes > 0);
  assert.equal(storage.totalItems, tasks.length);
  assert.ok(storage.percentUsed >= 0 && storage.percentUsed <= 100);
});

test('getDateForTimeframe offsets dates deterministically', () => {
  const ref = new Date('2026-12-28T12:00:00Z');
  assert.equal(getDateForTimeframe('today', ref), '2026-12-28');
  assert.equal(getDateForTimeframe('tomorrow', ref), '2026-12-29');
  assert.equal(getDateForTimeframe('week', ref), '2026-12-31');
});

test('getSubjectEmoji matches high school subjects', () => {
  assert.equal(getSubjectEmoji('واجب الأحياء'), '🌿');
  assert.equal(getSubjectEmoji('درس الكيمياء'), '🧪');
  assert.equal(getSubjectEmoji('مراجعة الإنجليزي'), '🇬🇧');
});
