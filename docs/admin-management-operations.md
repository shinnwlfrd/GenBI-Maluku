# Admin management: operasi dan verifikasi

## Fitur

- Dashboard menggunakan jumlah konten yang tersedia bagi pengguna, bukan angka buatan atau klaim keanggotaan terverifikasi.
- Master data menyediakan tambah, baca, edit, dan hapus komisariat, divisi, kategori berita, kategori agenda, serta tim wilayah.
- Pengurus inti tidak memilih divisi. Anggota wilayah memilih tim, termasuk Kehumasan dan Tim Media. Data lama tetap dipertahankan; label historis tidak dihapus secara diam-diam.
- Halaman Agenda menyediakan tambah, edit, hapus, dan validasi tanggal.
- Super Admin mengelola akun, kata sandi, status aktif, serta matriks lihat/tambah/ubah/hapus per halaman. Pengelolaan akun tidak dapat didelegasikan ke peran non-Super Admin.
- Draf kepengurusan dimulai dengan periode dan susunan kosong. Master, konten, akun, dan media kegiatan tidak disalin ulang atau dihapus.
- Aktivasi memeriksa draf di server, mengarsipkan susunan lama per periode, membuat album kategori **Arsip Kepengurusan**, dan mengganti susunan aktif dalam satu penyimpanan bersyarat.
- Arsip menyimpan salinan data anggota. Galeri publik hanya menampilkan foto dengan persetujuan, atau inisial ketika foto tidak tersedia.
- Unggah foto pengurus menerima PNG, JPEG, atau WebP maksimal 10 MB, diperkecil ke sisi terpanjang 640 px, dan disimpan sebagai WebP agar transparansi PNG tetap terjaga. Foto tanpa persetujuan publikasi tetap tersimpan di panel, tetapi tidak ditampilkan ke publik.
- Status memuat memakai indikator visual dan `aria-busy`; notifikasi sukses dan gagal memakai komponen `StatusNotice` dengan `role="status"` atau `role="alert"`. Halaman 404 dan batas error rute memakai `ErrorPage` dengan tindakan pemulihan. Animasi menghormati `prefers-reduced-motion`.
- Notifikasi mengambang di tengah atas layar tanpa menggeser tata letak konten. Urutannya: muncul 0,2 detik, memanjang sambil menampilkan informasi 0,5 detik, bertahan 1,5 detik, lalu menutup 0,5 detik. Status proses tetap tampil sampai proses selesai.
- Informasi akun dan tombol keluar berada ringkas di dasar sidebar desktop yang fixed tanpa kartu pembungkus; tombol keluar sejajar dengan keterangan pengguna di kanan. Hanya daftar modulnya yang bergulir. Pada layar kecil tanpa sidebar, tombol keluar tersedia di header.
- Scrollbar navigasi benar-benar tersembunyi saat tidak digunakan dan hanya muncul selama guliran, lalu hilang sekitar 0,7 detik setelah guliran berhenti. Panel daftar/formulir baru berdampingan mulai 1280 px agar ruang sidebar tidak memampatkan konten; kartu divisi memakai lima kolom mulai 1536 px.
- Halaman Pengurus dan komisariat memuat susunan aktif serta pergantian kepengurusan dalam satu modul. Tombol Periode Kepengurusan Baru di kanan atas membuka formulir periode; izin pengurus aktif dan kepengurusan tetap diperiksa terpisah.
- Judul modul hanya tampil sekali pada bagian atas layout. Heading isi yang mengulang nama modul pada Master data, Agenda, Manajemen user, dan Pengurus dihapus; subjudul yang berbeda tetap dipertahankan.

## Persiapan rilis

Implementasi sudah digabung ke `main`. Schema Neon diterapkan pada 18 Desember 2026 setelah cadangan dibuat; status deploy dicatat terpisah setelah pemeriksaan endpoint.

1. Buat cadangan database yang dituju melalui fasilitas penyedia database.
2. Terapkan `db/schema.sql` yang diperbarui. Perubahan menambahkan `admin_users` dan fungsi mutasinya, serta memperbarui pemicu versi konten. **Jangan jalankan seed.**
3. Pertahankan `DATABASE_URL`, `ADMIN_PASSWORD`, dan `SESSION_SECRET` hanya di server. Nilai rahasia tidak boleh memakai awalan `VITE_`.
4. Deploy kode setelah schema tersedia. Login lama sengaja tidak diterima lagi; masuk ulang memakai username bootstrap `admin` dan kata sandi server yang sudah dikonfigurasi.
5. Buat akun bernama, uji login dan izin menggunakan akun tersebut. Username `admin` dan `bootstrap` dicadangkan; akun bootstrap tidak dapat diubah dari UI.
6. Uji simpan dan penolakan konflik dengan dua sesi terhadap database uji sebelum mengaktifkan periode sungguhan.

