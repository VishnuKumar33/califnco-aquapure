import React, { useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import type { Product } from '../types';

interface Props {
  product: Product;
  isDealer: boolean;
  onPress: () => void;
  onAdd: () => void;
}

export function ProductCard({ product, isDealer, onPress, onAdd }: Props) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const animateIn = () => {
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
    }).start();
  };

  const animateOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  const displayPrice = isDealer ? product.wholesalePrice : product.price;

  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1, margin: 6 }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={animateIn}
        onPressOut={animateOut}
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Image source={{ uri: product.imageUrl }} style={styles.image} />
        <View style={styles.body}>
          <Text style={[styles.cat, { color: colors.primary }]} numberOfLines={1}>
            {product.category.toUpperCase()}
          </Text>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
            {product.name}
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color="#f59e0b" />
            <Text style={[styles.rating, { color: colors.textMuted }]}>
              {product.rating.toFixed(1)}
            </Text>
            {isDealer && (
              <View style={[styles.moqBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.moqText, { color: colors.primary }]}>
                  MOQ {product.minBulkQty}
                </Text>
              </View>
            )}
          </View>
          <View style={styles.priceRow}>
            <View>
              <Text style={[styles.price, { color: colors.text }]}>
                ₹{displayPrice.toLocaleString('en-IN')}
              </Text>
              {isDealer && (
                <Text style={[styles.mrp, { color: colors.textMuted }]}>
                  MRP ₹{product.price.toLocaleString('en-IN')}
                </Text>
              )}
            </View>
            <TouchableOpacity
              onPress={onAdd}
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 2,
  },
  image: {
    width: '100%',
    height: 130,
    backgroundColor: '#e2e8f0',
  },
  body: {
    padding: 10,
  },
  cat: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
    minHeight: 34,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  rating: {
    fontSize: 11,
    fontWeight: '600',
  },
  moqBadge: {
    marginLeft: 'auto',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  moqText: {
    fontSize: 10,
    fontWeight: '700',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
  },
  mrp: {
    fontSize: 10,
    textDecorationLine: 'line-through',
  },
  addBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
