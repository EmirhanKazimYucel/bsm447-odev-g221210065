import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/config';
import {
  formatRelativeTime,
  getMagnitudeColor,
} from '../utils/earthquakeHelpers';
import { getSavedEarthquakes, removeEarthquake } from '../utils/storage';

export default function SavedScreen({ navigation }) {
  const [savedList, setSavedList] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadSavedEarthquakes = useCallback(async () => {
    try {
      setLoading(true);
      const list = await getSavedEarthquakes();
      setSavedList(list);
    } finally {
      setLoading(false);
    }
  }, []);

  // Sekme her odaklandığında AsyncStorage'dan güncel kayıtları yükle
  useFocusEffect(
    useCallback(() => {
      loadSavedEarthquakes();
    }, [loadSavedEarthquakes])
  );

  const handleRemove = async (earthquakeId) => {
    const updated = await removeEarthquake(earthquakeId);
    setSavedList(updated);
  };

  const renderItem = ({ item }) => {
    const badgeColor = getMagnitudeColor(item.mag);
    const relativeTime = formatRelativeTime(item.date_time || item.date);

    return (
      <TouchableOpacity
        style={[styles.card, { borderLeftColor: badgeColor }]}
        activeOpacity={0.75}
        onPress={() => navigation.navigate('Detay', { earthquake: item })}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <View style={[styles.magBadge, { backgroundColor: badgeColor }]}>
            <Text style={styles.magText}>{Number(item.mag).toFixed(1)}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.cardRelativeTime}>⏱ {relativeTime}</Text>
            <Text style={styles.cardMeta}>
              {item.date_time || item.date} · Derinlik: {item.depth} km
            </Text>
          </View>

          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => handleRemove(item.earthquake_id)}
          >
            <Ionicons name="trash-outline" size={16} color={COLORS.magHigh} />
            <Text style={styles.removeButtonText}>Çıkar</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {savedList.length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons
            name="bookmark-outline"
            size={52}
            color={COLORS.textSecondary}
          />
          <Text style={styles.emptyTitle}>Henüz kayıt yok</Text>
          <Text style={styles.emptyInfo}>
            Deprem detay ekranındaki &quot;Kaydet&quot; düğmesine basarak
            kayıtları burada saklayabilirsiniz.
          </Text>
        </View>
      ) : (
        <FlatList
          data={savedList}
          keyExtractor={(item) => String(item.earthquake_id)}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <Text style={styles.countText}>
              Toplam {savedList.length} kaydedilen deprem
            </Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 8,
  },
  emptyInfo: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    padding: 16,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  card: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 5,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginRight: 10,
  },
  magBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    minWidth: 46,
    alignItems: 'center',
  },
  magText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardRelativeTime: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  cardMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 4,
  },
  removeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.magHigh,
  },
});
