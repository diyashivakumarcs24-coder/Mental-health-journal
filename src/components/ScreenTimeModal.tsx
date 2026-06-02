import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { X, Smartphone, Clock, TrendingUp, AlertCircle } from 'lucide-react';
import { Lang, t } from '../i18n';

interface Props { onClose: () => void; lang: Lang; }

const SESSION_KEY = 'bloom_session_start';
const HISTORY_KEY = 'bloom_screen_history';

function getOrCreateSession(): number {
  const stored = sessionStorage.getItem(SESSION_KEY);
  if (stored) return parseInt(stored);
  const now = Date.now();
  sessionStorage.setItem(SESSION_KEY, String(now));
  return now;
}

function getTodayMinutes(): number {
  const start = getOrCreateSession();
  return Math.floor((Date.now() - start) / 60000);
}

function getHistory(): { day: string; minutes: number }[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveToday(minutes: number) {
  const history = getHistory();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'short' });
  const idx = history.findIndex(h => h.day === today);
  if (idx >= 0) history[idx].minutes = minutes;
  else history.push({ day: today, minutes });
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(-7)));
}

export const ScreenTimeModal: React.FC<Props> = ({ onClose, lang }) => {
  const [minutes, setMinutes] = useState(getTodayMinutes());
  const [limit, setLimit] = useState(() => parseInt(localStorage.getItem('bloom_limit') || '60'));
  const [editLimit, setEditLimit] = useState(false);
  const [limitInput, setLimitInput] = useState(String(limit));
  const history = getHistory();

  useEffect(() => {
    saveToday(minutes);
    const interval = setInterval(() => {
      const m = getTodayMinutes();
      setMinutes(m);
      saveToday(m);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const saveLimit = () => {
    const val = parseInt(limitInput);
    if (!isNaN(val) && val > 0) {
      setLimit(val);
      localStorage.setItem('bloom_limit', String(val));
    }
    setEditLimit(false);
  };

  const pct = Math.min((minutes / limit) * 100, 100);
  const overLimit = minutes > limit;

  const weekData = (() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date().toLocaleDateString(undefined, { weekday: 'short' });
    return days.map(d => {
      const found = history.find(h => h.day === d);
      return { day: d, minutes: found?.minutes || 0, isToday: d === today };
    });
  })();

  const maxMin = Math.max(...weekData.map(d => d.minutes), limit, 1);

  return (
    <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        exit={{ y: 60, opacity: 0 }}
        className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-cyan-500 p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Smartphone className="text-white" size={20} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">{t(lang, 'screenTime')}</h2>
              <p className="text-blue-100 text-xs">{t(lang, 'todayUsage')}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-white/20 rounded-xl text-white hover:bg-white/30">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Today's usage ring */}
          <div className="flex items-center gap-5">
            <div className="relative w-24 h-24 shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle cx="48" cy="48" r="40" fill="none" stroke="#f1f5f9" strokeWidth="8" />
                <circle cx="48" cy="48" r="40" fill="none"
                  stroke={overLimit ? '#ef4444' : '#3b82f6'} strokeWidth="8"
                  strokeDasharray={`${2 * Math.PI * 40}`}
                  strokeDashoffset={`${2 * Math.PI * 40 * (1 - pct / 100)}`}
                  strokeLinecap="round" className="transition-all duration-700" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className={`text-xl font-bold ${overLimit ? 'text-red-500' : 'text-blue-600'}`}>{minutes}</p>
                <p className="text-[9px] text-stone-400 font-medium">min</p>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-stone-700 text-sm font-medium mb-1">
                <span className="font-bold text-stone-900">{minutes}</span> {t(lang, 'minutesInApp')}
              </p>
              {overLimit && (
                <div className="flex items-center gap-1.5 text-red-500 text-xs mb-2">
                  <AlertCircle size={12} /> Over your daily limit by {minutes - limit} min
                </div>
              )}
              <div className="bg-stone-100 h-2 rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                  className={`h-full rounded-full ${overLimit ? 'bg-red-500' : 'bg-blue-500'}`} />
              </div>
              <p className="text-[10px] text-stone-400 mt-1">Limit: {limit} min/day</p>
            </div>
          </div>

          {/* Weekly bar chart */}
          <div>
            <p className="text-xs font-bold text-stone-400 uppercase mb-3">This Week</p>
            <div className="flex items-end gap-2 h-20">
              {weekData.map(d => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex items-end justify-center" style={{ height: 60 }}>
                    <motion.div initial={{ height: 0 }} animate={{ height: `${(d.minutes / maxMin) * 60}px` }}
                      className={`w-full rounded-t-lg ${d.isToday ? 'bg-blue-500' : 'bg-stone-200'}`} />
                  </div>
                  <p className={`text-[9px] font-bold ${d.isToday ? 'text-blue-600' : 'text-stone-400'}`}>{d.day}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Daily limit setting */}
          <div className="bg-stone-50 p-4 rounded-2xl">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold text-stone-700">{t(lang, 'dailyLimit')}</p>
              <button onClick={() => setEditLimit(!editLimit)}
                className="text-xs text-blue-500 font-bold">{t(lang, 'setLimit')}</button>
            </div>
            {editLimit ? (
              <div className="flex gap-2">
                <input type="number" value={limitInput} onChange={e => setLimitInput(e.target.value)}
                  className="flex-1 p-2 bg-white rounded-xl border border-stone-200 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none" />
                <span className="flex items-center text-stone-400 text-sm">min</span>
                <button onClick={saveLimit} className="px-4 py-2 bg-blue-500 text-white rounded-xl text-sm font-bold">Set</button>
              </div>
            ) : (
              <p className="text-stone-500 text-sm">Current limit: <span className="font-bold text-stone-900">{limit} minutes</span></p>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
