// BloomApp/src/constants/index.ts
// Static data constants used throughout the app

import type { DayKey, TaskCategory, Category } from '../types';

// ─── Mood Emojis ──────────────────────────────────────────────────────────────

export const MOOD_EMOJIS: { value: number; label: string; emoji: string; color: string }[] = [
  { value: 9, label: 'amazing', emoji: '😄', color: '#d1fae5' },
  { value: 7, label: 'good',    emoji: '🙂', color: '#dcfce7' },
  { value: 5, label: 'okay',    emoji: '😐', color: '#fef9c3' },
  { value: 3, label: 'low',     emoji: '😔', color: '#fed7aa' },
  { value: 1, label: 'rough',   emoji: '😢', color: '#fee2e2' },
];

export function moodEmojiForLabel(label: string): string {
  return MOOD_EMOJIS.find(m => m.label === label)?.emoji ?? '🌿';
}

// ─── Community Categories ─────────────────────────────────────────────────────

export const CATEGORIES: { id: Category; label: string; emoji: string }[] = [
  { id: 'general',       label: 'General',       emoji: '💬' },
  { id: 'loneliness',    label: 'Loneliness',    emoji: '🤝' },
  { id: 'academic',      label: 'Academic',      emoji: '📚' },
  { id: 'body-image',    label: 'Body Image',    emoji: '💪' },
  { id: 'relationships', label: 'Relationships', emoji: '❤️' },
];

// ─── Days of Week ─────────────────────────────────────────────────────────────

export const DAYS: { key: DayKey; label: string; short: string }[] = [
  { key: 'MON', label: 'Monday',    short: 'Mon' },
  { key: 'TUE', label: 'Tuesday',   short: 'Tue' },
  { key: 'WED', label: 'Wednesday', short: 'Wed' },
  { key: 'THU', label: 'Thursday',  short: 'Thu' },
  { key: 'FRI', label: 'Friday',    short: 'Fri' },
  { key: 'SAT', label: 'Saturday',  short: 'Sat' },
  { key: 'SUN', label: 'Sunday',    short: 'Sun' },
];

// ─── Task Category Config ─────────────────────────────────────────────────────

export const CATEGORY_CONFIG: Record<TaskCategory, { color: string; bg: string; label: string }> = {
  sleep:    { color: '#3b82f6', bg: '#dbeafe', label: 'Sleep'     },
  study:    { color: '#8b5cf6', bg: '#ede9fe', label: 'Study'     },
  selfcare: { color: '#ec4899', bg: '#fce7f3', label: 'Self-care' },
  other:    { color: '#78716c', bg: '#f5f5f4', label: 'Other'     },
};

// ─── Helplines ────────────────────────────────────────────────────────────────

export const HELPLINES: { name: string; number: string; flag: string }[] = [
  { name: 'iCall (India)',              number: '9152987821',   flag: '🇮🇳' },
  { name: 'Vandrevala Foundation',      number: '1860-2662-345', flag: '🇮🇳' },
  { name: 'NIMHANS Helpline',           number: '080-46110007', flag: '🇮🇳' },
  { name: '988 Suicide & Crisis (US)',  number: '988',          flag: '🇺🇸' },
  { name: 'Crisis Text Line (US)',      number: '741741',       flag: '🇺🇸' },
  { name: 'Samaritans (UK)',            number: '116 123',      flag: '🇬🇧' },
];

// ─── Wellness Tips ────────────────────────────────────────────────────────────

