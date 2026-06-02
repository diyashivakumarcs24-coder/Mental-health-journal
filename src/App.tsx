import React, { useState, useEffect, useRef } from 'react';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  onAuthStateChanged, signInWithPopup, GoogleAuthProvider,
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  updateProfile, User
} from 'firebase/auth';
import {
  collection, query, orderBy, onSnapshot, addDoc, serverTimestamp,
  where, limit, updateDoc, deleteDoc, doc, arrayUnion, arrayRemove,
  getDoc, setDoc, getDocs
} from 'firebase/firestore';
import {
  Heart, Brain, Users, MessageCircle, AlertCircle, Flower2, Calendar,
  Plus, Send, LogOut, Smile, Frown, Meh, Phone, CheckCircle2, Circle,
  Trash2, Moon, Check, X, Image as ImageIcon, ThumbsUp, CornerDownRight,
  MoreHorizontal, Bell, TrendingUp, Award, Sprout, Leaf, TreePine,
  Home, Bot, ListTodo, User as UserIcon, Edit3, Wind, BookOpen,
  Zap, ChevronRight, AlertTriangle, Smartphone, Globe, Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar
} from 'recharts';
import { checkCrisis, getChatbotResponse } from './services/gemini';
import { Lang, t } from './i18n';
import { getDailyQuote } from './data/quotes';
import { SOSModal } from './components/SOSModal';
import { JournalScreen } from './components/JournalScreen';
import { ScreenTimeModal } from './components/ScreenTimeModal';
import { DailyPositivityPopup } from './components/DailyPositivityPopup';
import { WeeklyTasksScreen } from './components/WeeklyTasksScreen';
import { CommunityScreenFull } from './components/CommunityScreen';
import { WellnessTipsCard } from './components/WellnessTipsCard';

// ─── Types ────────────────────────────────────────────────────────────────────

type AppView = 'home' | 'community' | 'chatbot' | 'tasks' | 'profile' | 'journal';
type Category = 'loneliness' | 'academic' | 'body-image' | 'relationships' | 'general';

interface Post {
  id: string; authorUid: string; authorName: string; content: string;
  category: Category; imageUrl?: string; createdAt: any;
  likesCount: number; likedBy?: string[];
}
interface Comment {
  id: string; postId: string; authorUid: string; authorName: string;
  content: string; parentId?: string; createdAt: any;
}
interface MoodEntry {
  id: string; userId: string; mood: string; moodValue: number;
  note: string; createdAt: any;
}
interface Task {
  id: string; userId: string; title: string;
  category: 'sleep' | 'study' | 'selfcare' | 'other';
  isCompleted: boolean; dueDate: string; dueTime?: string; createdAt: any;
}
interface BotMessage { role: 'user' | 'model'; text: string; }
interface Notification {
  id: string; userId: string; type: 'like' | 'comment' | 'reply' | 'achievement';
  title: string; message: string; read: boolean; createdAt: any;
}
interface UserProfile {
  uid: string; email: string; displayName: string; photoURL: string;
  role: 'student' | 'admin'; points: number; level: number;
  bio?: string; goals?: string; streak?: number; lastCheckIn?: string;
}

// ─── Auth Screen ──────────────────────────────────────────────────────────────

