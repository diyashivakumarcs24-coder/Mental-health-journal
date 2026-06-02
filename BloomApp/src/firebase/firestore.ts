// BloomApp/src/firebase/firestore.ts
// Firestore service layer — mirrors web app Firestore operations

import {
  collection, doc, getDoc, setDoc, updateDoc, deleteDoc,
  addDoc, query, where, orderBy, limit, onSnapshot,
  serverTimestamp, arrayUnion, arrayRemove,
} from 'firebase/firestore';
import { db } from './config';
import type {
  UserProfile, Post, Comment, MoodEntry,
  WeeklyTask, JournalEntry, AppNotification,
  Category, DayKey, TaskCategory,
} from '../types';
import type { User } from 'firebase/auth';

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function createUserProfile(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: user.uid,
      email: user.email ?? '',
      displayName: user.displayName ?? 'Anonymous',
      photoURL: user.photoURL ?? '',
      role: 'student',
      points: 0,
      level: 1,
      bio: '',
      goals: '',
      streak: 0,
      lastCheckIn: '',
    });
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  return { uid, ...snap.data() } as UserProfile;
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  await updateDoc(doc(db, 'users', uid), data as Record<string, any>);
}

// ─── Community Posts ──────────────────────────────────────────────────────────

export async function createPost(
  userId: string,
  username: string,
  content: string,
  category: Category,
  imageUrl?: string,
): Promise<string> {
  const ref = await addDoc(collection(db, 'posts'), {
    userId,
    username,
    content,
    category,
    imageUrl: imageUrl ?? null,
    createdAt: serverTimestamp(),
    likesCount: 0,
    likedBy: [],
  });
  return ref.id;
}

export function subscribeToPostsByCategory(
  category: Category,
  callback: (posts: Post[]) => void,
): () => void {
  const q = query(
    collection(db, 'posts'),
    where('category', '==', category),
    orderBy('createdAt', 'desc'),
    limit(50),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as Post)));
  });
}

export async function likePost(
  postId: string,
  userId: string,
  currentLikes: number,
  likedBy: string[],
): Promise<void> {
  const liked = likedBy.includes(userId);
  await updateDoc(doc(db, 'posts', postId), {
    likesCount: liked ? currentLikes - 1 : currentLikes + 1,
    likedBy: liked ? arrayRemove(userId) : arrayUnion(userId),
  });
}

export async function deletePost(postId: string): Promise<void> {
  await deleteDoc(doc(db, 'posts', postId));
}

export async function addComment(
  postId: string,
  userId: string,
  username: string,
  comment: string,
  parentId?: string,
): Promise<void> {
  await addDoc(collection(db, 'posts', postId, 'comments'), {
    userId,
    username,
    comment,
    createdAt: serverTimestamp(),
    ...(parentId ? { parentId } : {}),
  });
}

export function subscribeToComments(
  postId: string,
  callback: (comments: Comment[]) => void,
): () => void {
  const q = query(
    collection(db, 'posts', postId, 'comments'),
    orderBy('createdAt', 'asc'),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ commentId: d.id, ...d.data() } as Comment)));
  });
}

// ─── Mood ─────────────────────────────────────────────────────────────────────

export async function logMood(
  userId: string,
  mood: string,
  moodValue: number,
  note: string,
): Promise<void> {
  await addDoc(collection(db, 'moods'), {
    userId, mood, moodValue, note, createdAt: serverTimestamp(),
  });
}

export function subscribeToMoods(
  userId: string,
  callback: (moods: MoodEntry[]) => void,
): () => void {
  const q = query(
    collection(db, 'moods'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(30),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as MoodEntry)));
  });
}

// ─── Weekly Tasks ─────────────────────────────────────────────────────────────

export async function addWeeklyTask(
  userId: string,
  title: string,
  dayOfWeek: DayKey,
  category: TaskCategory,
  deadline: string,
): Promise<void> {
  await addDoc(collection(db, 'weeklyTasks'), {
    userId, title, dayOfWeek, category,
    completed: false, deadline,
    createdAt: serverTimestamp(),
  });
}

export function subscribeToWeeklyTasks(
  userId: string,
  callback: (tasks: WeeklyTask[]) => void,
): () => void {
  const q = query(
    collection(db, 'weeklyTasks'),
    where('userId', '==', userId),
    orderBy('createdAt', 'asc'),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as WeeklyTask)));
  });
}

export async function toggleWeeklyTask(taskId: string, completed: boolean): Promise<void> {
  await updateDoc(doc(db, 'weeklyTasks', taskId), { completed: !completed });
}

export async function deleteWeeklyTask(taskId: string): Promise<void> {
  await deleteDoc(doc(db, 'weeklyTasks', taskId));
}

// ─── Journal ──────────────────────────────────────────────────────────────────

export async function addJournalEntry(
  userId: string,
  title: string,
  content: string,
): Promise<void> {
  await addDoc(collection(db, 'journal'), {
    userId,
    title: title.trim() || 'Untitled',
    content,
    createdAt: serverTimestamp(),
  });
}

export function subscribeToJournal(
  userId: string,
  callback: (entries: JournalEntry[]) => void,
): () => void {
  const q = query(
    collection(db, 'journal'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as JournalEntry)));
  });
}

export async function deleteJournalEntry(entryId: string): Promise<void> {
  await deleteDoc(doc(db, 'journal', entryId));
}

// ─── Notifications ────────────────────────────────────────────────────────────

export function subscribeToNotifications(
  userId: string,
  callback: (notifs: AppNotification[]) => void,
): () => void {
  const q = query(
    collection(db, 'notifications'),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(20),
  );
  return onSnapshot(q, snap => {
    callback(snap.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification)));
  });
}

export async function markNotificationRead(notifId: string): Promise<void> {
  await updateDoc(doc(db, 'notifications', notifId), { read: true });
}

// ─── Notification Helpers ─────────────────────────────────────────────────────

export async function sendLikeNotification(
  toUserId: string,
  fromDisplayName: string,
): Promise<void> {
  await addDoc(collection(db, 'notifications'), {
    userId: toUserId,
    type: 'like',
    title: 'New Like ❤️',
    message: `${fromDisplayName} liked your post`,
    read: false,
    createdAt: serverTimestamp(),
  });
}

export async function sendCommentNotification(
  toUserId: string,
  fromDisplayName: string,
): Promise<void> {
  await addDoc(collection(db, 'notifications'), {
    userId: toUserId,
    type: 'comment',
    title: 'New Comment 💬',
    message: `${fromDisplayName} commented on your post`,
    read: false,
    createdAt: serverTimestamp(),
  });
}