Perubahan akun menaikkan revisi sesi. Akun yang dinonaktifkan, dihapus, atau diubah tidak dapat terus menggunakan sesi lama. Pembaruan/hapus memakai revisi akun yang dibaca saat editor dibuka; konflik meminta pemuatan ulang, bukan menimpa pencabutan izin.

## Verifikasi Neon, 18 Desember 2026

- Cadangan logis sebelum migrasi tersedia di luar repositori: `F:\genbi-maluku-backups\before-admin-2026-12-18T02-55-53.918Z.json`, berkas pemulihan `.restore.sql`, serta checksum `.sha256` dengan awalan nama yang sama. Folder dibatasi untuk akun Windows pelaksana.
- Saat pencadangan, satu-satunya tabel aplikasi pada schema `public` adalah `site_content`. Cadangan mencakup seluruh baris tabel tersebut, definisi kolom/constraint, serta fungsi dan trigger yang disentuh migrasi. Berkas dibaca ulang dan checksum diverifikasi sebelum perubahan schema.
- `db/schema.sql` diterapkan dalam transaksi. Uji create/update akun, penolakan revisi lama, perlindungan Super Admin terakhir, pembaruan versi konten, serta penolakan CAS lama lulus terhadap Neon nyata.
- Akun dan pembaruan konten untuk pengujian dibatalkan menggunakan savepoint. Saat commit, isi dan versi CMS sama persis dengan sebelum migrasi; tidak ada akun uji tersimpan.
- Handler asli lulus smoke test bootstrap login, sesi, baca CMS privat, query pengguna, penolakan akses tanpa login, serta proyeksi publik terhadap Neon nyata tanpa menulis konten.
- Proyeksi konten database lokal cocok dengan endpoint produksi, dan kredensial bootstrap lokal berhasil diverifikasi pada endpoint login produksi tanpa menampilkan nilainya.
- Berkas pemulihan belum dijalankan. Pemulihan menimpa dokumen CMS; tinjau lebih dahulu dan jangan menjalankannya sebagai langkah deploy biasa. Simpan salinan cadangan di media cadangan milik pengelola.

## Verifikasi deployment, 18 Desember 2026

- Kandidat kode `3a33857` dibangun dengan environment produksi tanpa mengalihkan domain terlebih dahulu.
- Deployment `dpl_6dXfr34SnYaCAKLNJRxJwwMQZLr1` lulus pemeriksaan HTTP beranda/aset, halaman admin, penolakan akses tanpa login, bootstrap login dan cookie aman, identitas sesi, CMS privat, endpoint pengguna, penolakan simpan dengan versi lama, proyeksi publik, serta logout.
- Deployment tersebut dipromosikan ke `https://genbi-maluku.vercel.app`. Pemeriksaan HTTP yang sama pada domain utama lulus tanpa bypass proteksi deployment; isi dan versi CMS tetap sama.
- Beranda, galeri, dan halaman login admin diperiksa melalui browser pada lebar 375 dan 1440 px. Keenam keadaan tidak meluap, tanpa page error atau respons server 5xx.
- Pemeriksaan HTTP tidak menyimpan konten: setelah pengujian, isi dan versi CMS tetap sama.
- Percobaan deployment sebelumnya ditahan karena impor tanpa ekstensi pada modul server. Perbaikan satu impor dan tes ESM tanpa resolver TypeScript ditambahkan; 117 tes, lint, build, dan keempat skrip browser kemudian lulus.
- Deployment lama sebelum rilis adalah `dpl_Aq6nCKmcizmPyxHwMor71s2evDYy`. Jangan memulihkan data database hanya untuk mengembalikan versi aplikasi; schema yang ditambahkan tidak menghapus data lama.

## Cara menyimpan dan menangani konflik

- Master, konten, dan draf memakai tombol **Simpan perubahan** pada bilah fixed di bagian bawah panel, bersama **Muat ulang data**.
- Akun pengguna disimpan langsung melalui formulir pengelolaan pengguna.
- Konflik versi CMS mempertahankan perubahan lokal. Catat perubahan yang ingin dipertahankan, lalu **Muat ulang data** dan terapkan ulang pada data terbaru.
- Muat ulang data menutup editor lama supaya formulir lama tidak memperoleh versi server baru secara diam-diam.
- Aktivasi menyimpan perubahan draf terlebih dahulu, lalu server mengaktifkan versi tersebut. Konflik pada langkah mana pun membatalkan aktivasi; tidak ada arsip sebagian.
- Master dan album galeri yang masih dipakai tidak dapat dihapus. Referensi tersembunyi tetap diperiksa di server meskipun pengguna tidak memiliki izin melihat data pemakainya.

