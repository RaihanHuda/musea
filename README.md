# Musea

Musea mempertemukan seniman dengan kafe dan restoran yang ingin menyewa karya. Kedua pihak dapat mengirim penawaran, memilih rotasi bulanan, menegosiasikan biaya, mencatat pengiriman dan mengonfirmasi pengembalian. Pengunjung cukup membuka tautan atau memindai QR di samping lukisan.

![Contoh ruang di Musea](public/assets/hero.webp)

[Konsep dan bahan diskusi dosen](DISKUSI.md) · [Asal aset dan lisensi](ASSETS.md)

## Menjalankan di Mac

1. Klik dua kali **Jalankan MUSEA.command**. Pintasan mencari PHP dari terminal, MAMP atau XAMPP.
2. Buka [http://127.0.0.1:8787](http://127.0.0.1:8787) bila halaman belum terbuka. Biarkan jendela Terminal berjalan.
3. Untuk berhenti, tekan **Control + C** di jendela server. Jika alamat sudah aktif, cukup buka tautan yang sama.

Kebutuhan utama adalah PHP 8.2 atau lebih baru dengan PDO SQLite, GD (termasuk JPEG, PNG, WebP) dan mbstring. Proyek sudah menyertakan berkas font, ikon dan pustaka QR. Demo tidak memerlukan npm, Composer, kunci API, atau server MySQL.

Jika membuka melalui terminal, jalankan perintah berikut dari folder proyek.

```sh
sh "./Jalankan MUSEA.command"
```

Atau jalankan langsung memakai PHP yang tersedia di PATH pada macOS atau Linux.

```sh
MUSEA_DEMO=1 php -d display_errors=0 -d upload_max_filesize=7M -d post_max_size=8M -S 127.0.0.1:8787 -t public
```

## Demo singkat

1. Dari beranda, pilih **Coba di Dinding**. Bandingkan tampilan dengan dan tanpa lukisan, lalu geser lukisan.
2. Pilih **Masuk untuk mengajukan** dan masuk sebagai **Pemilik kafe**. Contoh ini memakai Kopi Sela dan lukisan *Menjelang Pulang* milik Nala.
3. Pilih dua bulan, **Ganti karya tiap bulan**, lalu pilih *Pasang Sore*. Isi sewa 225000 dan ongkir 50000 per karya, ditanggung kafe. Baca ketentuan, centang persetujuan, kirim penawaran.
4. Pilih **Lihat sebagai Nala Pratiwi**. Klik **Tawar ulang**, ubah tarif menjadi 250000, lalu kirim. Kembali lewat **Lihat sebagai Kopi Sela**, periksa riwayat dan setujui. Rincian dapat dicetak atau disimpan sebagai PDF lewat dialog cetak browser.
5. Catat titik serah kafe dan titik pengembalian di sisi seniman. Coba konfirmasi pembayaran, penyerahan, pemeriksaan dan pemasangan. Gunakan keterangan serta gambar contoh saja. Tombol ganti peran hanya muncul di antara dua akun contoh pada mode demo.
6. Buka **QR karya** dan unduh PNG. Akhiri siklus melalui konfirmasi pengembalian oleh kafe dan penerimaan oleh seniman. Untuk rotasi, proses dilanjutkan dengan lukisan berikutnya.

Untuk menguji pengajuan dari sisi seniman, masuk sebagai **Seniman**, buka **Ruang Pamer**, pilih Kopi Sela, lalu **Ajukan Karya**. Gunakan periode yang masih kosong.

## Data dan konfigurasi

- Folder `public/` adalah satu-satunya akar web. `public/index.html` perlu dibuka melalui PHP agar sesi dan API berfungsi. GitHub menyimpan kode. Hosting statis saja tidak menjalankan backend ini.
- PHP membuat basis data, folder foto, bukti dan sesi secara otomatis di `data/`. Folder ini diabaikan Git. Cadangkan seluruh folder untuk memindahkan data lokal.
- `MUSEA_DATA` mengatur lokasi data. `MUSEA_DEMO=1` mengisi data fiktif saat pertama membuat basis data dan mengaktifkan pilihan akun contoh pada koneksi lokal. Gunakan lokasi baru untuk menguji akun sungguhan tanpa contoh.
- Untuk menjalankan basis data bersih di port lain gunakan `MUSEA_DATA="$PWD/data/mandiri" MUSEA_DEMO=0 php -d upload_max_filesize=7M -d post_max_size=8M -S 127.0.0.1:8789 -t public`. Daftar dengan dua peran di browser atau profil browser yang terpisah.
- Kode QR memuat URL halaman. Alamat 127.0.0.1 hanya membuka server di perangkat itu sendiri. Untuk pemakaian di kafe, jalankan aplikasi di alamat HTTPS yang dapat diakses pengunjung, kemudian buat dan cetak QR dari alamat tersebut.
- Akun contoh dapat diakses pengguna lain di laptop. Jangan memasukkan alamat asli atau bukti transaksi nyata ke akun contoh. Kontak publik opsional berbeda dari alamat email login.

## Struktur aplikasi

| Bagian | Fungsi |
| --- | --- |
| `public/app.js` dan `public/style.css` | Halaman utama, profil, koleksi, pencarian, Studio, pratinjau dan QR |
| `public/match.js` | Pencocokan tag, ukuran dan periode kosong |
| `public/rental.js` dan `public/rental.css` | Penawaran, jadwal rotasi, rincian biaya, linimasa dan cetak |
| `public/api.php` | API HTTP internal, sesi dan pemeriksaan akses |
| `app/core.php` | Validasi, penyimpanan gambar, katalog dan profil |
| `app/rentals.php` | Perhitungan ulang di server, reservasi, tawar ulang dan serah terima |
| `app/schema.sql` dan `app/rentals.sql` | Struktur awal dan migrasi tabel. Migrasi kolom bukti juga berjalan saat inisialisasi API |
| `app/seed.php` | Akun, lukisan dan kafe fiktif |

## Pengujian

Tes logika memakai Node.js 22.7+ dengan deteksi modul ES. Tes integrasi memakai Python 3.9+, curl dan PHP. Basis data tes bersifat sementara.

```sh
node tests/match.mjs
python3 tests/integration.py
```

Jika PHP hanya ada di MAMP, tetapkan `PHP_BIN` ke lokasi PHP sebelum tes. Contoh pada laptop pengembangan memakai `PHP_BIN=/Applications/MAMP/bin/php/php8.3.36/bin/php python3 tests/integration.py`.

## Cakupan prototipe

Transfer, pembayaran ongkir, pemesanan kurir, pemeriksaan kondisi fisik dan penyelesaian keluhan dilakukan oleh mitra. Aplikasi menyimpan konfirmasi dan catatan. Untuk penggunaan publik masih perlu penyiapan hosting HTTPS, pemulihan akun, pembatasan percobaan login, pencadangan data, moderasi dan prosedur menangani sengketa. Matikan mode demo dan gunakan basis data baru untuk penggunaan publik.

## Demo di Vercel

Versi publik untuk presentasi memakai data fiktif dari `demo/fixtures.json`. Pilih **Masuk**, lalu **Seniman** atau **Pemilik kafe**. Kamu bisa berpindah peran di halaman penawaran tanpa mengirim data ke mitra sungguhan. Perubahan disimpan di IndexedDB browser yang dipakai. Simulasi ini tidak menyinkronkan perubahan antarperangkat.

Jalankan `node demo/build.mjs` dari folder proyek untuk menghasilkan `dist/`. Periksa hasil dengan `node tests/demo.mjs`. Vercel dapat membangun versi ini dari akar repo menggunakan `vercel.json`. Untuk Vercel Drop, pilih isi `dist/` atau arsip ZIP yang memiliki `index.html` langsung di akarnya. Unggah hanya hasil build. Folder PHP, sesi, bukti transaksi, dan basis data pribadi tidak disertakan.

QR untuk karya dan profil contoh bisa dibuka dari perangkat lain. Entri tambahan hanya dapat diakses di browser yang membuatnya. Gunakan versi PHP dan SQLite untuk menguji login, hak akses dan database bersama.

Untuk presentasi tanpa internet, jalankan `node demo/offline.mjs` lalu buka `MUSEA.html` dari folder proyek. File ini sudah memuat seluruh foto dan font. QR dan tautan publik dinonaktifkan di versi offline. Jika browser membatasi penyimpanan file lokal, perubahan dapat hilang setelah halaman ditutup.