export const WELLNESS_TIPS = [
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    description: '4-4-4-4 breathing to calm anxiety instantly',
    videoUrl: 'https://www.youtube.com/watch?v=tEmt1Znux58',
    icon: '🌬️',
  },
  {
    id: 'grounding',
    title: '5-4-3-2-1 Grounding',
    description: 'Anchor yourself when feeling overwhelmed',
    videoUrl: 'https://www.youtube.com/watch?v=30VMIEmA114',
    icon: '🌿',
  },
  {
    id: 'body-scan',
    title: 'Body Scan Meditation',
    description: 'Release tension from head to toe',
    videoUrl: 'https://www.youtube.com/watch?v=QS2yDmWk0vs',
    icon: '🧘',
  },
  {
    id: 'gratitude',
    title: 'Gratitude Journaling',
    description: 'Rewire your brain for positivity',
    videoUrl: 'https://www.youtube.com/watch?v=WPPPFqsECz0',
    icon: '📓',
  },
  {
    id: 'progressive-relaxation',
    title: 'Progressive Muscle Relaxation',
    description: 'Systematically relax your whole body',
    videoUrl: 'https://www.youtube.com/watch?v=1nZEdqcGVzo',
    icon: '💆',
  },
  {
    id: 'sleep-hygiene',
    title: 'Better Sleep Tips',
    description: 'Science-backed habits for deep sleep',
    videoUrl: 'https://www.youtube.com/watch?v=nm1TxQj9IsQ',
    icon: '🌙',
  },
  {
    id: 'mindful-walking',
    title: 'Mindful Walking',
    description: 'Turn a walk into a meditation',
    videoUrl: 'https://www.youtube.com/watch?v=_DTmGtznab4',
    icon: '🚶',
  },
  {
    id: 'journaling',
    title: 'Expressive Journaling',
    description: 'Process emotions through writing',
    videoUrl: 'https://www.youtube.com/watch?v=0HkCEOoIj40',
    icon: '✍️',
  },
];

// ─── Daily Quotes (31 cycling) ────────────────────────────────────────────────

export const DAILY_QUOTES: { text: string; author: string }[] = [
  { text: "You are stronger than you think, braver than you feel, and more loved than you know.", author: "Unknown" },
  { text: "Every day is a new beginning. Take a deep breath and start again.", author: "Unknown" },
  { text: "You don't have to be positive all the time. It's perfectly okay to feel sad, angry, annoyed, frustrated, scared, or anxious.", author: "Lori Deschene" },
  { text: "Healing is not linear. Be patient with yourself.", author: "Unknown" },
  { text: "Small steps every day lead to big changes over time.", author: "Unknown" },
  { text: "Your mental health is a priority. Your happiness is essential. Your self-care is a necessity.", author: "Unknown" },
  { text: "Be gentle with yourself. You are a child of the universe, no less than the trees and the stars.", author: "Max Ehrmann" },
  { text: "It's okay to not be okay — as long as you don't give up.", author: "Unknown" },
  { text: "You are enough, just as you are.", author: "Meghan Markle" },
  { text: "The darkest nights produce the brightest stars.", author: "Unknown" },
  { text: "Breathe. You're going to be okay. Breathe and remember that you've been in this place before.", author: "Daniell Koepke" },
  { text: "Progress, not perfection.", author: "Unknown" },
  { text: "You survived 100% of your worst days so far.", author: "Unknown" },
  { text: "Rest is not a reward. It is a right.", author: "Unknown" },
  { text: "Asking for help is a sign of strength, not weakness.", author: "Unknown" },
  { text: "Your feelings are valid. Your struggles are real. And you deserve support.", author: "Unknown" },
  { text: "One day at a time. One breath at a time.", author: "Unknown" },
  { text: "You matter more than you know.", author: "Unknown" },
  { text: "Difficult roads often lead to beautiful destinations.", author: "Unknown" },
  { text: "Be the energy you want to attract.", author: "Unknown" },
  { text: "Growth is uncomfortable. That's how you know it's working.", author: "Unknown" },
  { text: "You are not your thoughts. You are the one who notices them.", author: "Unknown" },
  { text: "Today I choose joy.", author: "Unknown" },
  { text: "Kindness to yourself is the foundation of kindness to others.", author: "Unknown" },
  { text: "Your story isn't over yet.", author: "Unknown" },
  { text: "Even the smallest step forward is still progress.", author: "Unknown" },
  { text: "You are worthy of love and belonging.", author: "Brené Brown" },
  { text: "The present moment is where life lives.", author: "Unknown" },
  { text: "Courage doesn't always roar. Sometimes it's the quiet voice saying 'I'll try again tomorrow.'", author: "Mary Anne Radmacher" },
  { text: "You are doing better than you think.", author: "Unknown" },
  { text: "Bloom where you are planted. 🌿", author: "Unknown" },
];
