import { useState } from 'react';
import { CheckCheck, Plus, Search, Trash2 } from 'lucide-react';
import type { StudyTask, TimeframeBucket } from '../types';
import { formatTaskCountArabic, sortTasksByPriority } from '../utils/schedule';
import { TaskRow } from './TaskRow';

interface TasksViewProps {
  tasks: StudyTask[];
  activeFilter: TimeframeBucket | 'all';
  onFilterChange: (filter: TimeframeBucket | 'all') => void;
  onToggleTask: (task: StudyTask) => void;
  onEditTask: (task: StudyTask) => void;
  onDeleteTask: (task: StudyTask) => void;
  onClearCompleted: () => void;
  onOpenAddModal: (timeframe: TimeframeBucket) => void;
}

const FILTER_TABS: Array<{ id: TimeframeBucket | 'all'; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'today', label: 'اليوم' },
  { id: 'tomorrow', label: 'بكرة' },
  { id: 'week', label: 'الأسبوع ده' },
];

export function TasksView({
  tasks,
  activeFilter,
  onFilterChange,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onClearCompleted,
  onOpenAddModal,
}: TasksViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCompletedOnly, setShowCompletedOnly] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filtered = sortTasksByPriority(
    tasks.filter((task) => {
      if (activeFilter !== 'all' && task.timeframe !== activeFilter) return false;
      if (showCompletedOnly && !task.completed) return false;
      if (normalizedQuery) {
        const hay = `${task.title} ${task.subject} ${task.notes}`.toLowerCase();
        if (!hay.includes(normalizedQuery)) return false;
      }
      return true;
    })
  );

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0c235a]">
            جدول المهام والأولويات
          </h1>
          <p className="text-sm text-[#5B6E94] mt-0.5 tabular-nums">
            {formatTaskCountArabic(filtered.length)} · مرتبة تلقائياً حسب الأولوية والوقت
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenAddModal(activeFilter === 'all' ? 'today' : activeFilter)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#1d63f2] text-white font-bold text-sm hover:bg-[#1552d0] shadow-md transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>مهمة جديدة</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="تصفية المهام حسب الموعد"
          className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-[#E2EAF7] shadow-sm"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onFilterChange(tab.id)}
                className={`px-3.5 sm:px-4 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1d63f2] text-white shadow-sm'
                    : 'text-[#4B5E86] hover:bg-[#F1F6FF] hover:text-[#0c235a]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCompletedOnly((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              showCompletedOnly
                ? 'bg-[#E3F9D8] border-[#A7DF8B] text-[#1A6E1A]'
                : 'bg-white border-[#E2EAF7] text-[#4B5E86] hover:bg-[#F5F9FF]'
            }`}
          >
            <CheckCheck className="w-4 h-4" />
            <span>المنجزة ({completedCount})</span>
          </button>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold bg-[#FFE4E8] text-[#C62845] hover:bg-[#FFD0D8] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح المنجز</span>
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6F80A3] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <label htmlFor="tasks-search-input" className="sr-only">
          بحث في المهام أو المواد
        </label>
        <input
          id="tasks-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث باسم الدرس أو المادة..."
          className="w-full rounded-2xl border border-[#DCE6F5] bg-white pr-11 pl-4 py-3 text-sm font-medium text-[#0c235a] placeholder:text-[#7E8BA8] outline-none focus:border-[#1d63f2] shadow-sm"
        />
      </div>

      {/* Task List */}
      <div className="rafiq-card rounded-3xl overflow-hidden border border-[#E6EEF9]">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="font-bold text-[#0c235a] text-base">لا توجد مهام مطابقة حالياً</p>
            <p className="text-sm text-[#5B6E94]">
              غيّر عامل التصفية أو أضف مهمة جديدة لتبدأ تنظيم جدولك.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2FA]">
            {filtered.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                showDetails
                onToggle={onToggleTask}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
