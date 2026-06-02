// BloomApp/src/screens/SOSScreen.tsx
// SOS emergency screen — helplines + map placeholder

import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, StyleSheet, Linking, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { t } from '../i18n';
import { HELPLINES } from '../constants';

interface Props {
  onClose: () => void;
}

export default function SOSScreen({ onClose }: Props) {
  const { lang } = useAuth();
  const [tab, setTab] = useState<'helplines' | 'map'>('helplines');

  const callNumber = (number: string) => {
    const cleaned = number.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleaned}`);
  };

  const openMapsSearch = () => {
    const query = 'mental health hospitals nearby';
    const encoded = encodeURIComponent(query);
    if (Platform.OS === 'ios') {
      Linking.openURL(`maps://?q=${encoded}`);
    } else {
      Linking.openURL(`geo:0,0?q=${encoded}`);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Ionicons name="warning" size={20} color="#fff" />
          </View>
          <View>
            <Text style={styles.headerTitle}>{t(lang, 'sosTitle')}</Text>
            <Text style={styles.headerSubtitle}>{t(lang, 'sosSubtitle')}</Text>
          </View>
        </View>
        <Pressable onPress={onClose} style={styles.closeBtn}>
          <Ionicons name="close" size={18} color="#fff" />
        </Pressable>
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrap}>
        <View style={styles.tabs}>
          {(['helplines', 'map'] as const).map(tabKey => (
            <Pressable
              key={tabKey}
              style={[styles.tab, tab === tabKey && styles.tabActive]}
              onPress={() => setTab(tabKey)}
            >
              <Text style={[styles.tabText, tab === tabKey && styles.tabTextActive]}>
                {tabKey === 'helplines' ? `📞 ${t(lang, 'helplines')}` : `🗺️ ${t(lang, 'nearbyHelp')}`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Content */}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {tab === 'helplines' && (
          <View style={styles.helplinesWrap}>
            {HELPLINES.map(h => (
              <View key={h.number} style={styles.helplineCard}>
                <View style={styles.helplineLeft}>
                  <Text style={styles.helplineFlag}>{h.flag}</Text>
                  <View>
                    <Text style={styles.helplineName}>{h.name}</Text>
                    <Text style={styles.helplineNumber}>{h.number}</Text>
                  </View>
                </View>
                <Pressable
                  style={styles.callBtn}
                  onPress={() => callNumber(h.number)}
                >
                  <Ionicons name="call" size={14} color="#fff" />
                  <Text style={styles.callBtnText}>{t(lang, 'callNow')}</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {tab === 'map' && (
          <View style={styles.mapSection}>
            {/* Map placeholder — opens native maps app */}
            <View style={styles.mapPlaceholder}>
              <Text style={styles.mapEmoji}>🗺️</Text>
              <Text style={styles.mapTitle}>Find Nearby Support</Text>
              <Text style={styles.mapDesc}>
                {t(lang, 'sosMapPlaceholder')}
              </Text>
              <Pressable style={styles.openMapsBtn} onPress={openMapsSearch}>
                <Ionicons name="navigate-outline" size={18} color="#fff" />
                <Text style={styles.openMapsBtnText}>{t(lang, 'openInMaps')}</Text>
              </Pressable>
            </View>

            {/* Helpline reminder */}
            <View style={styles.reminderCard}>
              <Ionicons name="information-circle-outline" size={18} color={THEME.colors.info} />
              <Text style={styles.reminderText}>
                If you're in immediate danger, call emergency services (112 in India / 911 in USA).
              </Text>
            </View>

            {/* Quick call buttons */}
            <Text style={styles.quickTitle}>Quick Call</Text>
            {HELPLINES.slice(0, 3).map(h => (
              <Pressable
                key={h.number}
                style={styles.quickCallRow}
                onPress={() => callNumber(h.number)}
              >
                <Text style={styles.quickCallFlag}>{h.flag}</Text>
                <Text style={styles.quickCallName}>{h.name}</Text>
                <View style={styles.quickCallBtn}>
                  <Ionicons name="call" size={14} color={THEME.colors.danger} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },

  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: THEME.colors.danger, padding: 16, paddingTop: 20,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  headerIcon: { width: 40, height: 40, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 1 },
  closeBtn: { width: 36, height: 36, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, alignItems: 'center', justifyContent: 'center' },

  tabsWrap: { backgroundColor: '#fff', padding: 12, borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  tabs: { flexDirection: 'row', backgroundColor: THEME.colors.gray100, borderRadius: 14, padding: 3, gap: 3 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center' },
  tabActive: { backgroundColor: '#fff', ...THEME.shadows.small },
  tabText: { fontSize: 13, fontWeight: '600', color: THEME.colors.gray400 },
  tabTextActive: { color: THEME.colors.gray900 },

  content: { padding: 16 },

  helplinesWrap: { gap: 10 },
  helplineCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  helplineLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  helplineFlag: { fontSize: 24 },
  helplineName: { fontSize: 13, fontWeight: '600', color: THEME.colors.gray900 },
  helplineNumber: { fontSize: 12, color: THEME.colors.gray500 },
  callBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: THEME.colors.danger, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, ...THEME.shadows.red },
  callBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  mapSection: { gap: 14 },
  mapPlaceholder: { backgroundColor: '#fff', borderRadius: 20, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  mapEmoji: { fontSize: 60, marginBottom: 14 },
  mapTitle: { fontSize: 18, fontWeight: '700', color: THEME.colors.gray900, marginBottom: 8 },
  mapDesc: { fontSize: 13, color: THEME.colors.gray500, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  openMapsBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: THEME.colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16, ...THEME.shadows.emerald },
  openMapsBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  reminderCard: { flexDirection: 'row', gap: 10, backgroundColor: THEME.colors.infoLight, borderRadius: 14, padding: 14 },
  reminderText: { flex: 1, fontSize: 12, color: THEME.colors.info, lineHeight: 18 },

  quickTitle: { fontSize: 13, fontWeight: '700', color: THEME.colors.gray500, textTransform: 'uppercase', letterSpacing: 0.5 },
  quickCallRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: THEME.colors.border },
  quickCallFlag: { fontSize: 20 },
  quickCallName: { flex: 1, fontSize: 13, color: THEME.colors.gray700 },
  quickCallBtn: { width: 32, height: 32, backgroundColor: THEME.colors.dangerLight, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
