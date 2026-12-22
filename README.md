# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

## Backend siswa DOLAN

Project ini menggunakan API dari folder `../Dolan-API/api` melalui endpoint mobile siswa dan login guru. Folder `Dolan-API` berada di samping folder `Dolan-Pti`. Alamat API frontend diatur di file `.env` berdasarkan [.env.example](.env.example):

```env
VITE_DOLAN_API_URL=http://localhost:3000
```

Jalankan API dari folder `../Dolan-API/api` dan MySQL sesuai README di `../Dolan-API`. Jalankan frontend game dari folder project ini dengan `npm run dev`. Untuk membuka aplikasi dari HP, ganti `localhost` dengan alamat IP laptop yang dapat dijangkau HP, lalu mulai ulang Vite.

Skema tabel tersedia di [database/dolan-init.sql](database/dolan-init.sql). Setelah MySQL berjalan, buka phpMyAdmin, pilih tab Impor, lalu pilih file tersebut. Skrip membuat database `dolan` dan tabel yang belum ada tanpa menghapus tabel lama. Skrip ini tidak menambahkan akun atau data demo.

Di Arena, masukkan kode kelas dan NIS siswa, lalu gabung dengan kode room. Akun contoh backend: `KLS-7Q2` / `20261040`. Daftar sesi Beranda, katalog Latihan, pengiriman jawaban dan pembahasannya, serta peringkat kelas memakai API. Token siswa tersimpan di browser dan dapat diputus dari halaman Profil.

Saat aplikasi dibuka, halaman login guru tampil sebelum splash. Form login memakai endpoint `POST /api/auth/login`; untuk data demo gunakan `guru@dolan.test` / `password123` (tersedia setelah database backend diisi dengan seed). Frontend dan backend berjalan terpisah di port `5173` dan `3000`; sesuaikan `VITE_DOLAN_API_URL` di `.env` bila API memakai alamat lain.

Backend belum menyediakan endpoint soal live untuk siswa atau event sinkronisasi smartboard. Jadi, gabung room tercatat di server, sedangkan soal dan skor Arena masih simulasi lokal. Latihan kelas dari menu Latihan tercatat penuh di backend.

Catatan: `api/database/seed.js` di backend mengosongkan tabel sebelum mengisi data demo. Jangan jalankan seed pada database yang datanya ingin dipertahankan.
