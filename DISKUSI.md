# Musea — Sewa dan Rotasi Karya Seni di Ruang Publik

## Versi untuk disampaikan ke dosen

“Seniman perlu ruang untuk memamerkan karya dan tetap mendapat penghasilan walaupun lukisan belum laku. Pengelola hotel, kafe, dan restoran ingin memperbarui interior, tetapi membeli lukisan baru setiap bulan bisa memberatkan. Lewat Musea, pengelola dapat menyewa satu lukisan atau mengganti lukisan setiap bulan. Keduanya menyepakati harga, pengiriman, dan tanggung jawab sebelum karya berpindah tangan. Pengunjung cukup memindai QR di dekat lukisan untuk mengenal seniman dan menghubunginya.”

Ini hipotesis masalah untuk diuji dengan seniman dan pemilik tempat. Harga, lokasi, nama dan kegiatan di demo adalah contoh. Belum ada mitra nyata yang dinyatakan bergabung.

## Apa yang disediakan masing-masing pengguna?

| Pengguna | Perlu akun? | Data dan tindakan |
| --- | --- | --- |
| Seniman | Ya untuk mengelola karya | Mengunggah foto, judul, medium, ukuran termasuk bingkai, kota, tag, cerita, masa tersedia, tarif bulanan dan harga jual. Bisa mengirim penawaran atau menanggapi undangan pemilik tempat. |
| Pemilik tempat | Ya untuk mengelola ruang | Mengunggah foto dinding dari depan, menandai bidang pajang dan mencatat ukuran, kota, tag yang dicari, periode tersedia, anggaran sewa, aturan pemasangan dan komisi penjualan jika ada. Satu unggahan mewakili satu posisi pajang. |
| Pengunjung | Tidak | Memindai QR, melihat profil dan riwayat, mencari karya dan tempat, serta mencoba lukisan di dinding. |
| Pembeli | Ya untuk chat dan pembelian | Menanyakan modifikasi, meminta harga, menyetujui penawaran dan mengonfirmasi penerimaan tanpa mendaftarkan dinding. |

Pengunjung yang menyukai sebuah lukisan bisa menyimpannya di browser. Untuk akun terdaftar, simpanan tersimpan di basis data. Profil dapat memakai email publik atau WhatsApp yang dipilih sendiri.

## Alur setelah memindai QR

Pengunjung langsung melihat halaman lukisan tanpa diminta masuk. **Ajukan sewa** pada halaman karya meminta akun pemilik tempat. Di halaman ruang pamer, tombol yang sama meminta akun seniman. Dari unggahannya sendiri, seniman bisa memilih ruang tujuan dan pemilik tempat bisa memilih karya. Kedua pihak tetap harus menyetujui biaya, jadwal, pengiriman, dan pemasangan.

