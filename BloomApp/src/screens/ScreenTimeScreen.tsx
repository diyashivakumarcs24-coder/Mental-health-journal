// BloomApp/src/screens/ScreenTimeScreen.tsx
// Screen time tracker — session timer, weekly chart, daily limit

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Pressable, StyleSheet, TextInput,
  ScrollView, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { t } from '../i18n';

const SESSION_KEY = 'bloom_session_start';
const HISTORY_KEY = 'bloom_screen_history';
const LIMIT_KEY = 'bloom_daily_limit';

interface DayData { day: string; minutes: number; }

interface Props { onClose: () => void; }

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function todayLabel() {
  return DAY_LABELS[new Date().getDay()];
}

export default function ScreenTimeScreen({ onClose }: Props) {
  const { lang } = useAuth();
  const [minutes, setMinutes] = useState(0);
  const [limit, setLimit] = useState(60);
  const [limitInput, setLimitInput] = useState('60');
  const [editLimit, setEditLimit] = useState(false);
  const [history, setHistory] = useState<DayData[]>([]);
  const ringAnim = useRef(new Animated.Value(0)).current;

  // Load persisted session start and daily limit
  useEffect(() => {
    const init = async () => {
      const storedLimit = await AsyncStorage.getItem(LIMIT_KEY);
      if (storedLimit) {
        const parsed = parseInt(storedLimit);
        if (!isNaN(parsed)) { setLimit(parsed); setLimitInput(storedLimit); }
      }

      let sessionStart = await AsyncStorage.getItem(SESSION_KEY);
      if (!sessionStart) {
        sessionStart = String(Date.now());
        await AsyncStorage.setItem(SESSION_KEY, sessionStart);
      }
      const elapsed = Math.floor((Date.now() - parseInt(sessionStart)) / 60000);
      setMinutes(elapsed);

      // Save today's usage to history
      const histRaw = await AsyncStorage.getItem(HISTORY_KEY);
      const hist: DayData[] = histRaw ? JSON.parse(histRaw) : [];
      const today = todayLabel();
      const idx = hist.findIndex(h => h.day === today);
      if (idx >= 0) hist[idx].minutes = elapsed;
      else hist.push({ day: today, minutes: elapsed });
      const trimmed = hist.slice(-7);
      await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(trimmed));
      setHistory(trimmed);
    };
    init();

    // Tick every 30 seconds
    const interval = setInterval(async () => {
      const sessionStart = await AsyncStorage.getItem(SESSION_KEY);
      if (!sessionStart) return;
      const elapsed = Math.floor((Date.now() - parseInt(sessionStart)) / 60000);
      setMinutes(elapsed);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Animate ring
  useEffect(() => {
    const pct = Math.min(minutes / Math.max(limit, 1), 1);
    Animated.timing(ringAnim, {
      toValue: pct,
      duration: 700,
      useNativeDriver: false,
    }).start();
  }, [minutes, limit]);

  const overLimit = minutes > limit;
  const pct = Math.min((minutes / Math.max(limit, 1)) * 100, 100);

  const saveLimit = async () => {
    const val = parseInt(limitInput);
    if (!isNaN(val) && val > 0) {
      setLimit(val);
      await AsyncStorage.setItem(LIMIT_KEY, String(val));
    }
    setEditLimit(false);
  };

  // Build full 7-day view
  const weekData = DAY_LABELS.map(day => {
    const found = history.find(h => h.day === day);
    return { day, minutes: found?.minutes ?? 0, isToday: day === todayLabel() };
  });
  const maxMin = Math.max(...weekData.map(d => d.minutes), limit, 1);

  // Ring circumference
  const RADIUS = 44;
  const CIRCUM = 2 * Math.PI * RADIUS;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIcon}>
              <Ionicons name="phone-portrait-outline" size={20} color="#fff" />
            </View>
            <View>
              <Text style={styles.headerTitle}>{t(lang, 'screenTime')}</Text>
              <Text style={styles.headerSub}>{t(lang, 'todayUsage')}</Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
        </View>

        {/* Ring + minutes */}
        <View style={styles.ringWrap}>
          <View style={styles.ringSvgWrap}>
            {/* SVG-like ring using a View trick */}
            <View style={[styles.ringOuter, overLimit && styles.ringOuterRed]}>
              <View style={styles.ringInner}>
                <Text style={[styles.ringMinutes, overLimit && { color: THEME.colors.danger }]}>
                  {minutes}
                </Text>
                <Text style={styles.ringUnit}>{t(lang, 'minutes')}</Text>
              </View>
            </View>
            {/* Progress arc overlay — simulated with border */}
            <View style={[
              styles.ringProgress,
              {
                borderColor: overLimit ? THEME.colors.danger : THEME.colors.info,
                borderTopColor: 'transparent',
                // Rotate to show progress (rough approximation)
                transform: [{ rotate: `${(pct / 100) * 360 - 90}deg` }],
              },
            ]} />
          </View>

          <View style={styles.ringInfo}>
            <Text style={styles.ringLabel}>
              {t(lang, 'minutesInApp')}
            </Text>
            {overLimit && (
              <Text style={styles.overLimitText}>
                {t(lang, 'overLimitBy')} {minutes - limit} min
              </Text>
            )}
            {/* Progress bar (simpler and more reliable than SVG ring) */}
            <View style={styles.barTrack}>
              <Animated.View
                style={[
                  styles.barFill,
                  {
                    backgroundColor: overLimit ? THEME.colors.danger : THEME.colors.info,
                    width: ringAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                  },
                ]}
              />
            </View>
            <Text style={styles.limitHint}>{t(lang, 'currentLimit')}: {limit} min</Text>
          </View>
        </View>

        {/* Weekly chart */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t(lang, 'thisWeek')}</Text>
          <View style={styles.chartRow}>
            {weekData.map(d => {
              const barHeight = Math.max((d.minutes / maxMin) * 72, 4);
              return (
                <View key={d.day} style={styles.barWrap}>
                  <View style={styles.barContainer}>
                    <View style={[
                      styles.bar,
                      { height: barHeight },
                      d.isToday && styles.barToday,
                    ]} />
                  </View>
                  <Text style={[styles.barLabel, d.isToday && { color: THEME.colors.info, fontWeight: '700' }]}>
                    {d.day}
                  </Text>
                  {d.minutes > 0 && (
                    <Text style={styles.barVal}>{d.minutes}m</Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* Daily limit */}
        <View style={styles.card}>
          <View style={styles.limitHeader}>
            <Text style={styles.cardTitle}>{t(lang, 'setDailyLimit')}</Text>
            <Pressable onPress={() => setEditLimit(e => !e)}>
              <Ionicons name={editLimit ? 'checkmark-circle-outline' : 'pencil-outline'} size={18} color={THEME.colors.info} />
            </Pressable>
          </View>
          {editLimit ? (
            <View style={styles.limitInputRow}>
              <TextInput
                style={styles.limitInput}
                value={limitInput}
                onChangeText={setLimitInput}
                keyboardType="numeric"
                maxLength={3}
              />
              <Text style={styles.limitUnit}>min / day</Text>
              <Pressable style={styles.limitSaveBtn} onPress={saveLimit}>
                <Text style={styles.limitSaveBtnText}>Set</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.limitDisplay}>
              {t(lang, 'currentLimit')}: <Text style={{ fontWeight: '700', color: THEME.colors.info }}>{limit} minutes</Text>
            </Text>
          )}
        </View>

        <Pressable style={styles.doneBtn} onPress={onClose}>
          <Text style={styles.doneBtnText}>Done</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  scroll: { paddingBottom: 32 },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: THEME.colors.info, padding: 16, paddingTop: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  headerIcon: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  closeBtn: { width: 36, height: 36, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  ringWrap: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 24, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  ringSvgWrap: { width: 100, height: 100, position: 'relative', alignItems: 'center', justifyContent: 'center' },
  ringOuter: { width: 96, height: 96, borderRadius: 48, borderWidth: 8, borderColor: THEME.colors.info + '30', alignItems: 'center', justifyContent: 'center' },
  ringOuterRed: { borderColor: THEME.colors.dangerLight },
  ringInner: { alignItems: 'center' },
  ringMinutes: { fontSize: 22, fontWeight: '800', color: THEME.colors.info },
  ringUnit: { fontSize: 10, color: THEME.colors.gray400 },
  ringProgress: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 8 },
  ringInfo: { flex: 1 },
  ringLabel: { fontSize: 13, color: THEME.colors.gray600, marginBottom: 8 },
  overLimitText: { fontSize: 12, color: THEME.colors.danger, fontWeight: '600', marginBottom: 6 },
  barTrack: { backgroundColor: THEME.colors.gray200, height: 8, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  barFill: { height: 8, borderRadius: 4 },
  limitHint: { fontSize: 11, color: THEME.colors.gray400 },

  card: { margin: 16, marginBottom: 0, backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  cardTitle: { fontSize: 14, fontWeight: '700', color: THEME.colors.gray900, marginBottom: 12 },

  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 96 },
  barWrap: { flex: 1, alignItems: 'center' },
  barContainer: { height: 72, justifyContent: 'flex-end', width: '65%' },
  bar: { width: '100%', backgroundColor: THEME.colors.gray200, borderRadius: 4 },
  barToday: { backgroundColor: THEME.colors.info },
  barLabel: { fontSize: 9, color: THEME.colors.gray400, marginTop: 4 },
  barVal: { fontSize: 8, color: THEME.colors.gray400, marginTop: 1 },

  limitHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  limitInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  limitInput: { width: 64, backgroundColor: THEME.colors.gray100, borderRadius: 10, padding: 8, fontSize: 16, fontWeight: '700', color: THEME.colors.gray900, textAlign: 'center' },
  limitUnit: { fontSize: 13, color: THEME.colors.gray500 },
  limitSaveBtn: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: THEME.colors.info, borderRadius: 10 },
  limitSaveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  limitDisplay: { fontSize: 14, color: THEME.colors.gray600 },

  doneBtn: { margin: 16, marginTop: 20, backgroundColor: THEME.colors.gray900, borderRadius: 16, padding: 16, alignItems: 'center' },
  doneBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
