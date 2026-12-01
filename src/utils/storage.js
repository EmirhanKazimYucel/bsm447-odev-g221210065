import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@bsm447_saved_earthquakes_g221210065';

/**
 * Kaydedilen tüm depremleri AsyncStorage'dan okur.
 */
export async function getSavedEarthquakes() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Kaydedilen depremler okunamadı:', error);
    return [];
  }
}

/**
 * Verilen earthquake_id değerinin kayıtlı olup olmadığını kontrol eder.
 */
export async function isEarthquakeSaved(earthquakeId) {
  const list = await getSavedEarthquakes();
  return list.some((item) => String(item.earthquake_id) === String(earthquakeId));
}

/**
 * Bir depremi kalıcı depolamaya ekler (zaten varsa tekrar eklemez).
 */
export async function saveEarthquake(earthquake) {
  const list = await getSavedEarthquakes();
  const exists = list.some(
    (item) => String(item.earthquake_id) === String(earthquake.earthquake_id)
  );
  if (exists) {
    return list;
  }

  const updated = [earthquake, ...list];
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Verilen earthquake_id değerine sahip depremi kaydedilenlerden çıkarır.
 */
export async function removeEarthquake(earthquakeId) {
  const list = await getSavedEarthquakes();
  const updated = list.filter(
    (item) => String(item.earthquake_id) !== String(earthquakeId)
  );
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}
