// BloomApp/src/screens/ChatbotScreen.tsx
// Bloom AI chatbot with Gemini, crisis detection, typing indicator

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, Animated, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { THEME } from '../theme';
import { t } from '../i18n';
import { getChatbotResponse, checkCrisis } from '../services/gemini';
import type { BotMessage } from '../types';

const INITIAL_MESSAGE: BotMessage = {
  role: 'model',
  text: "Hi! I'm Bloom 🌿 — your mental wellness companion. How are you feeling today? I'm here to listen and support you.",
};

const SUGGESTIONS = [
  "I'm feeling anxious",
  'Help me breathe',
  'I need motivation',
  "I can't sleep",
];

// Animated typing dots component
function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const anims = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(dot, { toValue: -6, duration: 300, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
        ]),
      ),
    );
    anims.forEach(a => a.start());
    return () => anims.forEach(a => a.stop());
  }, []);

  return (
    <View style={ts.typingWrap}>
      <View style={ts.aiAvatar}>
        <Text style={{ fontSize: 14 }}>🌿</Text>
      </View>
      <View style={ts.typingBubble}>
        <View style={ts.dotsRow}>
          {dots.map((dot, i) => (
            <Animated.View key={i} style={[ts.dot, { transform: [{ translateY: dot }] }]} />
          ))}
        </View>
      </View>
    </View>
  );
}

export default function ChatbotScreen() {
  const { user, profile, lang } = useAuth();
  const [messages, setMessages] = useState<BotMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [crisisAlert, setCrisisAlert] = useState<{ recommendedAction: string } | null>(null);
  const listRef = useRef<FlatList>(null);

  const scrollToBottom = () => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  useEffect(scrollToBottom, [messages, typing]);

  const send = async (text?: string) => {
    const msgText = (text ?? input).trim();
    if (!msgText || typing) return;
    setInput('');

    const updated: BotMessage[] = [...messages, { role: 'user', text: msgText }];
    setMessages(updated);
    setTyping(true);

    // Check for crisis in background
    checkCrisis(msgText).then(result => {
      if (result.isCrisis) setCrisisAlert(result);
    });

    const reply = await getChatbotResponse(updated, profile?.bio);
    setMessages(prev => [...prev, { role: 'model', text: reply }]);
    setTyping(false);
  };

  const renderMessage = ({ item, index }: { item: BotMessage; index: number }) => {
    const isUser = item.role === 'user';
    return (
      <View key={index} style={[ms.row, isUser ? ms.rowRight : ms.rowLeft]}>
        {!isUser && (
          <View style={ms.aiAvatar}>
            <Text style={{ fontSize: 14 }}>🌿</Text>
          </View>
        )}
        <View style={[ms.bubble, isUser ? ms.userBubble : ms.aiBubble]}>
          <Text style={[ms.bubbleText, isUser && { color: '#fff' }]}>{item.text}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={cs.safe}>
      {/* Header */}
      <View style={cs.header}>
        <View style={cs.headerAvatar}>
          <Ionicons name="sparkles" size={20} color="#fff" />
        </View>
        <View>
          <Text style={cs.headerTitle}>{t(lang, 'bloomAI')}</Text>
          <View style={cs.onlineRow}>
            <View style={cs.onlineDot} />
            <Text style={cs.onlineText}>{t(lang, 'alwaysHere')}</Text>
          </View>
        </View>
      </View>

      {/* Crisis Banner */}
      {crisisAlert && (
        <View style={cs.crisisBanner}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={cs.crisisTitle}>{t(lang, 'crisisTitle')}</Text>
            <Text style={cs.crisisBody}>{crisisAlert.recommendedAction}</Text>
            <Text style={cs.crisisHelpline}>988 (US) · iCall: 9152987821 (India)</Text>
          </View>
          <Pressable onPress={() => setCrisisAlert(null)}>
            <Ionicons name="close" size={18} color="#fff" />
          </Pressable>
        </View>
      )}

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          renderItem={renderMessage}
          contentContainerStyle={cs.messageList}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={typing ? <TypingDots /> : null}
          onContentSizeChange={scrollToBottom}
        />

        {/* Suggestion chips — shown only when chat is empty */}
        {messages.length <= 1 && !typing && (
          <View style={cs.chipsRow}>
            <ScrollViewH>
              {SUGGESTIONS.map(s => (
                <Pressable key={s} style={cs.chip} onPress={() => send(s)}>
                  <Text style={cs.chipText}>{s}</Text>
                </Pressable>
              ))}
            </ScrollViewH>
          </View>
        )}

        {/* Input bar */}
        <View style={cs.inputBar}>
          <TextInput
            style={cs.inputField}
            placeholder={t(lang, 'shareOnMind')}
            placeholderTextColor={THEME.colors.gray400}
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => send()}
            returnKeyType="send"
            multiline
          />
          <Pressable
            style={[cs.sendBtn, (!input.trim() || typing) && cs.sendBtnDisabled]}
            onPress={() => send()}
            disabled={!input.trim() || typing}
          >
            {typing
              ? <ActivityIndicator size="small" color="#fff" />
              : <Ionicons name="send" size={16} color="#fff" />
            }
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Inline horizontal scroll wrapper
function ScrollViewH({ children }: { children: React.ReactNode }) {
  const { ScrollView } = require('react-native');
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {children}
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const ts = StyleSheet.create({
  typingWrap: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginHorizontal: 16, marginBottom: 8 },
  aiAvatar: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center' },
  typingBubble: { backgroundColor: '#fff', borderRadius: 16, borderTopLeftRadius: 4, padding: 12, borderWidth: 1, borderColor: THEME.colors.border },
  dotsRow: { flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: THEME.colors.gray400 },
});

const ms = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', marginHorizontal: 16, marginBottom: 8, gap: 8 },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  aiAvatar: { width: 28, height: 28, borderRadius: 10, backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '75%', borderRadius: 18, padding: 12 },
  userBubble: { backgroundColor: THEME.colors.gray900, borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: THEME.colors.border, ...THEME.shadows.small },
  bubbleText: { fontSize: 14, color: THEME.colors.gray800, lineHeight: 20 },
});

