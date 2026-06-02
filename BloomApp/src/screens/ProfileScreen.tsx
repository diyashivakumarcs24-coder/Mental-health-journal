// BloomApp/src/screens/ProfileScreen.tsx
// User profile with XP, streaks, mood history chart, bio/goals editing

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, ScrollView, Pressable, TextInput, Modal,
  StyleSheet, Animated, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { THEME } from '../theme';
import { t } from '../i18n';
import { getLevelFromPoints, getXpProgress } from '../utils';
import { subscribeToMoods, updateUserProfile } from '../firebase/firestore';
import { signOut } from '../firebase/auth';
import type { MoodEntry } from '../types';
import SOSScreen from './SOSScreen';
import JournalScreen from './JournalScreen';

// Editable field component
function EditableField({
  label,
  value,
  placeholder,
  onSave,
}: { label: string; value: string; placeholder: string; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);

  return (
    <View style={ef.wrap}>
      <View style={ef.labelRow}>
        <Text style={ef.label}>{label}</Text>
        <Pressable onPress={() => { setEditing(!editing); setText(value); }}>
          <Ionicons name={editing ? 'checkmark-circle-outline' : 'pencil-outline'} size={16} color={THEME.colors.primary} />
        </Pressable>
      </View>
      {editing ? (
        <View style={ef.inputRow}>
          <TextInput
            style={ef.input}
            value={text}
            onChangeText={setText}
            placeholder={placeholder}
            placeholderTextColor={THEME.colors.gray400}
            multiline
            autoFocus
          />
          <Pressable
            style={ef.saveBtn}
            onPress={() => { onSave(text); setEditing(false); }}
          >
            <Text style={ef.saveBtnText}>Save</Text>
          </Pressable>
        </View>
      ) : (
        <Text style={ef.value}>{value || placeholder}</Text>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const { user, profile, lang, refreshProfile, setLang } = useAuth();
  const { setShowSOS } = useApp();
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [signingOut, setSigningOut] = useState(false);
  const [showSOS, setShowSOSModal] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [showLangPicker, setShowLangPicker] = useState(false);
  const xpAnim = useRef(new Animated.Value(0)).current;

  const level = getLevelFromPoints(profile?.points ?? 0);
  const xpProgress = getXpProgress(profile?.points ?? 0);

  useEffect(() => {
    if (!user) return;
    return subscribeToMoods(user.uid, setMoods);
  }, [user?.uid]);

  useEffect(() => {
    Animated.timing(xpAnim, { toValue: xpProgress, duration: 600, useNativeDriver: false }).start();
  }, [xpProgress]);

  const handleSaveBio = async (bio: string) => {
    if (!user) return;
    await updateUserProfile(user.uid, { bio });
    await refreshProfile();
  };

  const handleSaveGoals = async (goals: string) => {
    if (!user) return;
    await updateUserProfile(user.uid, { goals });
    await refreshProfile();
  };

  const handleSignOut = () => {
    Alert.alert(t(lang, 'signOut'), 'Are you sure you want to sign out?', [
      { text: t(lang, 'cancel'), style: 'cancel' },
      { text: t(lang, 'signOut'), style: 'destructive', onPress: async () => {
        setSigningOut(true);
        try { await signOut(); } finally { setSigningOut(false); }
      }},
    ]);
  };

  // Mind Garden plant based on level
  const plant = level < 2 ? '🌱' : level < 5 ? '🌿' : '🌳';
  const plantLabel = level < 2 ? 'Seedling' : level < 5 ? 'Sapling' : 'Tree';

  // Mood chart data (last 7)
  const chartData = moods.slice().reverse().slice(-7);
  const maxVal = 9;

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>
              {(user.displayName || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <Text style={styles.displayName}>{user.displayName}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.levelBadge}>
              <Text style={styles.levelBadgeText}>{t(lang, 'level')} {level}</Text>
            </View>
            <View style={styles.streakBadge}>
              <Text style={styles.streakBadgeText}>{profile?.streak ?? 0} {t(lang, 'streak')} 🔥</Text>
            </View>
          </View>
          {/* XP bar */}
          <View style={styles.xpSection}>
            <View style={styles.xpLabelRow}>
              <Text style={styles.xpLabel}>{xpProgress}/100 XP to Level {level + 1}</Text>
            </View>
            <View style={styles.xpTrack}>
              <Animated.View
                style={[styles.xpFill, {
                  width: xpAnim.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
                }]}
              />
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { label: t(lang, 'checkIns'), value: moods.length },
            { label: t(lang, 'points'), value: profile?.points ?? 0 },
            { label: t(lang, 'level'), value: level },
          ].map(stat => (
            <View key={stat.label} style={styles.statCard}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Mind Garden */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t(lang, 'mindGarden')} 🌿</Text>
          <View style={styles.gardenWrap}>
            <Text style={styles.plantEmoji}>{plant}</Text>
            <View>
              <Text style={styles.plantLabel}>{plantLabel}</Text>
              <Text style={styles.plantHint}>Keep checking in to grow your plant!</Text>
            </View>
          </View>
        </View>

        {/* Mood History Chart */}
        {chartData.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{t(lang, 'moodHistory')}</Text>
            <View style={styles.chartRow}>
              {chartData.map((m, i) => {
                const h = Math.max(((m.moodValue ?? 5) / maxVal) * 60, 6);
                const day = m.createdAt?.toDate
                  ? m.createdAt.toDate().toLocaleDateString('en-US', { weekday: 'short' })
                  : '?';
                return (
                  <View key={i} style={styles.chartBarWrap}>
                    <View style={[styles.chartBar, { height: h }]} />
                    <Text style={styles.chartDay}>{day}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Bio & Goals */}
        <View style={styles.card}>
          <EditableField
            label={t(lang, 'bio')}
            value={profile?.bio ?? ''}
            placeholder={t(lang, 'editBio')}
            onSave={handleSaveBio}
          />
          <View style={styles.divider} />
          <EditableField
            label={t(lang, 'goals')}
            value={profile?.goals ?? ''}
            placeholder={t(lang, 'editGoals')}
            onSave={handleSaveGoals}
          />
        </View>

        {/* Language Selector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t(lang, 'language')}</Text>
          <View style={styles.langRow}>
            {([['en', 'English', '🇬🇧'], ['hi', 'हिंदी', '🇮🇳'], ['kn', 'ಕನ್ನಡ', '🇮🇳']] as const).map(([code, name, flag]) => (
              <Pressable
                key={code}
                style={[styles.langBtn, lang === code && styles.langBtnActive]}
                onPress={() => setLang(code as any)}
              >
                <Text style={styles.langFlag}>{flag}</Text>
                <Text style={[styles.langName, lang === code && { color: THEME.colors.primary, fontWeight: '700' }]}>
                  {name}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Quick Links */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t(lang, 'quickLinks')}</Text>
          <Pressable style={styles.linkRow} onPress={() => setShowJournal(true)}>
            <Ionicons name="book-outline" size={18} color={THEME.colors.amber} />
            <Text style={styles.linkText}>{t(lang, 'journal')}</Text>
            <Ionicons name="chevron-forward" size={16} color={THEME.colors.gray300} />
          </Pressable>
          <Pressable style={styles.linkRow} onPress={() => setShowSOSModal(true)}>
            <Ionicons name="warning-outline" size={18} color={THEME.colors.danger} />
            <Text style={styles.linkText}>{t(lang, 'sos')}</Text>
            <Ionicons name="chevron-forward" size={16} color={THEME.colors.gray300} />
          </Pressable>
        </View>

        {/* Sign Out */}
        <Pressable style={styles.signOutBtn} onPress={handleSignOut} disabled={signingOut}>
          {signingOut
            ? <ActivityIndicator color={THEME.colors.danger} />
            : <>
                <Ionicons name="log-out-outline" size={18} color={THEME.colors.danger} />
                <Text style={styles.signOutText}>{t(lang, 'signOut')}</Text>
              </>
          }
        </Pressable>

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* SOS Modal */}
      <Modal visible={showSOS} animationType="slide" onRequestClose={() => setShowSOSModal(false)}>
        <SOSScreen onClose={() => setShowSOSModal(false)} />
      </Modal>

      {/* Journal Modal */}
      <Modal visible={showJournal} animationType="slide" onRequestClose={() => setShowJournal(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: THEME.colors.background }}>
          <Pressable style={styles.modalCloseRow} onPress={() => setShowJournal(false)}>
            <Ionicons name="close" size={22} color={THEME.colors.gray600} />
          </Pressable>
          <JournalScreen />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const ef = StyleSheet.create({
  wrap: { paddingVertical: 8 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '700', color: THEME.colors.gray500, textTransform: 'uppercase', letterSpacing: 0.5 },
  value: { fontSize: 14, color: THEME.colors.gray600, lineHeight: 20 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: THEME.colors.gray100, borderRadius: 12, padding: 10, fontSize: 14, color: THEME.colors.gray800 },
  saveBtn: { paddingHorizontal: 16, paddingVertical: 10, backgroundColor: THEME.colors.primary, borderRadius: 12 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  scroll: { padding: THEME.spacing.xl },

  profileCard: { backgroundColor: THEME.colors.primary, borderRadius: 28, padding: THEME.spacing.xxl, alignItems: 'center', marginBottom: THEME.spacing.lg, ...THEME.shadows.emerald },
  avatarCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.3)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  avatarText: { fontSize: 30, color: '#fff', fontWeight: '700' },
  displayName: { fontSize: 22, fontWeight: '700', color: '#fff', marginBottom: 2 },
  email: { fontSize: 13, color: '#a7f3d0', marginBottom: 12 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  levelBadge: { paddingHorizontal: 14, paddingVertical: 5, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 99 },
  levelBadgeText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  streakBadge: { paddingHorizontal: 14, paddingVertical: 5, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 99 },
  streakBadgeText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  xpSection: { width: '100%' },
  xpLabelRow: { alignItems: 'flex-end', marginBottom: 4 },
  xpLabel: { fontSize: 11, color: '#a7f3d0' },
  xpTrack: { backgroundColor: 'rgba(255,255,255,0.2)', height: 6, borderRadius: 99, overflow: 'hidden' },
  xpFill: { height: 6, backgroundColor: '#fff', borderRadius: 99 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: THEME.spacing.lg },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  statValue: { fontSize: 22, fontWeight: '800', color: THEME.colors.gray900 },
  statLabel: { fontSize: 10, color: THEME.colors.gray400, marginTop: 2, textAlign: 'center' },

  card: { backgroundColor: '#fff', borderRadius: 20, padding: THEME.spacing.xl, marginBottom: THEME.spacing.lg, borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  cardTitle: { fontSize: 15, fontWeight: '700', color: THEME.colors.gray900, marginBottom: 12 },
  divider: { height: 1, backgroundColor: THEME.colors.borderLight, marginVertical: 12 },

  gardenWrap: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  plantEmoji: { fontSize: 48 },
  plantLabel: { fontSize: 18, fontWeight: '700', color: THEME.colors.gray800 },
  plantHint: { fontSize: 12, color: THEME.colors.gray400, marginTop: 2 },

  chartRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 70 },
  chartBarWrap: { flex: 1, alignItems: 'center' },
  chartBar: { width: '60%', backgroundColor: THEME.colors.primary, borderRadius: 4, opacity: 0.8 },
  chartDay: { fontSize: 8, color: THEME.colors.gray400, marginTop: 4 },

  langRow: { flexDirection: 'row', gap: 8 },
  langBtn: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: THEME.colors.border, backgroundColor: THEME.colors.gray50 },
  langBtnActive: { borderColor: THEME.colors.primary, backgroundColor: THEME.colors.primaryLight },
  langFlag: { fontSize: 18 },
  langName: { fontSize: 11, color: THEME.colors.gray600 },

  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: THEME.colors.borderLight },
  linkText: { flex: 1, fontSize: 14, color: THEME.colors.gray700 },

  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 16, backgroundColor: THEME.colors.dangerLight, borderRadius: 16, marginBottom: 8 },
  signOutText: { color: THEME.colors.danger, fontWeight: '700', fontSize: 15 },

  modalCloseRow: { padding: 16, alignItems: 'flex-end' },
});
