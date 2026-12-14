# BSM447 Mobil Uygulama Geliştirme · Dönem Ödevi

## Öğrenci ve Ödev Bilgileri

| Bilgi | Değer |
| :--- | :--- |
| **Öğrenci No** | `G221210065` |
| **Konu** | **K13 · Deprem İzleyici** (Kandilli Rasathanesi Verisi) |
| **Varyant** | **c · Derinliği ≤ 10 km** |
| **Ek Kural** | **6 · 10'ar 10'ar gösterme** |
| **Kalıcı Veri Yöntemi** | **AsyncStorage** (`@react-native-async-storage/async-storage`) |
| **Navigasyon** | React Navigation (**Bottom Tab Navigator** + **Native Stack Navigator**) |
| **Ana API** | `https://api.orhanaydogdu.com.tr/deprem/kandilli/live` |
| **Yedek API** | USGS Earthquake GeoJSON API (ana servis yanıt vermezse otomatik devreye girer) |

---

## Uygulama Özellikleri

1. **Liste Ekranı (`ListScreen`):**
   - Uygulama açılışında (`useEffect` + `fetch`) Kandilli Rasathanesi canlı deprem verisini çeker.
   - **Varyant c:** Derinliği `10 km` ve altında olan depremleri (`depth <= 10`) kod içinde süzer.
   - **Konuya Özel Beklentiler:**
     - Büyüklüğe (`mag`) göre renklendirme: `< 3` **Yeşil**, `3 – 3,9` **Turuncu**, `≥ 4` **Kırmızı**.
     - Zaman bilgisinin `"12 dk önce"`, `"2 saat önce"` biçiminde göreli hesaplanması.
   - **Arama:** Üstteki `TextInput` ile Türkçe karakter uyumlu, büyük/küçük harf duyarsız arama.
   - **Ek Kural 6:** Listede başlangıçta ilk **10 kayıt** görünür; listenin sonundaki **"Daha fazla (+10 kayıt göster)"** düğmesiyle 10'ar 10'ar yeni kayıt eklenir.
   - `FlatList` ile her satır `earthquake_id` anahtarıyla (`keyExtractor`) listelenir.

2. **Detay Ekranı (`DetailScreen`):**
   - Seçilen deprem kaydı **navigasyon parametresiyle (`route.params`)** alınır (global değişken kullanılmaz).
   - Konu kartında istenen `depth` (derinlik), `geojson.coordinates` (koordinatlar) ve `location_properties.closestCity.name` (en yakın şehir) bilgileri ayrıntılı olarak gösterilir.
   - **"Kaydet / Kaydedilenlerden Çıkar"** düğmesi ile kayıt kalıcı hafızaya eklenir veya çıkarılır.

3. **Kaydedilenler Ekranı (`SavedScreen`):**
   - Kaydedilen depremler `AsyncStorage` ile cihazda saklanır; uygulama tamamen kapatılıp açıldığında veriler korunur.
   - Kayıtlı bir depreme dokunulduğunda Detay ekranı açılır; satır üzerindeki **"Çıkar"** düğmesiyle kayıt kaldırılabilir.

---

## Ekran Görüntüleri

| 1. Liste Ekranı | 2. Detay Ekranı | 3. Kaydedilenler Ekranı |
| :---: | :---: | :---: |
| ![Liste Ekranı](screenshots/1-liste.png) | ![Detay Ekranı](screenshots/2-detay.png) | ![Kaydedilenler Ekranı](screenshots/3-kaydedilenler.png) |

---

## APK Bağlantısı

- **Android APK (EAS Preview Build):** [APK İndir (EAS Build)](https://expo.dev/accounts/emirhann29/projects/bsm447-deprem-izleyici/builds/ee1ac764-2d82-4fc1-b3b6-47f38763fa58)
- Doğrudan Bağlantı: `https://expo.dev/accounts/emirhann29/projects/bsm447-deprem-izleyici/builds/ee1ac764-2d82-4fc1-b3b6-47f38763fa58`
- Üretim komutu:
  ```bash
  npx eas-cli build -p android --profile preview
  ```

---

## Ekran Kaydı Bağlantısı (En Fazla 1 Dakika)

- **3 Ekranı Gösteren Video Bağlantısı:** [Ekran Kaydını İzle (YouTube)](https://youtube.com/shorts/JSUF5BN-8Xg)
- Doğrudan Bağlantı: `https://youtube.com/shorts/JSUF5BN-8Xg`

---

## Kurulum ve Çalıştırma

```bash
npm install
npx expo-doctor
npx expo start
```
