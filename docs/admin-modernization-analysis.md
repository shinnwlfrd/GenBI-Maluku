# Analisis perubahan administrasi

## Kondisi saat ini

- `api/_session.ts` menggunakan satu kata sandi bersama; sesi tidak memiliki identitas pengguna.
- `api/content.ts` mengembalikan seluruh dokumen CMS ke publik dan mengganti seluruh dokumen ketika admin menyimpan. Menyembunyikan menu tidak membatasi akses API, dan penyimpanan bersamaan dapat menimpa perubahan.
- `src/App.tsx` menyimpan beberapa bagian CMS di browser dan menggunakan waktu lokal untuk memilih salinan. Data master tertentu tidak disimpan dalam cache yang sama.
- `MemberOfficer` menyimpan periode dan pilihan divisi, sedangkan `GalleryAlbum` menyimpan item media, bukan salinan data pengurus.
- Foto anggota hanya ditampilkan ketika `photoConsent` aktif. Arsip publik harus mempertahankan batasan ini.

## Rancangan pelaksanaan

1. Tambahkan identitas pengguna, hash kata sandi, status akun, dan izin per halaman dalam penyimpanan privat yang tidak dikembalikan oleh API publik. Sesi harus mengidentifikasi pengguna dan izin harus diperiksa pada setiap operasi di server. Pertahankan jalur pemulihan super admin yang aman selama migrasi.
2. Ganti penyimpanan dokumen penuh dengan operasi server yang dibatasi per bagian serta pemeriksaan versi atomik. Tolak perubahan yang bertabrakan dan minta admin memuat data terbaru; jangan menimpa perubahan secara diam-diam. Data privat, termasuk akun dan pelanggan, tidak boleh ikut keluar melalui API publik.
3. Buat master komisariat, divisi, kategori berita, kategori agenda, dan tim wilayah. Gunakan ID stabil untuk referensi; penamaan dapat diubah tanpa memutus hubungan. Cegah penghapusan jika masih dipakai dan jelaskan alasannya; data yang sudah ada harus tetap dapat dibaca.
4. Pisahkan kelompok pengurus inti, tim wilayah, dan divisi komisariat dalam model dan formulir. Pengurus inti tidak wajib memilih divisi; tim wilayah menyediakan Kehumasan dan Tim Media. Periksa tampilan publik dan data lama agar pengelompokan tidak berubah tanpa migrasi.
5. Buat dashboard berdasarkan data yang benar-benar tersedia serta halaman pengguna yang menyediakan tambah, ubah, hapus dan matriks akses. Pastikan pengelola tidak dapat menghapus atau menonaktifkan super admin terakhir.
6. Buat draf kepengurusan baru. Pertahankan master yang dapat digunakan kembali; wajibkan periode dan susunan baru sebelum aktivasi. Aktivasi harus memvalidasi versi data dan menyimpan arsip periode lama, album publik, serta susunan aktif yang baru sebagai satu perubahan atomik. Aktivasi ulang tidak boleh membuat album duplikat.
7. Arsip menyimpan salinan identitas dan jabatan per anggota agar perubahan berikutnya tidak mengubah sejarah. Album kategori khusus memuat hanya foto yang memiliki persetujuan; anggota tanpa foto yang diizinkan tetap tercatat dalam arsip tanpa menampilkan fotonya.

## Verifikasi sebelum rilis

- Uji izin langsung terhadap API, termasuk pengguna tanpa akses dan sesi yang dinonaktifkan.
- Uji CRUD dan pencegahan penghapusan data yang direferensikan.
- Uji dua admin menyimpan versi yang sama: perubahan kedua harus ditolak, bukan menimpa.
- Uji aktivasi berulang, kegagalan penyimpanan, periode kosong, dan anggota tanpa persetujuan foto.
- Uji migrasi terhadap salinan data produksi, tanpa menjalankan seed atau menimpa data aktif.
- Uji alur admin dan galeri publik di desktop dan mobile; jalankan tes, lint, dan build.

Dokumen ini adalah analisis teknis, bukan bukti bahwa fitur atau migrasi telah diterapkan.
