import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { CATALOG_PRODUCTS } from '../data/catalog';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useTheme } from '../theme/ThemeContext';
import { ProductCard } from '../components/ProductCard';
import type { Product, ProductCategory } from '../types';

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Purifiers',
  'Dispensers',
  'Pumps',
  'Filters',
  'Spares',
];

export function CatalogScreen({ navigation }: { navigation: any }) {
  const { colors, isDark, toggleTheme } = useTheme();
  const { profile, isApprovedDealer } = useAuth();
  const { addToCart } = useCart();

  const [products, setProducts] = useState<Product[]>(CATALOG_PRODUCTS);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState<'All' | ProductCategory>('All');

  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(collection(db, 'products'), (snap) => {
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Omit<Product, 'id'>),
          id: d.id,
        }));
        setProducts(list);
      }
    });
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const catOk = selectedCat === 'All' || p.category === selectedCat;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, search, selectedCat]);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.card, borderBottomColor: colors.border },
        ]}
      >
        <View>
          <Text style={[styles.greeting, { color: colors.textMuted }]}>
            Welcome, {profile?.name || 'Guest'}
          </Text>
          <Text style={[styles.title, { color: colors.text }]}>
            Califnco Catalog ({filtered.length})
          </Text>
        </View>
        <TouchableOpacity
          onPress={toggleTheme}
          style={[styles.themeBtn, { borderColor: colors.border }]}
        >
          <Ionicons
            name={isDark ? 'sunny' : 'moon'}
            size={20}
            color={colors.primary}
          />
        </TouchableOpacity>
      </View>

      {/* Dealer Status Banner */}
      {profile?.role === 'Dealer' && (
        <View
          style={[
            styles.banner,
            {
              backgroundColor: isApprovedDealer ? '#dcfce7' : '#fef3c7',
            },
          ]}
        >
          <Ionicons
            name={isApprovedDealer ? 'checkmark-circle' : 'time'}
            size={18}
            color={isApprovedDealer ? '#15803d' : '#b45309'}
          />
          <Text
            style={{
              fontSize: 12,
              fontWeight: '700',
              color: isApprovedDealer ? '#15803d' : '#b45309',
              flex: 1,
            }}
          >
            {isApprovedDealer
              ? 'Approved Dealer Mode: Wholesale bulk pricing unlocked!'
              : 'Dealer Account Pending Admin Approval — Showing retail prices until approved.'}
          </Text>
        </View>
      )}

      {/* Search */}
      <View style={styles.searchWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search" size={18} color={colors.textMuted} />
          <TextInput
            placeholder="Search purifiers, RO membranes, pumps..."
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>
      </View>

      {/* Categories */}
      <View style={{ height: 46 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCat === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCat(cat)}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: active ? colors.primary : colors.card,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: active ? '#fff' : colors.text,
                  }}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Product Grid */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isDealer={isApprovedDealer}
            onPress={() => navigation.navigate('ProductDetail', { product: item })}
            onAdd={() => addToCart(item)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  greeting: { fontSize: 12, fontWeight: '600' },
  title: { fontSize: 20, fontWeight: '800' },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchWrap: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: { flex: 1, fontSize: 14 },
  catScroll: { paddingHorizontal: 16, alignItems: 'center', gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  listContent: { paddingHorizontal: 10, paddingBottom: 24 },
});
