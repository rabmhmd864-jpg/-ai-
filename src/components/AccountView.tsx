import { useEffect, useState, type FormEvent } from 'react';
import {
  Cloud,
  Download,
  FileText,
  HardDrive,
  LogOut,
  Plus,
  Save,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { NoteKind, StudyNote, StudyTask, UserProfile } from '../types';
import { computeStorageStats, formatBytesArabic } from '../utils/schedule';
import { RafiqAppIcon } from './BrandIllustrations';
import { PWAInstallButton } from './PWAInstallButton';

interface AccountViewProps {
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string;
  profile: UserProfile;
  tasks: StudyTask[];
  notes: StudyNote[];
  onSignInGoogle: () => Promise<void>;
  onSignInFacebook: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveProfile: (updates: {
    displayName: string;
    gradeLevel: string;
    studyGoalMinutes: number;
    reminderEnabled: boolean;
  }) => Promise<void>;
  onAddNote: (note: { title: string; content: string; subject: string; kind: NoteKind }) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onExportBackup: () => void;
  introVoiceEnabled: boolean;
  onToggleIntroVoice: (enabled: boolean) => void;
}

const GRADE_OPTIONS = [
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي',
  'الصف الثالث الثانوي',
  'المرحلة الإعدادية',
  'طالب جامعي',
];

export function AccountView({
  isAuthenticated,
  authLoading,
  authError,
  profile,
  tasks,
  notes,
  onSignInGoogle,
  onSignInFacebook,
  onSignOut,
  onSaveProfile,
  onAddNote,
  onDeleteNote,
  onExportBackup,
  introVoiceEnabled,
  onToggleIntroVoice,
}: AccountViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [gradeLevel, setGradeLevel] = useState(profile.gradeLevel);
  const [studyGoalMinutes, setStudyGoalMinutes] = useState(profile.studyGoalMinutes);
  const [reminderEnabled, setReminderEnabled] = useState(profile.reminderEnabled);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('عام');
  const [noteContent, setNoteContent] = useState('');
  const [noteError, setNoteError] = useState('');

  useEffect(() => {
    setDisplayName(isAuthenticated ? profile.displayName : '');
    setGradeLevel(profile.gradeLevel);
    setStudyGoalMinutes(profile.studyGoalMinutes);
    setReminderEnabled(profile.reminderEnabled);
  }, [isAuthenticated, profile.displayName, profile.gradeLevel, profile.studyGoalMinutes, profile.reminderEnabled]);

  const storage = computeStorageStats(tasks, notes);

  async function handleSavePrefs(e: FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingPrefs(true);
    try {
      await onSaveProfile({
        displayName: displayName.trim().slice(0, 80),
        gradeLevel,
        studyGoalMinutes: Math.max(15, Math.min(720, Number(studyGoalMinutes) || 180)),
        reminderEnabled,
      });
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleCreateNote(e: FormEvent) {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) {
      setNoteError('يرجى كتابة عنوان ومحتوى الملاحظة.');
      return;
    }
    setNoteError('');
    await onAddNote({
      title: noteTitle.trim().slice(0, 120),
      content: noteContent.trim().slice(0, 3000),
      subject: noteSubject.trim().slice(0, 40) || 'عام',
      kind: 'note',
    });
    setNoteTitle('');
    setNoteContent('');
    setShowNoteForm(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0c235a]">حسابي ومساحة التخزين</h1>
        <p className="text-sm text-[#5B6E94] mt-0.5">
          سجّل دخولك لمزامنة جدولك وملاحظاتك سحابياً في أي وقت ومن أي جهاز
        </p>
      </div>

      {/* Install App Banner Card */}
      <PWAInstallButton variant="card" />

      {/* Auth & Profile Card */}
      <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover shadow-sm shrink-0"
              />
            ) : (
              <RafiqAppIcon size={56} />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-[#0c235a] truncate">
                  {isAuthenticated ? profile.displayName || 'حسابي' : 'حساب ضيف'}
                </h2>
                {isAuthenticated && (
                  <UserCheck className="w-5 h-5 text-[#169C16] shrink-0" aria-label="حساب موثق" />
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#5B6E94] truncate">
                {isAuthenticated
                  ? profile.email || `مسجّل عبر ${profile.provider === 'facebook' ? 'Facebook' : 'Google'}`
                  : 'وضع الضيف — البيانات محفوظة محلياً على جهازك'}
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#FFE4E8] text-[#C62845] font-bold text-sm hover:bg-[#FFD0D8] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          )}
        </div>

        {!isAuthenticated && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Google Sign In */}
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSignInGoogle()}
                className="min-h-[50px] px-5 py-3 rounded-2xl bg-white border-[1.5px] border-[#CBD8F0] hover:border-[#1D63F2] hover:bg-[#F5F9FF] text-[#0c235a] font-bold text-sm flex items-center justify-center gap-3 shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 01-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.88-3c-1.08.72-2.46 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0012 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29A7.2 7.2 0 014.89 12c0-.8.14-1.57.38-2.29v-3.1H1.26A12 12 0 000 12c0 1.94.46 3.77 1.26 5.39l4.01-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 001.26 6.61l4.01 3.1C6.22 6.86 8.87 4.75 12 4.75z"
                  />
                </svg>
                <span>تسجيل الدخول بحساب Google</span>
              </button>

              {/* Facebook Sign In */}
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void onSignInFacebook()}
                className="min-h-[50px] px-5 py-3 rounded-2xl bg-[#1877F2] hover:bg-[#1465CE] text-white font-bold text-sm flex items-center justify-center gap-3 shadow-sm transition-all cursor-pointer disabled:opacity-60"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
                  <path d="M22 12a10 10 0 10-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0022 12z" />
                </svg>
                <span>تسجيل الدخول بحساب Facebook</span>
              </button>
            </div>

            {authError && (
              <p className="text-xs font-semibold text-[#C62845] bg-[#FFE4E8] px-4 py-2.5 rounded-2xl leading-relaxed" role="alert">
                {authError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Cloud Storage Vault (المساحة المخزنة للبيانات) */}
      <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E3F2FF] text-[#1D63F2] flex items-center justify-center shrink-0">
              {isAuthenticated ? <Cloud className="w-6 h-6" /> : <HardDrive className="w-6 h-6" />}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0c235a]">المساحة المخزنة للبيانات</h2>
              <p className="text-xs text-[#5B6E94]">
                {isAuthenticated
                  ? 'بياناتك محفوظة تلقائياً في سحابة Firebase الخاصة بحسابك'
                  : 'محفوظة محلياً حالياً — سجّل الدخول لحفظها سحابياً'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F1F6FF] text-[#1D63F2] hover:bg-[#E1ECFF] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>نسخة احتياطية</span>
          </button>
        </div>

        {/* Storage meter bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[#0c235a] tabular-nums">
            <span>المستخدم: {formatBytesArabic(storage.usedBytes)}</span>
            <span className="text-[#5B6E94]">من أصل {formatBytesArabic(storage.quotaBytes)} ({storage.percentUsed}%)</span>
          </div>
          <div className="h-3 rounded-full bg-[#EDF2FA] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#1D63F2] to-[#3B9BFF] transition-all duration-500"
              style={{ width: `${Math.max(2, storage.percentUsed)}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5B6E94] tabular-nums">
            <span>المهام المحفوظة: {tasks.length} ({formatBytesArabic(storage.tasksBytes)})</span>
            <span>·</span>
            <span>الملاحظات والتفريغات: {notes.length} ({formatBytesArabic(storage.notesBytes)})</span>
          </div>
        </div>

        {/* Saved Notes & Voice Transcripts */}
        <div className="pt-2 border-t border-[#EDF2FA] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] sm:text-base font-extrabold text-[#0c235a]">
              أرشيف الملاحظات والتفريغات
            </h3>
            <button
              type="button"
              onClick={() => setShowNoteForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1d63f2] text-white text-xs font-bold hover:bg-[#1552d0] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>حفظ ملاحظة</span>
            </button>
          </div>

          {showNoteForm && (
            <form onSubmit={handleCreateNote} className="rounded-2xl bg-[#F6FAFF] border border-[#DCE6F5] p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  maxLength={120}
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="عنوان الملاحظة أو الملخص"
                  className="rounded-xl border border-[#CBD8F0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1d63f2]"
                />
                <input
                  type="text"
                  maxLength={40}
                  value={noteSubject}
                  onChange={(e) => setNoteSubject(e.target.value)}
                  placeholder="المادة (مثال: الكيمياء)"
                  className="rounded-xl border border-[#CBD8F0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1d63f2]"
                />
              </div>
              <textarea
                rows={3}
                maxLength={3000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="اكتب ملاحظاتك أو ملخص الدرس لحفظه في مساحتك الخاصة..."
                className="w-full rounded-xl border border-[#CBD8F0] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1d63f2] resize-none"
              />
              {noteError && <p className="text-xs font-semibold text-[#C62845]">{noteError}</p>}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1d63f2] text-white text-xs font-bold hover:bg-[#1552d0] cursor-pointer"
                >
                  حفظ في المساحة
                </button>
                <button
                  type="button"
                  onClick={() => setShowNoteForm(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-[#DCE6F5] text-[#4B5E86] text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}

          {notes.length === 0 ? (
            <p className="text-sm text-[#5B6E94] py-3">
              لا توجد ملاحظات محفوظة بعد. يتم حفظ تفريغاتك الصوتية تلقائياً هنا.
            </p>
          ) : (
            <div className="divide-y divide-[#EDF2FA]">
              {notes.map((note) => (
                <div key={note.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[#1D63F2] mt-1 shrink-0" />
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-sm text-[#0c235a] truncate">
                        {note.title}
                      </div>
                      <p className="text-xs text-[#4B5E86] line-clamp-2 leading-relaxed">
                        {note.content}
                      </p>
                      <div className="text-[11px] text-[#7E8BA8] tabular-nums">
                        {note.subject} · {note.kind === 'transcript' ? 'تفريغ صوتي' : note.kind === 'summary' ? 'ملخص' : 'ملاحظة'} · {formatBytesArabic(note.sizeBytes)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void onDeleteNote(note.id)}
                    aria-label={`حذف ملاحظة ${note.title}`}
                    className="w-9 h-9 rounded-full text-[#7E8BA8] hover:bg-[#FFE4E8] hover:text-[#C62845] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Preferences Card */}
      <section className="rafiq-card rounded-3xl p-6 border border-[#E6EEF9] space-y-4">
        <h2 className="text-lg font-extrabold text-[#0c235a]">إعدادات الطالب</h2>
        <form onSubmit={handleSavePrefs} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="pref-name" className="block text-sm font-bold text-[#0c235a]">
                الاسم
              </label>
              <input
                id="pref-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-4 py-2.5 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-grade" className="block text-sm font-bold text-[#0c235a]">
                المرحلة الدراسية
              </label>
              <select
                id="pref-grade"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-3 py-2.5 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2]"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-1.5">
              <label htmlFor="pref-goal" className="block text-sm font-bold text-[#0c235a]">
                هدف المذاكرة اليومي (دقيقة)
              </label>
              <input
                id="pref-goal"
                type="number"
                min={15}
                max={720}
                step={15}
                value={studyGoalMinutes}
                onChange={(e) => setStudyGoalMinutes(Number(e.target.value))}
                className="w-full rounded-2xl border border-[#CBD8F0] bg-[#F8FBFF] px-4 py-2.5 text-sm font-medium text-[#0c235a] outline-none focus:border-[#1d63f2] tabular-nums"
              />
            </div>

            <label className="flex items-center gap-3 pt-4 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#1d63f2] rounded cursor-pointer"
              />
              <span className="text-sm font-bold text-[#0c235a]">تفعيل تذكيرات المذاكرة</span>
            </label>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={introVoiceEnabled}
              onChange={(e) => onToggleIntroVoice(e.target.checked)}
              className="w-5 h-5 accent-[#1d63f2] rounded cursor-pointer"
            />
            <span className="text-sm font-bold text-[#0c235a]">
              نطق اسم المطور (AboTalib) بصوت خفيف عند الدخول
            </span>
          </label>

          <button
            type="submit"
            disabled={savingPrefs}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#1d63f2] text-white font-bold text-sm hover:bg-[#1552d0] transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingPrefs ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
          </button>
        </form>
      </section>

      <footer className="text-center pt-1 pb-2 text-xs text-[#7E8BA8]" dir="ltr">
        Rafiq AI · Developed by <span className="font-bold text-[#0c235a]">AboTalib</span>
      </footer>
    </div>
  );
}
