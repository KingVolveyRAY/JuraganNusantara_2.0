# Juragan Nusantara — Edisi Pusaka

Game papan 2–4 pemain berbahasa Indonesia. Jelajahi 28 petak, bangun properti, dan kumpulkan karakter yang terinspirasi cerita rakyat, legenda urban, epos, serta fauna Nusantara.

## Mulai bermain

Untuk bermain tanpa server, ekstrak ZIP dan buka `index.html` dengan Chrome, Edge, Firefox, atau Safari terbaru. Pertahankan struktur folder `assets` dan `src`. Versi satu berkas `Juragan-Nusantara.html` juga bisa dimainkan secara luring. Mode lokal tidak membutuhkan Node.js, akun, kunci API, atau CDN.

1. Ketuk panah di samping karakter untuk mengganti jagoan. Ketuk namanya untuk membaca jurus. Ketuk profil Komo untuk mengganti nama.
2. Pilih peta di kiri bawah dan mode di kanan bawah. Pilih 5 ronde untuk belajar, 12 untuk laga standar, atau 25 untuk laga panjang.
3. Ketuk **Mulai Main** lalu pilih satu kartu tertutup. Nomor terkecil mendapat giliran pertama. Angka di samping bidak dan profil menunjukkan nomor urut bermain.
4. Ketuk **Lempar dadu**, atau tahan lalu lepas untuk membidik rentang angka. Spasi juga bisa dipakai. Pilih **Bebas** untuk beralih ke ganjil atau genap. Ada tiga kesempatan mengatur paritas per pemain.
5. Beli kota, dirikan bangunan, dan tagih sewa. Ketuk petak untuk melihat detail. Ketuk profil pemain untuk melihat nilai aset, jimat, dan jurus.
6. Saat naga laut muncul, ketuk sebelum melempar dadu untuk mendapat bonus. Coba jurus Kompas Gatotkaca untuk memilih jumlah langkah secara tepat.
7. Gunakan menu jeda untuk kembali ke lobi. Progres laga lokal tersimpan otomatis. Pilih **Lanjutkan** untuk kembali atau **Main baru** untuk menggantinya.

## Aturan

- Modal dasar Rp1.500.000. Setiap bintang tambahan menaikkan modal Rp50.000. Gaji dasar Rp300.000 setiap melewati Mulai.
- Pemenang ditentukan oleh aset saat ronde berakhir. Aset dihitung dari kas dan nilai dasar semua properti, termasuk bangunannya. Jika seri, kas lalu nomor urut bermain menjadi penentu.
- Menang langsung dengan menguasai tiga kelompok warna lengkap, semua properti dalam satu sisi, ketiga wisata, atau menjadi satu-satunya pemain yang belum bangkrut.
- Kota dapat dibeli sebagai kapling, vila, atau hotel. Mendarat lagi untuk meningkatkan hingga landmark. Landmark kebal akuisisi. Satu warna lengkap menggandakan sewa.
- Dadu kembar memberi lemparan ekstra. Tiga kembar berturut-turut membawa pemain ke Gili Terasing. Keluar dengan tebusan, surat jalan, lemparan kembar, atau menunggu maksimal tiga giliran.
- Kemampuan bawaan aktif otomatis. Jurus aktif digunakan sebelum melempar dan pulih setelah tiga giliran, kecuali Terbang milik Cenderawasih yang hanya sekali per laga. Kompas diprioritaskan di atas bonus tambahan langkah.
- Pulau Nusantara memberi tambahan gaji Rp50.000. Senja Bali meningkatkan pengali festival menjadi 3× dengan batas 8×. Teluk Naga menghadirkan naga tiap dua ronde dengan hadiah lebih besar. Ketiga peta menggunakan rute 28 petak yang sama.
- Kecepatan 1×, 2×, dan 4× dapat diganti saat bermain. Opsi mengurangi animasi, musik gamelan sintetis, efek suara, dan petunjuk ada di roda gigi lobi.

