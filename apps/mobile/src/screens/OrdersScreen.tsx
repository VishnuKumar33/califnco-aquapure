import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import type { Order } from '../types';

export function OrdersScreen() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!db || !profile?.uid) return;
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', profile.uid)
    );
    const unsub = onSnapshot(q, (snap) => {
      const list: Order[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setOrders(list);
    });
    return () => unsub();
  }, [profile?.uid]);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Order History ({orders.length})
        </Text>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.textMuted }]}>
            No orders placed yet. Your live orders will appear here.
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.row}>
              <Text style={[styles.orderNum, { color: colors.text }]}>
                {item.orderNumber}
              </Text>
              <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  {item.status}
                </Text>
              </View>
            </View>
            <Text style={[styles.docId, { color: colors.textMuted }]}>
              Firestore ID: {item.id}
            </Text>
            <Text style={[styles.itemsText, { color: colors.text }]}>
              {item.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
            </Text>
            <View style={styles.row}>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                Pay: {item.paymentId}
              </Text>
              <Text style={[styles.total, { color: colors.text }]}>
                ₹{item.totalAmount.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>
        )}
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
  list: { padding: 14, gap: 12 },
  empty: { textAlign: 'center', marginTop: 40, fontSize: 14 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontSize: 16, fontWeight: '800' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  docId: { fontSize: 11 },
  itemsText: { fontSize: 13, marginVertical: 4 },
  total: { fontSize: 16, fontWeight: '800' },
});
