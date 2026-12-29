import type { PriorityLevel, StudyNote, StudyTask, TimeframeBucket } from '../types';

export const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // 5 MB personal vault quota

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const TIMEFRAME_RANK: Record<TimeframeBucket, number> = {
  today: 0,
  tomorrow: 1,
  week: 2,
};

export function formatHourToArabic(hour24: number): string {
  const clamped = Math.max(0, Math.min(23, Math.round(hour24)));
  if (clamped === 0) return '12 ص';
  if (clamped < 12) return `${clamped} صباحاً`;
  if (clamped === 12) return '12 ظهراً';
  return `${clamped - 12} مساءً`;
}

export function getDateForTimeframe(timeframe: TimeframeBucket, baseDate: Date = new Date()): string {
  const d = new Date(baseDate);
  d.setHours(12, 0, 0, 0);
  if (timeframe === 'tomorrow') {
    d.setDate(d.getDate() + 1);
  } else if (timeframe === 'week') {
    d.setDate(d.getDate() + 3);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPriorityMeta(priority: PriorityLevel): {
  label: string;
  chipBg: string;
  chipText: string;
  chipBorder: string;
  badgeColor: string;
} {
  switch (priority) {
    case 'high':
      return {
        label: 'أولوية عالية',
        chipBg: 'bg-[#FFE4E8]',
        chipText: 'text-[#C62845]',
        chipBorder: 'border-[#FFC5CE]',
        badgeColor: '#E11D48',
      };
    case 'medium':
      return {
        label: 'أولوية متوسطة',
        chipBg: 'bg-[#E1F0FF]',
        chipText: 'text-[#1558C0]',
        chipBorder: 'border-[#BCDBFF]',
        badgeColor: '#1D63F2',
      };
    case 'low':
      return {
        label: 'أولوية عادية',
        chipBg: 'bg-[#F1E4FF]',
        chipText: 'text-[#6D28D9]',
        chipBorder: 'border-[#DFC2FF]',
        badgeColor: '#7C3AED',
      };
  }
}

export function getTimeframeMeta(timeframe: TimeframeBucket): {
  label: string;
  subtitle: string;
  bgClass: string;
  borderClass: string;
  iconColor: string;
} {
  switch (timeframe) {
    case 'today':
      return {
        label: 'اليوم',
        subtitle: 'مهام اليوم',
        bgClass: 'bg-[#E3F2FF]',
        borderClass: 'border-[#AED7FF]',
        iconColor: 'text-[#1461F0]',
      };
    case 'tomorrow':
      return {
        label: 'بكرة',
        subtitle: 'مهام الغد',
        bgClass: 'bg-[#F2E4FF]',
        borderClass: 'border-[#D9B6FF]',
        iconColor: 'text-[#7C22CE]',
      };
    case 'week':
      return {
        label: 'الأسبوع ده',
        subtitle: 'خطط أسبوعك',
        bgClass: 'bg-[#E3F9D8]',
        borderClass: 'border-[#B5E89B]',
        iconColor: 'text-[#169C16]',
      };
  }
}

export function getSubjectEmoji(subject: string): string {
  const s = subject.trim();
  if (s.includes('أحياء') || s.includes('احياء')) return '🌿';
  if (s.includes('إنجليزي') || s.includes('انجليزي') || s.includes('انجليز') || s.includes('English')) return '🇬🇧';
  if (s.includes('كيمياء') || s.includes('كمياء')) return '🧪';
  if (s.includes('فيزياء') || s.includes('فزياء')) return '⚡';
  if (s.includes('رياض') || s.includes('جبر') || s.includes('هندسة') || s.includes('تفاضل')) return '📐';
  if (s.includes('عربي') || s.includes('نحو') || s.includes('بلاغة') || s.includes('أدب')) return '📖';
  if (s.includes('تاريخ')) return '🏛️';
  if (s.includes('جغرافيا')) return '🌍';
  if (s.includes('فلسفة') || s.includes('منطق')) return '🧠';
  if (s.includes('فرنسي')) return '🇫🇷';
  if (s.includes('حاسب') || s.includes('برمجة')) return '💻';
  return '📚';
}

export function formatTaskCountArabic(count: number): string {
  if (count === 0) return 'لا توجد مهام';
  if (count === 1) return 'مهمة واحدة';
  if (count === 2) return 'مهمتان';
  if (count <= 10) return `${count} مهام`;
  return `${count} مهمة`;
}

export function sortTasksByPriority(tasks: StudyTask[]): StudyTask[] {
  return [...tasks].sort((a, b) => {
    // Incomplete tasks come before completed tasks
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }
    // Group by timeframe if mixed
    const tfDiff = TIMEFRAME_RANK[a.timeframe] - TIMEFRAME_RANK[b.timeframe];
    if (tfDiff !== 0) return tfDiff;
    // Higher priority first
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    // Earlier time first
    return a.hour24 - b.hour24;
  });
}

export function estimateUtf8Bytes(input: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(input).length;
  }
  return Buffer.byteLength(input, 'utf8');
}

