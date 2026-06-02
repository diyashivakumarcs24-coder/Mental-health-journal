// BloomApp/src/screens/SignupScreen.tsx
// Create account screen

import React, { useState } from 'react';
import {
  View, Text, TextInput, Pressable, ActivityIndicator,
  StyleSheet, KeyboardAvoidingView, Platform, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { signUpWithEmail } from '../firebase/auth';
import { THEME } from '../theme';
import type { AuthStackParamList } from '../navigation';

type Nav = NativeStackNavigationProp<AuthStackParamList, 'Signup'>;

export default function SignupScreen() {
  const nav = useNavigation<Nav>();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSignUp = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signUpWithEmail(email, password, name);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.kav}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoWrap}>
              <Text style={styles.logoEmoji}>🌱</Text>
            </View>
            <Text style={styles.appName}>Join Bloom</Text>
            <Text style={styles.tagline}>Start your wellness journey today</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {/* Name */}
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={18} color={THEME.colors.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Your name"
                placeholderTextColor={THEME.colors.gray400}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                autoComplete="name"
              />
            </View>

            {/* Email */}
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={18} color={THEME.colors.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={THEME.colors.gray400}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
            </View>

            {/* Password */}
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={18} color={THEME.colors.gray400} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Password (min 6 chars)"
                placeholderTextColor={THEME.colors.gray400}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                autoComplete="new-password"
              />
              <Pressable onPress={() => setShowPass(p => !p)} style={styles.eyeBtn}>
                <Ionicons
                  name={showPass ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={THEME.colors.gray400}
                />
              </Pressable>
            </View>

            {/* Error */}
            {!!error && (
              <View style={styles.errorWrap}>
                <Ionicons name="alert-circle-outline" size={14} color={THEME.colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Create Account */}
            <Pressable
              style={[styles.primaryBtn, loading && styles.btnDisabled]}
              onPress={handleSignUp}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.primaryBtnText}>Create Account</Text>
              }
            </Pressable>

            {/* Divider */}
            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Sign In link */}
            <Pressable style={styles.secondaryBtn} onPress={() => nav.navigate('Login')}>
              <Text style={styles.secondaryBtnText}>
                Already have an account?{' '}
                <Text style={styles.linkText}>Sign In</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: THEME.colors.primaryLight,
  },
  kav: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: THEME.spacing.xl,
  },
  header: {
    alignItems: 'center',
    marginBottom: THEME.spacing['3xl'],
  },
  logoWrap: {
    width: 72,
    height: 72,
    backgroundColor: THEME.colors.primary,
    borderRadius: THEME.borderRadius.xxl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.md,
    ...THEME.shadows.emerald,
  },
  logoEmoji: {
    fontSize: 36,
  },
  appName: {
    fontSize: THEME.typography.fontSizes['3xl'],
    fontWeight: THEME.typography.fontWeights.bold,
    color: THEME.colors.gray900,
  },
  tagline: {
    fontSize: THEME.typography.fontSizes.sm,
    color: THEME.colors.gray500,
    marginTop: 4,
  },
  card: {
    backgroundColor: THEME.colors.white,
    borderRadius: THEME.borderRadius['4xl'],
    padding: THEME.spacing.xxl,
    ...THEME.shadows.medium,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.colors.gray100,
    borderRadius: THEME.borderRadius.xl,
    paddingHorizontal: THEME.spacing.md,
    marginBottom: THEME.spacing.md,
    height: 52,
  },
  inputIcon: {
    marginRight: THEME.spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: THEME.typography.fontSizes.base,
    color: THEME.colors.gray900,
  },
  eyeBtn: {
    padding: THEME.spacing.xs,
  },
  errorWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: THEME.spacing.md,
    backgroundColor: THEME.colors.dangerLight,
    borderRadius: THEME.borderRadius.md,
    padding: THEME.spacing.sm,
  },
  errorText: {
    color: THEME.colors.danger,
    fontSize: THEME.typography.fontSizes.sm,
    flex: 1,
  },
  primaryBtn: {
    backgroundColor: THEME.colors.gray900,
    borderRadius: THEME.borderRadius.xl,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: THEME.spacing.md,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: {
    color: THEME.colors.white,
    fontSize: THEME.typography.fontSizes.md,
    fontWeight: THEME.typography.fontWeights.bold,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: THEME.spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: THEME.colors.border,
  },
  dividerText: {
    marginHorizontal: THEME.spacing.sm,
    fontSize: THEME.typography.fontSizes.xs,
    color: THEME.colors.gray400,
  },
  secondaryBtn: {
    alignItems: 'center',
    paddingVertical: THEME.spacing.sm,
  },
  secondaryBtnText: {
    fontSize: THEME.typography.fontSizes.sm,
    color: THEME.colors.gray500,
  },
  linkText: {
    color: THEME.colors.primary,
    fontWeight: THEME.typography.fontWeights.bold,
  },
});
