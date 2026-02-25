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
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function LoginScreen() {
  const { login, isLoading, error, isAuthenticated, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (isAuthenticated) router.replace('/(tabs)');
  }, [isAuthenticated]);

  useEffect(() => {
    if (error) {
      Alert.alert('Login Failed', error);
      clearError();
    }
  }, [error]);

  const handleLogin = async () => {
    Keyboard.dismiss();
    if (!email || !password) return Alert.alert('Error', 'Please fill in all fields');
    await login(email.trim().toLowerCase(), password);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <LinearGradient
        colors={[COLORS.deepBackground, '#000000']}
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
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>Sign in to continue.</Text>
            </View>

            <GlassSurface style={styles.card} intensity={40}>

              <GlassInput
                label="Email"
                icon="mail-outline"
                placeholder="name@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <GlassInput
                label="Password"
                icon="lock-closed-outline"
                placeholder="••••••••"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />

              <TouchableOpacity style={styles.forgotPass}>
                <Text style={styles.forgotPassText}>Forgot Password?</Text>
              </TouchableOpacity>

              <LiquidButton
                title="Sign In"
                onPress={handleLogin}
                loading={isLoading}
                style={styles.button}
              />

            </GlassSurface>

            <View style={styles.footer}>
              <Text style={styles.footerText}>New here? </Text>
              <TouchableOpacity onPress={() => router.push('/auth/signup')}>
                <Text style={styles.link}>Create Account</Text>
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
    justifyContent: 'center',
    paddingTop: 120,
  },
  card: {
    borderRadius: METRICS.radius.l,
    marginBottom: METRICS.spacing.l,
  },
  header: {
    marginBottom: METRICS.spacing.xl,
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
  button: {
    marginTop: METRICS.spacing.s,
  },
  forgotPass: {
    alignSelf: 'flex-end',
    marginBottom: METRICS.spacing.m,
  },
  forgotPassText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingBottom: 40,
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
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: COLORS.brightBlue,
    opacity: 0.1,
    top: -100,
    left: -100,
  },
  orb2: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: COLORS.hotPink,
    opacity: 0.1,
    bottom: -50,
    right: -50,
  }
});