export function computeStorageStats(tasks: StudyTask[], notes: StudyNote[]): {
  usedBytes: number;
  quotaBytes: number;
  percentUsed: number;
  tasksBytes: number;
  notesBytes: number;
  totalItems: number;
} {
  const tasksBytes = estimateUtf8Bytes(JSON.stringify(tasks));
  const notesBytes = estimateUtf8Bytes(JSON.stringify(notes));
  const usedBytes = Math.min(STORAGE_QUOTA_BYTES, tasksBytes + notesBytes);
  const percentUsed = Math.min(100, Math.round((usedBytes / STORAGE_QUOTA_BYTES) * 1000) / 10);
  return {
    usedBytes,
    quotaBytes: STORAGE_QUOTA_BYTES,
    percentUsed,
    tasksBytes,
    notesBytes,
    totalItems: tasks.length + notes.length,
  };
}

export function formatBytesArabic(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} ك.ب`;
  return `${(kb / 1024).toFixed(2)} م.ب`;
}

export interface StudyStatsSummary {
  totalTasks: number;
  completedTasks: number;
  remainingTasks: number;
  completionRate: number;
  totalMinutesPlanned: number;
  completedMinutes: number;
  subjectBreakdown: Array<{ subject: string; emoji: string; total: number; completed: number; minutes: number }>;
  timeframeBreakdown: Record<TimeframeBucket, { total: number; completed: number }>;
}

export function computeStudyStats(tasks: StudyTask[]): StudyStatsSummary {
  const subjectMap = new Map<string, { total: number; completed: number; minutes: number }>();
  const timeframeBreakdown: Record<TimeframeBucket, { total: number; completed: number }> = {
    today: { total: 0, completed: 0 },
    tomorrow: { total: 0, completed: 0 },
    week: { total: 0, completed: 0 },
  };

  let completedTasks = 0;
  let totalMinutesPlanned = 0;
  let completedMinutes = 0;

  for (const task of tasks) {
    totalMinutesPlanned += task.durationMinutes;
    timeframeBreakdown[task.timeframe].total += 1;

    if (task.completed) {
      completedTasks += 1;
      completedMinutes += task.durationMinutes;
      timeframeBreakdown[task.timeframe].completed += 1;
    }

    const curr = subjectMap.get(task.subject) ?? { total: 0, completed: 0, minutes: 0 };
    curr.total += 1;
    curr.minutes += task.durationMinutes;
    if (task.completed) curr.completed += 1;
    subjectMap.set(task.subject, curr);
  }

  const subjectBreakdown = Array.from(subjectMap.entries())
    .map(([subject, data]) => ({
      subject,
      emoji: getSubjectEmoji(subject),
      ...data,
    }))
    .sort((a, b) => b.total - a.total || b.minutes - a.minutes);

  const totalTasks = tasks.length;
  return {
    totalTasks,
    completedTasks,
    remainingTasks: totalTasks - completedTasks,
    completionRate: totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
    totalMinutesPlanned,
    completedMinutes,
    subjectBreakdown,
    timeframeBreakdown,
  };
}

export function createSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function buildSeedTasks(ownerId: string, baseDate: Date = new Date()): StudyTask[] {
  const now = baseDate.getTime();
  const todayIso = getDateForTimeframe('today', baseDate);
  const tomorrowIso = getDateForTimeframe('tomorrow', baseDate);
  const weekIso = getDateForTimeframe('week', baseDate);

  return [
    {
      id: 'seed_bio_1',
      ownerId,
      title: 'واجب الأحياء',
      subject: 'الأحياء',
      timeLabel: '5 مساءً',
      hour24: 17,
      durationMinutes: 45,
      priority: 'high',
      timeframe: 'today',
      scheduledDate: todayIso,
      completed: false,
      notes: 'حل أسئلة الفصل الثاني مع مراجعة الرسومات المهمة.',
      source: 'sample',
      createdAtMs: now - 300000,
      updatedAtMs: now - 300000,
    },
    {
      id: 'seed_eng_2',
      ownerId,
      title: 'مراجعة الإنجليزي',
      subject: 'الإنجليزية',
      timeLabel: '7 مساءً',
      hour24: 19,
      durationMinutes: 60,
      priority: 'medium',
      timeframe: 'today',
      scheduledDate: todayIso,
      completed: false,
      notes: 'حفظ كلمات الوحدة الرابعة وحل قطعتين فهم.',
      source: 'sample',
      createdAtMs: now - 240000,
      updatedAtMs: now - 240000,
    },
    {
      id: 'seed_chem_3',
      ownerId,
      title: 'درس الكيمياء',
      subject: 'الكيمياء',
      timeLabel: '9 مساءً',
      hour24: 21,
      durationMinutes: 50,
      priority: 'low',
      timeframe: 'today',
      scheduledDate: todayIso,
      completed: false,
      notes: 'تلخيص معادلات العناصر الانتقالية وكتابة أهم الملاحظات.',
      source: 'sample',
      createdAtMs: now - 180000,
      updatedAtMs: now - 180000,
    },
    {
      id: 'seed_phy_4',
      ownerId,
      title: 'حل مسائل الفيزياء',
      subject: 'الفيزياء',
      timeLabel: '4 مساءً',
      hour24: 16,
      durationMinutes: 60,
      priority: 'high',
      timeframe: 'tomorrow',
      scheduledDate: tomorrowIso,
      completed: false,
      notes: 'مسائل قانون أوم وتوصيل المقاومات.',
      source: 'sample',
      createdAtMs: now - 120000,
      updatedAtMs: now - 120000,
    },
    {
      id: 'seed_math_5',
      ownerId,
      title: 'مراجعة الرياضيات',
      subject: 'الرياضيات',
      timeLabel: '6 مساءً',
      hour24: 18,
      durationMinutes: 75,
      priority: 'medium',
      timeframe: 'tomorrow',
      scheduledDate: tomorrowIso,
      completed: false,
      notes: 'تدريب على التفاضل وحل امتحان تجريبي قصير.',
      source: 'sample',
      createdAtMs: now - 60000,
      updatedAtMs: now - 60000,
    },
    {
      id: 'seed_arab_6',
      ownerId,
      title: 'تلخيص درس البلاغة',
      subject: 'العربية',
      timeLabel: '5 مساءً',
      hour24: 17,
      durationMinutes: 40,
      priority: 'low',
      timeframe: 'week',
      scheduledDate: weekIso,
      completed: false,
      notes: 'مراجعة التشبيه والاستعارة مع أمثلة وزارية.',
      source: 'sample',
      createdAtMs: now - 30000,
      updatedAtMs: now - 30000,
    },
  ];
}

export function buildSeedNotes(ownerId: string, baseDate: Date = new Date()): StudyNote[] {
  const now = baseDate.getTime();
  const content = 'أهم معادلات الكيمياء المطلوبة للمراجعة: تفاعلات الأكسدة والاختزال، وحالات تأكسد الحديد، وطريقة تحضير الأحماض الأساسية.';
  return [
    {
      id: 'seed_note_1',
      ownerId,
      title: 'ملخص الكيمياء السريع',
      content,
      subject: 'الكيمياء',
      kind: 'summary',
      sizeBytes: estimateUtf8Bytes(content),
      createdAtMs: now - 180000,
      updatedAtMs: now - 180000,
    },
  ];
}
