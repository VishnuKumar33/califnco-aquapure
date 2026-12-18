import React from 'react';
import {
  Share,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { triggerLocalPushNotification } from '../services/notifications';

export function ProfileScreen() {
  const { colors, isDark, toggleTheme } = useTheme();
  const { profile, signOut } = useAuth();

  const handleShareReferral = async () => {
    const code = profile?.referralCode || 'AQUA-2026';
    await Share.share({
      message: `Get ₹250 off your first Califnco AquaPure water purifier! Use my referral code: ${code}`,
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text }]}>Profile</Text>
      </View>

      <View style={styles.body}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.name, { color: colors.text }]}>{profile?.name}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            {profile?.email} • {profile?.phone}
          </Text>
          <View style={styles.badges}>
            <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                Role: {profile?.role}
              </Text>
            </View>
            {profile?.role === 'Dealer' && (
              <View style={[styles.badge, { backgroundColor: '#ede9fe' }]}>
                <Text style={{ color: '#6d28d9', fontWeight: '700', fontSize: 12 }}>
                  Status: {profile?.approvalStatus || 'pending'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Referral Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Refer &amp; Earn ₹250 Credits
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
            Your Referral Code: <Text style={{ fontWeight: '800', color: colors.primary }}>{profile?.referralCode || 'AQUA-2026'}</Text>
          </Text>
          <TouchableOpacity
            onPress={handleShareReferral}
            style={[styles.shareBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="share-social" size={16} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '700' }}>Share Referral Code</Text>
          </TouchableOpacity>
        </View>

        {/* Dark Mode + Push Test */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.text, fontWeight: '700' }}>Dark Mode</Text>
            <Switch value={isDark} onValueChange={toggleTheme} />
          </View>
          <TouchableOpacity
            onPress={() =>
              triggerLocalPushNotification(
                'Califnco FCM Test 🔔',
                'Push notifications are active for order & dealer alerts!'
              )
            }
            style={[styles.outlineBtn, { borderColor: colors.border }]}
          >
            <Text style={{ color: colors.text, fontWeight: '700' }}>
              Send Test Push Notification
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={signOut}
          style={[styles.logoutBtn, { borderColor: colors.danger }]}
        >
          <Text style={{ color: colors.danger, fontWeight: '700' }}>Sign Out</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingTop: 48,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 20, fontWeight: '800' },
  body: { padding: 14, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  name: { fontSize: 18, fontWeight: '800' },
  badges: { flexDirection: 'row', gap: 8, marginTop: 10 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  sectionTitle: { fontSize: 15, fontWeight: '800' },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 12,
    marginTop: 12,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  outlineBtn: {
    marginTop: 12,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  logoutBtn: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
});
