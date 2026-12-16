<div align="center">

<img src="assets/icon.jpg" width="112" alt="Logo TAMA">

# TAMA
### Dompet digital — UI & akun tahap pengembangan

**Tampilan mobile-first yang diperbarui, dengan autentikasi backend dan sesi server.**

</div>

---

## Fitur pada versi ini
- Desain ulang halaman masuk, daftar, beranda, transfer, aktivitas, profil, dan pengaturan.
- Pendaftaran dan login melalui API backend.
- Kata sandi dan PIN di-hash di server menggunakan Argon2id.
- Sesi menggunakan cookie HttpOnly; data akun tidak disimpan di LocalStorage.
- Status kesehatan API memeriksa koneksi database, bukan hanya proses server.
- Halaman tetap menampilkan pesan koneksi saat backend tidak tersedia, tanpa salah menganggap pengguna sudah logout.
- Tampilan responsif untuk layar ponsel dan desktop.

## Status fitur keuangan
Akun dapat didaftarkan secara publik setelah aplikasi di-deploy. Saldo, top-up, dan transfer antar akun tetap **Sandbox/demo**; bukan uang sungguhan. Transfer demo memerlukan PIN transaksi. QRIS, pembayaran tagihan, transfer bank/e-wallet, dan pencairan belum terhubung ke penyedia pembayaran.

## Menjalankan lokal
Lihat [`backend/README.md`](backend/README.md) untuk langkah lengkap menyiapkan PostgreSQL, Prisma, dan server Express. Setelah server aktif, periksa `/api/health` untuk memastikan database tersambung. Setelah server berjalan, buka `http://localhost:3000`. Jangan membuka file HTML langsung karena autentikasi membutuhkan backend.

## Struktur utama
```text
TAMA-main/
├── index.html
├── home.html
├── transfer.html
├── history.html
├── profile.html
├── settings.html
├── app.js
├── style.css
├── assets/icon.jpg
└── backend/
    ├── prisma/schema.prisma
    └── src/
```

## Catatan
Ini adalah fondasi pengembangan, bukan dompet digital yang siap menerima atau mengirim uang. Integrasi pembayaran sungguhan hanya boleh dilakukan melalui penyedia berizin dan proses kepatuhan yang sesuai.


## Stage 3 — Sandbox Wallet

Stage 3 menambahkan saldo demo yang dikelola backend, top-up Sandbox nominal tetap, transfer simulasi antar akun TAMA, dan riwayat ledger. Seluruhnya hanya untuk pengujian; tidak ada uang sungguhan yang diterima atau dikirim. Jalankan migrasi Prisma setelah memperbarui kode: `cd backend`, lalu `npx prisma migrate dev --name sandbox_wallet_stage3`, `npx prisma generate`, dan `npm run dev`.


## Deployment publik dari iPhone
Lihat `DEPLOY_RENDER_NEON_IPHONE.md` untuk panduan mengunggah project ke GitHub dan deploy backend + frontend melalui Render dengan PostgreSQL Neon. Ini hanya Sandbox, bukan layanan uang sungguhan.


## Stage 4 — Public Sandbox hardening
Stage 4 menambahkan normalisasi nomor Indonesia, verifikasi PIN saat transfer, pembatasan percobaan PIN, proteksi same-origin, kontrol top-up demo, serta penyesuaian instalasi Prisma untuk deployment. Lihat `STAGE4_CHANGELOG.md`. Aplikasi dapat dibuka publik setelah di-deploy, tetapi tetap bukan layanan uang sungguhan.
