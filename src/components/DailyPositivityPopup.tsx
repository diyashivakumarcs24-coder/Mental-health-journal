// Feature 2: Daily Positivity Popup — shown once per day on app open

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flower2 } from 'lucide-react';

const POPUP_KEY = 'bloom_positivity_date';

const quotes = [
  "You are doing better than you think 💚",
  "One step at a time 🌱",
  "Rest is productive too ✨",
  "Can you remember who you were, before the world told you who you should be? 🌿",
  "What is done with love is done well 🌸",
  "You will be okay — storms don't last forever 🌤️",
  "You are stronger than you think, braver than you feel 💪",
  "Healing is not linear. Be patient with yourself 🌿",
  "Small steps every day lead to big changes 🌱",
  "Your mental health is a priority. Your happiness is essential ✨",
  "Be gentle with yourself. You are enough 💚",
  "Progress, not perfection 🌸",
  "You survived 100% of your worst days so far 🌤️",
  "Asking for help is a sign of strength, not weakness 💙",
  "You matter more than you know 🌿",
  "Difficult roads often lead to beautiful destinations 🌄",
  "Today I choose joy 🌻",
  "Your story isn't over yet 📖",
  "Even the smallest step forward is still progress 🌱",
  "Bloom where you are planted 🌿",
];

function getTodayQuote(): string {
  const day = new Date().getDay(); // 0–6
  const idx = (new Date().getDate() + day) % quotes.length;
  return quotes[idx];
}

function hasSeenTodayQuote(): boolean {
  const stored = localStorage.getItem(POPUP_KEY);
  return stored === new Date().toDateString();
}

function markSeenToday() {
  localStorage.setItem(POPUP_KEY, new Date().toDateString());
}

export const DailyPositivityPopup: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const quote = getTodayQuote();

  useEffect(() => {
    // Small delay so app renders first
    const timer = setTimeout(() => {
      if (!hasSeenTodayQuote()) setVisible(true);
    }, 800);
    return () => clearTimeout(timer);
  }, []);

  const dismiss = () => {
    markSeenToday();
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="w-full max-w-sm bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-500 rounded-[2rem] p-8 shadow-2xl shadow-emerald-300 text-white text-center relative overflow-hidden"
          >
            {/* Background decoration */}
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full" />
            <div className="absolute -bottom-6 -left-6 w-24 h-24 bg-white/10 rounded-full" />

            <div className="relative z-10">
              {/* Icon */}
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
                className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-5 backdrop-blur-sm"
              >
                <Flower2 size={32} className="text-white" />
              </motion.div>

              {/* Label */}
              <p className="text-emerald-100 text-xs font-bold uppercase tracking-widest mb-3">
                🌿 Daily Positivity
              </p>

              {/* Quote */}
              <p className="text-white text-lg font-semibold leading-relaxed mb-8">
                "{quote}"
              </p>

              {/* CTA Button */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={dismiss}
                className="w-full py-4 bg-white text-emerald-600 rounded-2xl font-bold text-base shadow-lg hover:bg-emerald-50 transition-colors"
              >
                Continue 🌿
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
