// app/auth/signup.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Picker } from '@react-native-picker/picker';
import { useAuth } from '@/contexts/AuthContext';

const { width } = Dimensions.get('window');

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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState('');

  /* =======================
     Redirect if logged in
  ======================= */
  useEffect(() => {
    if (isAuthenticated) router.replace('/(tabs)');
  }, [isAuthenticated]);

  /* =======================
     Validation Functions
  ======================= */
  const validate = () => {
    let e: any = {};

    if (form.name.length < 2) e.name = 'Enter valid name';

    if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';

    if (form.phone.replace(/\D/g, '').length < 10)
      e.phone = 'Phone must be 10-15 digits';

    if (Number(form.age) < 13 || Number(form.age) > 120)
      e.age = 'Enter valid age';

    if (form.password.length < 6)
      e.password = 'Password must be 6+ chars';

    if (form.password !== form.confirmPassword)
      e.confirmPassword = 'Passwords do not match';

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* =======================
     Handle Signup
  ======================= */
  const handleSignUp = async () => {
    setServerError('');

    if (!validate()) return;

    const payload = {
      name: form.name,
      email: form.email,
      password: form.password,
      phone: form.phone,
      age: Number(form.age),
      gender: form.gender,
    };

    const result = await register(payload);

    if (!result.success) {
      if (result.message?.includes('exists'))
        setServerError('Email already registered');
      else if (result.message)
        setServerError(result.message);
      else
        setServerError('Signup failed. Try again');
    }
  };

  const update = (key: string, val: string) => {
    setForm(prev => ({ ...prev, [key]: val }));
  };

  /* =======================
     UI
  ======================= */

  return (
    <View style={{ flex: 1 }}>
      <StatusBar style="light" />

      <LinearGradient colors={['#6a11cb', '#2575fc']} style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={{ padding: 20 }}>

            {/* HEADER */}
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <Ionicons name="person-add" size={70} color="white" />
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Join the network</Text>
            </View>

            {/* SERVER ERROR */}
            {serverError ? (
              <Text style={styles.serverError}>{serverError}</Text>
            ) : null}

            {/* INPUTS */}

            <Input
              icon="person"
              placeholder="Full Name"
              value={form.name}
              onChangeText={(t) => update('name', t)}
              error={errors.name}
            />

            <Input
              icon="mail"
              placeholder="Email"
              value={form.email}
              onChangeText={(t) => update('email', t)}
              keyboardType="email-address"
              error={errors.email}
            />

            <Input
              icon="call"
              placeholder="Phone"
              value={form.phone}
              onChangeText={(t) => update('phone', t)}
              keyboardType="numeric"
              error={errors.phone}
            />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Input
                icon="calendar"
                placeholder="Age"
                value={form.age}
                onChangeText={(t) => update('age', t)}
                keyboardType="numeric"
                error={errors.age}
                style={{ flex: 1 }}
              />

              <View style={[styles.inputBox, { flex: 1 }]}>
                <Picker
                  selectedValue={form.gender}
                  onValueChange={(v) => update('gender', v)}
                >
                  <Picker.Item label="Male" value="male" />
                  <Picker.Item label="Female" value="female" />
                  <Picker.Item label="Other" value="other" />
                </Picker>
              </View>
            </View>

            <PasswordInput
              value={form.password}
              onChangeText={(t) => update('password', t)}
              show={showPassword}
              setShow={setShowPassword}
              placeholder="Password"
              error={errors.password}
            />

            <PasswordInput
              value={form.confirmPassword}
              onChangeText={(t) => update('confirmPassword', t)}
              show={showConfirmPassword}
              setShow={setShowConfirmPassword}
              placeholder="Confirm Password"
              error={errors.confirmPassword}
            />

            {/* BUTTON */}
            <TouchableOpacity
              disabled={isLoading}
              style={styles.button}
              onPress={handleSignUp}
            >
              <LinearGradient
                colors={['#ff416c', '#ff4b2b']}
                style={styles.btnGradient}
              >
                <Text style={styles.btnText}>
                  {isLoading ? 'Creating...' : 'Create Account'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* LOGIN LINK */}
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.login}>
                Already have account? Sign In
              </Text>
            </TouchableOpacity>

          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
}

/* =======================
   INPUT COMPONENT
======================= */
function Input({ icon, error, style, ...props }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={[styles.inputBox, style]}>
        <Ionicons name={icon} size={18} color="#777" />
        <TextInput style={styles.input} {...props} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/* =======================
   PASSWORD INPUT
======================= */
function PasswordInput({ value, onChangeText, show, setShow, placeholder, error }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={styles.inputBox}>
        <Ionicons name="lock-closed" size={18} color="#777" />
        <TextInput
          style={styles.input}
          secureTextEntry={!show}
          placeholder={placeholder}
          value={value}
          onChangeText={onChangeText}
        />
        <TouchableOpacity onPress={() => setShow(!show)}>
          <Ionicons name={show ? 'eye-off' : 'eye'} size={18} color="#777" />
        </TouchableOpacity>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/* =======================
   STYLES
======================= */
const styles = StyleSheet.create({
  title: {
    color: 'white',
    fontSize: 28,
    fontWeight: '700',
    marginTop: 10,
  },
  subtitle: {
    color: '#ddd',
    marginBottom: 20,
  },
  serverError: {
    color: '#ffb3b3',
    textAlign: 'center',
    marginBottom: 10,
  },
  inputBox: {
    backgroundColor: 'white',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
  },
  error: {
    color: '#ff4b4b',
    fontSize: 12,
    marginTop: 3,
    marginLeft: 5,
  },
  button: {
    marginTop: 10,
  },
  btnGradient: {
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  btnText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  login: {
    textAlign: 'center',
    color: 'white',
    marginTop: 20,
  },
});
