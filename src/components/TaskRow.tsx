import { Check, Clock, Pencil, Trash2 } from 'lucide-react';
import type { StudyTask } from '../types';
import { getPriorityMeta, getSubjectEmoji } from '../utils/schedule';

interface TaskRowProps {
  task: StudyTask;
  onToggle: (task: StudyTask) => void;
  onEdit?: (task: StudyTask) => void;
  onDelete?: (task: StudyTask) => void;
  showDetails?: boolean;
}

export function TaskRow({
  task,
  onToggle,
  onEdit,
  onDelete,
  showDetails = false,
}: TaskRowProps) {
  const priorityMeta = getPriorityMeta(task.priority);
  const emoji = getSubjectEmoji(task.subject || task.title);

  return (
    <div
      className={`group flex items-center gap-3 px-3 sm:px-4 py-3 transition-colors hover:bg-[#F7FAFF] ${
        task.completed ? 'opacity-70' : ''
      }`}
    >
      {/* Subject emoji & Title (Right side in RTL) */}
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <span className="text-xl shrink-0 leading-none select-none" aria-hidden="true">
          {emoji}
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => (onEdit ? onEdit(task) : onToggle(task))}
            className={`text-right block w-full truncate font-bold text-[15px] sm:text-base transition-colors cursor-pointer ${
              task.completed ? 'line-through text-[#6C7B99]' : 'text-[#0c235a] hover:text-[#1d63f2]'
            }`}
          >
            {task.title}
          </button>
          {showDetails && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5B6E94] mt-0.5">
              <span>{task.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{priorityMeta.label}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{task.durationMinutes} د</span>
              {task.notes && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline">·</span>
                  <span className="hidden sm:inline truncate max-w-[260px] text-[#6F80A3]">
                    {task.notes}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Time badge (tinted matching reference image) */}
      <div
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs sm:text-[13px] font-bold shrink-0 tabular-nums whitespace-nowrap ${priorityMeta.chipBg} ${priorityMeta.chipText} ${priorityMeta.chipBorder}`}
        title={priorityMeta.label}
      >
        <Clock className="w-3.5 h-3.5 shrink-0" />
        <span>{task.timeLabel}</span>
      </div>

      {/* Edit/Delete actions for expanded view */}
      {showDetails && (onEdit || onDelete) && (
        <div className="flex items-center gap-0.5 shrink-0">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`تعديل مهمة ${task.title}`}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#5B6E94] hover:bg-[#EAF2FF] hover:text-[#1d63f2] transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(task)}
              aria-label={`حذف مهمة ${task.title}`}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#7E8BA8] hover:bg-[#FFE4E8] hover:text-[#C62845] transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Completion checkbox (Left side in RTL, 44x44 tap target) */}
      <button
        type="button"
        onClick={() => onToggle(task)}
        role="checkbox"
        aria-checked={task.completed}
        aria-label={task.completed ? `إلغاء إنجاز ${task.title}` : `تحديد ${task.title} كمنجزة`}
        className="w-11 h-11 -m-1.5 flex items-center justify-center shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-[#1d63f2] cursor-pointer"
      >
        <span
          className={`w-[26px] h-[26px] rounded-full border-2 flex items-center justify-center transition-all ${
            task.completed
              ? 'bg-[#1d63f2] border-[#1d63f2] text-white scale-105'
              : 'border-[#405480] bg-white hover:border-[#1d63f2]'
          }`}
        >
          {task.completed && <Check className="w-4 h-4 stroke-[3]" />}
        </span>
      </button>
    </div>
  );
}
