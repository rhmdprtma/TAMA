# TAMA — UI Refresh & Backend Auth Integration

Versi ini memperbarui seluruh halaman agar konsisten dan responsif, serta menghubungkan pendaftaran, login, sesi, dan profil ke backend PostgreSQL. Password dan PIN di-hash di server; browser tidak menyimpan kredensial atau sesi di LocalStorage.

## Status fitur
- Pendaftaran, login, logout, dan profil: terhubung ke API backend.
- Saldo, top-up, QR payment, dan transfer uang: belum tersedia. Halaman transfer hanya pratinjau dan tidak mengubah saldo.
- Riwayat: belum aktif karena ledger transaksi belum dibuat.
- Mode hanya pengembangan/sandbox; bukan layanan keuangan aktif.

Lihat `backend/README.md` untuk persiapan database dan menjalankan server. Jalankan frontend dari server Express yang sama agar cookie sesi same-origin berfungsi.
