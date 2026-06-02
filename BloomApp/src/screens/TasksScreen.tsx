// BloomApp/src/screens/TasksScreen.tsx
// Notion-style weekly tasks — 2-column grid, day cards, add/check/delete

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, Modal, TextInput,
  StyleSheet, Animated, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { t } from '../i18n';
import { DAYS, CATEGORY_CONFIG } from '../constants';
import { getTodayDayKey } from '../utils';
import {
  subscribeToWeeklyTasks, addWeeklyTask, toggleWeeklyTask, deleteWeeklyTask,
} from '../firebase/firestore';
import type { WeeklyTask, DayKey, TaskCategory } from '../types';

export default function TasksScreen() {
  const { user, lang } = useAuth();
  const [tasks, setTasks] = useState<WeeklyTask[]>([]);
  const [addingFor, setAddingFor] = useState<DayKey | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('other');
  const [newDeadline, setNewDeadline] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const progressAnim = useRef(new Animated.Value(0)).current;

  const todayKey = getTodayDayKey();

  useEffect(() => {
    if (!user) return;
    const unsub = subscribeToWeeklyTasks(user.uid, (data) => {
      setTasks(data);
      setLoading(false);
    });
    return unsub;
  }, [user?.uid]);

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const progressPct = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progressPct,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [progressPct]);

  const tasksFor = (day: DayKey) => tasks.filter(t => t.dayOfWeek === day);
  const pendingFor = (day: DayKey) => tasksFor(day).filter(t => !t.completed).length;

  const handleAdd = async () => {
    if (!newTitle.trim() || !addingFor || !user) return;
    setSubmitting(true);
    try {
      await addWeeklyTask(user.uid, newTitle.trim(), addingFor, newCategory, newDeadline);
      setNewTitle('');
      setNewCategory('other');
      setNewDeadline('');
      setAddingFor(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (taskId: string) => {
    Alert.alert('Delete Task', 'Remove this task?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteWeeklyTask(taskId) },
    ]);
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.pageHeader}>
          <Text style={styles.pageTitle}>{t(lang, 'weeklyPlanner')}</Text>
          <Text style={styles.pageSubtitle}>
            {completedTasks}/{totalTasks} {t(lang, 'tasksDone')}
          </Text>
        </View>

        {/* Progress */}
        {totalTasks > 0 && (
          <View style={styles.progressCard}>
            <View style={styles.progressLabelRow}>
              <Text style={styles.progressLabel}>{t(lang, 'weeklyProgress')}</Text>
              <Text style={styles.progressPct}>{Math.round(progressPct)}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  { width: progressAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) },
                ]}
              />
            </View>

            {/* Day dots */}
            <View style={styles.dayDotsRow}>
              {DAYS.map(d => {
                const dt = tasksFor(d.key);
                const allDone = dt.length > 0 && dt.every(t => t.completed);
                const isToday = d.key === todayKey;
                return (
                  <View key={d.key} style={styles.dayDotWrap}>
                    <View style={[
                      styles.dayDot,
                      allDone && styles.dayDotDone,
                      isToday && !allDone && styles.dayDotToday,
                    ]}>
                      <Text style={[
                        styles.dayDotText,
                        (allDone || isToday) && { color: allDone ? '#fff' : THEME.colors.primaryDark },
                      ]}>
                        {allDone ? '✓' : d.short[0]}
                      </Text>
                    </View>
                    <Text style={[styles.dayDotLabel, isToday && { color: THEME.colors.primary }]}>
                      {d.short}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Loading */}
        {loading && (
          <View style={{ alignItems: 'center', padding: 32 }}>
            <ActivityIndicator color={THEME.colors.primary} />
          </View>
        )}

        {/* 2-column day grid */}
        <View style={styles.grid}>
          {DAYS.map(day => {
            const dayTasks = tasksFor(day.key);
            const pending = pendingFor(day.key);
            const isToday = day.key === todayKey;

            return (
              <View key={day.key} style={[styles.dayCard, isToday && styles.dayCardToday]}>
                {/* Day card header */}
                <View style={[styles.dayHeader, isToday && styles.dayHeaderToday]}>
                  <View>
                    <Text style={[styles.dayName, isToday && { color: '#fff' }]}>{day.label}</Text>
                    {pending > 0 && (
                      <Text style={[styles.pendingCount, isToday && { color: '#a7f3d0' }]}>
                        {pending} {t(lang, 'pending')}
                      </Text>
                    )}
                    {pending === 0 && dayTasks.length > 0 && (
                      <Text style={[styles.pendingCount, { color: isToday ? '#a7f3d0' : THEME.colors.primary }]}>
                        ✓ {t(lang, 'allDone')}
                      </Text>
                    )}
                  </View>
                  <Pressable
                    style={[styles.addDayBtn, isToday && styles.addDayBtnToday]}
                    onPress={() => setAddingFor(day.key)}
                  >
                    <Ionicons name="add" size={14} color={isToday ? '#fff' : THEME.colors.gray700} />
                  </Pressable>
                </View>

                {/* Task list */}
                <View style={styles.taskList}>
                  {dayTasks.length === 0 && (
                    <Text style={styles.emptyDayText}>{t(lang, 'noTasksYet')}</Text>
                  )}
                  {dayTasks.map(task => {
                    const catCfg = CATEGORY_CONFIG[task.category];
                    return (
                      <View key={task.id} style={[styles.taskItem, task.completed && styles.taskItemDone]}>
                        <Pressable
                          onPress={() => toggleWeeklyTask(task.id, task.completed)}
                          style={styles.checkBtn}
                        >
                          <Ionicons
                            name={task.completed ? 'checkmark-circle' : 'ellipse-outline'}
                            size={16}
                            color={task.completed ? THEME.colors.primary : THEME.colors.gray300}
                          />
                        </Pressable>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.taskName, task.completed && styles.taskNameDone]} numberOfLines={2}>
                            {task.title}
                          </Text>
                          <View style={styles.taskMeta}>
                            <View style={[styles.catPill, { backgroundColor: catCfg.bg }]}>
                              <Text style={[styles.catPillText, { color: catCfg.color }]}>{catCfg.label}</Text>
                            </View>
                            {!!task.deadline && (
                              <Text style={styles.deadlineText}>📅 {task.deadline}</Text>
                            )}
                          </View>
                        </View>
                        <Pressable onPress={() => handleDelete(task.id)}>
                          <Ionicons name="close" size={14} color={THEME.colors.gray300} />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Add Task Modal */}
      <Modal visible={!!addingFor} transparent animationType="slide" onRequestClose={() => setAddingFor(null)}>
        <Pressable style={styles.overlay} onPress={() => setAddingFor(null)}>
          <Pressable style={styles.sheet} onPress={e => e.stopPropagation()}>
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>{t(lang, 'addTask')}</Text>
                <Text style={styles.sheetSubtitle}>
                  {DAYS.find(d => d.key === addingFor)?.label}
                </Text>
              </View>
              <Pressable onPress={() => setAddingFor(null)}>
                <Ionicons name="close" size={20} color={THEME.colors.gray500} />
              </Pressable>
            </View>

            <TextInput
              style={styles.titleInput}
              placeholder="Task title..."
              placeholderTextColor={THEME.colors.gray400}
              value={newTitle}
              onChangeText={setNewTitle}
              autoFocus
            />

            {/* Category selector */}
            <Text style={styles.sectionLabel}>Category</Text>
            <View style={styles.catGrid}>
              {(Object.keys(CATEGORY_CONFIG) as TaskCategory[]).map(id => {
                const cfg = CATEGORY_CONFIG[id];
                const selected = newCategory === id;
                const icons: Record<TaskCategory, string> = { sleep: 'moon-outline', study: 'book-outline', selfcare: 'heart-outline', other: 'ellipse-outline' };
                return (
                  <Pressable
                    key={id}
                    style={[styles.catBtn, selected && styles.catBtnSelected]}
                    onPress={() => setNewCategory(id)}
                  >
                    <Ionicons name={icons[id] as any} size={14} color={selected ? '#fff' : THEME.colors.gray500} />
                    <Text style={[styles.catBtnText, selected && { color: '#fff' }]}>{cfg.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.sectionLabel}>Deadline (optional)</Text>
            <TextInput
              style={styles.titleInput}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={THEME.colors.gray400}
              value={newDeadline}
              onChangeText={setNewDeadline}
              keyboardType="numbers-and-punctuation"
            />

            <View style={styles.sheetActions}>
              <Pressable style={styles.cancelBtn} onPress={() => setAddingFor(null)}>
                <Text style={styles.cancelText}>{t(lang, 'cancel')}</Text>
              </Pressable>
              <Pressable
                style={[styles.submitBtn, (!newTitle.trim() || submitting) && styles.submitBtnDisabled]}
                onPress={handleAdd}
                disabled={!newTitle.trim() || submitting}
              >
                {submitting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.submitText}>{t(lang, 'addTask')} ✓</Text>
                }
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  scroll: { padding: THEME.spacing.xl },

  pageHeader: { marginBottom: THEME.spacing.lg },
  pageTitle: { fontSize: THEME.typography.fontSizes.xl, fontWeight: '700', color: THEME.colors.gray900 },
  pageSubtitle: { fontSize: 13, color: THEME.colors.gray400, marginTop: 2 },

  progressCard: { backgroundColor: '#fff', borderRadius: 20, padding: THEME.spacing.xl, borderWidth: 1, borderColor: THEME.colors.border, marginBottom: THEME.spacing.lg, ...THEME.shadows.small },
  progressLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 12, color: THEME.colors.gray500 },
  progressPct: { fontSize: 12, fontWeight: '700', color: THEME.colors.gray700 },
  progressTrack: { backgroundColor: THEME.colors.gray200, height: 8, borderRadius: 99, overflow: 'hidden', marginBottom: 12 },
  progressFill: { height: 8, backgroundColor: THEME.colors.primary, borderRadius: 99 },

  dayDotsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayDotWrap: { alignItems: 'center', gap: 2 },
  dayDot: { width: 26, height: 26, borderRadius: 13, backgroundColor: THEME.colors.gray100, alignItems: 'center', justifyContent: 'center' },
  dayDotDone: { backgroundColor: THEME.colors.primary },
  dayDotToday: { backgroundColor: THEME.colors.primaryLight, borderWidth: 2, borderColor: THEME.colors.primary },
  dayDotText: { fontSize: 9, fontWeight: '700', color: THEME.colors.gray400 },
  dayDotLabel: { fontSize: 8, fontWeight: '600', color: THEME.colors.gray400 },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  dayCard: { width: '48%', backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: THEME.colors.border, overflow: 'hidden', ...THEME.shadows.small },
  dayCardToday: { borderColor: THEME.colors.primary, borderWidth: 2 },
  dayHeader: { backgroundColor: THEME.colors.gray50, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  dayHeaderToday: { backgroundColor: THEME.colors.primary },
  dayName: { fontSize: 13, fontWeight: '700', color: THEME.colors.gray800 },
  pendingCount: { fontSize: 10, color: THEME.colors.gray400, marginTop: 1 },
  addDayBtn: { width: 26, height: 26, borderRadius: 8, backgroundColor: THEME.colors.gray200, alignItems: 'center', justifyContent: 'center' },
  addDayBtnToday: { backgroundColor: 'rgba(255,255,255,0.25)' },

  taskList: { padding: 8, minHeight: 70 },
  emptyDayText: { fontSize: 11, color: THEME.colors.gray300, textAlign: 'center', paddingVertical: 16 },
  taskItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginBottom: 6, padding: 6, borderRadius: 10 },
  taskItemDone: { opacity: 0.5 },
  checkBtn: { paddingTop: 1 },
  taskName: { fontSize: 11, fontWeight: '500', color: THEME.colors.gray800, lineHeight: 15 },
  taskNameDone: { textDecorationLine: 'line-through', color: THEME.colors.gray400 },
  taskMeta: { flexDirection: 'row', gap: 4, marginTop: 3, flexWrap: 'wrap' },
  catPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  catPillText: { fontSize: 8, fontWeight: '700' },
  deadlineText: { fontSize: 8, color: THEME.colors.gray400 },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: THEME.colors.gray900 },
  sheetSubtitle: { fontSize: 13, color: THEME.colors.gray400, marginTop: 2 },
  titleInput: { backgroundColor: THEME.colors.gray100, borderRadius: 14, padding: 14, fontSize: 14, color: THEME.colors.gray800, marginBottom: 16 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: THEME.colors.gray400, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  catGrid: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  catBtn: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: '#fff' },
  catBtnSelected: { backgroundColor: THEME.colors.gray900, borderColor: THEME.colors.gray900 },
  catBtnText: { fontSize: 10, fontWeight: '700', color: THEME.colors.gray500 },
  sheetActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: THEME.colors.gray100 },
  cancelText: { fontSize: 14, fontWeight: '600', color: THEME.colors.gray500 },
  submitBtn: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: THEME.colors.primary },
  submitBtnDisabled: { opacity: 0.4 },
  submitText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
