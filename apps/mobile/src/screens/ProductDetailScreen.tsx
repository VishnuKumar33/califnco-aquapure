import React, { useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../theme/ThemeContext';
import { ImageLightboxModal } from '../components/ImageLightboxModal';
import type { Product } from '../types';

export function ProductDetailScreen({ route, navigation }: any) {
  const product: Product = route.params.product;
  const { colors } = useTheme();
  const { isApprovedDealer } = useAuth();
  const { addToCart } = useCart();

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [qty, setQty] = useState(isApprovedDealer ? product.minBulkQty : 1);

  const unitPrice = isApprovedDealer ? product.wholesalePrice : product.price;
  const minQty = isApprovedDealer ? product.minBulkQty : 1;

  const handleAdd = () => {
    addToCart(product, qty);
    Alert.alert('Added to Cart', `${qty}× ${product.name} added to your cart.`, [
      { text: 'Continue Shopping' },
      { text: 'Go to Cart', onPress: () => navigation.navigate('CartTab') },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <ScrollView>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setLightboxOpen(true)}
          style={styles.imageWrap}
        >
          <Image source={{ uri: product.imageUrl }} style={styles.image} />
          <View style={styles.zoomBadge}>
            <Ionicons name="expand" size={14} color="#fff" />
            <Text style={styles.zoomText}>Tap to Zoom</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.content}>
          <Text style={[styles.cat, { color: colors.primary }]}>
            {product.category.toUpperCase()} • SKU: {product.sku}
          </Text>
          <Text style={[styles.name, { color: colors.text }]}>{product.name}</Text>

          <View style={styles.priceBlock}>
            <Text style={[styles.price, { color: colors.text }]}>
              ₹{unitPrice.toLocaleString('en-IN')}
            </Text>
            {isApprovedDealer && (
              <View style={[styles.dealerPill, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.dealerText, { color: colors.primary }]}>
                  Wholesale Price (MOQ {product.minBulkQty})
                </Text>
              </View>
            )}
          </View>

          <Text style={[styles.desc, { color: colors.textMuted }]}>
            {product.description}
          </Text>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Key Specifications
          </Text>
          <View
            style={[
              styles.specsCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {product.specs.map((sp, i) => (
              <View key={i} style={styles.specRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text style={[styles.specText, { color: colors.text }]}>{sp}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { backgroundColor: colors.card, borderTopColor: colors.border },
        ]}
      >
        <View style={[styles.qtyBox, { borderColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setQty((q) => Math.max(minQty, q - 1))}
            style={styles.qtyBtn}
          >
            <Text style={[styles.qtyBtnText, { color: colors.text }]}>−</Text>
          </TouchableOpacity>
          <Text style={[styles.qtyValue, { color: colors.text }]}>{qty}</Text>
          <TouchableOpacity
            onPress={() => setQty((q) => q + 1)}
            style={styles.qtyBtn}
          >
            <Text style={[styles.qtyBtnText, { color: colors.text }]}>+</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleAdd}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.addBtnText}>
            Add ₹{(unitPrice * qty).toLocaleString('en-IN')}
          </Text>
        </TouchableOpacity>
      </View>

      <ImageLightboxModal
        visible={lightboxOpen}
        imageUrl={product.imageUrl}
        title={product.name}
        onClose={() => setLightboxOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  imageWrap: { position: 'relative', backgroundColor: '#e2e8f0' },
  image: { width: '100%', height: 280 },
  zoomBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15,23,42,0.75)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  zoomText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  content: { padding: 16 },
  cat: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  name: { fontSize: 21, fontWeight: '800', marginTop: 4 },
  priceBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  price: { fontSize: 24, fontWeight: '800' },
  dealerPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  dealerText: { fontSize: 11, fontWeight: '700' },
  desc: { fontSize: 14, lineHeight: 20, marginTop: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginTop: 20, marginBottom: 8 },
  specsCard: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  specRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  specText: { fontSize: 13, fontWeight: '500' },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderTopWidth: 1,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
  qtyBtn: { paddingHorizontal: 14, paddingVertical: 10 },
  qtyBtnText: { fontSize: 18, fontWeight: '700' },
  qtyValue: { fontSize: 15, fontWeight: '700', minWidth: 26, textAlign: 'center' },
  addBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
