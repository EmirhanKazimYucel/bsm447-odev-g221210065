import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_ENDPOINTS, COLORS, STUDENT_INFO } from '../constants/config';
import {
  formatRelativeTime,
  getMagnitudeColor,
} from '../utils/earthquakeHelpers';

const PAGE_SIZE = 10;

// Ana API (Kandilli) yanıt vermezse yedek USGS verisini aynı veri yapısına dönüştürür
function normalizeUsgsFeatures(features = []) {
  return features.map((item) => {
    const coords = item.geometry?.coordinates || [0, 0, 0];
    const dateObj = item.properties?.time
      ? new Date(item.properties.time)
      : new Date();
    const formattedDate = dateObj
      .toISOString()
      .replace('T', ' ')
      .substring(0, 19);

    return {
      earthquake_id: String(item.id || Math.random()),
      title: item.properties?.place || 'Türkiye Çevresi',
      mag: Number(item.properties?.mag || 0),
      depth: Number(coords[2] || 0),
      date_time: formattedDate,
      geojson: {
        coordinates: [coords[0], coords[1]],
      },
      location_properties: {
        closestCity: {
          name: item.properties?.place || 'Belirtilmemiş',
        },
      },
    };
  });
}

export default function ListScreen({ navigation }) {
  const [earthquakes, setEarthquakes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  // Ek Kural 6: İlk 10 kayıt görünür, "Daha fazla" ile 10'ar 10'ar eklenir
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [dataSource, setDataSource] = useState('Kandilli Rasathanesi');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEarthquakes = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(API_ENDPOINTS.KANDILLI_LIVE);
      if (!response.ok) {
        throw new Error('Kandilli API yanıt vermedi');
      }

      const json = await response.json();
      const rawList = Array.isArray(json.result) ? json.result : [];
      if (rawList.length === 0) {
        throw new Error('Kandilli API boş kayıt döndürdü');
      }

      // Varyant c süzmesi: Yalnızca derinliği 10 km ve altında olanlar (depth <= 10)
      const filteredByDepth = rawList.filter(
        (item) => Number(item.depth) <= 10
      );

      setEarthquakes(filteredByDepth);
      setDataSource('Kandilli Rasathanesi');
      setVisibleCount(PAGE_SIZE);
    } catch (primaryErr) {
      try {
        // Ana servis çalışmazsa dokümanda belirtilen yedek USGS servisini dene
        const fallbackRes = await fetch(API_ENDPOINTS.USGS_FALLBACK);
        if (!fallbackRes.ok) {
          throw new Error('Yedek USGS API yanıt vermedi');
        }
        const fallbackJson = await fallbackRes.json();
        const normalized = normalizeUsgsFeatures(fallbackJson.features);
        const filteredByDepth = normalized.filter(
          (item) => Number(item.depth) <= 10
        );
        setEarthquakes(filteredByDepth);
        setDataSource('USGS (Yedek API)');
        setVisibleCount(PAGE_SIZE);
      } catch (fallbackErr) {
        setError('Deprem verileri alınırken bağlantı hatası oluştu.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEarthquakes();
  }, []);

  const handleSearchChange = (text) => {
    setSearchQuery(text);
    // Arama değiştiğinde tekrar ilk 10 kayıttan başla
    setVisibleCount(PAGE_SIZE);
  };

  // Büyük/küçük harfe duyarsız arama süzmesi (title alanına göre)
  const filteredEarthquakes = earthquakes.filter((item) => {
    if (!searchQuery.trim()) {
      return true;
    }
    const queryLower = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const titleLower = String(item.title || '').toLocaleLowerCase('tr-TR');
    return titleLower.includes(queryLower);
  });

  // Ek Kural 6: Yalnızca visibleCount kadar kaydı dilimleyerek göster
  const displayedEarthquakes = filteredEarthquakes.slice(0, visibleCount);
  const hasMoreRecords = visibleCount < filteredEarthquakes.length;

  const handleLoadMore = () => {
    setVisibleCount((prev) => prev + PAGE_SIZE);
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
          <Text style={styles.cardRelativeTime}>⏱ {relativeTime}</Text>
          <Text style={styles.cardDate}>{item.date_time || item.date}</Text>
          <Text style={styles.cardDepth}>Derinlik: {item.depth} km</Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.statusText}>Deprem verileri yükleniyor...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons
          name="cloud-offline-outline"
          size={48}
          color={COLORS.magHigh}
          style={{ marginBottom: 12 }}
        />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={fetchEarthquakes}>
          <Text style={styles.retryButtonText}>Tekrar Dene</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <View style={styles.bannerTopRow}>
          <View style={styles.bannerTextWrap}>
            <Text style={styles.bannerTitle}>
              {STUDENT_INFO.topicCode} · {STUDENT_INFO.topicTitle}
            </Text>
            <Text style={styles.bannerSub}>
              Varyant: {STUDENT_INFO.variant} · Gösterilen:{' '}
              {displayedEarthquakes.length} / {filteredEarthquakes.length}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={fetchEarthquakes}
            accessibilityLabel="Verileri yenile"
          >
            <Ionicons name="refresh-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.metaRow}>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: COLORS.magLow }]}
              />
              <Text style={styles.legendText}>{'< 3'}</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: COLORS.magMedium },
                ]}
              />
              <Text style={styles.legendText}>3–3.9</Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: COLORS.magHigh }]}
              />
              <Text style={styles.legendText}>{'≥ 4'}</Text>
            </View>
          </View>

          <View style={styles.sourceBadge}>
            <Text style={styles.sourceBadgeText}>{dataSource}</Text>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={18}
            color={COLORS.textSecondary}
            style={styles.searchIcon}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Deprem bölgesi veya şehir ara..."
            placeholderTextColor={COLORS.textSecondary}
            value={searchQuery}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      </View>

      <FlatList
        data={displayedEarthquakes}
        keyExtractor={(item) => String(item.earthquake_id)}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptySearchContainer}>
            <Text style={styles.emptySearchText}>
              Aramanızla eşleşen deprem kaydı bulunamadı.
            </Text>
          </View>
        }
        ListFooterComponent={
          hasMoreRecords ? (
            <TouchableOpacity
              style={styles.loadMoreButton}
              activeOpacity={0.8}
              onPress={handleLoadMore}
            >
              <Text style={styles.loadMoreText}>
                Daha fazla (+10 kayıt göster)
              </Text>
            </TouchableOpacity>
          ) : filteredEarthquakes.length > 0 ? (
            <Text style={styles.allLoadedText}>
              Tüm kayıtlar gösteriliyor ({filteredEarthquakes.length})
            </Text>
          ) : null
        }
      />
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
    padding: 20,
  },
  statusText: {
    marginTop: 12,
    fontSize: 15,
    color: COLORS.textSecondary,
  },
  errorText: {
    fontSize: 15,
    color: COLORS.magHigh,
    textAlign: 'center',
    marginBottom: 14,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  banner: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  bannerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bannerTextWrap: {
    flex: 1,
    marginRight: 8,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
  },
  bannerSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  refreshIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: 4,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  sourceBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  sourceBadgeText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 12,
    height: 42,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    paddingVertical: 8,
  },
  listContent: {
    padding: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: COLORS.card,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 5,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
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
  cardDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cardDepth: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  emptySearchContainer: {
    paddingVertical: 36,
    alignItems: 'center',
  },
  emptySearchText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  loadMoreButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
  },
  loadMoreText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  allLoadedText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
});
