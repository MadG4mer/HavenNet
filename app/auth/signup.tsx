import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Keyboard,
  Dimensions,
  Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { COLORS, METRICS, TYPOGRAPHY } from '@/constants/Theme';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { GlassInput } from '@/components/ui/GlassInput';
import { LiquidButton } from '@/components/ui/LiquidButton';
import { GenderSelector } from '@/components/ui/GenderSelector';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function SignUpScreen() {
  const { register, isLoading, isAuthenticated } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: '',
    gender: 'male',
    phone: '',
  });

  const [errors, setErrors] = useState<any>({});
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    if (isAuthenticated) router.replace('/(tabs)');
  }, [isAuthenticated]);

  const validate = () => {
    let e: any = {};
    if (form.name.length < 2) e.name = 'Name too short';
    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Invalid phone';
    if (Number(form.age) < 13 || Number(form.age) > 120) e.age = 'Invalid age';
    if (form.password.length < 6) e.password = 'Min 6 chars';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Mismatch';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignUp = async () => {
    Keyboard.dismiss();
    setServerError('');
    if (!validate()) return;

    const result = await register({
      ...form,
      email: form.email.trim().toLowerCase(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      age: Number(form.age),
    });

    if (!result.success) {
      setServerError(result.message || 'Signup failed');
    }
  };

  const update = (key: string, val: string) => {
    setForm(prev => ({ ...prev, [key]: val }));
    if (errors[key]) setErrors((prev: any) => ({ ...prev, [key]: null }));
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Background with deep liquid gradient */}
      <LinearGradient
        colors={[COLORS.deepBackground, '#1a0b2e', '#000']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      <View style={styles.orb1} />
      <View style={styles.orb2} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(800).springify()}>
            <View style={styles.header}>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Join the future of connection.</Text>
            </View>

            <GlassSurface style={styles.card} intensity={40}>
              {serverError ? (
                <Text style={styles.serverError}>{serverError}</Text>
              ) : null}

              <GlassInput
                label="Full Name"
                icon="person-outline"
                placeholder="John Doe"
                value={form.name}
                onChangeText={(t) => update('name', t)}
                error={errors.name}
              />

              <GlassInput
                label="Email"
                icon="mail-outline"
                placeholder="name@example.com"
                value={form.email}
                onChangeText={(t) => update('email', t)}
                keyboardType="email-address"
                error={errors.email}
                autoCapitalize="none"
              />

              <GlassInput
                label="Phone"
                icon="call-outline"
                placeholder="1234567890"
                value={form.phone}
                onChangeText={(t) => update('phone', t)}
                keyboardType="numeric"
                error={errors.phone}
              />

              <View style={styles.row}>
                <View style={{ flex: 0.4, marginRight: 12 }}>
                  <GlassInput
                    label="Age"
                    icon="calendar-outline"
                    placeholder="25"
                    value={form.age}
                    onChangeText={(t) => update('age', t)}
                    keyboardType="numeric"
                    error={errors.age}
                  />
                </View>
                <View style={{ flex: 0.6 }}>
                  <GenderSelector
                    value={form.gender}
                    onChange={(v) => update('gender', v)}
                  />
                </View>
              </View>

              <GlassInput
                label="Password"
                icon="lock-closed-outline"
                placeholder="••••••••"
                secureTextEntry
                value={form.password}
                onChangeText={(t) => update('password', t)}
                error={errors.password}
              />

              <GlassInput
                label="Confirm Password"
                icon="lock-closed-outline"
                placeholder="••••••••"
                secureTextEntry
                value={form.confirmPassword}
                onChangeText={(t) => update('confirmPassword', t)}
                error={errors.confirmPassword}
              />

              <LiquidButton
                title="Sign Up"
                onPress={handleSignUp}
                loading={isLoading}
                style={styles.button}
              />

            </GlassSurface>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.link}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.deepBackground,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: METRICS.padding,
    paddingTop: 80,
    paddingBottom: 40,
  },
  card: {
    borderRadius: METRICS.radius.l,
    marginBottom: METRICS.spacing.l,
  },
  header: {
    marginBottom: METRICS.spacing.l,
    paddingHorizontal: 10,
  },
  title: {
    ...TYPOGRAPHY.h1,
    marginBottom: 8,
    color: '#fff',
  },
  subtitle: {
    ...TYPOGRAPHY.bodyLarge,
    color: COLORS.textSecondary,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 0,
  },
  button: {
    marginTop: METRICS.spacing.s,
  },
  serverError: {
    color: COLORS.error,
    textAlign: 'center',
    marginBottom: METRICS.spacing.m,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 40,
    marginTop: 20,
  },
  footerText: {
    color: COLORS.textSecondary,
  },
  link: {
    color: COLORS.electricCyan,
    fontWeight: 'bold',
  },
  orb1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.neonViolet,
    opacity: 0.15,
    top: -50,
    right: -100,
    transform: [{ scale: 1.5 }],
  },
  orb2: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: COLORS.electricCyan,
    opacity: 0.1,
    bottom: 100,
    left: -80,
  }
});
