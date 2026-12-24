# Panduan Penggunaan Musea

**AXIS 2026 · Tim 24 TO 25 · Institut Teknologi PLN**

[README](../README.md) · [Checklist pengumpulan](CHECKLIST-PENGUMPULAN.md) · [Situs utama](https://musea-ecru.vercel.app/) · [Mode demo](https://musea-ecru.vercel.app/?demo=1)

## Mulai tanpa membuat akun

Buka mode demo di browser yang mengizinkan penyimpanan situs. Pilih profil sesuai tugas di bawah. Saat mencoba beberapa peran dalam satu transaksi, gunakan tombol pergantian peran di tab yang sama. Gunakan data fiktif. Jika jadwal sudah terpakai, pilih periode lain atau gunakan profil browser baru.

| Tujuan | Mulai dari | Hasil yang dapat diperiksa |
| --- | --- | --- |
| Membuka karya dari QR | [Menjelang Pulang](https://musea-ecru.vercel.app/?demo=1#/karya/7) → Kode QR | QR mengarah ke detail karya. Riwayat memuat Meja Merah, Kopi Sela, dan Hotel Niskala. |
| Memilih lukisan | Masuk sebagai Kopi Sela → Match → Dinding bangku panjang | Lukisan yang muat dan tersedia diurutkan berdasarkan tag dan kota. |
| Mengajukan dari sisi seniman | Masuk sebagai Nala Pratiwi → [Kopi Sela](https://musea-ecru.vercel.app/?demo=1#/ruang/8) → Ajukan sewa | Seniman memilih karya miliknya untuk ditawarkan kepada pemilik tempat. |
| Menguji transaksi sewa | [Skenario rotasi dua bulan](../README.md#5-alur-pengguna) | Setelah tawar ulang, total yang ditanggung Kopi Sela adalah Rp600.000. |
| Membeli karya | [Satu Tarikan](https://musea-ecru.vercel.app/?demo=1#/karya/10006) → Beli karya | Pembeli bisa memilih karya asli atau meminta versi modifikasi. |

### Mencoba chat dan pesanan modifikasi

1. Buka *Satu Tarikan* sebagai tamu, pilih **Beli karya**, lalu gunakan profil pembeli **Alya Putri**. Jika masih masuk sebagai mitra sewa, keluar dari profil itu dahulu.
2. Pilih **Pesan modifikasi**. Tuliskan “Bisakah dibuat ukuran 75 × 75 cm dengan warna biru lebih muda?” lalu pilih **Kirim permintaan**.
3. Pilih **Beralih ke Bima Arga**. Balas di percakapan dan pilih **Buat penawaran**. Isi rincian pekerjaan, harga akhir, dan ongkir.
4. Beralih kembali ke Alya untuk meninjau penawaran. Lanjutkan sampai seniman mencatat penyerahan dan pembeli mengonfirmasi penerimaan. Periksa bahwa *Satu Tarikan* yang asli tetap tersedia.

## Urutan rekaman demo 2 menit 50 detik

Rekam interaksi di website. Siapkan satu transaksi yang sudah sampai tahap pemasangan agar riwayat bisa ditunjukkan tanpa menunggu semua tahapan selama rekaman.

| Waktu | Tampilan dan inti penjelasan |
| --- | --- |
| 00:00–00:20 | Buka *Menjelang Pulang*. Jelaskan risiko satu lukisan dipesan dua tempat pada jadwal yang sama. |
| 00:20–00:50 | Buka Match sebagai Kopi Sela. Tunjukkan ukuran dinding dan coba posisi lukisan. |
| 00:50–01:25 | Ajukan dua bulan dengan rotasi *Pasang Sore*. Tunjukkan pihak yang membayar ongkir. |
| 01:25–01:55 | Tawar ulang sebagai Nala, lalu kembali ke Kopi Sela. Tunjukkan total baru dan persetujuan sewa. |
| 01:55–02:25 | Buka transaksi yang sudah disiapkan. Tunjukkan serah terima, pemasangan, dan riwayat pajang. |
| 02:25–02:50 | Buka halaman karya dari QR, lalu perlihatkan pilihan pembelian. Tutup dengan manfaat jadwal terpusat bagi kedua mitra. |

## Situs utama dan data pengguna

Pengunjung bisa menjelajahi 16 karya dan 12 tempat di katalog awal tanpa masuk. Untuk mengajukan sewa sungguhan, buat akun seniman atau pemilik tempat di **Masuk → Daftar**. Daftarkan satu ruang untuk setiap bidang pajang. Kolom jenis tempat menerima pilihan dari daftar dan isian baru. Klik jenis di halaman Ruang Pamer untuk melihat lokasinya, lalu coba lukisan pada dinding tersebut. Profil bawaan memakai mode demo untuk transaksi. Pengguna terdaftar dapat bekerja sama melalui unggahan masing-masing.

**Riwayat pajang** di halaman karya memperlihatkan nama tempat, jenis tempat, kota, dan tanggal. Dari halaman tempat, pilih salah satu karya yang pernah dipajang untuk melihat perjalanan karya tersebut. Sebuah periode dimulai ketika pemasangan dikonfirmasi dan berakhir ketika tempat menyerahkan kembali karya. Setiap lukisan dalam rotasi punya periode sendiri. Katalog demo memuat 21 catatan fiktif untuk 16 lukisan. Pada unggahan pengguna, riwayat hanya mengikuti pemasangan yang dikonfirmasi.

**Akses dari QR dan akun**. Tamu bisa melihat karya, seniman, ruang pamer, riwayat, dan pratinjau dinding. Dari **Ajukan sewa**, pemilik tempat memilih karya untuk ruangnya atau seniman memilih tempat tujuan untuk karyanya. Match hanya tampil untuk kedua peran ini dan berawal dari unggahan mereka sendiri. Akun pembeli tidak perlu mengunggah ruang.

**Pembelian dan chat**. Dari halaman karya, pembeli dapat membuka percakapan privat dengan seniman atau meminta karya asli maupun versi modifikasi. Di Studio, buka Pesan & pembelian untuk membalas. Seniman menawarkan harga akhir termasuk ongkir dan rincian pekerjaan. Pembeli menyetujui penawaran. Pembayaran diatur langsung oleh kedua pihak. Seniman mencatat penyerahan dan pembeli mengonfirmasi penerimaan. Karya asli yang disepakati berstatus dipesan hingga dibatalkan atau diterima. Pesanan modifikasi tidak mengubah status karya asli. Gunakan data fiktif saat mencoba simulasi di mode demo.

### Menyiapkan versi daring

1. Gunakan Node.js 24 dan pnpm. Jalankan `pnpm install --frozen-lockfile` dan `pnpm build` dari akar proyek. Tanpa variabel produksi, build lokal menghasilkan aset web tanpa melakukan perubahan basis data.
2. Hubungkan integrasi Supabase ke proyek Vercel. Server memakai `POSTGRES_URL` dari pooler transaksi, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` dan `SUPABASE_SECRET_KEY`. Simpan hanya di konfigurasi server. Jangan unggah berkas lingkungan atau data lokal.
3. Buat bucket privat `musea-media` untuk WebP maksimum 3 MiB dan arahkan URL situs Auth ke domain aplikasi. Pasang variabel produksi hanya pada lingkungan tepercaya. Pisahkan basis data pengujian dan produksi.
4. Jalankan deploy dari akar proyek. `cloud/build.mjs` menyiapkan skema `musea` dalam satu transaksi dan mengisi katalog contoh. Pilih skema itu di Table Editor Supabase untuk melihat data. Vercel menyajikan `web-build/` dan fungsi `api/musea.js`.

### Akun dan privasi

Nama pengguna dan kata sandi dikelola melalui Supabase Auth. Server membentuk pengenal internal dari nama pengguna dengan domain khusus `.invalid`. Pengenal tersebut tidak menerima email. Login lintas perangkat menggunakan nama pengguna yang sama. Pemulihan lewat email belum tersedia. Kontak publik bersifat opsional dan tidak digunakan untuk autentikasi.

Cookie sesi memakai HttpOnly, Secure, dan SameSite. API memeriksa kepemilikan, giliran, dan versi tawaran setiap kali data diubah. Foto katalog disajikan lewat API. Hanya mitra sewa terkait yang dapat mengakses foto kondisi dan riwayat transaksi. Kode peran internal `kafe` tetap dipakai untuk seluruh pemilik tempat demi kompatibilitas dengan data lama. Jenis tempat diambil dari setiap ruang.

## Menjalankan versi PHP di Mac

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

## Serah terima dan pengembalian di mode demo

1. Dari beranda, pilih **Coba di Dinding**. Bandingkan tampilan dengan dan tanpa lukisan, lalu geser lukisan.
2. Pilih **Ajukan sewa** dan masuk sebagai **Pemilik tempat**. Contoh ini memakai Kopi Sela dan lukisan *Menjelang Pulang* milik Nala.
3. Pilih dua bulan, **Ganti karya tiap bulan**, lalu pilih *Pasang Sore*. Isi sewa 225000 dan ongkir 50000 per karya, ditanggung kafe. Baca ketentuan, centang persetujuan, kirim penawaran.
4. Pilih **Lihat sebagai Nala Pratiwi**. Klik **Tawar ulang**, ubah tarif menjadi 250000, lalu kirim. Kembali lewat **Lihat sebagai Kopi Sela**, periksa riwayat dan setujui. Rincian dapat dicetak atau disimpan sebagai PDF lewat dialog cetak browser.
5. Catat titik serah kafe dan titik pengembalian di sisi seniman. Coba konfirmasi pembayaran, penyerahan, pemeriksaan dan pemasangan. Gunakan keterangan serta gambar contoh saja. Tombol ganti peran hanya muncul di antara dua akun contoh pada mode demo.
6. Buka **QR karya** dan unduh PNG. Akhiri siklus melalui konfirmasi pengembalian oleh kafe dan penerimaan oleh seniman. Untuk rotasi, proses dilanjutkan dengan lukisan berikutnya.

Untuk menguji pengajuan dari sisi seniman, masuk sebagai **Seniman**, buka **Ruang Pamer**, pilih Kopi Sela, lalu **Ajukan sewa**. Gunakan periode yang masih kosong.

## Data dan konfigurasi PHP lokal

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
| `public/inbox.js` | Chat, pesanan modifikasi, dan penjualan karya asli |
| `public/match.js` | Pencocokan tag, ukuran dan periode kosong |
| `public/rental.js` dan `public/rental.css` | Penawaran, jadwal rotasi, rincian biaya, linimasa dan cetak |
| `api/musea.js` dan `cloud/client.js` | API Vercel, koneksi Supabase Auth dan Storage, sesi |
| `cloud/schema.sql`, `cloud/service.mjs` dan `cloud/db.mjs` | PostgreSQL, hak akses, transaksi dan riwayat pajang |
| `app/venues.json`, `app/exhibitions.json` | Tempat dan periode pajang fiktif |
| `public/api.php` | API HTTP internal, sesi dan pemeriksaan akses |
| `app/core.php` | Validasi, penyimpanan gambar, katalog dan profil |
| `app/rentals.php` | Perhitungan ulang di server, reservasi, tawar ulang dan serah terima |
| `app/schema.sql` dan `app/rentals.sql` | Struktur awal dan migrasi tabel. Migrasi kolom bukti juga berjalan saat inisialisasi API |
| `app/seed.php` | Akun, lukisan dan kafe fiktif |

## Pengujian

Jalankan `pnpm install --frozen-lockfile` terlebih dahulu. Tes memakai Node.js 24 dan PostgreSQL lokal melalui PGlite. Tabel akun Auth disimulasikan untuk pengujian tanpa akses produksi. Tes integrasi memakai Python 3.9+, curl dan PHP. Basis data tes bersifat sementara.

```sh
node demo/build.mjs
node tests/match.mjs
node tests/demo.mjs
node tests/cloud.mjs
python3 tests/integration.py
```

Jika PHP hanya ada di MAMP, tetapkan `PHP_BIN` ke lokasi PHP sebelum tes. Contoh pada laptop pengembangan memakai `PHP_BIN=/Applications/MAMP/bin/php/php8.3.36/bin/php python3 tests/integration.py`.

## Batas layanan

Transfer, pembayaran ongkir, pemesanan kurir, pemeriksaan kondisi fisik dan penyelesaian keluhan dilakukan oleh mitra. Aplikasi menyimpan konfirmasi dan catatan. Sebelum dipakai untuk transaksi komersial, siapkan pemulihan akun, pencadangan terjadwal, moderasi, dan prosedur menangani sengketa.

## Demo terpisah

[Mode demo](https://musea-ecru.vercel.app/?demo=1) memakai data contoh dan menyimpan perubahan di browser masing-masing. Data demo lama serta data PHP di Mac tetap terpisah dari akun Supabase. Pilih **Masuk → Pilih profil lain** untuk memainkan peran Hotel Niskala atau tempat lain. Versi ini tidak memerlukan akun asli.

Jalankan `node demo/build.mjs` untuk membuat demo statis di `dist/`. QR untuk karya dan profil bawaan tersedia lintas perangkat. Entri tambahan di mode demo hanya tersedia di browser yang membuatnya.

Untuk presentasi tanpa internet, jalankan `node demo/offline.mjs` lalu buka `MUSEA.html` dari folder proyek. File ini sudah memuat seluruh foto dan font. QR dan tautan publik dinonaktifkan di versi offline. Jika browser membatasi penyimpanan file lokal, perubahan dapat hilang setelah halaman ditutup.