Untuk mencoba pembelian, buka [Satu Tarikan](https://musea-ecru.vercel.app/?demo=1#/karya/10006) lalu pilih **Beli karya** sebagai Alya Putri. Pilih **Pesan modifikasi**, minta ukuran 75 × 75 cm dan warna biru muda. Setelah mengirim, beralih ke Bima Arga untuk memberi harga akhir, ongkir, dan waktu pengerjaan. Kembali sebagai Alya untuk meninjau penawaran. Gunakan data fiktif selama demo.

Karya asli hanya bisa dipesan satu pembeli setelah kedua pihak sepakat dan sewa yang masih berjalan sudah selesai. Seniman mengonfirmasi pembayaran dan penyerahan. Setelah pembeli mengonfirmasi penerimaan, status karya asli berubah menjadi terjual. Pesanan modifikasi menghasilkan versi baru sehingga status karya asli tetap sama.

## Demonstrasi di kelas

1. Buka [Ruang Pamer](https://musea-ecru.vercel.app/#/ruang) lalu pilih **Hotel**. Hotel Niskala menawarkan dinding lobi 230 × 128 cm di Denpasar. Hotel Tanjung menawarkan ruang tunggu 210 × 105 cm di Surabaya.
2. Buka [Hotel Niskala](https://musea-ecru.vercel.app/#/ruang/20001), lalu pilih [Menjelang Pulang](https://musea-ecru.vercel.app/#/karya/7). Riwayat karya memperlihatkan Hotel Niskala pada Juli, Kopi Sela pada September, dan Meja Merah pada November 2026. Ketiga pameran ini contoh fiktif.
3. Pameran sungguhan baru masuk riwayat setelah pemasangan dikonfirmasi. Saat pemilik tempat mencatat pengembalian, periode pajang ditutup. Setiap karya rotasi memperoleh riwayat tersendiri. Pengunjung dapat melihat tanggal dan lokasi umum. Hanya kedua mitra yang bisa membaca alamat, nominal kesepakatan dan bukti pengiriman.

Satu hotel dapat mendaftarkan lobi dan ruang makan secara terpisah. Masing-masing punya foto, ukuran, anggaran dan jadwal sendiri. Dua dinding yang berbeda dapat dipakai pada waktu bersamaan selama karya yang dipilih juga berbeda.

## Contoh penawaran yang dapat dicoba di [mode demo](https://musea-ecru.vercel.app/?demo=1)

Kopi Sela punya bidang berukuran 200 × 115 cm. Kafe memilih *Menjelang Pulang* berukuran 150 × 80 cm untuk bulan pertama, lalu *Pasang Sore* berukuran 105 × 105 cm untuk bulan kedua. Keduanya milik Nala Pratiwi.

1. Kafe menawarkan Rp225.000 per bulan dan bersedia menanggung ongkir. Seniman menerima tawaran di Studio.
2. Seniman mengusulkan Rp250.000 per bulan. Kafe membaca revisi dan menyetujuinya. Riwayat menyimpan dua versi, nama pengirim dan waktu perubahan. Masing-masing bisa mencetak rincian.
3. Kafe membayar Rp500.000 langsung kepada seniman sebelum pengiriman pertama. Dengan ongkir pulang-pergi Rp50.000 untuk setiap karya, biaya pengiriman dua karya Rp100.000. **Total biaya kafe Rp600.000**. Seniman mendapat Rp500.000 dari sewa sebelum biaya lain.
4. Jika karya pertama terjual lewat kafe dengan harga Rp3.750.000 dan komisi 10%, bagian kafe Rp375.000 dan bagian seniman Rp3.375.000 dari penjualan. Sewa tetap dihitung terpisah. Pembeli dan seniman mengatur pembayaran langsung dan penyerahan setelah masa sewa berakhir.

Saat menghitung manfaat, sewa memberi pendapatan kepada seniman meski tidak ada penjualan. Kafe memperoleh variasi dekorasi dengan biaya yang diketahui sejak awal dan peluang komisi jika membantu penjualan. Tidak ada jaminan penjualan atau kenaikan jumlah pengunjung.

## Bagaimana mencapai kesepakatan?

- Seniman membuka ruang dan memilih **Ajukan Karya**. Pemilik tempat dapat membuka karya dan memilih **Undang Seniman**. Penerima bisa menyetujui, menolak, atau menawar ulang.
- Formulir mengatur mulai sewa, durasi 1–12 bulan, satu karya tetap atau karya berbeda per bulan dari seniman yang sama, sewa per bulan, komisi, cara pengiriman, ongkir pulang-pergi per karya, penanggung ongkir, petugas pemasangan, perawatan dan catatan.
- Pengirim mencentang persetujuan atas tawarannya. Saat penerima menawar ulang, giliran persetujuan berpindah. Hanya versi terbaru yang dapat diterima. Sistem memeriksa tanggal serta ukuran setiap karya sebelum menyimpan.
- Setelah disetujui, jadwal dinding dan karya di setiap periode terkunci. Penawaran menunggu yang bentrok dibatalkan. Data utama karya dan ruang tidak bisa diedit selama ada tawaran menunggu atau sewa aktif.
- Sebelum pembayaran dilaporkan, salah satu pihak bisa mengajukan pembatalan. Mitra dapat menyetujui atau memilih meneruskan. Sesudah pembayaran, ada jalur pelaporan kendala. Pengembalian dana atau ganti rugi dibicarakan langsung.

## Apa yang terjadi setelah disetujui?

| Urutan | Penanggung jawab | Yang dicatat |
| --- | --- | --- |
| Titik serah | Pemilik tempat | Lokasi, jam operasional dan penerima di lokasi |
| Titik kembali | Seniman | Lokasi pengembalian, waktu penjemputan dan koordinasi |
| Sewa | Pemilik tempat lalu seniman | Pemilik tempat melaporkan pembayaran langsung, kemudian seniman memeriksa dana dan mengonfirmasi penerimaannya |
| Pengiriman | Seniman | Serah langsung, pengambilan oleh pemilik tempat atau kurir. Jika memakai kurir, tersedia kolom nama kurir dan nomor resi. Foto kondisi bersifat opsional. |
| Penerimaan | Pemilik tempat | Hasil pemeriksaan bingkai dan permukaan, catatan dan foto bila perlu |
| Pemasangan | Sesuai kesepakatan | Konfirmasi lokasi, waktu dan kondisi pemasangan. QR dapat dicetak dan dipasang di samping lukisan. |
| Pengembalian | Pemilik tempat lalu seniman | Pemilik tempat mencatat pengembalian. Seniman memeriksa kondisi lalu mengonfirmasi bahwa karya sudah kembali. |
| Rotasi | Kedua pihak | Setelah karya pertama kembali, proses serah terima berulang untuk karya berikutnya. Sewa selesai saat seniman mengonfirmasi penerimaan karya terakhir. |

Bila ada masalah, tombol **Lapor kendala** menjeda proses. Mitra membahas tindakan yang perlu dilakukan dan pelapor mencatat hasilnya. Tanggal yang sudah lewat tidak otomatis membuktikan karya telah dikembalikan.

## Apa bedanya Search dan Match?

Pencarian `blue abstract` menemukan karya dengan kata atau tag yang sesuai, termasuk padanan `biru abstrak`. Hasil pencarian bisa berisi lukisan yang terlalu besar untuk dinding tertentu.

Match muncul setelah masuk sebagai seniman atau pemilik tempat. Pengguna memilih satu dinding atau karya miliknya sebagai acuan. Sistem menyaring ukuran, status dan jadwal minimal satu bulan, kemudian memberi maksimal 80 poin berdasarkan bagian tag permintaan pemilik tempat yang terpenuhi. Kota yang sama menambah 20 poin. Jika tiga dari empat tag sesuai dan kedua pihak satu kota, skor menjadi 80 dari 100. Skor membantu mengurutkan pilihan. Harga dan kecocokan artistik tetap menjadi keputusan mitra. Tidak perlu melatih model machine learning.

**Coba di Dinding** menempelkan foto karya pada foto dinding dalam skala relatif sesuai ukuran dan area yang ditandai pemilik. Pengguna dapat menggeser karya, melihat sisa jarak di sisi kanan dan kiri, lalu membandingkan dengan dinding kosong. Simulasi 2D ini bergantung pada akurasi pengukuran.

## Mengapa web tanpa keranjang?

Sebelum menyewa, kedua pihak perlu memeriksa ukuran, waktu, ongkir, dan siapa yang bertanggung jawab. Tombol utama membuka penawaran. Pengunjung dapat membuka halaman karya dari kamera ponsel tanpa mengunduh aplikasi, lalu masuk untuk menghubungi seniman lewat chat. Ketika pemasangan telah dikonfirmasi, halaman karya juga dapat menampilkan nama lokasi pameran.

## Kebutuhan teknis dan batasan

- **Frontend** memakai HTML, CSS, dan JavaScript. Layout menyesuaikan laptop dan HP. Pratinjau memakai ukuran foto, bidang yang ditentukan kafe, serta gerakan seret atau tombol panah.
- **Backend** situs utama memakai Node.js di Vercel. Browser mengirim permintaan ke API internal. Misalnya `GET /api/musea?op=data` untuk katalog dan `POST /api/musea?op=propose` untuk mengajukan sewa.
- **Supabase PostgreSQL** menyimpan profil, karya, ruang, favorit, kesepakatan, percakapan, pesanan, dan riwayat pajang. Hanya pembeli dan seniman terkait yang dapat mengakses isi percakapan melalui API. Supabase Storage menyimpan unggahan. Bukti kondisi karya hanya dapat diakses oleh mitra terkait. Versi PHP dan SQLite masih dapat dijalankan secara lokal.
- **Supabase Auth** mengelola login dengan nama pengguna dan kata sandi. Pilih peran pembeli, seniman, atau pemilik tempat saat mendaftar. Pengunjung bisa mencari, membuka QR dan melihat riwayat tanpa akun. Pemulihan kata sandi lewat email belum tersedia.
- **QR** dibuat di browser. Pengunjung memindai kode untuk membuka halaman karya atau profil di situs Musea.
- **Pembayaran dan pengiriman** dilakukan langsung oleh mitra. WhatsApp dan email memakai tautan. Ongkir dan resi diisi manual. Musea belum memeriksa mutasi bank atau melacak kurir secara otomatis.

## Pertanyaan untuk validasi lapangan

1. Berapa anggaran wajar bagi kafe untuk sewa satu lukisan per bulan, termasuk ongkir?
2. Apakah seniman lebih nyaman mengantar karya sendiri atau menggunakan kurir khusus? Berapa lama waktu aman untuk pergantian?
3. Siapa yang menanggung perbaikan, apa bukti kondisi yang diperlukan, dan kapan penjualan dapat dikaitkan dengan kafe?

Untuk proposal SDGs, kaitan yang paling langsung adalah **SDG 8** melalui peluang pendapatan sewa bagi seniman lokal. Ukur dampaknya dari jumlah kesepakatan selesai dan total sewa yang benar-benar dikonfirmasi diterima oleh seniman.
