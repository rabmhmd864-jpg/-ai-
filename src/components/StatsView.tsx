import { CheckCircle2, Clock, ListChecks, Target } from 'lucide-react';
import type { StudyTask } from '../types';
import { computeStudyStats, getTimeframeMeta } from '../utils/schedule';

interface StatsViewProps {
  tasks: StudyTask[];
  studyGoalMinutes: number;
}

export function StatsView({ tasks, studyGoalMinutes }: StatsViewProps) {
  const stats = computeStudyStats(tasks);
  const goalProgress = studyGoalMinutes > 0
    ? Math.min(100, Math.round((stats.completedMinutes / studyGoalMinutes) * 100))
    : 0;

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - stats.completionRate / 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0c235a]">إحصائيات المذاكرة</h1>
        <p className="text-sm text-[#5B6E94] mt-0.5">
          تابع تقدمك اليومي ونسبة إنجاز مهامك عبر المواد الدراسية
        </p>
      </div>

      {/* Top Overview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Completion Ring Card */}
        <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] flex items-center gap-6">
          <div className="relative w-36 h-36 shrink-0">
            <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#E6EEF9"
                strokeWidth="14"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke="#1D63F2"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-[#0c235a] tabular-nums">
                {stats.completionRate}%
              </span>
              <span className="text-xs font-semibold text-[#5B6E94]">منجز</span>
            </div>
          </div>

          <div className="space-y-2 min-w-0">
            <h2 className="text-lg font-extrabold text-[#0c235a]">معدل الإنجاز الكلي</h2>
            <p className="text-sm text-[#4B5E86] leading-relaxed tabular-nums">
              أنهيت <strong className="text-[#0c235a]">{stats.completedTasks}</strong> من أصل{' '}
              <strong className="text-[#0c235a]">{stats.totalTasks}</strong> مهام مجدولة.
            </p>
            <p className="text-xs font-semibold text-[#1D63F2] tabular-nums">
              هدفك اليومي: {stats.completedMinutes} / {studyGoalMinutes} دقيقة ({goalProgress}%)
            </p>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rafiq-card rounded-3xl p-4 border border-[#E6EEF9] space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#E3F2FF] text-[#1461F0] flex items-center justify-center">
              <ListChecks className="w-5 h-5" />
            </div>
            <div className="text-2xl font-extrabold text-[#0c235a] tabular-nums">{stats.totalTasks}</div>
            <div className="text-xs font-semibold text-[#5B6E94]">إجمالي المهام</div>
          </div>

          <div className="rafiq-card rounded-3xl p-4 border border-[#E6EEF9] space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#E3F9D8] text-[#169C16] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="text-2xl font-extrabold text-[#0c235a] tabular-nums">{stats.completedTasks}</div>
            <div className="text-xs font-semibold text-[#5B6E94]">مهام منجزة</div>
          </div>

          <div className="rafiq-card rounded-3xl p-4 border border-[#E6EEF9] space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#F2E4FF] text-[#7C22CE] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-2xl font-extrabold text-[#0c235a] tabular-nums">
              {(stats.totalMinutesPlanned / 60).toFixed(1)}
            </div>
            <div className="text-xs font-semibold text-[#5B6E94]">ساعة مخططة</div>
          </div>

          <div className="rafiq-card rounded-3xl p-4 border border-[#E6EEF9] space-y-2">
            <div className="w-10 h-10 rounded-2xl bg-[#FFE4E8] text-[#C62845] flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <div className="text-2xl font-extrabold text-[#0c235a] tabular-nums">{stats.remainingTasks}</div>
            <div className="text-xs font-semibold text-[#5B6E94]">مهام متبقية</div>
          </div>
        </section>
      </div>

      {/* Horizon Breakdown */}
      <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] space-y-4">
        <h2 className="text-lg font-extrabold text-[#0c235a]">توزيع المهام حسب الموعد</h2>
        <div className="space-y-4">
          {(['today', 'tomorrow', 'week'] as const).map((horizon) => {
            const meta = getTimeframeMeta(horizon);
            const row = stats.timeframeBreakdown[horizon];
            const pct = row.total === 0 ? 0 : Math.round((row.completed / row.total) * 100);
            const barColor = horizon === 'today' ? '#1D63F2' : horizon === 'tomorrow' ? '#7C22CE' : '#169C16';

            return (
              <div key={horizon} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm font-bold text-[#0c235a]">
                  <span>{meta.label}</span>
                  <span className="text-xs text-[#5B6E94] tabular-nums">
                    {row.completed} / {row.total} ({pct}%)
                  </span>
                </div>
                <div className="h-3 rounded-full bg-[#EDF2FA] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Subject Breakdown */}
      <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] space-y-4">
        <h2 className="text-lg font-extrabold text-[#0c235a]">تقدمك حسب المواد الدراسية</h2>
        {stats.subjectBreakdown.length === 0 ? (
          <p className="text-sm text-[#5B6E94]">لا توجد مهام مسجلة بعد لعرض إحصائيات المواد.</p>
        ) : (
          <div className="divide-y divide-[#EDF2FA]">
            {stats.subjectBreakdown.map((item) => {
              const pct = item.total === 0 ? 0 : Math.round((item.completed / item.total) * 100);
              return (
                <div key={item.subject} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-bold text-[#0c235a]">
                      <span aria-hidden="true">{item.emoji}</span>
                      <span>{item.subject}</span>
                    </div>
                    <div className="text-xs font-semibold text-[#5B6E94] tabular-nums">
                      {item.completed}/{item.total} مهام · {item.minutes} د
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EDF2FA] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-[#1D63F2] to-[#3B9BFF] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
