import React, { useCallback, useState } from 'react';
import {
  Linking,
  ScrollView,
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
import {
  isEarthquakeSaved,
  removeEarthquake,
  saveEarthquake,
} from '../utils/storage';

export default function DetailScreen({ route }) {
  // Seçilen deprem kaydı navigasyon parametresiyle (route.params) alınır (global değişken yok)
  const { earthquake } = route.params || {};
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const checkSavedState = async () => {
        if (!earthquake?.earthquake_id) return;
        const saved = await isEarthquakeSaved(earthquake.earthquake_id);
        if (active) {
          setIsSaved(saved);
        }
      };
      checkSavedState();
      return () => {
        active = false;
      };
    }, [earthquake?.earthquake_id])
  );

  if (!earthquake) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Deprem kaydı bulunamadı.</Text>
      </View>
    );
  }

  const handleToggleSave = async () => {
    try {
      setSaving(true);
      if (isSaved) {
        await removeEarthquake(earthquake.earthquake_id);
        setIsSaved(false);
      } else {
        await saveEarthquake(earthquake);
        setIsSaved(true);
      }
    } catch (error) {
      console.error('Kayıt durumu güncellenemedi:', error);
    } finally {
      setSaving(false);
    }
  };

  const badgeColor = getMagnitudeColor(earthquake.mag);
  const relativeTime = formatRelativeTime(
    earthquake.date_time || earthquake.date
  );

  // K13 Konu Kartı - Detayda gösterilecek zorunlu alanlar:
  // 1) depth
  const depthValue =
    earthquake.depth !== undefined ? `${earthquake.depth} km` : 'Belirtilmemiş';

  // 2) geojson.coordinates ([boylam, enlem])
  const coordinates = Array.isArray(earthquake.geojson?.coordinates)
    ? earthquake.geojson.coordinates
    : [];
  const longitude =
    coordinates[0] !== undefined ? Number(coordinates[0]).toFixed(4) : null;
  const latitude =
    coordinates[1] !== undefined ? Number(coordinates[1]).toFixed(4) : null;
  const coordinatesText =
    longitude && latitude
      ? `${latitude}° K, ${longitude}° D ([${longitude}, ${latitude}])`
      : 'Belirtilmemiş';

  // 3) location_properties.closestCity.name
  const closestCityName =
    earthquake.location_properties?.closestCity?.name || 'Belirtilmemiş';

  const epiCenterName =
    earthquake.location_properties?.epiCenter?.name || earthquake.title;

  const handleOpenMap = () => {
    if (latitude && longitude) {
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
      Linking.openURL(mapUrl);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
    >
      {/* Üst Özet Kartı */}
      <View style={[styles.headerCard, { borderTopColor: badgeColor }]}>
        <View style={styles.headerTopRow}>
          <View style={styles.titleWrapper}>
            <Text style={styles.title}>{earthquake.title}</Text>
            <Text style={styles.relativeTime}>⏱ {relativeTime}</Text>
          </View>

          <View style={[styles.magBadge, { backgroundColor: badgeColor }]}>
            <Text style={styles.magLabel}>BÜYÜKLÜK</Text>
            <Text style={styles.magText}>
              {Number(earthquake.mag).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>

      {/* Kaydet / Kaydedilenlerden Çıkar Düğmesi (AsyncStorage) */}
      <TouchableOpacity
        style={[
          styles.saveButton,
          isSaved ? styles.savedActiveButton : styles.saveDefaultButton,
        ]}
        activeOpacity={0.8}
        disabled={saving}
        onPress={handleToggleSave}
      >
        <Ionicons
          name={isSaved ? 'bookmark' : 'bookmark-outline'}
          size={20}
          color="#FFFFFF"
        />
        <Text style={styles.saveButtonText}>
          {isSaved ? 'Kaydedilenlerden Çıkar' : 'Kaydet'}
        </Text>
      </TouchableOpacity>

      {/* K13 Konu Kartı Detay Alanları (İki sütunlu Etiket <-> Değer yapısı) */}
      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Deprem Teknik Ayrıntıları</Text>

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="layers-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Derinlik (depth)</Text>
          </View>
          <Text style={styles.infoValue}>{depthValue}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="business-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>En Yakın Şehir</Text>
          </View>
          <Text style={styles.infoValue}>{closestCityName}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="compass-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Koordinatlar</Text>
          </View>
          <Text style={styles.infoValue}>{coordinatesText}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="location-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Enlem / Boylam</Text>
          </View>
          <Text style={styles.infoValue}>
            {latitude && longitude ? `${latitude} / ${longitude}` : '-'}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="calendar-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Tarih ve Saat</Text>
          </View>
          <Text style={styles.infoValue}>
            {earthquake.date_time || earthquake.date}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="radio-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Merkez Üssü</Text>
          </View>
          <Text style={styles.infoValue}>{epiCenterName}</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={styles.labelContainer}>
            <Ionicons
              name="key-outline"
              size={18}
              color={COLORS.primary}
              style={styles.rowIcon}
            />
            <Text style={styles.infoLabel}>Kayıt Kimliği (ID)</Text>
          </View>
          <Text style={styles.infoValue}>{earthquake.earthquake_id}</Text>
        </View>
      </View>

      {/* Haritada Göster Düğmesi */}
      {latitude && longitude && (
        <TouchableOpacity
          style={styles.mapButton}
          activeOpacity={0.8}
          onPress={handleOpenMap}
        >
          <Ionicons name="map-outline" size={18} color={COLORS.primary} />
          <Text style={styles.mapButtonText}>
            Koordinatları Haritada Görüntüle
          </Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  emptyText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  headerCard: {
    backgroundColor: COLORS.card,
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopWidth: 5,
    marginBottom: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrapper: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  relativeTime: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  magBadge: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    minWidth: 78,
  },
  magLabel: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    opacity: 0.9,
    marginBottom: 2,
  },
  magText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 20,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 13,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  saveDefaultButton: {
    backgroundColor: COLORS.primary,
  },
  savedActiveButton: {
    backgroundColor: COLORS.magHigh,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },
  infoCard: {
    backgroundColor: COLORS.card,
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  rowIcon: {
    marginRight: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'right',
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  mapButtonText: {
    color: COLORS.primary,
    fontWeight: 'bold',
    fontSize: 14,
  },
});
