import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import type { PriorityLevel, StudyTask, TimeframeBucket } from '../types';
import { formatHourToArabic, getDateForTimeframe } from '../utils/schedule';

interface TaskModalProps {
  isOpen: boolean;
  editingTask: StudyTask | null;
  defaultTimeframe?: TimeframeBucket;
  onClose: () => void;
  onSave: (data: {
    id?: string;
    title: string;
    subject: string;
    hour24: number;
    timeLabel: string;
    durationMinutes: number;
    priority: PriorityLevel;
    timeframe: TimeframeBucket;
    scheduledDate: string;
    notes: string;
  }) => Promise<void>;
  onDelete?: (task: StudyTask) => Promise<void>;
}

const SUBJECT_OPTIONS = [
  'الأحياء',
  'الإنجليزية',
  'الكيمياء',
  'الفيزياء',
  'الرياضيات',
  'العربية',
  'التاريخ',
  'الجغرافيا',
  'الفلسفة',
  'الحاسب',
  'عام',
];

export function TaskModal({
  isOpen,
  editingTask,
  defaultTimeframe = 'today',
  onClose,
  onSave,
  onDelete,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('الأحياء');
  const [hour24, setHour24] = useState(17);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [timeframe, setTimeframe] = useState<TimeframeBucket>(defaultTimeframe);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTask) {
      setTitle(editingTask.title);
      setSubject(editingTask.subject);
      setHour24(editingTask.hour24);
      setDurationMinutes(editingTask.durationMinutes);
      setPriority(editingTask.priority);
      setTimeframe(editingTask.timeframe);
      setNotes(editingTask.notes);
    } else {
      setTitle('');
      setSubject('الأحياء');
      setHour24(17);
      setDurationMinutes(45);
      setPriority('medium');
      setTimeframe(defaultTimeframe);
      setNotes('');
    }
  }, [isOpen, editingTask, defaultTimeframe]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError('يرجى إدخال عنوان المهمة أو الدرس.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        id: editingTask?.id,
        title: cleanedTitle.slice(0, 140),
        subject: subject.trim().slice(0, 40) || 'عام',
        hour24,
        timeLabel: formatHourToArabic(hour24),
        durationMinutes: Math.max(5, Math.min(360, durationMinutes)),
        priority,
        timeframe,
        scheduledDate: getDateForTimeframe(timeframe),
        notes: notes.trim().slice(0, 500),
      });
      onClose();
    } catch {
      setError('تعذر حفظ المهمة. يرجى المحاولة مرة أخرى.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0c235a]/40 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-4">
          <h2 id="task-modal-title" className="text-xl font-extrabold text-[#0c235a]">
            {editingTask ? 'تعديل المهمة' : 'إضافة مهمة جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="w-10 h-10 rounded-full bg-[#F1F5FC] text-[#405480] hover:bg-[#E2ECFC] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="task-title-field" className="block text-sm font-bold text-[#0c235a]">
              عنوان المهمة أو الدرس
            </label>
            <input
              id="task-title-field"
              type="text"
              maxLength={140}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: حل واجب الأحياء الفصل الثالث"
              className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-4 py-3 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2] focus:bg-white transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-subject-field" className="block text-sm font-bold text-[#0c235a]">
                المادة الدراسية
              </label>
              <select
                id="task-subject-field"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-3 py-3 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2]"
              >
                {SUBJECT_OPTIONS.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-timeframe-field" className="block text-sm font-bold text-[#0c235a]">
                الموعد
              </label>
              <select
                id="task-timeframe-field"
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as TimeframeBucket)}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-3 py-3 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2]"
              >
                <option value="today">اليوم</option>
                <option value="tomorrow">بكرة</option>
                <option value="week">الأسبوع ده</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="task-hour-field" className="block text-sm font-bold text-[#0c235a]">
                الوقت
              </label>
              <select
                id="task-hour-field"
                value={hour24}
                onChange={(e) => setHour24(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-3 py-3 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2] tabular-nums"
              >
                {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                  <option key={h} value={h}>
                    {formatHourToArabic(h)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-duration-field" className="block text-sm font-bold text-[#0c235a]">
                المدة (دقيقة)
              </label>
              <input
                id="task-duration-field"
                type="number"
                min={5}
                max={360}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-4 py-3 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2] tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-bold text-[#0c235a]">الأولوية</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { value: 'high', label: 'عالية', active: 'bg-[#FFE4E8] border-[#E11D48] text-[#C62845]' },
                { value: 'medium', label: 'متوسطة', active: 'bg-[#E1F0FF] border-[#1D63F2] text-[#1558C0]' },
                { value: 'low', label: 'عادية', active: 'bg-[#F1E4FF] border-[#7C3AED] text-[#6D28D9]' },
              ] as const).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setPriority(opt.value)}
                  className={`py-2.5 rounded-2xl border text-sm font-bold transition-colors cursor-pointer ${
                    priority === opt.value
                      ? opt.active
                      : 'bg-[#F8FBFF] border-[#DCE6F5] text-[#5B6E94] hover:border-[#B6C8EB]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-notes-field" className="block text-sm font-bold text-[#0c235a]">
              ملاحظات أو نصيحة مذاكرة
            </label>
            <textarea
              id="task-notes-field"
              rows={2}
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظة اختيارية تساعدك أثناء المذاكرة..."
              className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-4 py-2.5 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2] focus:bg-white resize-none"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[#C62845] bg-[#FFE4E8] px-3 py-2 rounded-xl" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 rounded-2xl bg-[#1d63f2] text-white font-bold text-sm hover:bg-[#1552d0] transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : editingTask ? 'حفظ التعديلات' : 'إضافة للجدول'}
            </button>
            {editingTask && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(editingTask);
                  onClose();
                }}
                aria-label="حذف هذه المهمة"
                className="px-4 py-3 rounded-2xl bg-[#FFE4E8] text-[#C62845] hover:bg-[#FFD0D8] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
