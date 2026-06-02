// Feature 3: Wellness Tips with YouTube links

export interface WellnessTip {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  icon: string;
  color: string;
}

export const wellnessTips: WellnessTip[] = [
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    description: '4-4-4-4 breathing to calm anxiety instantly',
    videoUrl: 'https://www.youtube.com/watch?v=tEmt1Znux58',
    icon: '🌬️',
    color: 'from-blue-50 to-cyan-50 border-blue-100',
  },
  {
    id: 'grounding',
    title: '5-4-3-2-1 Grounding',
    description: 'Anchor yourself when feeling overwhelmed',
    videoUrl: 'https://www.youtube.com/watch?v=30VMIEmA114',
    icon: '🌿',
    color: 'from-emerald-50 to-teal-50 border-emerald-100',
  },
  {
    id: 'body-scan',
    title: 'Body Scan Meditation',
    description: 'Release tension from head to toe',
    videoUrl: 'https://www.youtube.com/watch?v=QS2yDmWk0vs',
    icon: '🧘',
    color: 'from-purple-50 to-violet-50 border-purple-100',
  },
  {
    id: 'gratitude',
    title: 'Gratitude Journaling',
    description: 'Rewire your brain for positivity',
    videoUrl: 'https://www.youtube.com/watch?v=WPPPFqsECz0',
    icon: '📓',
    color: 'from-amber-50 to-yellow-50 border-amber-100',
  },
  {
    id: 'progressive-relaxation',
    title: 'Progressive Muscle Relaxation',
    description: 'Systematically relax your whole body',
    videoUrl: 'https://www.youtube.com/watch?v=1nZEdqcGVzo',
    icon: '💆',
    color: 'from-pink-50 to-rose-50 border-pink-100',
  },
  {
    id: 'sleep-hygiene',
    title: 'Better Sleep Tips',
    description: 'Science-backed habits for deep sleep',
    videoUrl: 'https://www.youtube.com/watch?v=nm1TxQj9IsQ',
    icon: '🌙',
    color: 'from-indigo-50 to-blue-50 border-indigo-100',
  },
  {
    id: 'mindful-walking',
    title: 'Mindful Walking',
    description: 'Turn a walk into a meditation',
    videoUrl: 'https://www.youtube.com/watch?v=_DTmGtznab4',
    icon: '🚶',
    color: 'from-green-50 to-emerald-50 border-green-100',
  },
  {
    id: 'journaling',
    title: 'Expressive Journaling',
    description: 'Process emotions through writing',
    videoUrl: 'https://www.youtube.com/watch?v=0HkCEOoIj40',
    icon: '✍️',
    color: 'from-orange-50 to-amber-50 border-orange-100',
  },
];