## Karakter, dadu, dan jimat

Tersedia 19 karakter, 5 dadu, dan 8 jimat. Gatotkaca, Si Kancil, Nyai Roro Kidul, dan Komo langsung terbuka. Satu profil dapat memasang tiga jimat. Duplikat meningkatkan bintang atau level hingga 3. Duplikat berikutnya memberi 500 koin untuk karakter atau 300 untuk jimat.

| Paket | R | SR | SSR | Jaminan dalam satu paket |
| --- | ---: | ---: | ---: | --- |
| ×1 | 62% | 33% | 5% | Tidak ada |
| ×5 | 53% | 39% | 8% | Minimal satu SR atau SSR |
| ×10 | 42% | 46% | 12% | Minimal satu SSR |

Peluang berlaku untuk setiap tarikan sebelum jaminan. Jika jaminan belum tercapai, hasil terakhir ditingkatkan. Setiap item dalam tingkat yang sama memiliki peluang setara. Tombol **Lewati** langsung menampilkan hasil yang sudah diundi. Satu tarikan karakter berharga 800 koin atau 18 berlian. Satu tarikan jimat berharga 500 koin atau 10 berlian. Semua mata uang bersifat virtual dan diperoleh dalam permainan. Tidak ada pembayaran uang asli.

## Bermain bersama

**Main Lokal** memungkinkan pemain bergantian di satu perangkat. Ketuk gambar pemain lain ketika mengatur mode untuk mengganti karakter mereka dari koleksi yang tersedia. Hadiah profil diberikan menurut peringkat pemain utama.

**Ruang Online** bisa dimainkan dari dua sampai empat perangkat yang membuka alamat game yang sama. Pilih **Mode → Ruang Online**, lalu buat ruang dan bagikan kode enam karakter kepada teman. Pemilik memulai saat minimal dua orang bergabung. Server mengacak kartu, menyembunyikan nomor, mengecek giliran dan menyelesaikan setiap langkah. Saat pemain keluar, bot menggantikannya. Jika pemain putus koneksi selama 65 detik, bot mengambil alih saat permintaan berikutnya masuk. Muat ulang tab akan mengakhiri keikutsertaanmu.

## Pasang di HP

- Buka alamat HTTPS game, lalu pilih **Pengaturan → Pasang game**. Di Safari iOS, gunakan **Bagikan → Tambah ke Layar Utama**.
- Buka game yang sudah terpasang saat masih terhubung. Tunggu keterangan **Solo dan lokal siap dimainkan tanpa internet** di Pengaturan. Setelah itu, animasi pembuka Komo dan mode lokal tersedia luring.
- Tutup semua tab dan jendela game sebelum membuka versi baru. Pembaruan menunggu pertandingan yang sedang terbuka. Service worker hanya menyimpan berkas publik. API dan data ruang tidak masuk cache.

## Pengembangan

Gunakan Node.js 24. Jalankan dari direktori proyek.

```sh
npm ci
npm test
npm run build
npm start
```

Buka `http://localhost:3000`. Atur `HOST` atau `PORT` untuk mengganti alamat. Tanpa `DATABASE_URL`, proses lokal menyimpan ruang di memori hingga dimulai ulang. Build menghasilkan situs PWA di `public/` dan versi luring satu berkas di `dist/Juragan-Nusantara.html`. Jalankan build lagi setelah mengubah aset atau skrip.

### Neon Postgres dan Vercel

