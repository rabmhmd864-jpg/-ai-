import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './config';
import type { AuthProviderKind, NoteKind, StudyNote, StudyTask, UserProfile } from '../types';
import {
  buildSeedNotes,
  buildSeedTasks,
  computeStorageStats,
  estimateUtf8Bytes,
  STORAGE_QUOTA_BYTES,
} from '../utils/schedule';

function clampString(value: string, maxLen: number, fallback = ''): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function toMillis(val: unknown, fallback = Date.now()): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return fallback;
}

function detectProviderKind(user: User): AuthProviderKind {
  const providerId = user.providerData[0]?.providerId ?? '';
  if (providerId.includes('facebook')) return 'facebook';
  return 'google';
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ownerId: user.uid,
        displayName: String(data.displayName ?? user.displayName ?? 'طالب').slice(0, 80),
        email: String(data.email ?? user.email ?? '').slice(0, 160),
        photoURL: String(data.photoURL ?? user.photoURL ?? '').slice(0, 500),
        provider: (data.provider === 'facebook' || data.provider === 'google' || data.provider === 'guest')
          ? data.provider
          : detectProviderKind(user),
        gradeLevel: String(data.gradeLevel ?? 'الصف الثالث الثانوي').slice(0, 60),
        studyGoalMinutes: Number(data.studyGoalMinutes ?? 180),
        reminderEnabled: Boolean(data.reminderEnabled ?? true),
        storageUsedBytes: Number(data.storageUsedBytes ?? 0),
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    }

    const displayName = clampString(user.displayName ?? user.email?.split('@')[0] ?? 'طالب', 80, 'طالب');
    const provider = detectProviderKind(user);
    const payload = {
      ownerId: user.uid,
      displayName,
      email: clampString(user.email ?? '', 160, ''),
      photoURL: clampString(user.photoURL ?? '', 500, ''),
      provider,
      gradeLevel: 'الصف الثالث الثانوي',
      studyGoalMinutes: 180,
      reminderEnabled: true,
      storageUsedBytes: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, payload);

    // Seed initial starter tasks & note once for a welcoming first-time account
    const seedTasks = buildSeedTasks(user.uid);
    const seedNotes = buildSeedNotes(user.uid);
    const batch = writeBatch(db);
    for (const task of seedTasks) {
      batch.set(doc(db, 'users', user.uid, 'tasks', task.id), {
        ownerId: user.uid,
        title: clampString(task.title, 140, 'مهمة دراسية'),
        subject: clampString(task.subject, 40, 'عام'),
        timeLabel: clampString(task.timeLabel, 30, '5 مساءً'),
        hour24: Math.max(0, Math.min(23, Math.round(task.hour24))),
        durationMinutes: Math.max(5, Math.min(360, Math.round(task.durationMinutes))),
        priority: task.priority,
        timeframe: task.timeframe,
        scheduledDate: task.scheduledDate,
        completed: task.completed,
        notes: clampString(task.notes, 500, ''),
        source: task.source,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const note of seedNotes) {
      batch.set(doc(db, 'users', user.uid, 'notes', note.id), {
        ownerId: user.uid,
        title: clampString(note.title, 120, 'ملاحظة'),
        content: clampString(note.content, 3000, ' '),
        subject: clampString(note.subject, 40, 'عام'),
        kind: note.kind,
        sizeBytes: Math.min(16384, Math.max(0, note.sizeBytes)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    const stats = computeStorageStats(seedTasks, seedNotes);
    await updateDoc(userRef, {
      ownerId: user.uid,
      displayName: payload.displayName,
      email: payload.email,
      photoURL: payload.photoURL,
      provider: payload.provider,
      gradeLevel: payload.gradeLevel,
      studyGoalMinutes: payload.studyGoalMinutes,
      reminderEnabled: payload.reminderEnabled,
      storageUsedBytes: stats.usedBytes,
      createdAt: (await getDoc(userRef)).data()?.createdAt,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Safe to ignore if metadata update races on first login
    });

    const now = Date.now();
    return {
      ownerId: user.uid,
      displayName,
      email: payload.email,
      photoURL: payload.photoURL,
      provider,
      gradeLevel: payload.gradeLevel,
      studyGoalMinutes: payload.studyGoalMinutes,
      reminderEnabled: payload.reminderEnabled,
      storageUsedBytes: stats.usedBytes,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfilePrefs(
  userId: string,
  updates: {
    displayName: string;
    gradeLevel: string;
    studyGoalMinutes: number;
    reminderEnabled: boolean;
    storageUsedBytes?: number;
  }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const prev = snap.data();

    await updateDoc(userRef, {
      ownerId: prev.ownerId,
      displayName: clampString(updates.displayName, 80, String(prev.displayName ?? 'طالب')),
      email: prev.email,
      photoURL: prev.photoURL,
      provider: prev.provider,
      gradeLevel: clampString(updates.gradeLevel, 60, 'الصف الثالث الثانوي'),
      studyGoalMinutes: Math.max(15, Math.min(720, Math.round(updates.studyGoalMinutes))),
      reminderEnabled: Boolean(updates.reminderEnabled),
      storageUsedBytes: Math.min(
        STORAGE_QUOTA_BYTES,
        Math.max(0, Math.round(updates.storageUsedBytes ?? Number(prev.storageUsedBytes ?? 0)))
      ),
      createdAt: prev.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function syncStorageUsage(userId: string, usedBytes: number): Promise<void> {
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, 'users', userId);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return;
    const prev = snap.data();
    const clamped = Math.min(STORAGE_QUOTA_BYTES, Math.max(0, Math.round(usedBytes)));
    if (Number(prev.storageUsedBytes ?? 0) === clamped) return;

    await updateDoc(userRef, {
      ownerId: prev.ownerId,
      displayName: prev.displayName,
      email: prev.email,
      photoURL: prev.photoURL,
      provider: prev.provider,
      gradeLevel: prev.gradeLevel,
      studyGoalMinutes: prev.studyGoalMinutes,
      reminderEnabled: prev.reminderEnabled,
      storageUsedBytes: clamped,
      createdAt: prev.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserTasks(userId: string): Promise<StudyTask[]> {
  const path = `users/${userId}/tasks`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(150)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? userId),
        title: String(data.title ?? ''),
        subject: String(data.subject ?? 'عام'),
        timeLabel: String(data.timeLabel ?? '5 مساءً'),
        hour24: Number(data.hour24 ?? 17),
        durationMinutes: Number(data.durationMinutes ?? 45),
        priority: (data.priority === 'high' || data.priority === 'medium' || data.priority === 'low')
          ? data.priority
          : 'medium',
        timeframe: (data.timeframe === 'today' || data.timeframe === 'tomorrow' || data.timeframe === 'week')
          ? data.timeframe
          : 'today',
        scheduledDate: String(data.scheduledDate ?? '2026-12-28'),
        completed: Boolean(data.completed),
        notes: String(data.notes ?? ''),
        source: (data.source === 'voice' || data.source === 'text' || data.source === 'manual' || data.source === 'sample')
          ? data.source
          : 'manual',
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTaskInCloud(userId: string, task: StudyTask): Promise<void> {
  const path = `users/${userId}/tasks/${task.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'tasks', task.id), {
      ownerId: userId,
      title: clampString(task.title, 140, 'مهمة دراسية'),
      subject: clampString(task.subject, 40, 'عام'),
      timeLabel: clampString(task.timeLabel, 30, '5 مساءً'),
      hour24: Math.max(0, Math.min(23, Math.round(task.hour24))),
      durationMinutes: Math.max(5, Math.min(360, Math.round(task.durationMinutes))),
      priority: task.priority,
      timeframe: task.timeframe,
      scheduledDate: task.scheduledDate,
      completed: Boolean(task.completed),
      notes: clampString(task.notes, 500, ''),
      source: task.source,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleTaskInCloud(userId: string, task: StudyTask, completed: boolean): Promise<void> {
  const path = `users/${userId}/tasks/${task.id}`;
  try {
    const taskRef = doc(db, 'users', userId, 'tasks', task.id);
    const snap = await getDoc(taskRef);
    if (!snap.exists()) return;
    const prev = snap.data();
    await updateDoc(taskRef, {
      ownerId: prev.ownerId,
      title: prev.title,
      subject: prev.subject,
      timeLabel: prev.timeLabel,
      hour24: prev.hour24,
      durationMinutes: prev.durationMinutes,
      priority: prev.priority,
      timeframe: prev.timeframe,
      scheduledDate: prev.scheduledDate,
      completed: Boolean(completed),
      notes: prev.notes,
      source: prev.source,
      createdAt: prev.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTaskInCloud(userId: string, task: StudyTask): Promise<void> {
  const path = `users/${userId}/tasks/${task.id}`;
  try {
    const taskRef = doc(db, 'users', userId, 'tasks', task.id);
    const snap = await getDoc(taskRef);
    if (!snap.exists()) return;
    const prev = snap.data();
    await updateDoc(taskRef, {
      ownerId: prev.ownerId,
      title: clampString(task.title, 140, String(prev.title ?? 'مهمة')),
      subject: clampString(task.subject, 40, 'عام'),
      timeLabel: clampString(task.timeLabel, 30, '5 مساءً'),
      hour24: Math.max(0, Math.min(23, Math.round(task.hour24))),
      durationMinutes: Math.max(5, Math.min(360, Math.round(task.durationMinutes))),
      priority: task.priority,
      timeframe: task.timeframe,
      scheduledDate: task.scheduledDate,
      completed: Boolean(task.completed),
      notes: clampString(task.notes, 500, ''),
      source: prev.source,
      createdAt: prev.createdAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInCloud(userId: string, taskId: string): Promise<void> {
  const path = `users/${userId}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserNotes(userId: string): Promise<StudyNote[]> {
  const path = `users/${userId}/notes`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', userId),
      limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
      const data = d.data();
      const kind: NoteKind = data.kind === 'transcript' || data.kind === 'summary' ? data.kind : 'note';
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? userId),
        title: String(data.title ?? ''),
        content: String(data.content ?? ''),
        subject: String(data.subject ?? 'عام'),
        kind,
        sizeBytes: Number(data.sizeBytes ?? 0),
        createdAtMs: toMillis(data.createdAt),
        updatedAtMs: toMillis(data.updatedAt),
      };
    }).sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNoteInCloud(userId: string, note: StudyNote): Promise<void> {
  const path = `users/${userId}/notes/${note.id}`;
  const cleanContent = clampString(note.content, 3000, ' ');
  try {
    await setDoc(doc(db, 'users', userId, 'notes', note.id), {
      ownerId: userId,
      title: clampString(note.title, 120, 'ملاحظة'),
      content: cleanContent,
      subject: clampString(note.subject, 40, 'عام'),
      kind: note.kind,
      sizeBytes: Math.min(16384, estimateUtf8Bytes(cleanContent)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteNoteInCloud(userId: string, noteId: string): Promise<void> {
  const path = `users/${userId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
