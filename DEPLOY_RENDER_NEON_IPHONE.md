# Deploy TAMA untuk akses publik (iPhone)

TAMA dapat dibuka oleh siapa pun setelah deployment selesai dan alamat situs dibagikan. Versi ini adalah **dompet Sandbox**, bukan layanan uang sungguhan seperti DANA. Semua saldo dan transfer hanyalah data demo.

## 1. Upload ke GitHub
1. Buat repository publik bernama `TAMA` (atau nama pilihanmu).
2. Upload seluruh isi folder `TAMA-main` ke root repository. Pastikan `backend/`, `app.js`, `home.html`, dan file HTML lain berada di root yang sama.
3. Pastikan folder `backend/prisma/migrations/` ikut ter-upload.
4. Jangan upload `.env`, password database, PIN, token, atau secret.

## 2. Siapkan PostgreSQL
1. Buat database PostgreSQL di Neon atau penyedia PostgreSQL lain.
2. Salin connection string database dan simpan sebagai secret di Render, jangan di GitHub.

## 3. Buat Web Service di Render
1. Hubungkan repository GitHub dan buat **Web Service**.
2. Runtime: Node.
3. Root Directory: `backend`.
4. Build Command: `npm install`.
5. Start Command: `npx prisma migrate deploy && npm start`.
6. Environment Variables: `NODE_ENV=production`, `DATABASE_URL` berisi connection string PostgreSQL, dan `ENABLE_SANDBOX_TOPUP=false`.
7. Deploy dan tunggu sampai status layanan Live.

## 4. Verifikasi
1. Buka `https://NAMA-LAYANAN.onrender.com/api/health`; pastikan `status: ok` dan `database: connected`.
2. Buka alamat utama layanan.
3. Buat dua akun uji dengan nomor berbeda, lalu coba login, logout, dan transfer Sandbox. Transfer memerlukan PIN enam digit akun pengirim.
4. Bagikan alamat layanan agar orang lain dapat membuka halaman pendaftaran.

## 5. Top-up demo (opsional)
Top-up dinonaktifkan secara default. Jika hanya untuk demo dan kamu ingin mengaktifkan kredit simulasi publik, set `ENABLE_SANDBOX_TOPUP=true` lalu redeploy. Batas Rp500.000 per akun dalam 24 jam. Kredit ini tidak bernilai uang dan tidak dapat dicairkan.

## 6. Batasan penting
- Belum menerima deposit dari rekening atau kartu.
- Belum mengirim uang ke DANA, bank, atau e-wallet lain.
- Belum memproses QRIS, tagihan, pulsa, atau penarikan.
- Saldo demo tidak dapat ditukar menjadi uang.

Untuk layanan seperti DANA, TAMA memerlukan kajian regulasi dan perizinan Bank Indonesia sesuai model bisnis, badan usaha, kerja sama dengan PJP/bank berizin, KYC/AML, keamanan operasional, rekonsiliasi, penanganan pengaduan, dan audit. Jangan meminta pengguna memasukkan uang sungguhan ke versi Sandbox ini.

## Biaya dan akses
GitHub menyimpan kode, bukan menjalankan backend/database. Render dan PostgreSQL adalah layanan terpisah; paket gratis, batas pemakaian, sleep/cold start, dan harga dapat berubah. Domain `onrender.com` dapat dipakai untuk uji publik; domain sendiri opsional.
