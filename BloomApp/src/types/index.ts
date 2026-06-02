// BloomApp/src/types/index.ts
// Shared TypeScript interfaces for the Bloom app

export type Lang = 'en' | 'hi' | 'kn';
export type Category = 'general' | 'loneliness' | 'academic' | 'body-image' | 'relationships';
export type DayKey = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
export type TaskCategory = 'sleep' | 'study' | 'selfcare' | 'other';

// ─── User ─────────────────────────────────────────────────────────────────────

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'student' | 'admin';
  points: number;
  level: number;
  bio?: string;
  goals?: string;
  streak?: number;
  lastCheckIn?: string;
}

// ─── Community ────────────────────────────────────────────────────────────────

export interface Post {
  id: string;
  userId: string;
  username: string;
  content: string;
  category: Category;
  imageUrl?: string | null;
  createdAt: any; // Firestore Timestamp
  likesCount: number;
  likedBy: string[];
}

export interface Comment {
  commentId: string;
  userId: string;
  username: string;
  comment: string;
  parentId?: string; // undefined = top-level
  createdAt: any;
}

// ─── Mood ─────────────────────────────────────────────────────────────────────

export interface MoodEntry {
  id: string;
  userId: string;
  mood: string;       // label: 'amazing' | 'good' | 'okay' | 'low' | 'rough'
  moodValue: number;  // 9 | 7 | 5 | 3 | 1
  note: string;
  createdAt: any;
}

// ─── Tasks ────────────────────────────────────────────────────────────────────

export interface WeeklyTask {
  id: string;
  userId: string;
  title: string;
  dayOfWeek: DayKey;
  category: TaskCategory;
  completed: boolean;
  deadline: string; // ISO date string, may be empty
  createdAt: any;
}

// ─── Journal ──────────────────────────────────────────────────────────────────

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: any;
}

// ─── Notifications ────────────────────────────────────────────────────────────

export interface AppNotification {
  id: string;
  userId: string;
  type: 'like' | 'comment' | 'reply' | 'achievement';
  title: string;
  message: string;
  read: boolean;
  createdAt: any;
}

// ─── Chatbot ─────────────────────────────────────────────────────────────────

export interface BotMessage {
  role: 'user' | 'model';
  text: string;
}

// ─── Wellness Tips ────────────────────────────────────────────────────────────

export interface WellnessTip {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  icon: string;
}
