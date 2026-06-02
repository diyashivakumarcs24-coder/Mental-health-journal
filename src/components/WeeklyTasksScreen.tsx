// Feature 4: Weekly Task View — Notion-style 2-column grid

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, CheckCircle2, Circle, Trash2, X, Moon, BookOpen, Heart, Calendar
} from 'lucide-react';
import {
  collection, query, where, onSnapshot, addDoc, updateDoc,
  deleteDoc, doc, serverTimestamp, orderBy
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { User } from 'firebase/auth';
import { Lang, t } from '../i18n';

type DayKey = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT' | 'SUN';
type TaskCategory = 'sleep' | 'study' | 'selfcare' | 'other';

interface WeeklyTask {
  id: string;
  userId: string;
  title: string;
  dayOfWeek: DayKey;
  category: TaskCategory;
  completed: boolean;
  deadline: string;
  createdAt: any;
}

const DAYS: { key: DayKey; label: string; short: string }[] = [
  { key: 'MON', label: 'Monday', short: 'Mon' },
  { key: 'TUE', label: 'Tuesday', short: 'Tue' },
  { key: 'WED', label: 'Wednesday', short: 'Wed' },
  { key: 'THU', label: 'Thursday', short: 'Thu' },
  { key: 'FRI', label: 'Friday', short: 'Fri' },
  { key: 'SAT', label: 'Saturday', short: 'Sat' },
  { key: 'SUN', label: 'Sunday', short: 'Sun' },
];

const catConfig: Record<TaskCategory, { color: string; dot: string; label: string }> = {
  sleep:    { color: 'bg-blue-100 text-blue-600',   dot: 'bg-blue-400',   label: 'Sleep' },
  study:    { color: 'bg-purple-100 text-purple-600', dot: 'bg-purple-400', label: 'Study' },
  selfcare: { color: 'bg-pink-100 text-pink-600',   dot: 'bg-pink-400',   label: 'Self-care' },
  other:    { color: 'bg-stone-100 text-stone-500', dot: 'bg-stone-400',  label: 'Other' },
};

function getTodayKey(): DayKey {
  const map: Record<number, DayKey> = { 1: 'MON', 2: 'TUE', 3: 'WED', 4: 'THU', 5: 'FRI', 6: 'SAT', 0: 'SUN' };
  return map[new Date().getDay()];
}

interface Props { user: User; lang: Lang; }

export const WeeklyTasksScreen: React.FC<Props> = ({ user, lang }) => {
  const [tasks, setTasks] = useState<WeeklyTask[]>([]);
  const [addingFor, setAddingFor] = useState<DayKey | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('other');
  const [newDeadline, setNewDeadline] = useState('');
  const todayKey = getTodayKey();

  useEffect(() => {
    const q = query(
      collection(db, 'weeklyTasks'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'asc')
    );
    return onSnapshot(q,
      s => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() } as WeeklyTask))),
      err => handleFirestoreError(err, OperationType.LIST, 'weeklyTasks')
    );
  }, [user.uid]);

  const addTask = async () => {
    if (!newTitle.trim() || !addingFor) return;
    await addDoc(collection(db, 'weeklyTasks'), {
      userId: user.uid,
      title: newTitle.trim(),
      dayOfWeek: addingFor,
      category: newCategory,
      completed: false,
      deadline: newDeadline,
      createdAt: serverTimestamp(),
    });
    setNewTitle(''); setNewCategory('other'); setNewDeadline(''); setAddingFor(null);
  };

  const toggleTask = async (id: string, current: boolean) => {
    await updateDoc(doc(db, 'weeklyTasks', id), { completed: !current });
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, 'weeklyTasks', id));
  };

  const tasksFor = (day: DayKey) => tasks.filter(t => t.dayOfWeek === day);
  const pendingFor = (day: DayKey) => tasksFor(day).filter(t => !t.completed).length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;

  return (
    <div className="max-w-2xl mx-auto py-4 px-4">
      {/* Header */}
      <div className="mb-5">
        <h2 className="text-xl font-bold text-stone-900">Weekly Planner</h2>
        <p className="text-sm text-stone-400">
          {completedTasks}/{totalTasks} tasks done this week
        </p>
      </div>

      {/* Weekly progress bar */}
      {totalTasks > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-stone-100 shadow-sm mb-5">
          <div className="flex justify-between text-xs text-stone-500 mb-2">
            <span>Weekly Progress</span>
            <span>{Math.round((completedTasks / totalTasks) * 100)}%</span>
          </div>
          <div className="bg-stone-100 h-2.5 rounded-full overflow-hidden">
            <motion.div
              className="bg-gradient-to-r from-emerald-400 to-teal-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${(completedTasks / totalTasks) * 100}%` }}
              transition={{ duration: 0.6 }}
            />
          </div>
          {/* Day dots */}
          <div className="flex justify-between mt-3">
            {DAYS.map(d => {
              const dayTasks = tasksFor(d.key);
              const allDone = dayTasks.length > 0 && dayTasks.every(t => t.completed);
              const isToday = d.key === todayKey;
              return (
                <div key={d.key} className="flex flex-col items-center gap-1">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold transition-all ${
                    allDone ? 'bg-emerald-500 text-white' :
                    isToday ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-400' :
                    'bg-stone-100 text-stone-400'
                  }`}>
                    {allDone ? '✓' : d.short[0]}
                  </div>
                  <span className={`text-[8px] font-bold ${isToday ? 'text-emerald-600' : 'text-stone-400'}`}>
                    {d.short}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2-column grid of day cards */}
      <div className="grid grid-cols-2 gap-3">
        {DAYS.map(day => {
          const dayTasks = tasksFor(day.key);
          const pending = pendingFor(day.key);
          const isToday = day.key === todayKey;

          return (
            <motion.div
              key={day.key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`bg-white rounded-3xl border shadow-sm overflow-hidden ${
                isToday ? 'border-emerald-200 ring-2 ring-emerald-100' : 'border-stone-100'
              }`}
            >
              {/* Day header */}
              <div className={`px-4 py-3 flex items-center justify-between ${
                isToday ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-stone-50'
              }`}>
                <div>
                  <p className={`font-bold text-sm ${isToday ? 'text-white' : 'text-stone-800'}`}>
                    {day.label}
                  </p>
                  {pending > 0 && (
                    <p className={`text-[10px] font-medium ${isToday ? 'text-emerald-100' : 'text-stone-400'}`}>
                      {pending} pending
                    </p>
                  )}
                  {pending === 0 && dayTasks.length > 0 && (
                    <p className={`text-[10px] font-medium ${isToday ? 'text-emerald-100' : 'text-emerald-500'}`}>
                      ✓ All done!
                    </p>
                  )}
                </div>
                <button
                  onClick={() => setAddingFor(day.key)}
                  className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                    isToday ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-stone-200 text-stone-600 hover:bg-stone-300'
                  }`}
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Task list */}
              <div className="p-3 space-y-2 min-h-[80px]">
                {dayTasks.length === 0 && (
                  <p className="text-[11px] text-stone-300 text-center py-4">No tasks yet</p>
                )}
                {dayTasks.map(task => {
                  const cat = catConfig[task.category];
                  return (
                    <div key={task.id}
                      className={`flex items-start gap-2 p-2 rounded-xl transition-all ${
                        task.completed ? 'opacity-50' : 'hover:bg-stone-50'
                      }`}
                    >
                      <button
                        onClick={() => toggleTask(task.id, task.completed)}
                        className={`mt-0.5 shrink-0 transition-colors ${task.completed ? 'text-emerald-500' : 'text-stone-300 hover:text-stone-400'}`}
                      >
                        {task.completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium leading-tight ${task.completed ? 'line-through text-stone-400' : 'text-stone-800'}`}>
                          {task.title}
                        </p>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${cat.color}`}>
                            {cat.label}
                          </span>
                          {task.deadline && (
                            <span className="text-[9px] text-stone-400">📅 {task.deadline}</span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => deleteTask(task.id)}
                        className="text-stone-200 hover:text-red-400 transition-colors shrink-0 mt-0.5"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      <AnimatePresence>
        {addingFor && (
          <div className="fixed inset-0 bg-stone-900/50 backdrop-blur-sm z-50 flex items-end justify-center p-4">
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h2 className="text-xl font-bold text-stone-900">Add Task</h2>
                  <p className="text-sm text-stone-400">
                    {DAYS.find(d => d.key === addingFor)?.label}
                  </p>
                </div>
                <button onClick={() => setAddingFor(null)} className="p-2 text-stone-400 hover:text-stone-600">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-3 mb-5">
                <input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTask()}
                  placeholder="Task title..."
                  autoFocus
                  className="w-full p-4 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-emerald-200 focus:outline-none"
                />

                {/* Category selector */}
                <div className="grid grid-cols-4 gap-2">
                  {(Object.entries(catConfig) as [TaskCategory, typeof catConfig[TaskCategory]][]).map(([id, cfg]) => (
                    <button
                      key={id}
                      onClick={() => setNewCategory(id)}
                      className={`p-3 rounded-2xl border flex flex-col items-center gap-1.5 transition-all text-xs font-bold ${
                        newCategory === id
                          ? 'bg-stone-900 border-stone-900 text-white'
                          : 'bg-white border-stone-100 text-stone-500 hover:bg-stone-50'
                      }`}
                    >
                      {id === 'sleep' ? <Moon size={14} /> : id === 'study' ? <BookOpen size={14} /> : id === 'selfcare' ? <Heart size={14} /> : <Circle size={14} />}
                      {cfg.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-xs font-bold text-stone-400 uppercase mb-1 block">Deadline (optional)</label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={e => setNewDeadline(e.target.value)}
                    className="w-full p-3 bg-stone-50 rounded-2xl border-none text-sm focus:ring-2 focus:ring-emerald-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setAddingFor(null)}
                  className="flex-1 py-3 text-stone-500 font-bold hover:bg-stone-50 rounded-2xl text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={addTask}
                  className="flex-1 py-3 bg-emerald-500 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-200 hover:bg-emerald-600 transition-colors"
                >
                  Add Task ✓
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
