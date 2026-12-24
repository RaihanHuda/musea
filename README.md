# Musea

> AXIS 2026 | Frontend Development Competition | GALAKSI 2026

**Kategori:** A. Business & Enterprise Digitalization

**Tim:** 24 TO 25

**Perguruan Tinggi:** Institut Teknologi PLN

**Status proyek:** Siap diuji secara daring. Video demo dan proposal tersedia.

[Buka Musea](https://musea-ecru.vercel.app/) · [Coba sewa tanpa daftar](https://musea-ecru.vercel.app/?demo=1#/karya/7) · [Tonton demo](https://drive.google.com/file/d/1EXdvPXu2Jnn4zUhpZWXA036ZwCG0GZX6/view?usp=sharing) · [Proposal PDF](https://drive.google.com/file/d/1e9oIWZBESXR2tcKkX0YxLir_zQklpS9X/view?usp=sharing) · [Panduan penggunaan](docs/PANDUAN-PENGGUNAAN.md) · [Checklist pengumpulan](docs/CHECKLIST-PENGUMPULAN.md)

![Lukisan lanskap sawah di dinding kafe dalam katalog Musea](public/assets/hero.webp)

## 1. Ringkasan Proyek

Sebuah lukisan asli hanya bisa dipajang di satu tempat pada waktu yang sama. Saat ada dua tawaran untuk bulan yang sama, seniman perlu tahu kapan karya kembali, siapa yang menanggung ongkir, dan berapa tarif terakhir yang disepakati. Pengelola kafe, hotel, atau restoran juga perlu memastikan lukisan itu muat di dindingnya.

Musea menghubungkan katalog karya dengan jadwal ruang pamer. Kedua pihak bisa mengajukan sewa, menawar biaya, dan mencatat perpindahan karya hingga kembali ke seniman. Pengunjung dapat memindai kode QR di samping lukisan untuk mengenal seniman, melihat riwayat pajang, atau membicarakan pembelian.

## 2. Kategori Studi Kasus

**A. Business & Enterprise Digitalization** dipilih karena setiap karya asli merupakan satu unit persediaan. Persetujuan sewa mengunci jadwal karya dan ruang. Persetujuan pembelian menahan karya asli sampai transaksi selesai atau dibatalkan. Pesanan modifikasi dicatat terpisah sehingga karya asli tetap bisa ditawarkan.

## 3. Fitur Utama

| No. | Fitur | Peran pengguna | Keterangan |
| --- | --- | --- | --- |
| 1 | Katalog dan pencarian | Semua pengguna | Telusuri Karya Seni dan Ruang Pamer, cari berdasarkan kata kunci atau tag, lalu simpan pilihan. |
| 2 | Studio | Seniman dan pemilik tempat | Unggah karya beserta tarifnya atau daftarkan bidang dinding, ukuran, anggaran, dan jadwal. |
| 3 | Match | Seniman dan pemilik tempat | Pilih unggahan sendiri untuk menemukan pasangan yang muat dan tersedia setidaknya satu bulan. Urutan mengikuti kesamaan tag dan kota. |
| 4 | Coba di Dinding | Semua pengguna | Geser lukisan pada foto ruangan dan bandingkan tampilan sebelum dan sesudah dipasang. |
| 5 | Penawaran dan rotasi | Kedua mitra sewa | Sepakati periode, tarif, ongkir, pemasangan, dan pilihan mengganti lukisan setiap bulan. |
| 6 | Serah terima | Kedua mitra sewa | Catat kondisi saat dikirim, diterima, dipasang, dan dikembalikan. |
| 7 | QR dan riwayat | Pengunjung | Pindai QR untuk membuka halaman lukisan dan melihat tempat serta periode pajangnya. |
| 8 | Chat dan pembelian | Pembeli dan seniman | Bahas perubahan ukuran atau warna, sepakati harga, lalu konfirmasi penerimaan. |

## 4. Teknologi yang Digunakan

| Bagian | Implementasi |
| --- | --- |
| Frontend | HTML5, CSS responsif, dan JavaScript dengan ES modules tanpa framework UI. |
| Data demo | Berkas JSON berisi 16 karya, 12 ruang, dan 21 catatan pajang fiktif. Perubahan disimpan di IndexedDB pada browser pengguna. |
| Situs utama | API Node.js 24 di Vercel dengan Supabase Auth, PostgreSQL, dan Storage. |
| Versi lokal alternatif | PHP 8.2+ dan SQLite. Versi ini menggunakan penyimpanan terpisah. |
| Hosting | Vercel untuk situs utama dan mode demo. |

## 5. Alur Pengguna

### Menyewa dua lukisan secara bergantian

1. Buka [Menjelang Pulang di mode demo](https://musea-ecru.vercel.app/?demo=1#/karya/7). Pilih **Ajukan sewa → Pemilik tempat · Kopi Sela**.
2. Pilih **Dinding bangku panjang** dan lanjutkan ke **Atur sewa**. Pilih dua bulan yang kosong, aktifkan **Ganti karya tiap bulan**, lalu pilih *Pasang Sore* untuk bulan kedua.
3. Tawarkan Rp225.000 per bulan. Pilih kurir dan tetapkan ongkir pulang pergi Rp50.000 per karya yang ditanggung pemilik tempat. Lengkapi ketentuan, centang persetujuan, lalu pilih **Kirim penawaran**.
4. Pilih **Lihat sebagai Nala Pratiwi → Tawar ulang**. Ubah tarif menjadi Rp250.000 per bulan dan kirim tawaran baru.
5. Kembali melalui **Lihat sebagai Kopi Sela**. Periksa total **Rp600.000**, terdiri dari Rp500.000 sewa dua bulan dan Rp100.000 ongkir dua karya. Pilih **Setujui sewa** dan konfirmasi.
6. Ikuti petunjuk serah terima di Studio. Ganti peran sesuai giliran sampai karya pertama kembali, lalu lanjutkan dengan lukisan kedua. Buka **Riwayat** pada halaman masing-masing karya untuk melihat periode pajangnya.

Seniman juga bisa memulai dari [ruang Kopi Sela](https://musea-ecru.vercel.app/?demo=1#/ruang/8). Untuk mencoba pembelian, ikuti [panduan transaksi](docs/PANDUAN-PENGGUNAAN.md). Pembayaran dan pemesanan kurir dilakukan langsung oleh mitra. Musea mencatat kesepakatan dan konfirmasi mereka.

## 6. Menjalankan Karya

**Untuk juri**, buka [mode demo](https://musea-ecru.vercel.app/?demo=1) di browser modern dengan JavaScript dan penyimpanan situs aktif. Tidak perlu instalasi atau akun Supabase.

**Untuk menjalankan demo lokal**, siapkan Git, Node.js 24 dan Python 3.9+.

```sh
git clone https://github.com/RaihanHuda/musea.git
cd musea
node demo/build.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Buka [127.0.0.1:8080](http://127.0.0.1:8080/). Proses ini menggabungkan data dari `demo/fixtures.json`, `app/collection.json`, `app/venues.json`, dan `app/exhibitions.json`. Untuk versi server, jalankan `pnpm install --frozen-lockfile` lalu `pnpm build`. Lihat [konfigurasi Supabase, opsi PHP, dan pengujian](docs/PANDUAN-PENGGUNAAN.md).

## 7. Pengujian Fungsional

| Skenario | Hasil yang diharapkan | Hasil aktual | Status |
| --- | --- | --- | --- |
| Navigasi tamu | Katalog terbuka tanpa akun. Sewa meminta peran. | Detail karya dan riwayat tampil. Ajukan sewa membuka pemilihan profil pemilik tempat. | Lulus |
| Match | Karya yang terlalu besar atau jadwalnya bentrok tersaring. | Uji ukuran, tanggal, dan urutan rekomendasi berhasil. | Lulus |
| Negosiasi dan rotasi | Tarif baru diterapkan pada dua bulan. | Sewa menjadi Rp500.000 dan dua siklus serah terima selesai. | Lulus |
| Persediaan | Pemesanan yang bertabrakan ditolak. | Jadwal ganda ditolak. Dua dinding hotel dapat dipesan terpisah. | Lulus |
| Pembelian | Pesanan modifikasi terpisah dari penjualan karya asli. | Permintaan modifikasi berhasil dan penjualan ganda karya asli ditolak. | Lulus |
| Navigasi papan ketik | Fokus terlihat dan tombol bisa diaktifkan. | Tab dan Shift+Tab memindahkan fokus antara Ajukan sewa dan Beli karya. Enter membuka dialog. | Lulus |
| Tampilan mobile | Menu dan konten muat di layar. | Pada lebar 390, 975, dan 1280 piksel, halaman yang diuji tidak meluap secara horizontal. | Lulus |

Uji antarmuka dilakukan di browser. Uji logika transaksi memakai data demo dan basis data lokal sementara. [Cara mengulang pengujian](docs/PANDUAN-PENGGUNAAN.md#pengujian).

## 8. Tautan Karya

| Luaran | Akses |
| --- | --- |
| Website | [Situs utama](https://musea-ecru.vercel.app/) · [Demo interaktif](https://musea-ecru.vercel.app/?demo=1) |
| Repositori kode sumber | [RaihanHuda/musea](https://github.com/RaihanHuda/musea) |
| Video demo | [Tonton demo lengkap di Google Drive (5:03)](https://drive.google.com/file/d/1EXdvPXu2Jnn4zUhpZWXA036ZwCG0GZX6/view?usp=sharing) |
| Dokumen ringkasan | [Proposal Musea (PDF, 5 halaman)](https://drive.google.com/file/d/1e9oIWZBESXR2tcKkX0YxLir_zQklpS9X/view?usp=sharing) |

## 9. Akun Demonstrasi untuk Juri

Di [mode demo](https://musea-ecru.vercel.app/?demo=1), pilih **Masuk** dan gunakan profil **Kopi Sela** (pemilik tempat), **Nala Pratiwi** (seniman), atau **Alya Putri** (pembeli). Profil demo tidak memerlukan kata sandi. Seluruh perubahan hanya berlaku di browser tersebut. Gunakan data fiktif dan tetap di tab yang sama saat berganti peran.

## 10. Tim Pengembang

**24 TO 25** dari Institut Teknologi PLN. Identitas pribadi anggota disampaikan melalui kanal resmi panitia.

## 11. Lisensi dan Atribusi

Repositori ini belum menetapkan lisensi terbuka untuk kode Musea. Ilustrasi katalog dibuat dengan generator gambar untuk simulasi. Profil, tempat, dan riwayat demo bersifat fiktif.

- [DM Sans](public/vendor/DM-LICENSE.txt) dan [Instrument Serif](public/vendor/Serif-LICENSE.txt) menggunakan SIL Open Font License.
- [Lucide](public/vendor/Lucide-LICENSE.txt) menyediakan ikon antarmuka.
- [QR Code Generator](public/vendor/QR-LICENSE.txt) karya Kazuhiko Arase digunakan untuk membuat kode QR.

Lihat [rincian aset](ASSETS.md) dan [template resmi AXIS](https://github.com/axis-competition/submission-template).

---

**AXIS 2026**

*Where Innovation Meets Web Technology.*
