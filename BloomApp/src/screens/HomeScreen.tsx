// BloomApp/src/screens/HomeScreen.tsx
// Main home screen — greeting, mood check-in, chart, quick actions, tasks, tips

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, Modal, TextInput,
  StyleSheet, Animated, ActivityIndicator, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import { THEME } from '../theme';
import { MOOD_EMOJIS, WELLNESS_TIPS, DAILY_QUOTES } from '../constants';
import { getDailyQuote, getGreeting, getLevelFromPoints, getXpProgress, isOverdue, formatTimestamp } from '../utils';
import {
  subscribeToMoods, subscribeToWeeklyTasks, logMood, updateUserProfile,
} from '../firebase/firestore';
import type { MoodEntry, WeeklyTask } from '../types';
import NotificationBell from '../components/NotificationBell';
import SOSScreen from './SOSScreen';
import ScreenTimeScreen from './ScreenTimeScreen';

export default function HomeScreen() {
  const { user, profile, lang } = useAuth();
  const { setShowSOS, setShowScreenTime, showSOS, showScreenTime } = useApp();

  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [tasks, setTasks] = useState<WeeklyTask[]>([]);
  const [showMoodPicker, setShowMoodPicker] = useState(false);
  const [moodNote, setMoodNote] = useState('');
  const [loggingMood, setLoggingMood] = useState(false);
  const [selectedTip, setSelectedTip] = useState<typeof WELLNESS_TIPS[0] | null>(null);

  const xpAnim = useRef(new Animated.Value(0)).current;
  const quote = getDailyQuote();
  const greeting = getGreeting();
  const level = getLevelFromPoints(profile?.points ?? 0);
  const xpProgress = getXpProgress(profile?.points ?? 0);

  useEffect(() => {
    if (!user) return;
    const u1 = subscribeToMoods(user.uid, setMoods);
    const u2 = subscribeToWeeklyTasks(user.uid, setTasks);
    return () => { u1(); u2(); };
  }, [user?.uid]);

  useEffect(() => {
    Animated.timing(xpAnim, {
      toValue: xpProgress,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [xpProgress]);

  const handleLogMood = async (value: number, label: string) => {
    if (!user) return;
    setLoggingMood(true);
    try {
      await logMood(user.uid, label, value, moodNote);
      const today = new Date().toDateString();
      if (profile?.lastCheckIn !== today) {
        await updateUserProfile(user.uid, {
          points: (profile?.points ?? 0) + 20,
          streak: (profile?.streak ?? 0) + 1,
          lastCheckIn: today,
        });
      }
      setShowMoodPicker(false);
      setMoodNote('');
    } finally {
      setLoggingMood(false);
    }
  };

  const upcomingTasks = tasks.filter(t => !t.completed).slice(0, 3);
  const lastMood = moods[0];

  // Simple bar chart using Views
  const chartData = moods.slice().reverse().slice(-7);
  const maxVal = 9;

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greetingText}>{greeting} 👋</Text>
            <Text style={styles.nameText}>
              {user.displayName?.split(' ')[0] ?? 'Friend'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <NotificationBell />
            <View style={styles.levelBadge}>
              <Text style={styles.levelText}>{t(lang, 'level')} {level}</Text>
              <Text style={styles.streakText}>{profile?.streak ?? 0} {t(lang, 'streak')} 🔥</Text>
            </View>
          </View>
        </View>

        {/* ── Quick Buttons ── */}
        <View style={styles.quickRow}>
          <Pressable style={[styles.quickBtn, styles.redBtn]} onPress={() => setShowSOS(true)}>
            <Ionicons name="warning-outline" size={14} color="#fff" />
            <Text style={styles.quickBtnText}>{t(lang, 'sos')}</Text>
          </Pressable>
          <Pressable style={[styles.quickBtn, styles.blueBtn]} onPress={() => setShowScreenTime(true)}>
            <Ionicons name="phone-portrait-outline" size={14} color="#fff" />
            <Text style={styles.quickBtnText}>{t(lang, 'trackScreenTime')}</Text>
          </Pressable>
        </View>

        {/* ── Daily Quote ── */}
        <View style={styles.quoteCard}>
          <Text style={styles.quotePill}>{t(lang, 'dailyPositivity')}</Text>
          <Text style={styles.quoteText}>"{quote.text}"</Text>
          {quote.author !== 'Unknown' && (
            <Text style={styles.quoteAuthor}>— {quote.author}</Text>
          )}
        </View>

        {/* ── Mood Check-in ── */}
        <Pressable style={styles.moodCard} onPress={() => setShowMoodPicker(true)}>
          <View style={styles.moodCardLeft}>
            <Text style={styles.moodSubtitle}>{t(lang, 'howFeeling')}</Text>
            <Text style={styles.moodTitle}>{t(lang, 'logMood')}</Text>
            <Text style={styles.moodXPHint}>{t(lang, 'checkInXP')}</Text>
          </View>
          <Text style={styles.moodEmoji}>
            {MOOD_EMOJIS.find(m => m.label === lastMood?.mood)?.emoji ?? '🌿'}
          </Text>
        </Pressable>

        {/* XP Bar */}
        <View style={styles.xpBarWrap}>
          <View style={styles.xpBarRow}>
            <Text style={styles.xpLabel}>{t(lang, 'level')} {level}</Text>
            <Text style={styles.xpLabel}>{xpProgress}/100 XP</Text>
          </View>
          <View style={styles.xpTrack}>
            <Animated.View
              style={[
                styles.xpFill,
                { width: xpAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) },
              ]}
            />
          </View>
        </View>

        {/* ── Mood Chart ── */}
        {chartData.length > 1 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📈 {t(lang, 'moodThisWeek')}</Text>
            <View style={styles.chartRow}>
              {chartData.map((m, i) => {
                const height = Math.max(((m.moodValue ?? 5) / maxVal) * 72, 8);
                const day = m.createdAt?.toDate
                  ? m.createdAt.toDate().toLocaleDateString('en-US', { weekday: 'short' })
                  : '?';
                return (
                  <View key={i} style={styles.chartBarWrap}>
                    <View style={styles.chartBarContainer}>
                      <View style={[styles.chartBar, { height }]} />
                    </View>
                    <Text style={styles.chartLabel}>{day}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* ── Quick Action Cards ── */}
        <View style={styles.gridRow}>
          {[
            { icon: 'sparkles-outline', label: t(lang, 'chatbot'),   sub: 'Talk to Bloom AI',       color: '#8b5cf6', shadow: '#8b5cf620', tab: 'Chatbot'   },
            { icon: 'people-outline',   label: t(lang, 'community'), sub: 'Connect with peers',      color: '#3b82f6', shadow: '#3b82f620', tab: 'Community' },
            { icon: 'checkbox-outline', label: t(lang, 'tasks'),     sub: `${upcomingTasks.length} pending`, color: '#f59e0b', shadow: '#f59e0b20', tab: 'Tasks'     },
            { icon: 'person-outline',   label: t(lang, 'profile'),   sub: `${t(lang, 'level')} ${level}`, color: '#ec4899', shadow: '#ec489920', tab: 'Profile'   },
          ].map(item => (
            <Pressable key={item.tab} style={[styles.actionCard, { backgroundColor: item.color }]}>
              <Ionicons name={item.icon as any} size={22} color="#fff" style={{ marginBottom: 8 }} />
              <Text style={styles.actionLabel}>{item.label}</Text>
              <Text style={styles.actionSub}>{item.sub}</Text>
            </Pressable>
          ))}
        </View>

        {/* ── Upcoming Tasks ── */}
        {upcomingTasks.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>{t(lang, 'upcomingTasks')}</Text>
              <Text style={styles.seeAll}>{t(lang, 'seeAll')}</Text>
            </View>
            {upcomingTasks.map(task => {
              const overdue = isOverdue(task.deadline) && !task.completed;
              return (
                <View key={task.id} style={styles.taskRow}>
                  <View style={[styles.taskDot, { backgroundColor: overdue ? THEME.colors.danger : THEME.colors.primary }]} />
                  <Text style={[styles.taskTitle, overdue && { color: THEME.colors.danger }]} numberOfLines={1}>
                    {task.title}
                  </Text>
                  {overdue && <Text style={styles.overduePill}>{t(lang, 'overdue')}</Text>}
                  {!overdue && !!task.deadline && <Text style={styles.taskDate}>{task.deadline}</Text>}
                </View>
              );
            })}
          </View>
        )}

        {/* ── Wellness Tips ── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🎥 {t(lang, 'wellnessTips')}</Text>
          {WELLNESS_TIPS.slice(0, 3).map(tip => (
            <Pressable
              key={tip.id}
              style={styles.tipRow}
              onPress={() => setSelectedTip(tip)}
            >
              <Text style={styles.tipEmoji}>{tip.icon}</Text>
              <View style={styles.tipText}>
                <Text style={styles.tipTitle}>{tip.title}</Text>
                <Text style={styles.tipDesc} numberOfLines={1}>{tip.description}</Text>
              </View>
              <Ionicons name="play-circle-outline" size={22} color={THEME.colors.danger} />
            </Pressable>
          ))}
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* ── Mood Picker Modal ── */}
      <Modal visible={showMoodPicker} transparent animationType="slide" onRequestClose={() => setShowMoodPicker(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowMoodPicker(false)}>
          <Pressable style={styles.moodSheet} onPress={e => e.stopPropagation()}>
            <Text style={styles.sheetTitle}>{t(lang, 'howFeeling')}</Text>
            <Text style={styles.sheetSubtitle}>Tap your mood to log it</Text>
            <View style={styles.emojiRow}>
              {MOOD_EMOJIS.map(m => (
                <Pressable
                  key={m.value}
                  style={[styles.emojiBtn, { backgroundColor: m.color }]}
                  onPress={() => handleLogMood(m.value, m.label)}
                  disabled={loggingMood}
                >
                  {loggingMood ? (
                    <ActivityIndicator size="small" color={THEME.colors.primary} />
                  ) : (
                    <>
                      <Text style={styles.emojiChar}>{m.emoji}</Text>
                      <Text style={styles.emojiLabel}>{t(lang, m.label)}</Text>
                    </>
                  )}
                </Pressable>
              ))}
            </View>
            <TextInput
              style={styles.noteInput}
              placeholder="Add a note (optional)..."
              placeholderTextColor={THEME.colors.gray400}
              value={moodNote}
              onChangeText={setMoodNote}
              multiline
            />
            <Pressable onPress={() => setShowMoodPicker(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>{t(lang, 'cancel')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── Wellness Tip Modal ── */}
      <Modal visible={!!selectedTip} transparent animationType="fade" onRequestClose={() => setSelectedTip(null)}>
        <Pressable style={styles.overlay} onPress={() => setSelectedTip(null)}>
          <Pressable style={styles.tipSheet} onPress={e => e.stopPropagation()}>
            {selectedTip && (
              <>
                <Text style={styles.tipModalEmoji}>{selectedTip.icon}</Text>
                <Text style={styles.tipModalTitle}>{selectedTip.title}</Text>
                <Text style={styles.tipModalDesc}>{selectedTip.description}</Text>
                <Pressable
                  style={styles.watchBtn}
                  onPress={() => { Linking.openURL(selectedTip.videoUrl); setSelectedTip(null); }}
                >
                  <Ionicons name="logo-youtube" size={20} color="#fff" />
                  <Text style={styles.watchBtnText}>{t(lang, 'watchOnYoutube')}</Text>
                </Pressable>
                <Pressable onPress={() => setSelectedTip(null)} style={styles.cancelBtn}>
                  <Text style={styles.cancelText}>{t(lang, 'maybeLater')}</Text>
                </Pressable>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* ── SOS Modal ── */}
      <Modal visible={showSOS} animationType="slide" onRequestClose={() => setShowSOS(false)}>
        <SOSScreen onClose={() => setShowSOS(false)} />
      </Modal>

      {/* ── Screen Time Modal ── */}
      <Modal visible={showScreenTime} animationType="slide" onRequestClose={() => setShowScreenTime(false)}>
        <ScreenTimeScreen onClose={() => setShowScreenTime(false)} />
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  scroll: { padding: THEME.spacing.xl, paddingTop: THEME.spacing.md },

  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: THEME.spacing.xl },
  greetingText: { fontSize: THEME.typography.fontSizes.sm, color: THEME.colors.gray400 },
  nameText: { fontSize: THEME.typography.fontSizes['2xl'], fontWeight: THEME.typography.fontWeights.bold, color: THEME.colors.gray900 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  levelBadge: { alignItems: 'flex-end' },
  levelText: { fontSize: THEME.typography.fontSizes.xs, fontWeight: THEME.typography.fontWeights.bold, color: THEME.colors.primary },
  streakText: { fontSize: THEME.typography.fontSizes.xs, color: THEME.colors.gray400 },

  quickRow: { flexDirection: 'row', gap: THEME.spacing.sm, marginBottom: THEME.spacing.lg },
  quickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: THEME.spacing.md, paddingVertical: THEME.spacing.sm, borderRadius: THEME.borderRadius.xl },
  redBtn: { backgroundColor: THEME.colors.danger, ...THEME.shadows.red },
  blueBtn: { backgroundColor: THEME.colors.info, ...THEME.shadows.blue },
  quickBtnText: { color: '#fff', fontSize: THEME.typography.fontSizes.sm, fontWeight: THEME.typography.fontWeights.bold },

  quoteCard: { backgroundColor: '#f5f3ff', borderColor: '#e9d5ff', borderWidth: 1, borderRadius: THEME.borderRadius['3xl'], padding: THEME.spacing.xl, marginBottom: THEME.spacing.lg },
  quotePill: { fontSize: 10, fontWeight: '700', color: '#7c3aed', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  quoteText: { fontSize: THEME.typography.fontSizes.sm, color: THEME.colors.gray800, fontStyle: 'italic', lineHeight: 20 },
  quoteAuthor: { fontSize: THEME.typography.fontSizes.xs, color: THEME.colors.gray400, marginTop: 6 },

  moodCard: { backgroundColor: THEME.colors.primary, borderRadius: THEME.borderRadius['3xl'], padding: THEME.spacing.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: THEME.spacing.sm, ...THEME.shadows.emerald },
  moodCardLeft: { flex: 1 },
  moodSubtitle: { fontSize: THEME.typography.fontSizes.sm, color: '#a7f3d0', marginBottom: 2 },
  moodTitle: { fontSize: THEME.typography.fontSizes.lg, fontWeight: THEME.typography.fontWeights.bold, color: '#fff' },
  moodXPHint: { fontSize: THEME.typography.fontSizes.xs, color: '#6ee7b7', marginTop: 2 },
  moodEmoji: { fontSize: 40 },

  xpBarWrap: { marginBottom: THEME.spacing.lg },
  xpBarRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  xpLabel: { fontSize: THEME.typography.fontSizes.xs, color: THEME.colors.gray500 },
  xpTrack: { backgroundColor: THEME.colors.gray200, height: 6, borderRadius: THEME.borderRadius.pill, overflow: 'hidden' },
  xpFill: { height: 6, backgroundColor: THEME.colors.primary, borderRadius: THEME.borderRadius.pill },

  card: { backgroundColor: THEME.colors.white, borderRadius: THEME.borderRadius['3xl'], padding: THEME.spacing.xl, marginBottom: THEME.spacing.lg, borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  cardTitle: { fontSize: THEME.typography.fontSizes.md, fontWeight: THEME.typography.fontWeights.bold, color: THEME.colors.gray900, marginBottom: THEME.spacing.md },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: THEME.spacing.md },
  seeAll: { fontSize: THEME.typography.fontSizes.xs, color: THEME.colors.primary, fontWeight: THEME.typography.fontWeights.bold },

  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 88 },
  chartBarWrap: { flex: 1, alignItems: 'center' },
  chartBarContainer: { height: 72, justifyContent: 'flex-end', width: '60%' },
  chartBar: { width: '100%', backgroundColor: THEME.colors.primary, borderRadius: 4, opacity: 0.8 },
  chartLabel: { fontSize: 8, color: THEME.colors.gray400, marginTop: 4 },

  gridRow: { flexDirection: 'row', flexWrap: 'wrap', gap: THEME.spacing.sm, marginBottom: THEME.spacing.lg },
  actionCard: { flex: 1, minWidth: '45%', borderRadius: THEME.borderRadius.xxl, padding: THEME.spacing.xl, ...THEME.shadows.medium },
  actionLabel: { fontSize: THEME.typography.fontSizes.sm, fontWeight: THEME.typography.fontWeights.bold, color: '#fff' },
  actionSub: { fontSize: THEME.typography.fontSizes.xs, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  taskRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: THEME.colors.gray50, borderRadius: THEME.borderRadius.xl, marginBottom: 6 },
  taskDot: { width: 8, height: 8, borderRadius: 4 },
  taskTitle: { flex: 1, fontSize: THEME.typography.fontSizes.sm, color: THEME.colors.gray700 },
  overduePill: { fontSize: 10, backgroundColor: THEME.colors.dangerLight, color: THEME.colors.danger, paddingHorizontal: 8, paddingVertical: 2, borderRadius: THEME.borderRadius.pill, fontWeight: '700' },
  taskDate: { fontSize: 10, color: THEME.colors.gray400 },

  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  tipEmoji: { fontSize: 24 },
  tipText: { flex: 1 },
  tipTitle: { fontSize: THEME.typography.fontSizes.sm, fontWeight: THEME.typography.fontWeights.semibold, color: THEME.colors.gray900 },
  tipDesc: { fontSize: THEME.typography.fontSizes.xs, color: THEME.colors.gray500 },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  moodSheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  sheetTitle: { fontSize: 20, fontWeight: '700', color: THEME.colors.gray900, textAlign: 'center', marginBottom: 4 },
  sheetSubtitle: { fontSize: 13, color: THEME.colors.gray400, textAlign: 'center', marginBottom: 20 },
  emojiRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  emojiBtn: { flex: 1, alignItems: 'center', marginHorizontal: 4, padding: 10, borderRadius: 16 },
  emojiChar: { fontSize: 26, marginBottom: 4 },
  emojiLabel: { fontSize: 10, fontWeight: '700', color: THEME.colors.gray700, textTransform: 'capitalize' },
  noteInput: { backgroundColor: THEME.colors.gray100, borderRadius: 16, padding: 12, fontSize: 14, color: THEME.colors.gray800, marginBottom: 12, minHeight: 60 },
  cancelBtn: { alignItems: 'center', paddingVertical: 10 },
  cancelText: { color: THEME.colors.gray400, fontWeight: '500' },

  tipSheet: { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40, alignItems: 'center' },
  tipModalEmoji: { fontSize: 48, marginBottom: 12 },
  tipModalTitle: { fontSize: 20, fontWeight: '700', color: THEME.colors.gray900, marginBottom: 8 },
  tipModalDesc: { fontSize: 14, color: THEME.colors.gray500, textAlign: 'center', marginBottom: 24 },
  watchBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.colors.danger, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 18, marginBottom: 8, ...THEME.shadows.red },
  watchBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
