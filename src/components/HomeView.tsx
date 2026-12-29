import { CalendarDays, Check, ChevronLeft, Plus } from 'lucide-react';
import type { StudyTask, TimeframeBucket } from '../types';
import { formatTaskCountArabic, getTimeframeMeta, sortTasksByPriority } from '../utils/schedule';
import { HeroChecklistIllustration } from './BrandIllustrations';
import { VoiceComposerBar } from './VoiceComposerBar';
import { TaskRow } from './TaskRow';

interface HomeViewProps {
  studentName: string;
  isAuthenticated: boolean;
  tasks: StudyTask[];
  isScheduling: boolean;
  onSubmitAiText: (text: string, source: 'voice' | 'text') => Promise<void>;
  onAiError: (message: string) => void;
  onToggleTask: (task: StudyTask) => void;
  onEditTask: (task: StudyTask) => void;
  onOpenAddModal: (timeframe: TimeframeBucket) => void;
  onNavigateTimeframe: (timeframe: TimeframeBucket) => void;
}

const HORIZONS: TimeframeBucket[] = ['today', 'tomorrow', 'week'];

export function HomeView({
  studentName,
  isAuthenticated,
  tasks,
  isScheduling,
  onSubmitAiText,
  onAiError,
  onToggleTask,
  onEditTask,
  onOpenAddModal,
  onNavigateTimeframe,
}: HomeViewProps) {
  const todayTasks = sortTasksByPriority(tasks.filter((t) => t.timeframe === 'today'));
  const pendingTodayCount = todayTasks.filter((t) => !t.completed).length;

  const firstName = isAuthenticated ? studentName.trim().split(/\s+/)[0] || '' : '';

  return (
    <div className="space-y-5 sm:space-y-6 md:space-y-7">
      {/* Hero Greeting + Illustration */}
      <section className="grid grid-cols-[1fr_auto] items-center gap-2 sm:gap-6 px-0.5 pt-1 md:pt-3">
        <div className="space-y-1 sm:space-y-2 min-w-0">
          <div className="flex items-start gap-1.5 sm:gap-2">
            <h1 className="text-[24px] sm:text-4xl lg:text-[42px] font-extrabold text-[#0c235a] leading-tight tracking-tight">
              {firstName ? `أهلاً بك يا ${firstName}` : 'أهلاً بك'}
            </h1>
            <svg
              viewBox="0 0 28 28"
              className="w-5 h-5 sm:w-8 sm:h-8 text-[#1D63F2] shrink-0 -mt-1"
              fill="none"
              aria-hidden="true"
            >
              <path d="M18 5L14 14" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M24 13L16 17" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
              <path d="M22 22L15 21" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] sm:text-xl font-medium text-[#46577B]">
            ماذا تريد أن تنجز اليوم؟
          </p>
        </div>

        <HeroChecklistIllustration className="w-[122px] sm:w-[195px] md:w-[225px] h-auto shrink-0" />
      </section>

      {/* Central AI Voice & Text Composer */}
      <section aria-label="إضافة المهام بالصوت أو الكتابة">
        <VoiceComposerBar
          onSubmitText={onSubmitAiText}
          isScheduling={isScheduling}
          onStatusError={onAiError}
        />
      </section>

      {/* 3 Quick Horizon Cards (exact pastel palette from reference) */}
      <section
        aria-label="خطط المذاكرة"
        className="grid grid-cols-3 gap-2 sm:gap-4"
      >
        {HORIZONS.map((horizon) => {
          const meta = getTimeframeMeta(horizon);
          const count = tasks.filter((t) => t.timeframe === horizon && !t.completed).length;

          return (
            <button
              key={horizon}
              type="button"
              onClick={() => onNavigateTimeframe(horizon)}
              className={`group rounded-[20px] sm:rounded-3xl border-[1.5px] ${meta.bgClass} ${meta.borderClass} px-2 sm:px-4 py-3 sm:py-4 flex items-center gap-1.5 sm:gap-3 text-right transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] cursor-pointer`}
            >
              <CalendarDays className={`w-5 h-5 sm:w-8 sm:h-8 shrink-0 ${meta.iconColor}`} />
              <div className="flex-1 min-w-0">
                <div className="font-extrabold text-[13px] sm:text-[18px] text-[#0c235a] leading-tight whitespace-nowrap truncate">
                  {meta.label}
                </div>
                <div className="text-[11px] sm:text-[13px] font-medium text-[#46577B] leading-tight mt-0.5 whitespace-nowrap truncate">
                  <span className="sm:hidden">{meta.subtitle}</span>
                  <span className="hidden sm:inline tabular-nums">
                    {count > 0 ? `${meta.subtitle} (${count})` : meta.subtitle}
                  </span>
                </div>
              </div>
              <ChevronLeft
                className={`hidden sm:block w-5 h-5 shrink-0 transition-transform group-hover:-translate-x-0.5 ${meta.iconColor}`}
              />
            </button>
          );
        })}
      </section>

      {/* Today's Tasks Card (مهامي اليوم) */}
      <section className="rafiq-card rounded-[26px] sm:rounded-3xl overflow-hidden border border-[#E6EEF9]">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-3 border-b border-[#EDF2FA]">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-br from-[#2b82ff] to-[#145ae8] text-white flex items-center justify-center shadow-sm shrink-0">
              <Check className="w-5 h-5 stroke-[3]" />
            </span>
            <h2 className="text-xl sm:text-[22px] font-extrabold text-[#0c235a]">
              مهامي اليوم
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-1 rounded-full bg-[#E3EEFF] text-[#0F47B8] text-xs sm:text-sm font-bold tabular-nums whitespace-nowrap">
              {formatTaskCountArabic(todayTasks.length)}
            </span>
            <button
              type="button"
              onClick={() => onOpenAddModal('today')}
              aria-label="إضافة مهمة جديدة لليوم"
              className="w-9 h-9 rounded-full bg-[#F1F6FF] text-[#1D63F2] hover:bg-[#E1ECFF] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {todayTasks.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-3">
            <p className="text-sm sm:text-base font-semibold text-[#46577B]">
              يومك خالٍ حالياً من المهام. اكتب أو سجّل دروسك بالصوت بالأعلى لينظمها Rafiq AI لك!
            </p>
            <button
              type="button"
              onClick={() => onOpenAddModal('today')}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#1d63f2] text-white text-sm font-bold hover:bg-[#1552d0] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>أضف مهمة يدوياً</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2FA]">
            {todayTasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onToggle={onToggleTask}
                onEdit={onEditTask}
              />
            ))}
          </div>
        )}

        {todayTasks.length > 0 && pendingTodayCount === 0 && (
          <div className="px-4 py-3 bg-[#EBF9E5] text-[#1A6E1A] text-center text-sm font-bold border-t border-[#D2F0C5]">
            رائع! أنجزت جميع مهامك لليوم.
          </div>
        )}
      </section>
    </div>
  );
}
