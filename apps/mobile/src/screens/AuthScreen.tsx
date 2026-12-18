import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { isFirebaseConfigured } from '../config/firebase';
import { useTheme } from '../theme/ThemeContext';
import type { UserRole } from '../types';

export function AuthScreen() {
  const { colors } = useTheme();
  const { signIn, register, enterDemoMode } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('Customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [gstNumber, setGstNumber] = useState('');
  const [referredBy, setReferredBy] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing fields', 'Please enter email and password.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        if (!name.trim() || !phone.trim()) {
          Alert.alert('Missing fields', 'Please enter your name and phone.');
          setSubmitting(false);
          return;
        }
        await register({
          name,
          email,
          password,
          phone,
          role,
          businessName: role === 'Dealer' ? businessName : undefined,
          gstNumber: role === 'Dealer' ? gstNumber : undefined,
          referredBy,
        });
      }
    } catch (err) {
      Alert.alert(
        'Authentication Error',
        err instanceof Error ? err.message : 'Unable to authenticate'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.brand}>
          <View style={[styles.logoBox, { backgroundColor: colors.primary }]}>
            <Ionicons name="water" size={32} color="#fff" />
          </View>
          <Text style={[styles.brandName, { color: colors.text }]}>
            Califnco AquaPure
          </Text>
          <Text style={[styles.brandSub, { color: colors.textMuted }]}>
            Pure Water Systems • Customer &amp; Dealer Portal
          </Text>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.tabRow}>
            <TouchableOpacity
              onPress={() => setMode('login')}
              style={[
                styles.tab,
                mode === 'login' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'login' ? '#fff' : colors.textMuted },
                ]}
              >
                Sign In
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setMode('register')}
              style={[
                styles.tab,
                mode === 'register' && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: mode === 'register' ? '#fff' : colors.textMuted },
                ]}
              >
                Register
              </Text>
            </TouchableOpacity>
          </View>

          {mode === 'register' && (
            <>
              <Text style={[styles.label, { color: colors.textMuted }]}>
                Account Role
              </Text>
              <View style={styles.roleRow}>
                {(['Customer', 'Dealer'] as UserRole[]).map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setRole(r)}
                    style={[
                      styles.roleBtn,
                      {
                        borderColor:
                          role === r ? colors.primary : colors.border,
                        backgroundColor:
                          role === r ? colors.primarySoft : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontWeight: '700',
                        color: role === r ? colors.primary : colors.textMuted,
                      }}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                placeholder="Full Name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                style={[
                  styles.input,
                  { color: colors.text, borderColor: colors.border },
                ]}
              />
              <TextInput
                placeholder="Phone (+91...)"
                placeholderTextColor={colors.textMuted}
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                style={[
                  styles.input,
                  { color: colors.text, borderColor: colors.border },
                ]}
              />

              {role === 'Dealer' && (
                <>
                  <TextInput
                    placeholder="Business / Shop Name"
                    placeholderTextColor={colors.textMuted}
                    value={businessName}
                    onChangeText={setBusinessName}
                    style={[
                      styles.input,
                      { color: colors.text, borderColor: colors.border },
                    ]}
                  />
                  <TextInput
                    placeholder="GST Number (Optional)"
                    placeholderTextColor={colors.textMuted}
                    value={gstNumber}
                    onChangeText={setGstNumber}
                    style={[
                      styles.input,
                      { color: colors.text, borderColor: colors.border },
                    ]}
                  />
                </>
              )}
            </>
          )}

          <TextInput
            placeholder="Email Address"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border },
            ]}
          />
          <TextInput
            placeholder="Password"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border },
            ]}
          />

          {mode === 'register' && (
            <TextInput
              placeholder="Referral Code (Optional — Get ₹250 off)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={referredBy}
              onChangeText={setReferredBy}
              style={[
                styles.input,
                { color: colors.text, borderColor: colors.border },
              ]}
            />
          )}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || !isFirebaseConfigured}
            style={[
              styles.submitBtn,
              {
                backgroundColor: isFirebaseConfigured
                  ? colors.primary
                  : colors.textMuted,
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Sign In' : `Create ${role} Account`}
              </Text>
            )}
          </TouchableOpacity>

          {!isFirebaseConfigured && (
            <View style={styles.demoBox}>
              <Text style={[styles.demoHint, { color: colors.textMuted }]}>
                Firebase .env not configured yet. Preview UI in Demo Mode:
              </Text>
              <View style={styles.roleRow}>
                <TouchableOpacity
                  onPress={() => enterDemoMode('Customer')}
                  style={[styles.demoBtn, { borderColor: colors.primary }]}
                >
                  <Text style={{ color: colors.primary, fontWeight: '700' }}>
                    Demo Customer
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => enterDemoMode('Dealer')}
                  style={[styles.demoBtn, { borderColor: colors.accent }]}
                >
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>
                    Demo Dealer
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brand: { alignItems: 'center', marginBottom: 24 },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brandName: { fontSize: 24, fontWeight: '800' },
  brandSub: { fontSize: 13, marginTop: 4 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(148,163,184,0.14)',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabText: { fontWeight: '700', fontSize: 14 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  roleRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  roleBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 12,
  },
  submitBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  demoBox: { marginTop: 16 },
  demoHint: { fontSize: 12, textAlign: 'center', marginBottom: 8 },
  demoBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
