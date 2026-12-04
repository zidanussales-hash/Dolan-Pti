# Dolan PTI Mobile

Folder `mobile/` berisi aplikasi siswa **Expo + React Native** yang dibuat khusus untuk ponsel. UI-nya memakai komponen native dan `StyleSheet`, terpisah dari aplikasi web di root proyek. Aplikasi mencakup Beranda, Kuis, Peringkat, Profil, serta unggah foto profil dari galeri.

## Menjalankan di ponsel

1. Pasang aplikasi **Expo Go** di ponsel Android.
2. Dari root proyek, jalankan:

   ```sh
   npm run mobile:start
   ```

3. Hubungkan ponsel dan komputer ke jaringan Wi-Fi yang sama, lalu pindai QR code di terminal menggunakan Expo Go.

## Menjalankan dengan emulator Android

Pasang Android Studio dan Android SDK, lalu jalankan `npm run mobile:start` dan tekan `a` di terminal Expo. Perintah ini memerlukan emulator yang sudah dibuat di Android Studio.

## Mengubah aplikasi

- Layar dan interaksi mobile: `mobile/App.tsx`
- Identitas aplikasi dan warna splash: `mobile/app.json`
- Dependensi Expo: `mobile/package.json`

Aplikasi web yang terpisah tetap dijalankan dari root proyek dengan `npm run dev`.
