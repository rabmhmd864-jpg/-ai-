import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Settings, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { auth, facebookProvider, googleProvider } from './firebase/config';
import {
  createNoteInCloud,
  createTaskInCloud,
  deleteNoteInCloud,
  deleteTaskInCloud,
  ensureUserProfile,
  fetchUserNotes,
  fetchUserTasks,
  syncStorageUsage,
  toggleTaskInCloud,
  updateTaskInCloud,
  updateUserProfilePrefs,
} from './firebase/storageService';
import type {
  AiScheduleResponse,
  AppTab,
  NoteKind,
  PriorityLevel,
  StudyNote,
  StudyTask,
  TimeframeBucket,
  UserProfile,
} from './types';
import {
  buildSeedNotes,
  buildSeedTasks,
  computeStorageStats,
  createSafeId,
  estimateUtf8Bytes,
  getDateForTimeframe,
} from './utils/schedule';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RafiqAppIcon } from './components/BrandIllustrations';
import { BottomNav } from './components/BottomNav';
import { HomeView } from './components/HomeView';
import { TasksView } from './components/TasksView';
import { StatsView } from './components/StatsView';
import { AccountView } from './components/AccountView';
import { TaskModal } from './components/TaskModal';
import { SplashScreen } from './components/SplashScreen';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';

const LOCAL_TASKS_KEY = 'rafiq_ai_tasks_v1';
const LOCAL_NOTES_KEY = 'rafiq_ai_notes_v1';
const LOCAL_PROFILE_KEY = 'rafiq_ai_profile_v1';
const LOCAL_INTRO_VOICE_KEY = 'rafiq_ai_intro_voice_v1';

