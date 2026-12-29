export type PriorityLevel = 'high' | 'medium' | 'low';
export type TimeframeBucket = 'today' | 'tomorrow' | 'week';
export type TaskSource = 'voice' | 'text' | 'manual' | 'sample';
export type NoteKind = 'transcript' | 'note' | 'summary';
export type AuthProviderKind = 'google' | 'facebook' | 'guest';
export type AppTab = 'home' | 'tasks' | 'stats' | 'account';

export interface StudyTask {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  timeLabel: string;
  hour24: number;
  durationMinutes: number;
  priority: PriorityLevel;
  timeframe: TimeframeBucket;
  scheduledDate: string;
  completed: boolean;
  notes: string;
  source: TaskSource;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface StudyNote {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  subject: string;
  kind: NoteKind;
  sizeBytes: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  email: string;
  photoURL: string;
  provider: AuthProviderKind;
  gradeLevel: string;
  studyGoalMinutes: number;
  reminderEnabled: boolean;
  storageUsedBytes: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ScheduledTaskDraft {
  title: string;
  subject: string;
  hour24: number;
  timeLabel: string;
  durationMinutes: number;
  priority: PriorityLevel;
  timeframe: TimeframeBucket;
  notes: string;
}

export interface AiScheduleResponse {
  summary: string;
  tasks: ScheduledTaskDraft[];
}
