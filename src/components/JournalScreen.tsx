import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Unlock, Plus, X, BookOpen, Trash2, Eye, EyeOff } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  collection, query, where, orderBy, onSnapshot,
  addDoc, deleteDoc, doc, serverTimestamp
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { Lang, t } from '../i18n';

interface JournalEntry {
  id: string; userId: string; title: string;
  content: string; createdAt: any;
}

// Simple hash (not cryptographic — PIN stored as SHA-256 via Web Crypto)
async function hashPin(pin: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(pin));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

const PIN_KEY = 'bloom_journal_pin';

interface Props { user: User; lang: Lang; }

export const JournalScreen: React.FC<Props> = ({ user, lang }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [hasPin, setHasPin] = useState(false);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [showWrite, setShowWrite] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(PIN_KEY);
    setHasPin(!!stored);
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    const q = query(collection(db, 'journal'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(q, s => setEntries(s.docs.map(d => ({ id: d.id, ...d.data() } as JournalEntry))),
      err => handleFirestoreError(err, OperationType.LIST, 'journal'));
  }, [unlocked, user.uid]);

  const handleSetPin = async () => {
    if (pinInput.length !== 4) { setPinError('PIN must be 4 digits'); return; }
    if (pinInput !== confirmPin) { setPinError(t(lang, 'pinMismatch')); return; }
    const hashed = await hashPin(pinInput);
    localStorage.setItem(PIN_KEY, hashed);
    setHasPin(true);
    setUnlocked(true);
    setPinInput(''); setConfirmPin(''); setPinError('');
  };

  const handleUnlock = async () => {
    const stored = localStorage.getItem(PIN_KEY);
    if (!stored) return;
    const hashed = await hashPin(pinInput);
    if (hashed === stored) {
      setUnlocked(true); setPinInput(''); setPinError('');
    } else {
      setPinError(t(lang, 'wrongPin'));
      setPinInput('');
    }
  };

  const saveEntry = async () => {
    if (!content.trim()) return;
    await addDoc(collection(db, 'journal'), {
      userId: user.uid, title: title.trim() || 'Untitled',
      content: content.trim(), createdAt: serverTimestamp()
    });
    setTitle(''); setContent(''); setShowWrite(false);
  };

  const deleteEntry = async (id: string) => {
    await deleteDoc(doc(db, 'journal', id));
  };

  // PIN pad digit
  const PinDot = ({ filled }: { filled: boolean }) => (
    <div className={`w-3 h-3 rounded-full transition-all ${filled ? 'bg-emerald-500 scale-110' : 'bg-stone-200'}`} />
  );

  // Lock screen
  if (!unlocked) {
    return (
      <div className="max-w-sm mx-auto py-12 px-4 flex flex-col items-center">
        <div className="w-20 h-20 bg-gradient-to-br from-amber-100 to-orange-100 rounded-3xl flex items-center justify-center mb-6 shadow-lg">
          <Lock size={36} className="text-amber-600" />
        </div>
        <h2 className="text-2xl font-bold text-stone-900 mb-1">{t(lang, 'journal')}</h2>
        <p className="text-stone-400 text-sm mb-8 text-center">
          {hasPin ? t(lang, 'enterPin') : t(lang, 'setPin')}
        </p>

        {/* PIN dots */}
        <div className="flex gap-4 mb-6">
          {[0, 1, 2, 3].map(i => <PinDot key={i} filled={i < pinInput.length} />)}
        </div>

        {/* Confirm PIN field (setup only) */}
        {!hasPin && pinInput.length === 4 && (
          <div className="mb-4 w-full">
            <p className="text-stone-500 text-sm text-center mb-3">{t(lang, 'confirmPin')}</p>
            <div className="flex gap-4 justify-center mb-2">
              {[0, 1, 2, 3].map(i => <PinDot key={i} filled={i < confirmPin.length} />)}
            </div>
          </div>
        )}

        {pinError && <p className="text-red-500 text-sm mb-4">{pinError}</p>}

        {/* Number pad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
            <button key={n} onClick={() => {
              if (!hasPin) {
                if (pinInput.length < 4) setPinInput(p => p + n);
                else if (confirmPin.length < 4) setConfirmPin(p => p + n);
              } else {
                if (pinInput.length < 4) setPinInput(p => p + n);
              }
            }}
              className="h-14 bg-white border border-stone-100 rounded-2xl text-xl font-semibold text-stone-800 hover:bg-stone-50 shadow-sm transition-all active:scale-95">
              {n}
            </button>
          ))}
          <button onClick={() => {
            if (!hasPin) {
              if (confirmPin.length > 0) setConfirmPin(p => p.slice(0, -1));
              else setPinInput(p => p.slice(0, -1));
            } else setPinInput(p => p.slice(0, -1));
          }}
            className="h-14 bg-white border border-stone-100 rounded-2xl text-stone-500 hover:bg-stone-50 shadow-sm flex items-center justify-center">
            ⌫
          </button>
          <button onClick={() => {
            if (!hasPin) {
              if (pinInput.length < 4) setPinInput(p => p + '0');
              else if (confirmPin.length < 4) setConfirmPin(p => p + '0');
            } else {
              if (pinInput.length < 4) setPinInput(p => p + '0');
            }
          }}
            className="h-14 bg-white border border-stone-100 rounded-2xl text-xl font-semibold text-stone-800 hover:bg-stone-50 shadow-sm">
            0
          </button>
          <button onClick={hasPin ? handleUnlock : handleSetPin}
            className="h-14 bg-emerald-500 rounded-2xl text-white font-bold shadow-lg shadow-emerald-200 flex items-center justify-center">
            {hasPin ? <Unlock size={20} /> : <Lock size={20} />}
          </button>
        </div>
      </div>
    );
  }

  // Journal entries
  return (
    <div className="max-w-2xl mx-auto py-4 px-4">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-100 rounded-2xl flex items-center justify-center">
            <BookOpen size={20} className="text-amber-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-stone-900">{t(lang, 'journal')}</h2>
            <p className="text-stone-400 text-xs">{entries.length} entries</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setUnlocked(false)}
            className="p-2.5 bg-stone-100 rounded-xl text-stone-500 hover:bg-stone-200 transition-colors">
            <Lock size={16} />
          </button>
          <button onClick={() => setShowWrite(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-stone-900 text-white rounded-xl text-sm font-bold shadow-lg">
            <Plus size={16} /> {t(lang, 'writeEntry')}
          </button>
        </div>
      </div>

      {/* Entries */}
      <div className="space-y-3">
        {entries.length === 0 && (
          <div className="text-center py-16 text-stone-400">
            <BookOpen size={40} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">No entries yet</p>
            <p className="text-sm">Start writing your first journal entry</p>
          </div>
        )}
        {entries.map(entry => (
          <motion.div key={entry.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-100 p-5 rounded-3xl shadow-sm cursor-pointer"
            onClick={() => setExpandedEntry(expandedEntry === entry.id ? null : entry.id)}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h3 className="font-bold text-stone-900 mb-1">{entry.title}</h3>
                <p className="text-[10px] text-stone-400 mb-2">
                  {entry.createdAt?.toDate ? entry.createdAt.toDate().toLocaleString() : 'Just now'}
                </p>
                <p className={`text-sm text-stone-600 leading-relaxed ${expandedEntry === entry.id ? '' : 'line-clamp-2'}`}>
                  {entry.content}
                </p>
              </div>
              <button onClick={e => { e.stopPropagation(); deleteEntry(entry.id); }}
                className="ml-3 p-2 text-stone-300 hover:text-red-400 transition-colors shrink-0">
                <Trash2 size={15} />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Write Entry Modal */}
      <AnimatePresence>
        {showWrite && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end justify-center p-4">
            <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-gradient-to-br from-amber-50 to-white w-full max-w-lg rounded-3xl p-6 shadow-2xl border border-amber-100">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-bold text-stone-900">{t(lang, 'newEntry')}</h2>
                <button onClick={() => setShowWrite(false)} className="p-2 text-stone-400 hover:text-stone-600">
                  <X size={18} />
                </button>
              </div>
              <input value={title} onChange={e => setTitle(e.target.value)}
                placeholder={t(lang, 'entryTitle')}
                className="w-full p-3 bg-white/80 rounded-2xl border border-amber-100 text-sm mb-3 focus:ring-2 focus:ring-amber-200 focus:outline-none" />
              <textarea value={content} onChange={e => setContent(e.target.value)}
                placeholder={t(lang, 'entryContent')}
                className="w-full p-3 bg-white/80 rounded-2xl border border-amber-100 text-sm min-h-[160px] resize-none mb-4 focus:ring-2 focus:ring-amber-200 focus:outline-none" />
              <div className="flex gap-3">
                <button onClick={() => setShowWrite(false)}
                  className="flex-1 py-3 text-stone-500 font-bold hover:bg-stone-50 rounded-2xl text-sm">{t(lang, 'cancel')}</button>
                <button onClick={saveEntry}
                  className="flex-1 py-3 bg-amber-500 text-white rounded-2xl font-bold text-sm shadow-lg shadow-amber-200">{t(lang, 'save')}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
