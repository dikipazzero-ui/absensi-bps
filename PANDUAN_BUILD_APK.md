# Panduan Build File APK via GitHub Actions

Repository ini sudah dilengkapi konfigurasi **Capacitor** (`capacitor.config.json`) dan workflow **GitHub Actions** (`.github/workflows/build-apk.yml`) untuk mengemas aplikasi web **ABsenbps** menjadi file `.apk` Android secara otomatis dengan ikon aplikasi kustom Anda.

## Langkah Membuat & Mengunduh APK

1. **Kirim proyek ke GitHub** menggunakan tombol **GitHub** di chat / panel AI Studio.
2. Setelah repositori selesai disinkronkan, buka repositori tersebut di GitHub.
3. Masuk ke tab **Actions** → pilih workflow **Build Android APK**.
   - Build akan berjalan otomatis setiap kali ada *push* ke branch `main` atau `master`.
   - Anda juga bisa menjalankannya manual dengan menekan **Run workflow**.
4. Tunggu proses selesai (sekitar 3–5 menit).
5. Buka hasil build yang berwarna hijau, lalu pada bagian **Artifacts**, klik **ABsenbps-APK** untuk mengunduh file zip berisi **`ABsenbps.apk`**.
6. Ekstrak file zip tersebut di HP Android, lalu pasang `ABsenbps.apk` (aktifkan *Izinkan dari sumber ini* bila diminta).

## Catatan Penting

- **Nama & Ikon Aplikasi**: Saat diinstal di Android, nama aplikasi akan tampil sebagai **ABsenbps** dengan ikon kustom berlatar putih yang sudah di-generate untuk seluruh ukuran layar (`mdpi` hingga `xxxhdpi` serta *adaptive icon*).
- **Koneksi Real-Time**: Aplikasi APK tetap terhubung langsung ke Firebase Firestore (`firebase-applet-config.json`), sehingga data absensi sinkron secara real-time antara versi web dan HP Android.
- **Build Rilis (Signed APK)**: File yang dihasilkan secara default adalah Debug APK siap pasang untuk penggunaan internal tim. Jika ingin mengunggah ke Google Play Store, tambahkan Android keystore ke GitHub Secrets dan ubah perintah Gradle menjadi `assembleRelease` / `bundleRelease`.