## Pengujian

```text
npm test
npm run lint
npm run build
```

`npm test` mencakup seluruh tes utilitas dan `tests/api/*.test.ts`; tes tidak ditempatkan di folder endpoint serverless.
`tests/api/runtime.test.ts` juga memeriksa hasil kompilasi ESM dengan Node tanpa resolver TypeScript. Pemeriksaan ini menangkap impor relatif tanpa ekstensi yang dapat lulus di Vite/tsx tetapi gagal saat fungsi Vercel dimuat.

Pengujian browser tersimpan di `scripts/admin-management.browser.js`, `scripts/photo-upload.browser.js`, `scripts/feedback-states.browser.js`, dan `scripts/admin-layout.browser.js` untuk dijalankan dengan Playwright MCP `browser_run_code_unsafe` melalui argumen `filename`.

Prasyarat: dev server pada `http://localhost:3000` dan hasil build pada preview `http://localhost:4173`.
Script memakai fixture bawaan yang diberi nama pengujian dan respons API tiruan. Tidak ada permintaan yang mengubah database produksi.

Alur yang diperiksa:
- Login, dashboard, keluar.
- CRUD lima jenis master; penolakan hapus master yang masih dipakai.
- Perubahan status beberapa berita dalam satu operasi.
- Penutupan editor lama setelah memuat ulang data server.
- CRUD agenda, divisi opsional, serta penolakan tanggal selesai sebelum tanggal mulai.
- CRUD periode/draf anggota; penugasan inti dan tim; persetujuan foto tidak dicentang otomatis.
- Konflik simpan mempertahankan draf; aktivasi dan jumlah anggota arsip tetap utuh.
- Galeri arsip publik membuka dan menutup lightbox.
- Anggota baru tanpa unggahan foto menggunakan inisial, bukan foto orang lain.
- Unggah foto PNG transparan dari panel pengurus aktif dan draf kepengurusan tersimpan sebagai WebP dengan transparansi tetap utuh.
- Hero pengurus di beranda tetap memakai lima potret cutout setelah unggahan foto.
- Status memuat panel dan tombol proses memakai spinner; notifikasi sukses dan gagal memakai peran serta warna yang sesuai.
- Bilah tombol bawah dan akun sidebar tidak berpindah saat menggulir; kontrol tetap dapat digunakan pada ponsel, landscape, dan desktop pendek.
- Sampel animasi browser memeriksa fase muncul, memanjang, bertahan, menutup, dan hilangnya notifikasi sekitar 2,7 detik setelah ditampilkan.
- Halaman 404 dapat dipulihkan ke beranda dan tidak meluap pada lebar 375 px; mode `prefers-reduced-motion` tidak menampilkan transformasi.
- Layout pada lebar 375, 812, dan 1440 piksel.
- Regresi layout memeriksa 11 modul pada delapan ukuran 320–1536 px (88 keadaan), enam keadaan editor, teks panjang, scroll tabel lokal, akses keyboard ke modul sidebar terakhir, scrollbar yang hanya tampil saat digulir, serta bar akun sidebar yang ringkas tanpa kartu. Pemeriksaan mencakup overflow di dalam kartu, bukan hanya lebar dokumen.
- Divisi kosong menonaktifkan formulir program dengan petunjuk pemulihan.

Tes API menggunakan handler asli dengan dependensi penyimpanan terisolasi. Tes tersebut memeriksa autentikasi, penolakan izin langsung, validasi, penyimpanan CAS, arsip, proyeksi publik, hash kata sandi, dan revisi akun.

## Batas verifikasi dan batas operasional

- SQL dasar, trigger versi, CAS lama, dan revisi akun sudah diuji pada Neon nyata. Persaingan banyak koneksi dan aktivasi periode penuh terhadap database nyata belum diuji; jangan memakai periode produksi untuk pengujian.
- Foto tetap disimpan dalam dokumen CMS, bukan penyimpanan objek baru. Banyak unggahan dapat memperbesar dokumen dan permintaan simpan.
- Untuk akun yang hanya dapat mengelola master, simpan penggantian nama kategori satu per satu. Kategori lama menggunakan nama sebagai referensi; penggantian nama massal memerlukan ID kategori stabil.
- Pembatasan percobaan login tetap bersifat per-instans server; tidak ditambahkan penyimpanan rate limit terdistribusi.
- Build masih mengeluarkan peringatan ukuran chunk utama. Angka performa lapangan dan Lighthouse tidak diukur.
- Data contoh yang sudah ada tidak diubah menjadi klaim keanggotaan terverifikasi oleh fitur ini.
