// BloomApp/src/screens/JournalScreen.tsx
// PIN-locked journal using expo-secure-store for PIN hash storage

import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, Pressable, Modal, TextInput,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { t } from '../i18n';
import { hashPin, formatTimestamp } from '../utils';
import {
  subscribeToJournal, addJournalEntry, deleteJournalEntry,
} from '../firebase/firestore';
import type { JournalEntry } from '../types';

const PIN_SECURE_KEY = 'bloom_journal_pin_hash';

// ─── PIN Dot ──────────────────────────────────────────────────────────────────

function PinDot({ filled }: { filled: boolean }) {
  return (
    <View style={[styles.pinDot, filled && styles.pinDotFilled]} />
  );
}

export default function JournalScreen() {
  const { user, lang } = useAuth();
  const [unlocked, setUnlocked] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWrite, setShowWrite] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    SecureStore.getItemAsync(PIN_SECURE_KEY).then(val => setHasPin(!!val));
  }, []);

  useEffect(() => {
    if (!unlocked || !user) return;
    const unsub = subscribeToJournal(user.uid, (data) => {
      setEntries(data);
      setLoading(false);
    });
    return unsub;
  }, [unlocked, user?.uid]);

  const pressKey = (key: string) => {
    setPinError('');
    if (!hasPin) {
      if (pinInput.length < 4) {
        setPinInput(p => p + key);
      } else if (confirmInput.length < 4) {
        setConfirmInput(p => p + key);
      }
    } else {
      if (pinInput.length < 4) setPinInput(p => p + key);
    }
  };

  const pressBackspace = () => {
    setPinError('');
    if (!hasPin) {
      if (confirmInput.length > 0) setConfirmInput(p => p.slice(0, -1));
      else setPinInput(p => p.slice(0, -1));
    } else {
      setPinInput(p => p.slice(0, -1));
    }
  };

  // Auto-submit when pin/confirm reaches 4 digits
  useEffect(() => {
    if (!hasPin && pinInput.length === 4 && confirmInput.length === 4) {
      handleSetPin();
    } else if (hasPin && pinInput.length === 4) {
      handleUnlock();
    }
  }, [pinInput, confirmInput]);

  const handleSetPin = async () => {
    if (pinInput !== confirmInput) {
      setPinError(t(lang, 'pinMismatch'));
      setPinInput('');
      setConfirmInput('');
      return;
    }
    const hash = await hashPin(pinInput);
    await SecureStore.setItemAsync(PIN_SECURE_KEY, hash);
    setHasPin(true);
    setUnlocked(true);
    setPinInput('');
    setConfirmInput('');
  };

  const handleUnlock = async () => {
    const stored = await SecureStore.getItemAsync(PIN_SECURE_KEY);
    const hash = await hashPin(pinInput);
    if (hash === stored) {
      setUnlocked(true);
      setPinInput('');
      setPinError('');
    } else {
      setPinError(t(lang, 'wrongPin'));
      setPinInput('');
    }
  };

  const handleSave = async () => {
    if (!content.trim() || !user) return;
    setSaving(true);
    try {
      await addJournalEntry(user.uid, title, content.trim());
      setTitle('');
      setContent('');
      setShowWrite(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Entry', 'Delete this journal entry?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteJournalEntry(id) },
    ]);
  };

  // ── PIN Lock Screen ──────────────────────────────────────────────────────────

  if (!unlocked) {
    const setupPhase2 = !hasPin && pinInput.length === 4; // showing confirm
    const displayPin = setupPhase2 ? confirmInput : pinInput;

    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.lockScreen}>
          <View style={styles.lockIcon}>
            <Ionicons name="lock-closed" size={36} color="#d97706" />
          </View>
          <Text style={styles.lockTitle}>{t(lang, 'journal')}</Text>
          <Text style={styles.lockSubtitle}>
            {hasPin ? t(lang, 'enterPin') : setupPhase2 ? t(lang, 'confirmPin') : t(lang, 'setPin')}
          </Text>

          {/* PIN dots */}
          <View style={styles.pinDotsRow}>
            {[0, 1, 2, 3].map(i => (
              <PinDot key={i} filled={i < displayPin.length} />
            ))}
          </View>

          {!!pinError && <Text style={styles.pinError}>{pinError}</Text>}

          {/* Number pad */}
          <View style={styles.numPad}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
              <Pressable key={n} style={styles.numKey} onPress={() => pressKey(String(n))}>
                <Text style={styles.numKeyText}>{n}</Text>
              </Pressable>
            ))}
            <Pressable style={styles.numKey} onPress={pressBackspace}>
              <Ionicons name="backspace-outline" size={22} color={THEME.colors.gray600} />
            </Pressable>
            <Pressable style={styles.numKey} onPress={() => pressKey('0')}>
              <Text style={styles.numKeyText}>0</Text>
            </Pressable>
            {/* Empty cell placeholder */}
            <View style={styles.numKey} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Unlocked Journal ─────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Ionicons name="book-outline" size={20} color="#d97706" />
          </View>
          <View>
            <Text style={styles.headerTitle}>{t(lang, 'journal')}</Text>
            <Text style={styles.headerSub}>{entries.length} {t(lang, 'entries')}</Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable onPress={() => setUnlocked(false)} style={styles.lockBtn}>
            <Ionicons name="lock-closed-outline" size={16} color={THEME.colors.gray600} />
          </Pressable>
          <Pressable onPress={() => setShowWrite(true)} style={styles.writeBtn}>
            <Ionicons name="add" size={16} color="#fff" />
            <Text style={styles.writeBtnText}>{t(lang, 'writeEntry')}</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={THEME.colors.primary} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const expanded = expandedId === item.id;
            return (
              <Pressable
                style={styles.entryCard}
                onPress={() => setExpandedId(expanded ? null : item.id)}
              >
                <View style={styles.entryCardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.entryTitle}>{item.title}</Text>
                    <Text style={styles.entryDate}>{formatTimestamp(item.createdAt)}</Text>
                  </View>
                  <Pressable onPress={() => handleDelete(item.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={16} color={THEME.colors.gray300} />
                  </Pressable>
                </View>
                <Text style={styles.entryContent} numberOfLines={expanded ? undefined : 2}>
                  {item.content}
                </Text>
                {!expanded && item.content.length > 80 && (
                  <Text style={styles.readMore}>Read more...</Text>
                )}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="book-outline" size={40} color={THEME.colors.gray300} />
              <Text style={styles.emptyTitle}>{t(lang, 'noEntriesYet')}</Text>
              <Text style={styles.emptySub}>{t(lang, 'startWriting')}</Text>
            </View>
          }
        />
      )}

      {/* Write Entry Modal */}
      <Modal visible={showWrite} transparent animationType="slide" onRequestClose={() => setShowWrite(false)}>
        <Pressable style={styles.overlay} onPress={() => setShowWrite(false)}>
          <Pressable style={styles.writeSheet} onPress={e => e.stopPropagation()}>
            <View style={styles.writeHeader}>
              <Text style={styles.writeTitle}>{t(lang, 'newEntry')}</Text>
              <Pressable onPress={() => setShowWrite(false)}>
                <Ionicons name="close" size={20} color={THEME.colors.gray500} />
              </Pressable>
            </View>
            <TextInput
              style={styles.titleField}
              placeholder={t(lang, 'entryTitle')}
              placeholderTextColor={THEME.colors.gray400}
              value={title}
              onChangeText={setTitle}
            />
            <TextInput
              style={styles.contentField}
              placeholder={t(lang, 'entryContent')}
              placeholderTextColor={THEME.colors.gray400}
              value={content}
              onChangeText={setContent}
              multiline
              numberOfLines={6}
            />
            <View style={styles.writeActions}>
              <Pressable style={styles.wCancelBtn} onPress={() => setShowWrite(false)}>
                <Text style={styles.wCancelText}>{t(lang, 'cancel')}</Text>
              </Pressable>
              <Pressable
                style={[styles.wSaveBtn, (!content.trim() || saving) && styles.wSaveBtnDisabled]}
                onPress={handleSave}
                disabled={!content.trim() || saving}
              >
                {saving
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.wSaveText}>{t(lang, 'save')}</Text>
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

  // Lock screen
  lockScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  lockIcon: { width: 80, height: 80, backgroundColor: '#fef3c7', borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 16, ...THEME.shadows.small },
  lockTitle: { fontSize: 26, fontWeight: '700', color: THEME.colors.gray900, marginBottom: 4 },
  lockSubtitle: { fontSize: 14, color: THEME.colors.gray500, marginBottom: 28, textAlign: 'center' },
  pinDotsRow: { flexDirection: 'row', gap: 16, marginBottom: 16 },
  pinDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: THEME.colors.gray200 },
  pinDotFilled: { backgroundColor: THEME.colors.primary, transform: [{ scale: 1.1 }] },
  pinError: { color: THEME.colors.danger, fontSize: 13, marginBottom: 16 },
  numPad: { flexDirection: 'row', flexWrap: 'wrap', width: 240, gap: 10, marginTop: 8 },
  numKey: { width: 68, height: 60, backgroundColor: '#fff', borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  numKeyText: { fontSize: 22, fontWeight: '600', color: THEME.colors.gray800 },

  // Journal screen
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: { width: 40, height: 40, backgroundColor: '#fef3c7', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: THEME.colors.gray900 },
  headerSub: { fontSize: 11, color: THEME.colors.gray400 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lockBtn: { width: 36, height: 36, backgroundColor: THEME.colors.gray100, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  writeBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: THEME.colors.gray900, borderRadius: 12 },
  writeBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 16 },

  entryCard: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 20, padding: 16, marginBottom: 12, ...THEME.shadows.small },
  entryCardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 8 },
  entryTitle: { fontSize: 15, fontWeight: '700', color: THEME.colors.gray900 },
  entryDate: { fontSize: 10, color: THEME.colors.gray400, marginTop: 2 },
  entryContent: { fontSize: 13, color: THEME.colors.gray600, lineHeight: 19 },
  readMore: { fontSize: 12, color: THEME.colors.amber, marginTop: 4, fontWeight: '600' },

  empty: { alignItems: 'center', paddingVertical: 64 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: THEME.colors.gray500, marginTop: 12 },
  emptySub: { fontSize: 13, color: THEME.colors.gray400, marginTop: 4 },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  writeSheet: { backgroundColor: '#fffbeb', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 40 },
  writeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  writeTitle: { fontSize: 20, fontWeight: '700', color: THEME.colors.gray900 },
  titleField: { backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 14, borderWidth: 1, borderColor: '#fde68a', padding: 12, fontSize: 14, color: THEME.colors.gray800, marginBottom: 10 },
  contentField: { backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 14, borderWidth: 1, borderColor: '#fde68a', padding: 12, fontSize: 14, color: THEME.colors.gray800, minHeight: 140, textAlignVertical: 'top', marginBottom: 16 },
  writeActions: { flexDirection: 'row', gap: 12 },
  wCancelBtn: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: THEME.colors.gray100 },
  wCancelText: { fontSize: 14, fontWeight: '600', color: THEME.colors.gray500 },
  wSaveBtn: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: 14, backgroundColor: THEME.colors.amber },
  wSaveBtnDisabled: { opacity: 0.4 },
  wSaveText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});
