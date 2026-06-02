// BloomApp/src/utils/index.ts
// Shared utility functions

import type { DayKey } from '../types';
import { DAILY_QUOTES } from '../constants';

// ─── Daily Quote ──────────────────────────────────────────────────────────────

/** Returns the quote for today based on day-of-year cycling. */
export function getDailyQuote(): { text: string; author: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  return DAILY_QUOTES[dayOfYear % DAILY_QUOTES.length];
}

// ─── Day Key ──────────────────────────────────────────────────────────────────

/** Returns the DayKey ('MON'–'SUN') for today. */
export function getTodayDayKey(): DayKey {
  const map: Record<number, DayKey> = {
    0: 'SUN', 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU', 5: 'FRI', 6: 'SAT',
  };
  return map[new Date().getDay()];
}

// ─── Timestamp Formatter ──────────────────────────────────────────────────────

/**
 * Formats a Firestore Timestamp (or Date / ISO string) to a readable string.
 * e.g. "Jan 5, 2:30 PM"
 */
export function formatTimestamp(ts: any): string {
  try {
    let date: Date;
    if (!ts) return 'Just now';
    if (ts?.toDate) {
      date = ts.toDate();
    } else if (ts instanceof Date) {
      date = ts;
    } else {
      date = new Date(ts);
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

// ─── PIN Hash ────────────────────────────────────────────────────────────────

/**
 * SHA-256 hash of a string.
 * Uses crypto.subtle when available (Hermes JS / modern environments).
 * Falls back to a deterministic djb2-style hash for environments without subtle.
 */
export async function hashPin(pin: string): Promise<string> {
  try {
    // @ts-ignore — crypto.subtle may not be typed in RN env
    const subtle = globalThis.crypto?.subtle;
    if (subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(pin);
      const hashBuffer = await subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
  } catch (_) {}

  // Fallback: deterministic hash (not cryptographic — only used if subtle unavailable)
  let hash = 5381;
  for (let i = 0; i < pin.length; i++) {
    hash = ((hash << 5) + hash) ^ pin.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

// ─── Greeting ─────────────────────────────────────────────────────────────────

/** Returns a time-appropriate greeting string. */
export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

// ─── Overdue Check ────────────────────────────────────────────────────────────

/** Returns true if the given ISO date string is in the past. */
export function isOverdue(dueDate: string): boolean {
  if (!dueDate) return false;
  try {
    return new Date(dueDate) < new Date();
  } catch {
    return false;
  }
}

// ─── Level from XP ───────────────────────────────────────────────────────────

export function getLevelFromPoints(points: number): number {
  return Math.floor(points / 100) + 1;
}

export function getXpProgress(points: number): number {
  return points % 100;
}
