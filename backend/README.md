# TAMA Backend — Sandbox Wallet Stage 3

Backend untuk lingkungan pengembangan/pengujian. Frontend TAMA disajikan oleh Express pada origin yang sama agar cookie sesi HttpOnly dapat digunakan. Menyediakan saldo demo, ledger, dan transfer antar akun Sandbox. Tidak ada integrasi uang sungguhan.

## Kebutuhan
- Node.js 20+
- Docker Desktop atau PostgreSQL 16+

## Menjalankan
1. Salin `.env.example` menjadi `.env`.
2. Jalankan database: `docker compose up -d`.
3. Jalankan `npm install`.
4. Jalankan `npx prisma generate`.
5. Jalankan `npx prisma migrate dev --name init` untuk membuat tabel.
6. Jalankan `npm run dev`.
7. Buka `http://localhost:3000`.
8. Periksa `http://localhost:3000/api/health`; status `database: connected` menandakan koneksi database berhasil.

## Endpoint
- `GET /api/health` — status layanan sekaligus pemeriksaan koneksi database.
- `POST /api/auth/register` — `{ "name", "phone", "password", "pin" }`.
- `POST /api/auth/login` — `{ "phone", "password" }`.
- `POST /api/auth/logout` — mengakhiri sesi.
- `GET /api/me` — profil pengguna dengan cookie sesi.
- `GET /api/wallet` — saldo Sandbox dan 10 aktivitas terakhir.
- `POST /api/wallet/sandbox/topup` — kredit demo nominal tetap (hanya jika `ENABLE_SANDBOX_TOPUP=true`; batas Rp500.000 per akun per 24 jam), body `{ "amount": 10000, "requestId": "UUID" }`.
- `POST /api/wallet/sandbox/transfer` — transfer simulasi antar akun terdaftar, body `{ "phone": "08...", "pin": "123456", "amount": 1000, "note": "opsional", "requestId": "UUID" }`.
- `GET /api/wallet/history` — maksimal 100 entri ledger Sandbox.

Cookie sesi bersifat HttpOnly dan token acak disimpan dalam bentuk hash di database. Kata sandi dan PIN di-hash menggunakan Argon2id. PIN transaksi diverifikasi dengan Argon2id sebelum transfer Sandbox diproses. Jangan gunakan PIN enam digit sebagai satu-satunya faktor login.

## Catatan penting
- Versi ini untuk pengembangan saja, bukan produksi. Header CSP dinonaktifkan sementara karena halaman masih memakai skrip inline; sebelum produksi, pindahkan skrip inline ke berkas eksternal lalu aktifkan CSP dengan ketat.
- Sebelum produksi, wajib gunakan HTTPS, pengelolaan secret, backup terenkripsi, pemantauan, pengujian keamanan, dan kebijakan retensi.
- Top-up Sandbox hanya membuat kredit demo dan dinonaktifkan secara default; pengelola dapat mengaktifkannya secara eksplisit melalui `ENABLE_SANDBOX_TOPUP=true` (dengan batas Rp500.000 per akun per 24 jam). Transfer Sandbox hanya memindahkan saldo demo antar akun TAMA yang terdaftar. Ledger disimpan di server; nominal menggunakan integer rupiah, pengurangan saldo bersyarat, transaksi database serializable, dan request ID untuk mencegah pemrosesan ganda. Ini bukan saldo uang nyata, bukan bukti pembayaran, dan tidak terhubung ke QRIS, bank, atau e-wallet.
- Operasional layanan pembayaran sungguhan memerlukan badan usaha, perizinan/kerja sama penyedia berizin, serta pemeriksaan kepatuhan yang sesuai.

## Pemecahan masalah
- Jika `/api/health` menampilkan `503`, pastikan container PostgreSQL aktif dengan `docker compose ps`.
- Jika Prisma belum mengenali tabel, jalankan `npx prisma migrate dev --name init` dari folder `backend`.
- Jika browser tidak bisa membuka halaman, pastikan server berjalan pada port yang sama dan akses melalui `http://localhost:3000`, bukan membuka HTML langsung.
- Untuk menghentikan server, tekan `Ctrl+C`. Untuk menghentikan database lokal, jalankan `docker compose down` dari folder `backend`.
