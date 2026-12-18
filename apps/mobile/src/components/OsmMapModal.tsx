import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import type { SavedAddress } from '../types';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectAddress: (address: SavedAddress) => void;
}

export function OsmMapModal({ visible, onClose, onSelectAddress }: Props) {
  const { colors } = useTheme();
  const [searchQuery, setSearchQuery] = useState('Saidapet, Chennai');
  const [coords, setCoords] = useState({ lat: 13.0213, lng: 80.2231 });
  const [addressText, setAddressText] = useState(
    'Saidapet, Chennai, Tamil Nadu 600015'
  );
  const [searching, setSearching] = useState(false);

  const searchLocation = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          searchQuery
        )}&limit=1`,
        { headers: { 'User-Agent': 'CalifncoAquaPure/1.0' } }
      );
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const hit = data[0];
        setCoords({ lat: parseFloat(hit.lat), lng: parseFloat(hit.lon) });
        setAddressText(hit.display_name);
      }
    } catch {
      // Keep current coordinates on network error
    } finally {
      setSearching(false);
    }
  };

  const reverseGeocode = async (lat: number, lng: number) => {
    setCoords({ lat, lng });
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
        { headers: { 'User-Agent': 'CalifncoAquaPure/1.0' } }
      );
      const data = await res.json();
      if (data?.display_name) {
        setAddressText(data.display_name);
      }
    } catch {
      setAddressText(`Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)}`);
    }
  };

  const leafletHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        var map = L.map('map').setView([${coords.lat}, ${coords.lng}], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap'
        }).addTo(map);
        var marker = L.marker([${coords.lat}, ${coords.lng}]).addTo(map);
        map.on('click', function(e) {
          marker.setLatLng(e.latlng);
          window.ReactNativeWebView.postMessage(JSON.stringify({
            lat: e.latlng.lat,
            lng: e.latlng.lng
          }));
        });
      </script>
    </body>
    </html>
  `;

  const handleConfirm = () => {
    const pincodeMatch = addressText.match(/\b\d{6}\b/);
    onSelectAddress({
      id: `addr-${Date.now()}`,
      label: 'Delivery Pin',
      fullAddress: addressText,
      city: 'Chennai',
      pincode: pincodeMatch ? pincodeMatch[0] : '600015',
      latitude: coords.lat,
      longitude: coords.lng,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            Pick Delivery Location (OpenStreetMap)
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.searchRow}>
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search area, street, or pincode..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.searchInput,
              {
                backgroundColor: colors.card,
                color: colors.text,
                borderColor: colors.border,
              },
            ]}
          />
          <TouchableOpacity
            onPress={searchLocation}
            style={[styles.searchBtn, { backgroundColor: colors.primary }]}
          >
            {searching ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Ionicons name="search" size={18} color="#fff" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.mapBox}>
          <WebView
            originWhitelist={['*']}
            source={{ html: leafletHtml }}
            onMessage={(event) => {
              try {
                const payload = JSON.parse(event.nativeEvent.data);
                if (payload.lat && payload.lng) {
                  reverseGeocode(payload.lat, payload.lng);
                }
              } catch {}
            }}
          />
        </View>

        <View
          style={[
            styles.footer,
            { backgroundColor: colors.card, borderTopColor: colors.border },
          ]}
        >
          <Text style={[styles.pinLabel, { color: colors.primary }]}>
            Selected Address (Tap map to move pin)
          </Text>
          <Text style={[styles.addressText, { color: colors.text }]} numberOfLines={3}>
            {addressText}
          </Text>
          <TouchableOpacity
            onPress={handleConfirm}
            style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.confirmText}>Confirm Delivery Address</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 42 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 16, fontWeight: '700' },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  searchBtn: {
    width: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBox: { flex: 1 },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  pinLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  addressText: { fontSize: 13, marginTop: 4, marginBottom: 12 },
  confirmBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
