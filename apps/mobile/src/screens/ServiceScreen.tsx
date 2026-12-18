import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { addDoc, collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { OsmMapModal } from '../components/OsmMapModal';
import { triggerLocalPushNotification } from '../services/notifications';
import type { SavedAddress, ServiceBooking, ServiceType } from '../types';

const SERVICE_TYPES: ServiceType[] = [
  'New Installation',
  'RO Membrane Replacement',
  'Filter & Sediment Service',
  'Annual Maintenance (AMC)',
  'Emergency Repair',
];

export function ServiceScreen() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [serviceType, setServiceType] = useState<ServiceType>('New Installation');
  const [productName, setProductName] = useState('Califnco AquaShield Pro 12L RO+UV+UF');
  const [preferredDate, setPreferredDate] = useState('2026-12-20');
  const [timeSlot, setTimeSlot] = useState('10:00 AM - 01:00 PM');
  const [notes, setNotes] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [address, setAddress] = useState<SavedAddress>({
    id: 'srv-addr',
    label: 'Home',
    fullAddress: 'Saidapet, Chennai, Tamil Nadu 600015',
    city: 'Chennai',
    pincode: '600015',
    latitude: 13.0213,
    longitude: 80.2231,
  });

  useEffect(() => {
    if (!db || !profile?.uid) return;
    const q = query(
      collection(db, 'serviceBookings'),
      where('userId', '==', profile.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: ServiceBooking[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<ServiceBooking, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setBookings(list);
    });
    return () => unsub();
  }, [profile?.uid]);

  const handleBookService = async () => {
    const now = new Date().toISOString();
    const bookingNumber = `SRV-${Math.floor(10000 + Math.random() * 90000)}`;
    const payload: Omit<ServiceBooking, 'id'> = {
      bookingNumber,
      userId: profile?.uid || 'guest',
      userName: profile?.name || 'Customer',
      userPhone: profile?.phone || '',
      userEmail: profile?.email || '',
      productName: productName.trim(),
      serviceType,
      preferredDate,
      timeSlot,
      notes,
      address,
      status: 'Requested',
      createdAt: now,
      updatedAt: now,
    };

    if (db) {
      await addDoc(collection(db, 'serviceBookings'), payload);
    }
    await triggerLocalPushNotification(
      'Service Booked 🔧',
      `${bookingNumber}: ${serviceType} scheduled for ${preferredDate}`
    );
    Alert.alert('Service Booked!', `Ticket ${bookingNumber} sent to Admin Service Desk.`);
    setNotes('');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Service &amp; AMC Booking
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.text }]}>Service Type</Text>
          <View style={styles.chipWrap}>
            {SERVICE_TYPES.map((st) => {
              const active = serviceType === st;
              return (
                <TouchableOpacity
                  key={st}
                  onPress={() => setServiceType(st)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.primary : 'transparent',
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: active ? '#fff' : colors.text,
                    }}
                  >
                    {st}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.label, { color: colors.text }]}>Purifier Model</Text>
          <TextInput
            value={productName}
            onChangeText={setProductName}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          <Text style={[styles.label, { color: colors.text }]}>Preferred Date &amp; Slot</Text>
          <View style={styles.row}>
            <TextInput
              value={preferredDate}
              onChangeText={setPreferredDate}
              style={[
                styles.input,
                { flex: 1, color: colors.text, borderColor: colors.border },
              ]}
            />
            <TextInput
              value={timeSlot}
              onChangeText={setTimeSlot}
              style={[
                styles.input,
                { flex: 1.4, color: colors.text, borderColor: colors.border },
              ]}
            />
          </View>

          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: colors.text }]}>Service Address</Text>
            <TouchableOpacity onPress={() => setMapOpen(true)}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                Change on Map
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 12, marginBottom: 10 }}>
            {address.fullAddress}
          </Text>

          <TextInput
            placeholder="Additional notes (e.g. TDS check, leak near valve)..."
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          />

          <TouchableOpacity
            onPress={handleBookService}
            style={[styles.bookBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.bookBtnText}>Book Technician Visit</Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Your Service Requests ({bookings.length})
        </Text>

        {bookings.map((b) => (
          <View
            key={b.id}
            style={[
              styles.ticketCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={{ color: colors.text, fontWeight: '800' }}>
                {b.bookingNumber} • {b.serviceType}
              </Text>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 12 }}>
                {b.status}
              </Text>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}>
              {b.preferredDate} ({b.timeSlot})
              {b.assignedTechnician ? ` • Tech: ${b.assignedTechnician}` : ''}
            </Text>
          </View>
        ))}
      </ScrollView>

      <OsmMapModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onSelectAddress={setAddress}
      />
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
  scroll: { padding: 14, gap: 12, paddingBottom: 30 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  label: { fontSize: 13, fontWeight: '700', marginBottom: 6, marginTop: 6 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 8,
  },
  row: { flexDirection: 'row', gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bookBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  bookBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  sectionTitle: { fontSize: 16, fontWeight: '800', marginTop: 6 },
  ticketCard: { borderRadius: 14, borderWidth: 1, padding: 12 },
});
