import React, { useState } from 'react';
import {
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  visible: boolean;
  imageUrl: string;
  title: string;
  onClose: () => void;
}

const { width, height } = Dimensions.get('window');

export function ImageLightboxModal({ visible, imageUrl, title, onClose }: Props) {
  const [zoom, setZoom] = useState<1 | 2 | 3>(1);

  const cycleZoom = () => {
    setZoom((prev) => (prev === 1 ? 2 : prev === 2 ? 3 : 1));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          <View style={styles.actions}>
            <TouchableOpacity onPress={cycleZoom} style={styles.iconBtn}>
              <Ionicons name="search" size={18} color="#fff" />
              <Text style={styles.zoomText}>{zoom}x</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          horizontal
          maximumZoomScale={3}
          minimumZoomScale={1}
          contentContainerStyle={styles.scrollContent}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <TouchableOpacity activeOpacity={0.95} onPress={cycleZoom}>
              <Image
                source={{ uri: imageUrl }}
                style={{
                  width: width * zoom,
                  height: height * 0.65 * zoom,
                }}
                resizeMode="contain"
              />
            </TouchableOpacity>
          </ScrollView>
        </ScrollView>

        <Text style={styles.hint}>Tap image to cycle zoom (1x / 2x / 3x)</Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.96)',
    justifyContent: 'space-between',
    paddingTop: 48,
    paddingBottom: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  title: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
    marginRight: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  zoomText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
  },
});
