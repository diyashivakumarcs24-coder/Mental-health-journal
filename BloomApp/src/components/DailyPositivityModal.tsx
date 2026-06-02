// BloomApp/src/components/DailyPositivityModal.tsx
// Daily positivity popup — shown once per calendar day after login

import React, { useRef, useEffect } from 'react';
import {
  Modal, View, Text, Pressable, StyleSheet, Animated,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { t } from '../i18n';
import { getDailyQuote } from '../utils';
import { THEME } from '../theme';

export default function DailyPositivityModal() {
  const { showPositivity, dismissPositivity } = useApp();
  const { lang } = useAuth();
  const quote = getDailyQuote();

  // Gentle bounce animation for the flower
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!showPositivity) return;
    Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: -10, duration: 700, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 700, useNativeDriver: true }),
      ]),
    ).start();
    return () => bounce.stopAnimation();
  }, [showPositivity]);

  return (
    <Modal
      visible={showPositivity}
      transparent
      animationType="fade"
      onRequestClose={dismissPositivity}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Background decoration blobs */}
          <View style={styles.blobTR} />
          <View style={styles.blobBL} />

          <Animated.Text
            style={[styles.flowerEmoji, { transform: [{ translateY: bounce }] }]}
          >
            🌿
          </Animated.Text>

          <Text style={styles.pillText}>{t(lang, 'dailyPositivity')}</Text>

          <Text style={styles.quoteText}>"{quote.text}"</Text>

          {quote.author !== 'Unknown' && (
            <Text style={styles.authorText}>— {quote.author}</Text>
          )}

          <Pressable style={styles.cta} onPress={dismissPositivity}>
            <Text style={styles.ctaText}>{t(lang, 'continueCta')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: THEME.colors.primary,
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    overflow: 'hidden',
    ...THEME.shadows.emerald,
  },
  blobTR: {
    position: 'absolute',
    top: -32,
    right: -32,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  blobBL: {
    position: 'absolute',
    bottom: -24,
    left: -24,
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  flowerEmoji: {
    fontSize: 56,
    marginBottom: 8,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#a7f3d0',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 16,
  },
  quoteText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
    lineHeight: 26,
    marginBottom: 10,
  },
  authorText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 28,
  },
  cta: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 32,
    paddingVertical: 15,
    width: '100%',
    alignItems: 'center',
    ...THEME.shadows.medium,
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.colors.primary,
  },
});
