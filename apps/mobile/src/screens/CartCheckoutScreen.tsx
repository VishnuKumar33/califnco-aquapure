import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../theme/ThemeContext';
import { OsmMapModal } from '../components/OsmMapModal';
import { RazorpayModal } from '../components/RazorpayModal';
import {
  sendOrderEmail,
  sendOrderSms,
  triggerLocalPushNotification,
} from '../services/notifications';
import type { Order, SavedAddress } from '../types';

export function CartCheckoutScreen({ navigation }: { navigation: any }) {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const {
    items,
    subtotal,
    referralDiscount,
    appliedReferral,
    totalAmount,
    updateQty,
    removeFromCart,
    applyReferralCode,
    clearCart,
    getUnitPrice,
  } = useCart();

  const [referralInput, setReferralInput] = useState('');
  const [mapOpen, setMapOpen] = useState(false);
  const [razorpayOpen, setRazorpayOpen] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress>({
    id: 'default-addr',
    label: 'Default',
    fullAddress: 'Saidapet, Chennai, Tamil Nadu 600015',
    city: 'Chennai',
    pincode: '600015',
    latitude: 13.0213,
    longitude: 80.2231,
  });

  const handleApplyReferral = () => {
    if (applyReferralCode(referralInput)) {
      Alert.alert('Referral Applied', '₹250 referral discount applied!');
    } else {
      Alert.alert('Invalid Code', 'Enter a valid referral code (e.g. AQUA-2026).');
    }
  };

  const handlePaymentSuccess = async (paymentId: string) => {
    setRazorpayOpen(false);
    const now = new Date().toISOString();
    const orderNumber = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;

    const orderPayload: Omit<Order, 'id'> = {
      orderNumber,
      userId: profile?.uid || 'guest',
      userName: profile?.name || 'Customer',
      userEmail: profile?.email || '',
      userPhone: profile?.phone || '',
      userRole: profile?.role || 'Customer',
      items: items.map((e) => {
        const unit = getUnitPrice(e.product);
        return {
          productId: e.product.id,
          name: e.product.name,
          sku: e.product.sku,
          imageUrl: e.product.imageUrl,
          quantity: e.quantity,
          unitPrice: unit,
          subtotal: unit * e.quantity,
        };
      }),
      subtotal,
      discount: referralDiscount,
      totalAmount,
      paymentId,
      paymentMethod: 'Razorpay',
      paymentStatus: 'Paid',
      status: 'Pending',
      deliveryAddress: selectedAddress,
      referralCodeUsed: appliedReferral || undefined,
      createdAt: now,
      updatedAt: now,
    };

    let docId = 'demo-local-id';
    if (db) {
      const ref = await addDoc(collection(db, 'orders'), orderPayload);
      docId = ref.id;
    }

    const msg = `Order ${orderNumber} confirmed! Paid ₹${totalAmount.toLocaleString(
      'en-IN'
    )} via Razorpay (${paymentId}).`;

    await Promise.allSettled([
      triggerLocalPushNotification('Order Placed 🎉', msg),
      sendOrderEmail({
        toEmail: orderPayload.userEmail,
        toName: orderPayload.userName,
        subject: `Califnco Order Confirmed — ${orderNumber}`,
        message: msg,
      }),
      sendOrderSms(orderPayload.userPhone, msg),
    ]);

    clearCart();
    Alert.alert(
      'Payment & Order Successful!',
      `Order: ${orderNumber}\nFirestore ID: ${docId}\nPayment ID: ${paymentId}`,
      [{ text: 'View Orders', onPress: () => navigation.navigate('OrdersTab') }]
    );
  };

  if (items.length === 0) {
    return (
      <View style={[styles.emptyWrap, { backgroundColor: colors.bg }]}>
        <Ionicons name="cart-outline" size={64} color={colors.textMuted} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          Your cart is empty
        </Text>
        <Text style={[styles.emptySub, { color: colors.textMuted }]}>
          Browse 55+ water purifiers, dispensers, pumps, and filters.
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CatalogTab')}
          style={[styles.browseBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.browseBtnText}>Browse Catalog</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Cart &amp; Checkout
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Cart Items */}
        {items.map(({ product, quantity }) => {
          const unit = getUnitPrice(product);
          return (
            <View
              key={product.id}
              style={[
                styles.itemCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Image source={{ uri: product.imageUrl }} style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.itemName, { color: colors.text }]} numberOfLines={2}>
                  {product.name}
                </Text>
                <Text style={[styles.itemPrice, { color: colors.primary }]}>
                  ₹{unit.toLocaleString('en-IN')} × {quantity} = ₹
                  {(unit * quantity).toLocaleString('en-IN')}
                </Text>
                <View style={styles.qtyRow}>
                  <TouchableOpacity
                    onPress={() => updateQty(product.id, quantity - 1)}
                    style={[styles.qtyBtn, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700' }}>−</Text>
                  </TouchableOpacity>
                  <Text style={{ color: colors.text, fontWeight: '700', minWidth: 22, textAlign: 'center' }}>
                    {quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() => updateQty(product.id, quantity + 1)}
                    style={[styles.qtyBtn, { borderColor: colors.border }]}
                  >
                    <Text style={{ color: colors.text, fontWeight: '700' }}>+</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => removeFromCart(product.id)}
                    style={{ marginLeft: 'auto' }}
                  >
                    <Ionicons name="trash-outline" size={18} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })}

        {/* Delivery Address (OpenStreetMap) */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Delivery Address
            </Text>
            <TouchableOpacity onPress={() => setMapOpen(true)}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>
                Pick on Map
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.addressText, { color: colors.textMuted }]}>
            {selectedAddress.fullAddress}
          </Text>
          <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
            Pin: {selectedAddress.latitude.toFixed(4)}, {selectedAddress.longitude.toFixed(4)}
          </Text>
        </View>

        {/* Referral Code */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Referral Discount
          </Text>
          <View style={styles.refRow}>
            <TextInput
              placeholder="Enter code (e.g. AQUA-2026)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={referralInput}
              onChangeText={setReferralInput}
              style={[
                styles.refInput,
                { color: colors.text, borderColor: colors.border },
              ]}
            />
            <TouchableOpacity
              onPress={handleApplyReferral}
              style={[styles.applyBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>
                Apply
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Price Summary */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={{ color: colors.textMuted }}>Subtotal</Text>
            <Text style={{ color: colors.text, fontWeight: '600' }}>
              ₹{subtotal.toLocaleString('en-IN')}
            </Text>
          </View>
          {referralDiscount > 0 && (
            <View style={[styles.rowBetween, { marginTop: 6 }]}>
              <Text style={{ color: colors.success }}>
                Referral ({appliedReferral})
              </Text>
              <Text style={{ color: colors.success, fontWeight: '700' }}>
                −₹{referralDiscount}
              </Text>
            </View>
          )}
          <View style={[styles.rowBetween, { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }]}>
            <Text style={{ color: colors.text, fontWeight: '800', fontSize: 16 }}>
              Total Payable
            </Text>
            <Text style={{ color: colors.primary, fontWeight: '800', fontSize: 18 }}>
              ₹{totalAmount.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.checkoutBar,
          { backgroundColor: colors.card, borderTopColor: colors.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => setRazorpayOpen(true)}
          style={[styles.payBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="card" size={18} color="#fff" />
          <Text style={styles.payBtnText}>
            Pay ₹{totalAmount.toLocaleString('en-IN')} with Razorpay
          </Text>
        </TouchableOpacity>
      </View>

      <OsmMapModal
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        onSelectAddress={setSelectedAddress}
      />

      <RazorpayModal
        visible={razorpayOpen}
        amountInINR={totalAmount}
        customerName={profile?.name || 'Customer'}
        customerEmail={profile?.email || 'customer@califnco.com'}
        customerPhone={profile?.phone || '9876543210'}
        onSuccess={handlePaymentSuccess}
        onCancel={() => setRazorpayOpen(false)}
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
  itemCard: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  thumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#e2e8f0' },
  itemName: { fontSize: 14, fontWeight: '700' },
  itemPrice: { fontSize: 13, fontWeight: '700', marginTop: 4 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addressText: { fontSize: 13, marginTop: 6 },
  refRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  refInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  applyBtn: {
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  checkoutBar: { padding: 14, borderTopWidth: 1 },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 12,
    paddingVertical: 15,
  },
  payBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 12 },
  emptySub: { fontSize: 13, textAlign: 'center', marginTop: 6 },
  browseBtn: {
    marginTop: 18,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  browseBtnText: { color: '#fff', fontWeight: '700' },
});