function getDefaultGuestProfile(): UserProfile {
  const now = Date.now();
  return {
    ownerId: 'guest',
    displayName: '',
    email: '',
    photoURL: '',
    provider: 'guest',
    gradeLevel: 'الصف الثالث الثانوي',
    studyGoalMinutes: 180,
    reminderEnabled: true,
    storageUsedBytes: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

interface ToastMessage {
  kind: 'success' | 'error';
  text: string;
}

function RafiqApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [tasksFilter, setTasksFilter] = useState<TimeframeBucket | 'all'>('all');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('autostart') !== '1';
    } catch {
      return true;
    }
  });
  const [introVoiceEnabled, setIntroVoiceEnabled] = useState<boolean>(() => {
    return loadLocal<boolean>(LOCAL_INTRO_VOICE_KEY, true);
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [profile, setProfile] = useState<UserProfile>(() =>
    loadLocal<UserProfile>(LOCAL_PROFILE_KEY, getDefaultGuestProfile())
  );
  const [tasks, setTasks] = useState<StudyTask[]>(() =>
    loadLocal<StudyTask[]>(LOCAL_TASKS_KEY, buildSeedTasks('guest'))
  );
  const [notes, setNotes] = useState<StudyNote[]>(() =>
    loadLocal<StudyNote[]>(LOCAL_NOTES_KEY, buildSeedNotes('guest'))
  );

  const [isScheduling, setIsScheduling] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<StudyTask | null>(null);
  const [defaultModalTimeframe, setDefaultModalTimeframe] = useState<TimeframeBucket>('today');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Persist guest data in localStorage whenever signed out
  useEffect(() => {
    if (authReady && !authUser) {
      saveLocal(LOCAL_TASKS_KEY, tasks);
      saveLocal(LOCAL_NOTES_KEY, notes);
      saveLocal(LOCAL_PROFILE_KEY, profile);
    }
  }, [authReady, authUser, tasks, notes, profile]);

  // Subscribe to Firebase Auth changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }

      try {
        const userProfile = await ensureUserProfile(user);
        const [cloudTasks, cloudNotes] = await Promise.all([
          fetchUserTasks(user.uid),
          fetchUserNotes(user.uid),
        ]);
        setProfile(userProfile);
        setTasks(cloudTasks);
        setNotes(cloudNotes);
        setAuthError('');
      } catch (err) {
        console.error('Failed loading cloud account data:', err);
        showToast('error', 'تعذر تحميل بياناتك السحابية الآن. حاول إعادة المحاولة.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [showToast]);

  const refreshCloudStorageMetric = useCallback(
    async (uid: string, nextTasks: StudyTask[], nextNotes: StudyNote[]) => {
      const stats = computeStorageStats(nextTasks, nextNotes);
      setProfile((prev) => ({ ...prev, storageUsedBytes: stats.usedBytes }));
      await syncStorageUsage(uid, stats.usedBytes).catch(() => {
        // Non-blocking metadata sync
      });
    },
    []
  );

  async function handleSignInGoogle() {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('success', 'تم تسجيل الدخول بحساب Google ومزامنة بياناتك السحابية!');
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل الإكمال.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('تسجيل الدخول عبر Google غير مفعّل في مشروع Firebase حالياً.');
      } else {
        setAuthError('تعذر تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignInFacebook() {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, facebookProvider);
      showToast('success', 'تم تسجيل الدخول بحساب Facebook بنجاح!');
    } catch (err) {
      const code = (err as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل الإكمال.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'لتفعيل تسجيل الدخول بحساب Facebook: افتح لوحة Firebase Console ← Authentication ← Sign-in method ← فعّل Facebook وأضف App ID و App Secret من Meta Developers.'
        );
      } else {
        setAuthError('تعذر تسجيل الدخول عبر Facebook. تأكد من تفعيل المزوّد في Firebase Console أو استخدم Google.');
      }
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut(auth);
      setProfile(loadLocal<UserProfile>(LOCAL_PROFILE_KEY, getDefaultGuestProfile()));
      setTasks(loadLocal<StudyTask[]>(LOCAL_TASKS_KEY, buildSeedTasks('guest')));
      setNotes(loadLocal<StudyNote[]>(LOCAL_NOTES_KEY, buildSeedNotes('guest')));
      showToast('success', 'تم تسجيل الخروج بنجاح.');
    } catch {
      showToast('error', 'حدث خطأ أثناء تسجيل الخروج.');
    }
  }

  async function handleSubmitAiText(text: string, source: 'voice' | 'text') {
    setIsScheduling(true);
    try {
      const response = await fetch('/api/ai/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          currentHour: new Date().getHours(),
          gradeLevel: profile.gradeLevel,
        }),
      });
      const data = (await response.json()) as AiScheduleResponse & { error?: string };

      if (!response.ok || !Array.isArray(data.tasks) || data.tasks.length === 0) {
        showToast('error', data.error ?? 'تعذر تنظيم المهام الآن. حاول مرة أخرى.');
        return;
      }

      const now = Date.now();
      const ownerId = authUser?.uid ?? 'guest';
      const createdTasks: StudyTask[] = data.tasks.map((draft, idx) => ({
        id: createSafeId(`ai_${idx}`),
        ownerId,
        title: draft.title,
        subject: draft.subject,
        timeLabel: draft.timeLabel,
        hour24: draft.hour24,
        durationMinutes: draft.durationMinutes,
        priority: draft.priority,
        timeframe: draft.timeframe,
        scheduledDate: getDateForTimeframe(draft.timeframe),
        completed: false,
        notes: draft.notes,
        source,
        createdAtMs: now + idx,
        updatedAtMs: now + idx,
      }));

      // Auto-archive voice transcripts inside the user's storage vault
      let nextNotes = notes;
      if (source === 'voice' && text.trim().length > 0) {
        const transcriptNote: StudyNote = {
          id: createSafeId('voice'),
          ownerId,
          title: `تفريغ صوتي — ${createdTasks[0]?.subject || 'جدول المذاكرة'}`,
          content: text.trim().slice(0, 3000),
          subject: createdTasks[0]?.subject || 'عام',
          kind: 'transcript',
          sizeBytes: estimateUtf8Bytes(text.trim()),
          createdAtMs: now,
          updatedAtMs: now,
        };
        nextNotes = [transcriptNote, ...notes];
        setNotes(nextNotes);
        if (authUser) {
          await createNoteInCloud(authUser.uid, transcriptNote);
        }
      }

      const nextTasks = [...createdTasks, ...tasks];
      setTasks(nextTasks);

      if (authUser) {
        await Promise.all(createdTasks.map((t) => createTaskInCloud(authUser.uid, t)));
        await refreshCloudStorageMetric(authUser.uid, nextTasks, nextNotes);
      }

      showToast('success', data.summary || `تم تنظيم ${createdTasks.length} مهام بنجاح!`);
    } catch {
      showToast('error', 'تعذر الاتصال بخدمة الذكاء الاصطناعي. تحقق من الاتصال وحاول مجدداً.');
    } finally {
      setIsScheduling(false);
    }
  }

  async function handleToggleTask(task: StudyTask) {
    const nextCompleted = !task.completed;
    const nextTasks = tasks.map((t) =>
      t.id === task.id ? { ...t, completed: nextCompleted, updatedAtMs: Date.now() } : t
    );
    setTasks(nextTasks);

    if (authUser) {
      await toggleTaskInCloud(authUser.uid, task, nextCompleted);
    }
  }

  async function handleSaveTask(input: {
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
  }) {
    const now = Date.now();
    const ownerId = authUser?.uid ?? 'guest';

    if (input.id) {
      const existing = tasks.find((t) => t.id === input.id);
      if (!existing) return;
      const updated: StudyTask = {
        ...existing,
        ...input,
        id: existing.id,
        updatedAtMs: now,
      };
      const nextTasks = tasks.map((t) => (t.id === existing.id ? updated : t));
      setTasks(nextTasks);
      if (authUser) {
        await updateTaskInCloud(authUser.uid, updated);
        await refreshCloudStorageMetric(authUser.uid, nextTasks, notes);
      }
      showToast('success', 'تم تحديث المهمة.');
    } else {
      const created: StudyTask = {
        id: createSafeId('task'),
        ownerId,
        title: input.title,
        subject: input.subject,
        hour24: input.hour24,
        timeLabel: input.timeLabel,
        durationMinutes: input.durationMinutes,
        priority: input.priority,
        timeframe: input.timeframe,
        scheduledDate: input.scheduledDate,
        completed: false,
        notes: input.notes,
        source: 'manual',
        createdAtMs: now,
        updatedAtMs: now,
      };
      const nextTasks = [created, ...tasks];
      setTasks(nextTasks);
      if (authUser) {
        await createTaskInCloud(authUser.uid, created);
        await refreshCloudStorageMetric(authUser.uid, nextTasks, notes);
      }
      showToast('success', 'تمت إضافة المهمة إلى جدولك.');
    }
  }

  async function handleDeleteTask(task: StudyTask) {
    const nextTasks = tasks.filter((t) => t.id !== task.id);
    setTasks(nextTasks);
    if (authUser) {
      await deleteTaskInCloud(authUser.uid, task.id);
      await refreshCloudStorageMetric(authUser.uid, nextTasks, notes);
    }
    showToast('success', 'تم حذف المهمة.');
  }

  async function handleClearCompleted() {
    const completed = tasks.filter((t) => t.completed);
    if (completed.length === 0) return;
    const nextTasks = tasks.filter((t) => !t.completed);
    setTasks(nextTasks);
    if (authUser) {
      await Promise.all(completed.map((t) => deleteTaskInCloud(authUser.uid, t.id)));
      await refreshCloudStorageMetric(authUser.uid, nextTasks, notes);
    }
    showToast('success', 'تم مسح المهام المنجزة.');
  }

  async function handleSaveProfile(updates: {
    displayName: string;
    gradeLevel: string;
    studyGoalMinutes: number;
    reminderEnabled: boolean;
  }) {
    const updated: UserProfile = {
      ...profile,
      ...updates,
      updatedAtMs: Date.now(),
    };
    setProfile(updated);
    if (authUser) {
      await updateUserProfilePrefs(authUser.uid, {
        ...updates,
        storageUsedBytes: computeStorageStats(tasks, notes).usedBytes,
      });
    }
    showToast('success', 'تم حفظ إعداداتك بنجاح.');
  }

  async function handleAddNote(noteInput: {
    title: string;
    content: string;
    subject: string;
    kind: NoteKind;
  }) {
    const now = Date.now();
    const note: StudyNote = {
      id: createSafeId('note'),
      ownerId: authUser?.uid ?? 'guest',
      title: noteInput.title,
      content: noteInput.content,
      subject: noteInput.subject,
      kind: noteInput.kind,
      sizeBytes: estimateUtf8Bytes(noteInput.content),
      createdAtMs: now,
      updatedAtMs: now,
    };
    const nextNotes = [note, ...notes];
    setNotes(nextNotes);
    if (authUser) {
      await createNoteInCloud(authUser.uid, note);
      await refreshCloudStorageMetric(authUser.uid, tasks, nextNotes);
    }
    showToast('success', 'تم حفظ الملاحظة في مساحتك الخاصة.');
  }

  async function handleDeleteNote(noteId: string) {
    const nextNotes = notes.filter((n) => n.id !== noteId);
    setNotes(nextNotes);
    if (authUser) {
      await deleteNoteInCloud(authUser.uid, noteId);
      await refreshCloudStorageMetric(authUser.uid, tasks, nextNotes);
    }
    showToast('success', 'تم حذف الملاحظة.');
  }

  function handleExportBackup() {
    const payload = {
      app: 'Rafiq AI',
      exportedAt: new Date().toISOString(),
      profile: {
        displayName: profile.displayName,
        gradeLevel: profile.gradeLevel,
        studyGoalMinutes: profile.studyGoalMinutes,
      },
      tasks,
      notes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rafiq-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'تم تنزيل نسخة احتياطية من بياناتك.');
  }

  function openAddModal(timeframe: TimeframeBucket) {
    setEditingTask(null);
    setDefaultModalTimeframe(timeframe);
    setModalOpen(true);
  }

  function openEditModal(task: StudyTask) {
    setEditingTask(task);
    setDefaultModalTimeframe(task.timeframe);
    setModalOpen(true);
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-28">
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-4">
        {/* Right (Brand lockup matching attached icon + wordmark) */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2.5 cursor-pointer shrink-0 group"
          aria-label="العودة إلى الصفحة الرئيسية لتطبيق Rafiq AI"
        >
          <RafiqAppIcon size={44} className="group-hover:scale-105 transition-transform" />
          <span className="text-[24px] sm:text-[26px] font-extrabold tracking-tight leading-none" dir="ltr">
            <span className="text-[#0c235a]">Rafiq</span>{' '}
            <span className="text-[#1D63F2]">AI</span>
          </span>
        </button>

        {/* Left (Install App button + Settings gear button) */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => setActiveTab('account')}
            aria-label="الإعدادات والحساب"
            className="w-11 h-11 rounded-full bg-white/85 border border-[#DCE7FA] text-[#0c235a] hover:bg-white hover:text-[#1D63F2] shadow-sm flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md"
        >
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-bold ${
              toast.kind === 'success'
                ? 'bg-[#EBF9E5] border-[#B5E89B] text-[#175B17]'
                : 'bg-[#FFE4E8] border-[#FFC5CE] text-[#A41E39]'
            }`}
          >
            {toast.kind === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="إغلاق التنبيه"
              className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-2">
        {activeTab === 'home' && (
          <HomeView
            studentName={profile.displayName}
            isAuthenticated={Boolean(authUser)}
            tasks={tasks}
            isScheduling={isScheduling}
            onSubmitAiText={handleSubmitAiText}
            onAiError={(msg) => showToast('error', msg)}
            onToggleTask={(t) => void handleToggleTask(t)}
            onEditTask={openEditModal}
            onOpenAddModal={openAddModal}
            onNavigateTimeframe={(tf) => {
              setTasksFilter(tf);
              setActiveTab('tasks');
            }}
          />
        )}

        {activeTab === 'tasks' && (
          <TasksView
            tasks={tasks}
            activeFilter={tasksFilter}
            onFilterChange={setTasksFilter}
            onToggleTask={(t) => void handleToggleTask(t)}
            onEditTask={openEditModal}
            onDeleteTask={(t) => void handleDeleteTask(t)}
            onClearCompleted={() => void handleClearCompleted()}
            onOpenAddModal={openAddModal}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView tasks={tasks} studyGoalMinutes={profile.studyGoalMinutes} />
        )}

        {activeTab === 'account' && (
          <AccountView
            isAuthenticated={Boolean(authUser)}
            authLoading={authLoading}
            authError={authError}
            profile={profile}
            tasks={tasks}
            notes={notes}
            onSignInGoogle={handleSignInGoogle}
            onSignInFacebook={handleSignInFacebook}
            onSignOut={handleSignOut}
            onSaveProfile={handleSaveProfile}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
            onExportBackup={handleExportBackup}
            introVoiceEnabled={introVoiceEnabled}
            onToggleIntroVoice={(enabled) => {
              setIntroVoiceEnabled(enabled);
              saveLocal(LOCAL_INTRO_VOICE_KEY, enabled);
            }}
          />
        )}
      </main>

      {/* Bottom 4-Tab Navigation */}
      <BottomNav activeTab={activeTab} onChange={setActiveTab} />

      {/* Add / Edit Task Modal */}
      <TaskModal
        isOpen={modalOpen}
        editingTask={editingTask}
        defaultTimeframe={defaultModalTimeframe}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      {/* Offline indicator */}
      <OfflineBanner />

      {/* Launch Splash Screen with Developer Signature & Soft Voice */}
      {showSplash && (
        <SplashScreen
          voiceEnabled={introVoiceEnabled}
          onFinish={() => setShowSplash(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RafiqApp />
    </ErrorBoundary>
  );
}
