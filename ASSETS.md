# Visual dan komponen lokal

Seluruh profil, data sewa, lukisan dan interior dalam contoh adalah ilustrasi fiktif. Visual dibuat khusus dengan generator gambar, lalu dipotong dari komposisi aslinya dan disimpan sebagai WebP. Nama seniman pada katalog membantu simulasi penggunaan.

| Lokasi | Isi |
| --- | --- |
| `public/assets/hero.webp` | Interior kafe dengan lukisan sawah |
| `public/assets/hero2.webp` hingga `hero4.webp` | Tiga ilustrasi untuk tayangan beranda. Arus Biru di ruang kerja, Jendela Jingga di restoran dan Dua Layar di lounge hotel. Ketiganya memakai referensi lukisan katalog. |
| `public/assets/seni1.webp` hingga `seni6.webp` | Enam panel dari lembar karya |
| `public/assets/seni7.webp` | Lukisan yang dipotong dari visual utama |
| `public/assets/seni8.webp` hingga `seni16.webp` | Sembilan panel tambahan untuk katalog dan rotasi bulanan |
| `public/assets/ruang1.webp` hingga `ruang4.webp` | Empat ruang dari lembar interior |
| `public/assets/ruang5.webp` hingga `ruang12.webp` | Delapan interior tambahan untuk dua hotel, restoran, ruang kerja bersama, ruang baca, kedai teh, toko roti dan kafe |
| `public/logo.svg` | Lambang Musea dalam format SVG |

## Komponen pihak ketiga

- `cloud/supabase-ca.crt` adalah [sertifikat CA publik Supabase](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) untuk verifikasi koneksi TLS PostgreSQL.
- DM Sans dan Instrument Serif menggunakan SIL Open Font License. Salinan lisensi ada di [DM-LICENSE.txt](public/vendor/DM-LICENSE.txt) dan [Serif-LICENSE.txt](public/vendor/Serif-LICENSE.txt).
- Ikon antarmuka memakai [Lucide](https://lucide.dev/). Lihat [lisensi ikon](public/vendor/Lucide-LICENSE.txt).
- Pembuatan QR memakai [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) oleh Kazuhiko Arase. Lihat [lisensi QR](public/vendor/QR-LICENSE.txt).

## Prompt gambar

Berikut teks masukan asli untuk mendokumentasikan proses pembuatan ilustrasi.

### Interior utama

```text
Create a panoramic ultra wide landscape 2.55:1 real photograph, full bleed, for the header of a fine art venue marketplace in Indonesia. No lettering, no UI. High-end editorial interior photography, very believable tactile surfaces and details, quiet independent art cafe in Jakarta with a warm vintage tropical modernist design. View level looking squarely straight at back wall, no angle. High contrast, natural dappled sunlight across the right of photograph, inky dark rich olive and deep walnut shadows on the left. The biggest focal point is one very large horizontal, landscape orientation, thin oak framed fine art oil painting hung on the RIGHT SIDE of the plaster wall, center at x=73%, y=44% in the photo. Make it take up approximately 36% of total image width and 55% of total photo height. Keep all four edges visible, large. It is an expressive, vibrant, heavily textured post-impressionist landscape painting of layers of undulating golden rice terraces and red earthen paths, deep green tropical trees, a distant hazy indigo volcano against a warm pale yellow and peach dusk sky in rural Bali. Beautiful, saturated visible thick painterly knife marks on canvas. Sunlight on textured warm tan plaster around the painting. Below the painting is a gorgeous dark olive green long upholstered leather banquette with walnut detailing, a rustic slim wooden cafe table with a handmade ceramic coffee cup and elegant small branches in a dark ceramic vase, a couple bentwood chairs with cane backs in foreground, tropical leaf shadows. At far right a big bright window, plant and long late afternoon angled sunshine on the wall and tables. The left 45% of photograph is darker in deep shadow with dark wood panels or a dark olive plaster wall, dark hazy coffee bar in shadow, understated, negative space on LEFT for text to be added later. One dark pendant light high on left. Rich brown and green deep shadows, luminous warm lit art, cinematic film grain, professional architecture magazine. Do not draw any people or signage. No writing, no watermark, no text on photo or painting.
```

### Karya

```text
A contact sheet of six individual different beautifully crafted works of fine art in a precise borderless 3 column by 2 row grid, all six rectangular panels are equal size squares. Overall output landscape aspect ratio 3:2. No gaps or separating lines. Each of the 6 individual paintings fills its entire cell edge to edge. No wall, no titles, no frames, no signatures, no type, no mockups. Stunning curated art by young Indonesian contemporary artists, DIFFERENT VISUAL STYLES AND MEDIUM in each artwork. Top left: beautiful gouache landscape painting of rolling green misty rice terraces in Ubud with one tiny house and trees, gestural ink brush texture, afternoon light on mossy yellow-green terraces, atmospheric blue-green hills. Top middle: bold expressive modern art abstraction, wabi sabi on textured warm ivory linen with huge energetic ultramarine deep blue sweeping dry brush arcs and some small dark ink gestural lines, gallery quality. Top right: a charming modern figurative naive oil painting of a young Indonesian woman in profile with her black hair in a bun and a white blouse with flowers in her hair in a lush warm orange-red domestic scene with a big potted monstera and a few yellow oranges and wooden table, beautiful color blocking flat strokes, coral vermilion. Bottom left: highly atmospheric moody photographic black and white silver print of three small fishing boats in morning sea fog, reflective ocean. Bottom middle: painterly bold tropical jungle leaf composition with pale frangipani flowers and layered foliage, dark jade green, mint and pink paper cut botanical illustration. Bottom right: impasto painterly rough sea waves coming on to a pink beach, turquoise water cobalt teal dark and tide foam sunshine from above in oil on canvas. Each panel is a separate richly detailed original piece, hard-edges exactly at thirds horizontally and halves vertically. Not cartoon.
```

### Ruang pamer

```text
Create an architectural photography contact sheet with EXACTLY four separate photorealistic cafe interior photographs in a clean 2 by 2 grid no gaps no borders. Landscape format 3:2. Every photo must have a large EMPTY BLANK WALL above the seating at the very center of each photo for hanging future paintings, seen straight-on FRONTAL VIEW with no perspective on wall, no artwork or frames, no people, no letters no signs no logos. Each interior is a stylish, unique, independent neighborhood coffee shop in Indonesia, dreamily lit, varied style. Each picture is dominated by a simple bare wall upper 65%, with cafe tables, a cup of coffee, furniture in the lower 35%. Top Left: warm taupe textured stucco wall, teak midcentury bentwood chairs, forest-green long leather banquette, rustic cafe table, warm golden dappled late afternoon sunlight and side window. Top right: stylish modern cafe with an airy minimal white plaster wall, tall olive tree on side, light oak and white terrazzo and stools in pale light. Bottom left: moody dark muted sage olive painted empty wall in a vintage Indonesian cafe with rich wood panelling and 1950s old school rattan seats, pendant light on left and shelves at far right. Bottom right: beautifully lit pale terracotta plaster wall in a Balinese tropical coffee shop, woven palm pendant lamps near the outer edges and polished concrete banquette and leafy plants on right. Camera perfectly parallel to each wall. Each room photography is evenly composed and natural but highly editorial, architectural magazine. FOUR pictures equal size arranged as 2x2 grid flush with no whitespace, perfectly separated. No artworks, no frames, all EMPTY painted walls.
```