1. Tautkan Neon CLI ke proyek dan cabang yang sesuai. Berkas `neon.ts` mendeklarasikan konfigurasi cabang untuk Postgres. Jalankan `neon deploy` setelah login untuk menyelaraskan konfigurasi dan mengambil variabel lokal. Hindari memasukkan berkas lingkungan ke Git.
2. Untuk database baru, jalankan `db/001-rooms.sql` satu kali melalui Neon SQL Editor atau koneksi pemilik langsung. Migrasi memakai `IF NOT EXISTS`. Siapkan role aplikasi yang hanya mendapat `USAGE` pada skema public dan `SELECT, INSERT, UPDATE, DELETE` untuk `public.juragan_rooms_v1`. Gunakan koneksi pooled role tersebut sebagai `DATABASE_URL` di `.env.local` dan sebagai rahasia Production di Vercel. Hindari membagikan database produksi dengan build PR.
3. Hubungkan repositori ke Vercel. `vercel.json` mengatur folder publik, build, dan region fungsi Singapura. Kedua fungsi Node.js di `api/` menggunakan pool `pg` dan `attachDatabasePool`. Jika jaringan pengembangan memblokir port 5432, atur `JURAGAN_DB_TRANSPORT=https` untuk menggunakan driver HTTP Neon. Tanpa konfigurasi database di Vercel, API mengembalikan 503 dan permainan lokal tetap berjalan.

Setiap perubahan ruang menggunakan nomor revisi untuk mencegah tindakan ganda. Postgres menyimpan status permainan, hash token sesi dan lima cuplikan animasi terbaru. Saat semua pemain keluar, ruang dihapus. Ruang tak aktif selama 15 menit kedaluwarsa dan dibersihkan saat pembuatan ruang berikutnya. Server tidak menyimpan inventaris atau memverifikasi hak kepemilikan tiap karakter. Gunakan mode ini untuk permainan santai bersama teman.

### Uji integrasi

Biarkan server berjalan di terminal pertama, lalu jalankan pengujian dari terminal lain. `GAME_URL` dapat diarahkan ke URL deployment. Gunakan `SECOND_URL` jika ingin menguji dua proses server yang terhubung ke database yang sama. `CHECK_DB=1` menambahkan pembacaan SQL langsung dengan koneksi lokal ke database yang sama. Uji membuat dua pemain sementara, memeriksa penolakan giliran salah dan aksi ganda, menyamakan hasil lemparan, lalu menutup ruang.

```sh
npm run test:online
CHROMIUM_PATH=/usr/bin/chromium npm run test:pwa
```

Sesuaikan `CHROMIUM_PATH` dengan lokasi Chromium di komputer. Tes HP memakai profil sementara, memeriksa kelayakan pemasangan, memutus koneksi, membuka ulang game, lalu memilih kartu.

| Berkas | Isi |
| --- | --- |
| `src/data.js` | Katalog, kartu, peta, peluang gacha, harga |
| `src/engine.js` | Aturan, bot, ekonomi, urutan giliran dan kondisi menang |
| `src/ui.js`, `src/lobby.js`, `src/main.js` | Profil, koleksi, navigasi dan hadiah |
| `src/board.js`, `src/*.css` | Papan perspektif, animasi sprite, dadu CSS 3D dan kontrol |
| `src/sound.js` | Musik dan efek suara Web Audio |
| `src/rooms.js`, `server.cjs`, `api/`, `lib/` | Klien ruang dan server permainan |
| `pack.cjs`, `scripts/`, `tests/` | Build luring dan uji otomatis |

Progres lokal memakai kunci `juragan-nusantara-3` di localStorage. Profil lama `juragan_nusantara_pusaka_v2` dibaca saat profil baru belum ada di origin yang sama. Data tidak disinkronkan antarperangkat, berkas, atau alamat web. Jika penyimpanan diblokir, progres hanya bertahan dalam sesi aktif.

## Asal materi

Diadaptasi dari HTML Juragan Nusantara 3D — Edisi Pusaka yang diberikan pemilik proyek. Papan menggunakan ilustrasi berlapis, sprite, proyeksi perspektif dan animasi CSS. Ilustrasi baru dibuat dengan bantuan AI berdasarkan arahan visual dan referensi yang disertakan. Karakter merupakan interpretasi fantasi untuk permainan. Komo adalah maskot komodo orisinal. Font Nunito dan Lilita One disertakan dengan lisensi SIL Open Font License di `assets/fonts/`.