const cs = StyleSheet.create({
  safe: { flex: 1, backgroundColor: THEME.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: THEME.colors.border },
  headerAvatar: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#7c3aed', alignItems: 'center', justifyContent: 'center', ...THEME.shadows.medium },
  headerTitle: { fontSize: 16, fontWeight: '700', color: THEME.colors.gray900 },
  onlineRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: THEME.colors.primary },
  onlineText: { fontSize: 11, color: THEME.colors.gray400 },

  crisisBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, margin: 12, backgroundColor: THEME.colors.danger, borderRadius: 16, padding: 14 },
  crisisTitle: { fontSize: 14, fontWeight: '700', color: '#fff', marginBottom: 2 },
  crisisBody: { fontSize: 12, color: 'rgba(255,255,255,0.9)' },
  crisisHelpline: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },

  messageList: { padding: 16, paddingBottom: 8 },

  chipsRow: { paddingVertical: 8 },

  chip: { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#fff', borderRadius: THEME.borderRadius.pill, borderWidth: 1, borderColor: THEME.colors.border },
  chipText: { fontSize: 12, color: THEME.colors.gray600 },

  inputBar: { flexDirection: 'row', gap: 8, padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: THEME.colors.border },
  inputField: { flex: 1, backgroundColor: THEME.colors.gray100, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 10, fontSize: 14, color: THEME.colors.gray800, maxHeight: 80 },
  sendBtn: { width: 40, height: 40, backgroundColor: THEME.colors.gray900, borderRadius: 12, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-end' },
  sendBtnDisabled: { opacity: 0.4 },
});
