# StokPintar (MVP)

Sistem prediksi permintaan & stok barang toko — implementasi Fase 1 (MVP) sesuai
`PRD_Sistem_Prediksi_Barang.md`.

## Stack

| Bagian     | Teknologi                                              |
|------------|---------------------------------------------------------|
| Framework  | Next.js 14 (App Router) + TypeScript                    |
| Database   | SQLite, diakses via Prisma ORM                           |
| Auth       | Session cookie (JWT via `jose`) + `bcryptjs` untuk hash  |
| Styling    | Tailwind CSS                                             |
| Grafik     | Recharts                                                  |
| Validasi   | Zod                                                       |
| Prediksi   | Moving Average mingguan, murni TypeScript (`src/lib/prediction.ts`) |

## Struktur proyek

```
prisma/
  schema.prisma       # model User, Barang, Transaksi, Prediksi
  seed.ts             # buat akun admin + contoh data barang/transaksi
src/
  middleware.ts        # proteksi semua route kecuali /login
  app/
    login/page.tsx     # FR-08: form login
    (app)/             # halaman yang butuh login
      dashboard/        # FR-05, FR-06 (ringkasan): total barang, terlaris, stok menipis, tren
      barang/            # FR-01: CRUD data barang
      penjualan/         # FR-02: input transaksi penjualan + riwayat
      prediksi/          # FR-04, FR-05: pilih barang -> grafik aktual vs prediksi
    api/
      auth/login, auth/logout
      barang, barang/[id]
      transaksi, transaksi/[id]
      prediksi/[barangId]   # hitung Moving Average dari histori transaksi
  components/           # UI primitif + komponen per fitur
  lib/
    db.ts               # Prisma client singleton
    auth.ts             # hash password + session (cookie)
    session.ts           # primitif JWT (dipakai middleware, Edge-safe)
    prediction.ts         # agregasi mingguan + Moving Average
    validators.ts          # skema Zod untuk input form/API
```

## Menjalankan proyek

Node.js belum terpasang di environment tempat proyek ini dibuat, jadi belum
sempat di-`npm install` / dites jalan. Langkah setup:

1. **Install Node.js 20 LTS** (https://nodejs.org) bila belum ada.
2. Masuk ke folder proyek lalu install dependency:
   ```
   cd stokpintar
   npm install
   ```
3. Salin `.env.example` menjadi `.env`, lalu sesuaikan `SESSION_SECRET`,
   `ADMIN_EMAIL`, `ADMIN_PASSWORD`:
   ```
   cp .env.example .env
   ```
4. Buat database SQLite + tabel dari schema:
   ```
   npx prisma migrate dev --name init
   ```
5. Isi akun admin awal + beberapa contoh barang:
   ```
   npm run seed
   ```
6. Jalankan server pengembangan:
   ```
   npm run dev
   ```
   Buka http://localhost:3000, login dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD`
   dari `.env`.

## Catatan implementasi

- **Mesin prediksi**: agregasi transaksi per minggu (Senin–Minggu), lalu
  rata-rata 4 minggu terakhir sebagai prediksi minggu berikutnya. Sesuai NFR
  di PRD, prediksi baru ditampilkan setelah minimal 8 minggu data historis
  (`MIN_MINGGU_DATA` di `src/lib/prediction.ts`) — sebelum itu UI menampilkan
  pesan "data belum cukup".
- **Stok menipis**: dashboard & tabel barang menandai barang dengan
  `stokSaatIni <= 5` (ambang tetap, sederhana) — ini pendekatan minimal untuk
  FR-06, belum sistem notifikasi penuh (direncanakan Fase 2 di PRD).
- **Stok otomatis berkurang**: saat transaksi penjualan dicatat, `stokSaatIni`
  barang terkait otomatis dikurangi (dan dikembalikan bila transaksi dihapus).
- **Model `Prediksi`** di schema disiapkan sesuai struktur data PRD §9, tapi
  endpoint `/api/prediksi/[barangId]` saat ini hanya menghitung on-the-fly
  (belum auto-save tiap request, supaya tidak menumpuk baris duplikat setiap
  halaman dibuka). Simpan-ke-riwayat bisa ditambahkan sebagai aksi terpisah
  kalau dibutuhkan (mis. tombol "Simpan Prediksi Ini").
- Import CSV/Excel (FR-03), laporan & ekspor (FR-07), dan notifikasi stok
  penuh (FR-06) sengaja belum dibuat — itu scope Fase 2 menurut PRD §13.

## Belum diverifikasi

Karena Node.js tidak tersedia di sandbox tempat kode ini ditulis, proyek ini
**belum pernah di-`npm install` atau dijalankan**. Setelah menjalankan langkah
di atas, kemungkinan ada error kecil (typo import, versi paket) yang wajar
muncul di percobaan pertama — laporkan pesan errornya untuk diperbaiki.