const AuthScreen = () => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogle = async () => {
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e: any) { setError(e.message); }
  };

  const handleEmailAuth = async () => {
    setError(''); setLoading(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 p-4">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-emerald-200">
            <Flower2 className="text-white w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-stone-900">Bloom 🌿</h1>
          <p className="text-stone-500 mt-1 text-sm">Your mental wellness companion</p>
        </div>
        <div className="flex bg-stone-100 rounded-2xl p-1 mb-6">
          {(['login', 'signup'] as const).map(m => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex-1 py-2.5 rounded-xl text-sm font-bold transition-all ${mode === m ? 'bg-white shadow text-stone-900' : 'text-stone-400'}`}>
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>
        <div className="space-y-3 mb-4">
          {mode === 'signup' && (
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name"
              className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-emerald-200 text-sm" />
          )}
          <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" type="email"
            className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-emerald-200 text-sm" />
          <input value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" type="password"
            className="w-full p-4 bg-stone-50 rounded-2xl border-none focus:ring-2 focus:ring-emerald-200 text-sm" />
        </div>
        {error && <p className="text-red-500 text-xs mb-4 px-1">{error}</p>}
        <button onClick={handleEmailAuth} disabled={loading}
          className="w-full py-4 bg-stone-900 text-white rounded-2xl font-bold mb-3 hover:bg-stone-800 transition-colors disabled:opacity-50">
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 h-px bg-stone-100" /><span className="text-xs text-stone-400">or</span><div className="flex-1 h-px bg-stone-100" />
        </div>
        <button onClick={handleGoogle}
          className="w-full py-4 border border-stone-200 rounded-2xl font-semibold flex items-center justify-center gap-3 hover:bg-stone-50 transition-colors text-sm text-stone-700">
          <img src="https://www.google.com/favicon.ico" className="w-4 h-4" alt="Google" />
          Continue with Google
        </button>
      </motion.div>
    </div>
  );
};

// ─── Language Selector ────────────────────────────────────────────────────────

const LanguageSelector = ({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) => {
  const [open, setOpen] = useState(false);
  const langs: { id: Lang; label: string; flag: string }[] = [
    { id: 'en', label: 'English', flag: '🇬🇧' },
    { id: 'hi', label: 'हिंदी', flag: '🇮🇳' },
    { id: 'kn', label: 'ಕನ್ನಡ', flag: '🇮🇳' },
  ];
  const current = langs.find(l => l.id === lang)!;
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 p-2.5 bg-white rounded-xl border border-stone-100 shadow-sm text-stone-600 hover:bg-stone-50 text-sm font-medium">
        <Globe size={15} /> <span className="hidden sm:inline">{current.flag}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 6, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.95 }}
            className="absolute right-0 mt-2 bg-white rounded-2xl shadow-xl border border-stone-100 z-50 overflow-hidden min-w-[140px]">
            {langs.map(l => (
              <button key={l.id} onClick={() => { setLang(l.id); setOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-stone-50 transition-colors ${lang === l.id ? 'font-bold text-emerald-600' : 'text-stone-700'}`}>
                <span>{l.flag}</span> {l.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Notification Bell ────────────────────────────────────────────────────────

const NotificationBell = ({ user }: { user: User }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const unread = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const q = query(collection(db, 'notifications'), where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'), limit(20));
    return onSnapshot(q, s => setNotifications(s.docs.map(d => ({ id: d.id, ...d.data() } as Notification))),
      err => handleFirestoreError(err, OperationType.LIST, 'notifications'));
  }, [user.uid]);

  const markRead = (id: string) => updateDoc(doc(db, 'notifications', id), { read: true });

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="p-2.5 bg-white rounded-xl border border-stone-100 shadow-sm text-stone-600 hover:bg-stone-50 relative">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white">
            {unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            className="absolute right-0 mt-3 w-80 bg-white rounded-3xl shadow-2xl border border-stone-100 z-50 overflow-hidden">
            <div className="p-5 flex justify-between items-center border-b border-stone-50">
              <h3 className="font-bold text-stone-900">Notifications</h3>
              <span className="text-[10px] font-bold text-stone-400 uppercase">{unread} new</span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="p-10 text-center text-stone-400">
                  <Bell size={28} className="mx-auto mb-3 opacity-20" />
                  <p className="text-sm">All caught up!</p>
                </div>
              ) : notifications.map(n => (
                <button key={n.id} onClick={() => markRead(n.id)}
                  className={`w-full p-4 text-left hover:bg-stone-50 flex gap-3 items-start border-b border-stone-50 ${!n.read ? 'bg-emerald-50/40' : ''}`}>
                  <div className={`p-2 rounded-xl shrink-0 ${n.type === 'like' ? 'bg-pink-100 text-pink-600' : n.type === 'achievement' ? 'bg-yellow-100 text-yellow-600' : 'bg-blue-100 text-blue-600'}`}>
                    {n.type === 'like' ? <ThumbsUp size={12} /> : n.type === 'achievement' ? <Award size={12} /> : <MessageCircle size={12} />}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-stone-900">{n.title}</p>
                    <p className="text-[11px] text-stone-500 line-clamp-2">{n.message}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Home Screen ──────────────────────────────────────────────────────────────

const HomeScreen = ({ user, profile, lang, onNavigate, onSOS, onScreenTime }: {
  user: User; profile: UserProfile | null; lang: Lang;
  onNavigate: (v: AppView) => void; onSOS: () => void; onScreenTime: () => void;
}) => {
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [moodNote, setMoodNote] = useState('');
  const quote = getDailyQuote();

  useEffect(() => {
    const moodQ = query(collection(db, 'moods'), where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'), limit(7));
    const taskQ = query(collection(db, 'tasks'), where('userId', '==', user.uid),
      where('isCompleted', '==', false), limit(3));
    const u1 = onSnapshot(moodQ, s => setMoods(s.docs.map(d => ({ id: d.id, ...d.data() } as MoodEntry))));
    const u2 = onSnapshot(taskQ, s => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() } as Task))));
    return () => { u1(); u2(); };
  }, [user.uid]);

  const moodChartData = moods.slice().reverse().map(m => ({
    date: m.createdAt?.toDate ? m.createdAt.toDate().toLocaleDateString(undefined, { weekday: 'short' }) : '',
    value: m.moodValue || (m.mood === 'amazing' ? 9 : m.mood === 'good' ? 7 : m.mood === 'okay' ? 5 : m.mood === 'low' ? 3 : 1)
  }));

  const logMood = async (value: number, label: string) => {
    await addDoc(collection(db, 'moods'), {
      userId: user.uid, mood: label, moodValue: value,
      note: moodNote, createdAt: serverTimestamp()
    });
    // Update streak
    const today = new Date().toDateString();
    if (profile?.lastCheckIn !== today) {
      const newStreak = (profile?.streak || 0) + 1;
      await updateDoc(doc(db, 'users', user.uid), {
        points: (profile?.points || 0) + 20,
        streak: newStreak,
        lastCheckIn: today
      });
    }
    setShowMoodPicker(false); setMoodNote('');
  };

  const moodEmojis = [
    { value: 9, label: 'amazing', emoji: '😄', color: 'bg-emerald-100 hover:bg-emerald-200' },
    { value: 7, label: 'good', emoji: '🙂', color: 'bg-green-100 hover:bg-green-200' },
    { value: 5, label: 'okay', emoji: '😐', color: 'bg-yellow-100 hover:bg-yellow-200' },
    { value: 3, label: 'low', emoji: '😔', color: 'bg-orange-100 hover:bg-orange-200' },
    { value: 1, label: 'rough', emoji: '😢', color: 'bg-red-100 hover:bg-red-200' },
  ];

  const level = Math.floor((profile?.points || 0) / 100) + 1;
  const progress = (profile?.points || 0) % 100;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? t(lang, 'goodMorning') : hour < 17 ? t(lang, 'goodAfternoon') : t(lang, 'goodEvening');

  return (
    <div className="max-w-2xl mx-auto py-6 px-4 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-stone-400 text-sm">{greeting} 👋</p>
          <h1 className="text-2xl font-bold text-stone-900">{user.displayName?.split(' ')[0] || 'Friend'}</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="text-right">
            <p className="text-xs font-bold text-emerald-600">{t(lang, 'level')} {level}</p>
            <p className="text-[10px] text-stone-400">{profile?.streak || 0} {t(lang, 'streak')} 🔥</p>
          </div>
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-lg shadow-emerald-200">
            {(user.displayName || 'U')[0].toUpperCase()}
          </div>
        </div>
      </div>

      {/* SOS + Screen Time quick buttons */}
      <div className="flex gap-2">
        <button onClick={onSOS}
          className="flex items-center gap-2 px-4 py-2.5 bg-red-500 text-white rounded-2xl text-sm font-bold shadow-lg shadow-red-200 hover:bg-red-600 transition-colors">
          <AlertTriangle size={15} /> {t(lang, 'sos')}
        </button>
        <button onClick={onScreenTime}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-500 text-white rounded-2xl text-sm font-bold shadow-lg shadow-blue-200 hover:bg-blue-600 transition-colors">
          <Smartphone size={15} /> {t(lang, 'trackScreenTime')}
        </button>
        <button onClick={() => onNavigate('journal')}
          className="flex items-center gap-2 px-4 py-2.5 bg-amber-500 text-white rounded-2xl text-sm font-bold shadow-lg shadow-amber-200 hover:bg-amber-600 transition-colors">
          <Lock size={15} /> {t(lang, 'journal')}
        </button>
      </div>

      {/* Daily Positivity Card */}
      <div className="bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100 p-5 rounded-3xl">
        <p className="text-xs font-bold text-violet-500 uppercase tracking-widest mb-2">{t(lang, 'dailyPositivity')}</p>
        <p className="text-stone-800 font-medium text-sm leading-relaxed italic">"{quote.text}"</p>
        {quote.author !== 'Unknown' && (
          <p className="text-stone-400 text-xs mt-2">— {quote.author}</p>
        )}
      </div>

      {/* Mood Check-in Card */}
      <motion.div
        className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-3xl text-white shadow-xl shadow-emerald-200 cursor-pointer"
        whileTap={{ scale: 0.98 }} onClick={() => setShowMoodPicker(true)}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-emerald-100 text-sm mb-1">{t(lang, 'howFeeling')}</p>
            <h2 className="text-xl font-bold">{t(lang, 'logMood')}</h2>
            <p className="text-emerald-200 text-xs mt-1">+20 XP for checking in</p>
          </div>
          <div className="text-4xl">
            {moods[0]?.mood === 'amazing' ? '😄' : moods[0]?.mood === 'good' ? '🙂' : moods[0]?.mood === 'okay' ? '😐' : moods[0]?.mood === 'low' ? '😔' : moods[0]?.mood === 'rough' ? '😢' : '🌿'}
          </div>
        </div>
        <div className="mt-4 bg-white/20 h-2 rounded-full overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} className="bg-white h-full rounded-full" />
        </div>
        <p className="text-emerald-100 text-[10px] mt-1">{progress}/100 XP to next level</p>
      </motion.div>

      {/* Mood Chart */}
      {moodChartData.length > 1 && (
        <div className="bg-white p-5 rounded-3xl border border-stone-100 shadow-sm">
          <h3 className="font-bold text-stone-900 flex items-center gap-2 mb-4">
            <TrendingUp size={16} className="text-emerald-500" /> Mood This Week
          </h3>
          <ResponsiveContainer width="100%" height={120}>
            <AreaChart data={moodChartData}>
              <defs>
                <linearGradient id="moodGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a8a29e' }} />
              <YAxis hide domain={[0, 10]} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="value" stroke="#10b981" strokeWidth={2.5} fill="url(#moodGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { icon: Bot, label: t(lang, 'chatbot'), sub: 'Talk to Bloom AI', view: 'chatbot' as AppView, color: 'from-violet-500 to-purple-600', shadow: 'shadow-purple-200' },
          { icon: Users, label: t(lang, 'community'), sub: 'Connect with peers', view: 'community' as AppView, color: 'from-blue-500 to-cyan-600', shadow: 'shadow-blue-200' },
          { icon: ListTodo, label: t(lang, 'tasks'), sub: `${tasks.length} pending`, view: 'tasks' as AppView, color: 'from-amber-500 to-orange-500', shadow: 'shadow-amber-200' },
          { icon: UserIcon, label: t(lang, 'profile'), sub: `${t(lang, 'level')} ${level}`, view: 'profile' as AppView, color: 'from-pink-500 to-rose-500', shadow: 'shadow-pink-200' },
        ].map(item => (
          <motion.button key={item.view} whileTap={{ scale: 0.96 }} onClick={() => onNavigate(item.view)}
            className={`bg-gradient-to-br ${item.color} p-5 rounded-2xl text-white text-left shadow-lg ${item.shadow}`}>
            <item.icon size={22} className="mb-3 opacity-90" />
            <p className="font-bold text-sm">{item.label}</p>
            <p className="text-[11px] opacity-75 mt-0.5">{item.sub}</p>
          </motion.button>
        ))}
      </div>

      {/* Upcoming Tasks */}
      {tasks.length > 0 && (
        <div className="bg-white p-5 rounded-3xl border border-stone-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-stone-900">{t(lang, 'upcomingTasks')}</h3>
            <button onClick={() => onNavigate('tasks')} className="text-xs text-emerald-600 font-bold">{t(lang, 'seeAll')}</button>
          </div>
          <div className="space-y-2">
            {tasks.map(task => {
              const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.isCompleted;
              return (
                <div key={task.id} className="flex items-center gap-3 p-3 bg-stone-50 rounded-2xl">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${isOverdue ? 'bg-red-400' : task.category === 'sleep' ? 'bg-blue-400' : task.category === 'study' ? 'bg-purple-400' : 'bg-emerald-400'}`} />
                  <p className={`text-sm flex-1 ${isOverdue ? 'text-red-600 font-medium' : 'text-stone-700'}`}>{task.title}</p>
                  {isOverdue && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">{t(lang, 'overdue')}</span>}
                  {!isOverdue && task.dueDate && <span className="text-[10px] text-stone-400">{task.dueDate}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Wellness Tips → YouTube */}
      <WellnessTipsCard />

      {/* Mood Picker Modal */}
      <AnimatePresence>
        {showMoodPicker && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end justify-center p-4">
            <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
              <h2 className="text-xl font-bold text-stone-900 mb-2 text-center">{t(lang, 'howFeeling')}</h2>
              <p className="text-stone-400 text-sm text-center mb-6">Tap your mood to log it</p>
              <div className="flex justify-between mb-5">
                {moodEmojis.map(m => (
                  <button key={m.value} onClick={() => logMood(m.value, m.label)}
                    className={`flex flex-col items-center gap-1 p-3 rounded-2xl transition-all ${m.color}`}>
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-[10px] font-bold text-stone-600 capitalize">{t(lang, m.label)}</span>
                  </button>
                ))}
              </div>
              <input value={moodNote} onChange={e => setMoodNote(e.target.value)}
                placeholder="Add a note (optional)..."
                className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-emerald-200 mb-3" />
              <button onClick={() => setShowMoodPicker(false)}
                className="w-full py-3 text-stone-400 text-sm font-medium">{t(lang, 'cancel')}</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── AI Chatbot Screen ────────────────────────────────────────────────────────

const ChatbotScreen = ({ user, profile, lang }: { user: User; profile: UserProfile | null; lang: Lang }) => {
  const [messages, setMessages] = useState<BotMessage[]>([
    { role: 'model', text: "Hi! I'm Bloom 🌿 — your mental wellness companion. How are you feeling today? I'm here to listen and support you." }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [crisisAlert, setCrisisAlert] = useState<any>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);

  const send = async () => {
    if (!input.trim() || typing) return;
    const text = input.trim(); setInput('');
    const updated = [...messages, { role: 'user' as const, text }];
    setMessages(updated); setTyping(true);
    checkCrisis(text).then(c => { if (c.isCrisis) setCrisisAlert(c); });
    const reply = await getChatbotResponse(updated, profile?.bio);
    setMessages(prev => [...prev, { role: 'model', text: reply }]);
    try {
      await addDoc(collection(db, 'chatHistory'), { userId: user.uid, role: 'user', text, createdAt: serverTimestamp() });
      await addDoc(collection(db, 'chatHistory'), { userId: user.uid, role: 'model', text: reply, createdAt: serverTimestamp() });
    } catch (_) {}
    setTyping(false);
  };

  const suggestions = ['I\'m feeling anxious', 'Help me breathe', 'I need motivation', 'I can\'t sleep'];

  return (
    <div className="max-w-2xl mx-auto flex flex-col h-[calc(100vh-130px)]">
      <div className="px-4 pt-4 pb-3 flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200">
          <Bot className="text-white" size={20} />
        </div>
        <div>
          <h2 className="font-bold text-stone-900">{t(lang, 'chatbot')}</h2>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
            <p className="text-xs text-stone-400">Always here for you</p>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-2">
        {messages.map((msg, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {msg.role === 'model' && (
              <div className="w-7 h-7 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center mr-2 mt-1 shrink-0">
                <Flower2 size={14} className="text-white" />
              </div>
            )}
            <div className={`max-w-[78%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-stone-900 text-white rounded-tr-sm' : 'bg-white border border-stone-100 text-stone-800 rounded-tl-sm shadow-sm'}`}>
              {msg.text}
            </div>
          </motion.div>
        ))}
        {typing && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl flex items-center justify-center shrink-0">
              <Flower2 size={14} className="text-white" />
            </div>
            <div className="bg-white border border-stone-100 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <motion.div key={i} className="w-1.5 h-1.5 bg-stone-400 rounded-full"
                    animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, delay: i * 0.15, duration: 0.6 }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
          {suggestions.map(s => (
            <button key={s} onClick={() => setInput(s)}
              className="shrink-0 px-3 py-1.5 bg-white border border-stone-200 rounded-full text-xs text-stone-600 hover:bg-stone-50 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="px-4 pb-4 pt-2">
        <div className="flex gap-2 bg-white border border-stone-200 rounded-2xl p-2 shadow-sm">
          <input value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
            placeholder="Share what's on your mind..."
            className="flex-1 bg-transparent border-none text-sm px-2 focus:outline-none text-stone-800 placeholder-stone-400" />
          <button onClick={send} disabled={!input.trim() || typing}
            className="w-9 h-9 bg-stone-900 text-white rounded-xl flex items-center justify-center disabled:opacity-40">
            <Send size={15} />
          </button>
        </div>
      </div>
      <AnimatePresence>
        {crisisAlert && (
          <motion.div initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-4 right-4 bg-red-600 text-white p-5 rounded-3xl shadow-2xl z-50 flex items-start gap-4">
            <AlertCircle size={24} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-bold mb-1">We're here for you 💙</h4>
              <p className="text-sm opacity-90">{crisisAlert.recommendedAction}</p>
              <p className="text-xs opacity-75 mt-1">Crisis Helpline: 988 (US) · iCall: 9152987821 (India)</p>
            </div>
            <button onClick={() => setCrisisAlert(null)} className="text-white/70 hover:text-white"><X size={18} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Community Screen ─────────────────────────────────────────────────────────

const CommentSection = ({ postId, user }: { postId: string; user: User }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'comments'), where('postId', '==', postId), orderBy('createdAt', 'asc'));
    return onSnapshot(q, s => setComments(s.docs.map(d => ({ id: d.id, ...d.data() } as Comment))),
      err => handleFirestoreError(err, OperationType.LIST, 'comments'));
  }, [postId]);

  const addComment = async (parentId?: string) => {
    if (!newComment.trim()) return;
    await addDoc(collection(db, 'comments'), {
      postId, authorUid: user.uid, authorName: user.displayName || 'Anonymous',
      content: newComment, parentId: parentId || null, createdAt: serverTimestamp()
    });
    // Notify post author
    const postSnap = await getDoc(doc(db, 'posts', postId));
    if (postSnap.exists() && postSnap.data().authorUid !== user.uid) {
      await addDoc(collection(db, 'notifications'), {
        userId: postSnap.data().authorUid, type: 'comment',
        title: 'New Comment', message: `${user.displayName} commented on your post`,
        read: false, createdAt: serverTimestamp()
      });
    }
    setNewComment(''); setReplyTo(null);
  };

  const main = comments.filter(c => !c.parentId);
  const replies = (pid: string) => comments.filter(c => c.parentId === pid);

  return (
    <div className="mt-4 pt-4 border-t border-stone-50 space-y-3">
      {main.map(c => (
        <div key={c.id}>
          <div className="flex gap-2">
            <div className="w-7 h-7 bg-stone-100 rounded-full flex items-center justify-center text-xs font-bold text-stone-500 shrink-0">{c.authorName[0]}</div>
            <div className="flex-1">
              <div className="bg-stone-50 px-3 py-2 rounded-2xl rounded-tl-none">
                <p className="text-xs font-bold text-stone-900">{c.authorName}</p>
                <p className="text-sm text-stone-700">{c.content}</p>
              </div>
              <button onClick={() => setReplyTo(c.id)} className="text-[10px] font-bold text-stone-400 mt-1 ml-1 hover:text-stone-600">Reply</button>
            </div>
          </div>
          {replies(c.id).map(r => (
            <div key={r.id} className="flex gap-2 ml-9 mt-2">
              <CornerDownRight size={12} className="text-stone-300 mt-2 shrink-0" />
              <div className="w-6 h-6 bg-stone-100 rounded-full flex items-center justify-center text-[10px] font-bold text-stone-500 shrink-0">{r.authorName[0]}</div>
              <div className="bg-stone-50 px-3 py-2 rounded-2xl rounded-tl-none flex-1">
                <p className="text-xs font-bold text-stone-900">{r.authorName}</p>
                <p className="text-sm text-stone-700">{r.content}</p>
              </div>
            </div>
          ))}
          {replyTo === c.id && (
            <div className="ml-9 mt-2 flex gap-2">
              <input autoFocus value={newComment} onChange={e => setNewComment(e.target.value)}
                placeholder="Write a reply..." className="flex-1 text-sm bg-stone-50 rounded-xl px-3 py-2 border-none focus:ring-1 focus:ring-stone-200" />
              <button onClick={() => addComment(c.id)} className="px-3 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold">Reply</button>
              <button onClick={() => setReplyTo(null)} className="text-stone-400"><X size={14} /></button>
            </div>
          )}
        </div>
      ))}
      {!replyTo && (
        <div className="flex gap-2">
          <input value={newComment} onChange={e => setNewComment(e.target.value)}
            placeholder="Add a comment..." className="flex-1 text-sm bg-stone-50 rounded-xl px-3 py-2 border-none focus:ring-1 focus:ring-stone-200" />
          <button onClick={() => addComment()} className="p-2 bg-stone-900 text-white rounded-xl"><Send size={14} /></button>
        </div>
      )}
    </div>
  );
};

const CommunityScreen = ({ user, lang }: { user: User; lang: Lang }) => {
  const [activeCategory, setActiveCategory] = useState<Category>('general');
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);

  const categories: { id: Category; label: string; emoji: string }[] = [
    { id: 'general', label: 'General', emoji: '💬' },
    { id: 'loneliness', label: 'Loneliness', emoji: '🤝' },
    { id: 'academic', label: 'Academic', emoji: '📚' },
    { id: 'body-image', label: 'Body Image', emoji: '💪' },
    { id: 'relationships', label: 'Relationships', emoji: '❤️' },
  ];

  useEffect(() => {
    const q = query(collection(db, 'posts'), where('category', '==', activeCategory), orderBy('createdAt', 'desc'));
    return onSnapshot(q, s => setPosts(s.docs.map(d => ({ id: d.id, ...d.data() } as Post))),
      err => handleFirestoreError(err, OperationType.LIST, 'posts'));
  }, [activeCategory]);

  const handlePost = async () => {
    if (!newPost.trim() && !selectedImage) return;
    setPosting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorUid: user.uid, authorName: user.displayName || 'Anonymous',
        content: newPost, category: activeCategory, imageUrl: selectedImage || null,
        createdAt: serverTimestamp(), likesCount: 0, likedBy: []
      });
      // Community notification to all users (stored as broadcast)
      await addDoc(collection(db, 'communityNotifications'), {
        authorName: user.displayName, category: activeCategory,
        preview: newPost.slice(0, 60), createdAt: serverTimestamp()
      });
      setNewPost(''); setSelectedImage(null);
    } catch (e) { handleFirestoreError(e, OperationType.CREATE, 'posts'); }
    finally { setPosting(false); }
  };

  const handleLike = async (post: Post) => {
    const liked = post.likedBy?.includes(user.uid);
    await updateDoc(doc(db, 'posts', post.id), {
      likesCount: liked ? post.likesCount - 1 : post.likesCount + 1,
      likedBy: liked ? arrayRemove(user.uid) : arrayUnion(user.uid)
    });
    if (!liked && post.authorUid !== user.uid) {
      await addDoc(collection(db, 'notifications'), {
        userId: post.authorUid, type: 'like', title: 'New Like',
        message: `${user.displayName} liked your post`, read: false, createdAt: serverTimestamp()
      });
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 px-4">
      <div className="flex gap-2 overflow-x-auto pb-3">
        {categories.map(cat => (
          <button key={cat.id} onClick={() => setActiveCategory(cat.id)}
            className={`shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition-all ${activeCategory === cat.id ? 'bg-stone-900 text-white' : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'}`}>
            <span>{cat.emoji}</span> {cat.label}
          </button>
        ))}
      </div>
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-stone-100 mb-5">
        <div className="flex gap-3 mb-3">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0">
            {(user.displayName || 'U')[0]}
          </div>
          <textarea value={newPost} onChange={e => setNewPost(e.target.value)}
            placeholder="Share something with the community..."
            className="flex-1 bg-stone-50 rounded-2xl p-3 border-none focus:ring-2 focus:ring-stone-200 resize-none text-sm min-h-[80px]" />
        </div>
        {selectedImage && (
          <div className="relative mb-3 rounded-2xl overflow-hidden group">
            <img src={selectedImage} alt="Selected" className="w-full max-h-48 object-cover" />
            <button onClick={() => setSelectedImage(null)}
              className="absolute top-2 right-2 p-1.5 bg-stone-900/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
              <X size={14} />
            </button>
          </div>
        )}
        <div className="flex justify-between items-center">
          <label className="p-2 bg-stone-50 text-stone-400 rounded-xl cursor-pointer hover:bg-stone-100 transition-colors">
            <ImageIcon size={18} />
            <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
          </label>
          <button onClick={handlePost} disabled={posting || (!newPost.trim() && !selectedImage)}
            className="px-5 py-2 bg-stone-900 text-white rounded-xl text-sm font-bold disabled:opacity-40 flex items-center gap-2">
            {posting ? 'Posting...' : 'Post'} <Send size={14} />
          </button>
        </div>
      </div>
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {posts.map(post => (
            <motion.div key={post.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white p-5 rounded-3xl border border-stone-100 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-stone-100 rounded-xl flex items-center justify-center font-bold text-stone-500 text-sm">{post.authorName[0]}</div>
                  <div>
                    <p className="font-semibold text-stone-900 text-sm">{post.authorName}</p>
                    <p className="text-[10px] text-stone-400">{post.createdAt?.toDate ? post.createdAt.toDate().toLocaleDateString() : 'Just now'}</p>
                  </div>
                </div>
                <button className="text-stone-300 hover:text-stone-500"><MoreHorizontal size={18} /></button>
              </div>
              <p className="text-stone-700 text-sm leading-relaxed mb-3">{post.content}</p>
              {post.imageUrl && (
                <div className="mb-3 rounded-2xl overflow-hidden">
                  <img src={post.imageUrl} alt="Post" className="w-full max-h-72 object-cover" />
                </div>
              )}
              <div className="flex items-center gap-5 pt-3 border-t border-stone-50">
                <button onClick={() => handleLike(post)}
                  className={`flex items-center gap-1.5 text-sm font-bold transition-colors ${post.likedBy?.includes(user.uid) ? 'text-rose-500' : 'text-stone-400 hover:text-stone-600'}`}>
                  <Heart size={16} fill={post.likedBy?.includes(user.uid) ? 'currentColor' : 'none'} />
                  {post.likesCount || 0}
                </button>
                <button onClick={() => setExpandedPost(expandedPost === post.id ? null : post.id)}
                  className="flex items-center gap-1.5 text-sm font-bold text-stone-400 hover:text-stone-600 transition-colors">
                  <MessageCircle size={16} /> Comment
                </button>
              </div>
              {expandedPost === post.id && <CommentSection postId={post.id} user={user} />}
            </motion.div>
          ))}
        </AnimatePresence>
        {posts.length === 0 && (
          <div className="text-center py-16 text-stone-400">
            <Users size={40} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No posts yet</p>
            <p className="text-sm">Be the first to share something!</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Tasks Screen (Enhanced with deadline + mini calendar) ────────────────────

const TasksScreen = ({ user, lang }: { user: User; lang: Lang }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed' | 'overdue'>('all');
  const [newTask, setNewTask] = useState<{ title: string; category: Task['category']; dueDate: string; dueTime: string }>({
    title: '', category: 'other', dueDate: '', dueTime: ''
  });
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  useEffect(() => {
    const q = query(collection(db, 'tasks'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(q, s => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() } as Task))),
      err => handleFirestoreError(err, OperationType.LIST, 'tasks'));
  }, [user.uid]);

  const addTask = async () => {
    if (!newTask.title.trim()) return;
    await addDoc(collection(db, 'tasks'), {
      userId: user.uid, ...newTask, isCompleted: false, createdAt: serverTimestamp()
    });
    setNewTask({ title: '', category: 'other', dueDate: '', dueTime: '' });
    setShowAdd(false);
  };

  const toggleTask = async (id: string, current: boolean) => {
    await updateDoc(doc(db, 'tasks', id), { isCompleted: !current });
  };

  const deleteTask = async (id: string) => { await deleteDoc(doc(db, 'tasks', id)); };

  const isOverdue = (task: Task) =>
    task.dueDate && !task.isCompleted && new Date(task.dueDate) < new Date(new Date().toDateString());

  const filtered = tasks.filter(t => {
    if (filter === 'pending') return !t.isCompleted && !isOverdue(t);
    if (filter === 'completed') return t.isCompleted;
    if (filter === 'overdue') return isOverdue(t);
    return true;
  });

  const catConfig: Record<string, { color: string; icon: any; label: string }> = {
    sleep: { color: 'bg-blue-100 text-blue-600', icon: Moon, label: 'Sleep' },
    study: { color: 'bg-purple-100 text-purple-600', icon: BookOpen, label: 'Study' },
    selfcare: { color: 'bg-pink-100 text-pink-600', icon: Heart, label: 'Self-care' },
    other: { color: 'bg-stone-100 text-stone-600', icon: Circle, label: 'Other' },
  };

  // Mini calendar helpers
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear(), month = date.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return { firstDay, daysInMonth };
  };

  const taskDates = new Set(tasks.filter(t => t.dueDate).map(t => t.dueDate));
  const { firstDay, daysInMonth } = getDaysInMonth(calendarMonth);
  const today = new Date().toISOString().split('T')[0];

  const completed = tasks.filter(t => t.isCompleted).length;

  return (
    <div className="max-w-2xl mx-auto py-4 px-4">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-xl font-bold text-stone-900">{t(lang, 'tasks')}</h2>
          <p className="text-sm text-stone-400">{completed}/{tasks.length} completed</p>
        </div>
        <button onClick={() => setShowAdd(true)}
          className="w-10 h-10 bg-stone-900 text-white rounded-xl flex items-center justify-center shadow-lg">
          <Plus size={20} />
        </button>
      </div>

      {/* Mini Calendar */}
      <div className="bg-white p-5 rounded-3xl border border-stone-100 shadow-sm mb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1))}
            className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-500 transition-colors">‹</button>
          <p className="font-bold text-stone-900 text-sm">
            {calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </p>
          <button onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1))}
            className="p-1.5 hover:bg-stone-100 rounded-lg text-stone-500 transition-colors">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-stone-400">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dateStr = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasTask = taskDates.has(dateStr);
            const isToday = dateStr === today;
            const isSelected = newTask.dueDate === dateStr;
            return (
              <button key={day} onClick={() => setNewTask(n => ({ ...n, dueDate: dateStr }))}
                className={`h-8 w-full rounded-xl text-xs font-medium transition-all relative ${
                  isSelected ? 'bg-emerald-500 text-white' :
                  isToday ? 'bg-emerald-100 text-emerald-700 font-bold' :
                  'hover:bg-stone-50 text-stone-700'
                }`}>
                {day}
                {hasTask && !isSelected && (
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" />
                )}
              </button>
            );
          })}
        </div>
        {newTask.dueDate && (
          <p className="text-xs text-emerald-600 font-medium mt-3 text-center">
            Selected: {new Date(newTask.dueDate + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        )}
      </div>

      {/* Progress */}
      {tasks.length > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-stone-100 mb-4">
          <div className="flex justify-between text-xs text-stone-500 mb-2">
            <span>Progress</span><span>{Math.round((completed / tasks.length) * 100)}%</span>
          </div>
          <div className="bg-stone-100 h-2 rounded-full overflow-hidden">
            <motion.div className="bg-emerald-500 h-full rounded-full" initial={{ width: 0 }}
              animate={{ width: `${(completed / tasks.length) * 100}%` }} />
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {(['all', 'pending', 'completed', 'overdue'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all capitalize ${
              filter === f ? (f === 'overdue' ? 'bg-red-500 text-white' : 'bg-stone-900 text-white') : 'bg-white text-stone-500 border border-stone-200'
            }`}>
            {t(lang, f)}
          </button>
        ))}
      </div>

      {/* Task List */}
      <div className="space-y-2">
        <AnimatePresence>
          {filtered.map(task => {
            const cat = catConfig[task.category];
            const overdue = isOverdue(task);
            return (
              <motion.div key={task.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className={`bg-white p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                  overdue ? 'border-red-100 bg-red-50/30' : task.isCompleted ? 'border-stone-50 opacity-60' : 'border-stone-100 shadow-sm'
                }`}>
                <button onClick={() => toggleTask(task.id, task.isCompleted)}
                  className={`transition-colors shrink-0 ${task.isCompleted ? 'text-emerald-500' : overdue ? 'text-red-400' : 'text-stone-300 hover:text-stone-400'}`}>
                  {task.isCompleted ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${task.isCompleted ? 'line-through text-stone-400' : overdue ? 'text-red-700' : 'text-stone-800'}`}>{task.title}</p>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${cat.color}`}>{cat.label}</span>
                    {task.dueDate && (
                      <span className={`text-[10px] font-medium ${overdue ? 'text-red-500' : 'text-stone-400'}`}>
                        {overdue ? '⚠️ ' : '📅 '}{task.dueDate}{task.dueTime ? ` ${task.dueTime}` : ''}
                      </span>
                    )}
                    {overdue && <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-bold">{t(lang, 'overdue')}</span>}
                  </div>
                </div>
                <button onClick={() => deleteTask(task.id)} className="text-stone-300 hover:text-red-400 transition-colors shrink-0">
                  <Trash2 size={16} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {filtered.length === 0 && (
          <div className="text-center py-16 text-stone-400">
            <ListTodo size={40} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No tasks here</p>
            <p className="text-sm">Tap + to add a task</p>
          </div>
        )}
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {showAdd && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end justify-center p-4">
            <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl">
              <h2 className="text-xl font-bold text-stone-900 mb-5">{t(lang, 'addTask')}</h2>
              <div className="space-y-3 mb-5">
                <input value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="Task title..." className="w-full p-4 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-stone-200" />
                <div className="grid grid-cols-4 gap-2">
                  {(Object.entries(catConfig) as [Task['category'], typeof catConfig[string]][]).map(([id, cfg]) => (
                    <button key={id} onClick={() => setNewTask({ ...newTask, category: id })}
                      className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${newTask.category === id ? 'bg-stone-900 border-stone-900 text-white' : 'bg-white border-stone-100 text-stone-500'}`}>
                      <cfg.icon size={16} />
                      <span className="text-[10px] font-bold">{cfg.label}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-stone-400 uppercase mb-1 block">Date</label>
                    <input type="date" value={newTask.dueDate} onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
                      className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-stone-200" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-stone-400 uppercase mb-1 block">Time (optional)</label>
                    <input type="time" value={newTask.dueTime} onChange={e => setNewTask({ ...newTask, dueTime: e.target.value })}
                      className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-stone-200" />
                  </div>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShowAdd(false)} className="flex-1 py-3 text-stone-500 font-bold hover:bg-stone-50 rounded-2xl text-sm">{t(lang, 'cancel')}</button>
                <button onClick={addTask} className="flex-1 py-3 bg-stone-900 text-white rounded-2xl font-bold text-sm">{t(lang, 'addTask')}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Profile Screen ───────────────────────────────────────────────────────────

const ProfileScreen = ({ user, profile, lang, onNavigate, onSOS }: {
  user: User; profile: UserProfile | null; lang: Lang;
  onNavigate: (v: AppView) => void; onSOS: () => void;
}) => {
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(profile?.bio || '');
  const [goals, setGoals] = useState(profile?.goals || '');

  useEffect(() => { setBio(profile?.bio || ''); setGoals(profile?.goals || ''); }, [profile]);

  useEffect(() => {
    const u1 = onSnapshot(query(collection(db, 'moods'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'), limit(14)),
      s => setMoods(s.docs.map(d => ({ id: d.id, ...d.data() } as MoodEntry))));
    const u2 = onSnapshot(query(collection(db, 'tasks'), where('userId', '==', user.uid)),
      s => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() } as Task))));
    return () => { u1(); u2(); };
  }, [user.uid]);

  const saveProfile = async () => {
    await updateDoc(doc(db, 'users', user.uid), { bio, goals });
    setEditing(false);
  };

  const level = Math.floor((profile?.points || 0) / 100) + 1;
  const progress = (profile?.points || 0) % 100;
  const completedTasks = tasks.filter(t => t.isCompleted).length;

  const moodBarData = moods.slice().reverse().slice(-7).map(m => ({
    date: m.createdAt?.toDate ? m.createdAt.toDate().toLocaleDateString(undefined, { weekday: 'short' }) : '',
    value: m.moodValue || (m.mood === 'amazing' ? 9 : m.mood === 'good' ? 7 : m.mood === 'okay' ? 5 : m.mood === 'low' ? 3 : 1)
  }));

  const getPlant = () => {
    if (level < 2) return { icon: Sprout, color: 'text-emerald-400', label: 'Seedling' };
    if (level < 5) return { icon: Leaf, color: 'text-emerald-500', label: 'Sapling' };
    return { icon: TreePine, color: 'text-emerald-600', label: 'Tree' };
  };
  const plant = getPlant();

  return (
    <div className="max-w-2xl mx-auto py-4 px-4 space-y-4">
      {/* Profile Card */}
      <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-6 rounded-3xl text-white shadow-xl shadow-emerald-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-bold backdrop-blur-sm">
              {(user.displayName || 'U')[0].toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold">{user.displayName}</h2>
              <p className="text-emerald-100 text-sm">{user.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">{t(lang, 'level')} {level}</span>
                <span className="text-xs text-emerald-200">🔥 {profile?.streak || 0} {t(lang, 'streak')}</span>
              </div>
            </div>
          </div>
          <button onClick={() => setEditing(!editing)} className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition-colors">
            <Edit3 size={16} />
          </button>
        </div>
        <div className="bg-white/20 h-2 rounded-full overflow-hidden mb-1">
          <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} className="bg-white h-full rounded-full" />
        </div>
        <p className="text-emerald-100 text-xs">{progress}/100 XP · {profile?.points || 0} total points</p>
      </div>

      {/* Edit Profile */}
      <AnimatePresence>
        {editing && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-white p-5 rounded-3xl border border-stone-100 space-y-3">
              <h3 className="font-bold text-stone-900">Edit Profile</h3>
              <textarea value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us about yourself..."
                className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm resize-none min-h-[80px] focus:ring-2 focus:ring-emerald-200" />
              <input value={goals} onChange={e => setGoals(e.target.value)} placeholder="Your mental health goals..."
                className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-emerald-200" />
              <div className="flex gap-2">
                <button onClick={() => setEditing(false)} className="flex-1 py-2.5 text-stone-500 font-bold hover:bg-stone-50 rounded-xl text-sm">{t(lang, 'cancel')}</button>
                <button onClick={saveProfile} className="flex-1 py-2.5 bg-stone-900 text-white rounded-xl font-bold text-sm">{t(lang, 'save')}</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Check-ins', value: moods.length, icon: Smile, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Tasks Done', value: completedTasks, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
          { label: 'Points', value: profile?.points || 0, icon: Award, color: 'text-amber-600 bg-amber-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white p-4 rounded-2xl border border-stone-100 text-center">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center mx-auto mb-2 ${stat.color}`}>
              <stat.icon size={16} />
            </div>
            <p className="text-xl font-bold text-stone-900">{stat.value}</p>
            <p className="text-[10px] text-stone-400 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Mind Garden */}
      <div className="bg-emerald-50 p-5 rounded-3xl border border-emerald-100 flex items-center gap-4">
        <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center">
          <plant.icon size={28} className={plant.color} />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-emerald-900">Mind Garden</h3>
          <p className="text-emerald-600 text-sm">{plant.label} · {t(lang, 'level')} {level}</p>
          <div className="bg-emerald-200/50 h-1.5 rounded-full mt-2 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} className="bg-emerald-500 h-full" />
          </div>
        </div>
        <p className="text-emerald-700 font-bold text-sm">{progress}%</p>
      </div>

      {/* Mood Chart */}
      {moodBarData.length > 0 && (
        <div className="bg-white p-5 rounded-3xl border border-stone-100">
          <h3 className="font-bold text-stone-900 mb-4 flex items-center gap-2">
            <TrendingUp size={16} className="text-emerald-500" /> Mood History
          </h3>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={moodBarData} barSize={20}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f4" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#a8a29e' }} />
              <YAxis hide domain={[0, 10]} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
              <Bar dataKey="value" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Bio & Goals */}
      {(bio || goals) && (
        <div className="bg-white p-5 rounded-3xl border border-stone-100 space-y-3">
          {bio && <div><p className="text-xs font-bold text-stone-400 uppercase mb-1">About</p><p className="text-sm text-stone-700">{bio}</p></div>}
          {goals && <div><p className="text-xs font-bold text-stone-400 uppercase mb-1">Goals</p><p className="text-sm text-stone-700">{goals}</p></div>}
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate('journal')}
          className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-2xl hover:bg-amber-100 transition-colors">
          <Lock size={18} className="text-amber-600" />
          <span className="font-semibold text-stone-800 text-sm">{t(lang, 'journal')}</span>
        </button>
        <button onClick={onSOS}
          className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl hover:bg-red-100 transition-colors">
          <AlertTriangle size={18} className="text-red-600" />
          <span className="font-semibold text-stone-800 text-sm">{t(lang, 'sos')}</span>
        </button>
      </div>

      {/* Sign Out */}
      <button onClick={() => auth.signOut()}
        className="w-full py-4 border border-stone-200 rounded-2xl text-stone-500 font-bold flex items-center justify-center gap-2 hover:bg-stone-50 transition-colors">
        <LogOut size={18} /> {t(lang, 'signOut')}
      </button>
    </div>
  );
};

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<AppView>('home');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('bloom_lang') as Lang) || 'en');
  const [showSOS, setShowSOS] = useState(false);
  const [showScreenTime, setShowScreenTime] = useState(false);

  const handleSetLang = (l: Lang) => { setLang(l); localStorage.setItem('bloom_lang', l); };

  useEffect(() => {
    return onAuthStateChanged(auth, async (u) => {
      if (u) {
        const ref = doc(db, 'users', u.uid);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            uid: u.uid, email: u.email, displayName: u.displayName,
            photoURL: u.photoURL, role: 'student', points: 0, level: 1,
            streak: 0, bio: '', goals: '', lastCheckIn: ''
          });
        }
        onSnapshot(ref, s => { if (s.exists()) setProfile(s.data() as UserProfile); });
      }
      setUser(u); setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}>
        <Flower2 size={32} className="text-emerald-500" />
      </motion.div>
    </div>
  );

  if (!user) return <AuthScreen />;

  const navItems: { id: AppView; icon: any; label: string }[] = [
    { id: 'home', icon: Home, label: t(lang, 'home') },
    { id: 'community', icon: Users, label: t(lang, 'community') },
    { id: 'chatbot', icon: Bot, label: t(lang, 'chatbot') },
    { id: 'tasks', icon: ListTodo, label: t(lang, 'tasks') },
    { id: 'profile', icon: UserIcon, label: t(lang, 'profile') },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
      {/* Top Nav */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-stone-100 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-emerald-200">
              <Flower2 className="text-white" size={16} />
            </div>
            <span className="text-lg font-bold text-stone-900">Bloom</span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSelector lang={lang} setLang={handleSetLang} />
            <NotificationBell user={user} />
          </div>
        </div>
      </nav>

      {/* Screen Content */}
      <main className="pb-24">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.15 }}>
            {view === 'home' && (
              <HomeScreen user={user} profile={profile} lang={lang}
                onNavigate={setView} onSOS={() => setShowSOS(true)} onScreenTime={() => setShowScreenTime(true)} />
            )}
            {view === 'community' && <CommunityScreenFull user={user} lang={lang} />}
            {view === 'chatbot' && <ChatbotScreen user={user} profile={profile} lang={lang} />}
            {view === 'tasks' && <WeeklyTasksScreen user={user} lang={lang} />}
            {view === 'profile' && (
              <ProfileScreen user={user} profile={profile} lang={lang}
                onNavigate={setView} onSOS={() => setShowSOS(true)} />
            )}
            {view === 'journal' && <JournalScreen user={user} lang={lang} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-md border-t border-stone-100 z-40">
        <div className="max-w-2xl mx-auto px-2 flex justify-around items-center h-16">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-2xl transition-all ${view === item.id ? 'text-emerald-600' : 'text-stone-400 hover:text-stone-600'}`}>
              <div className={`p-1.5 rounded-xl transition-all ${view === item.id ? 'bg-emerald-100' : ''}`}>
                <item.icon size={20} />
              </div>
              <span className={`text-[10px] font-bold ${view === item.id ? 'text-emerald-600' : 'text-stone-400'}`}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Global Modals */}
      <AnimatePresence>
        {showSOS && <SOSModal lang={lang} onClose={() => setShowSOS(false)} />}
        {showScreenTime && <ScreenTimeModal lang={lang} onClose={() => setShowScreenTime(false)} />}
      </AnimatePresence>

      {/* Daily Positivity Popup — shown once per day */}
      <DailyPositivityPopup />
    </div>
  );
}
