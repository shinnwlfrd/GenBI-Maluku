# Panduan Admin — Gambar Website GenBI Maluku

## Pemberitahuan penting

Gambar website **tidak lagi ditampung di dalam kode situs**, melainkan di
**Cloudinary** (cloud name: `hx0nvgca`). Dengan cara ini:

- Foto berukuran besar tidak membebani build/deploy website.
- Foto bisa diganti kapan pun dari panel admin tanpa redeploy.
- Bila Cloudinary tidak terhubung, website otomatis memakai foto bawaan
  yang tersimpan di dalam situs.

## Cara menambahkan gambar baru (untuk admin)

1. Buka [console.cloudinary.com](https://console.cloudinary.com) →
   **Assets** → tombol **Upload**.
2. Pilih berkas JPG/PNG (sebaiknya lebar maks. 1600px, ukuran berkas
   di bawah ±300 KB agar halaman cepat). Nama berkas bebas, misalnya
   `sosialisasi-cbp-latuhalat.jpg`.
3. Setelah terunggah, klik gambarnya → salin URL publiknya
   (bentuknya `https://res.cloudinary.com/hx0nvgca/image/upload/<nama>.jpg`).
4. Buka panel admin website → tab **Berita**, pada form artikel baru isi
   field **URL Gambar Khusus** dengan URL tersebut, lalu simpan/terbitkan.
   Untuk foto pengurus, gunakan field **URL Foto Profil** pada form pengurus.
5. URL dari Cloudinary selalu didahulukan atas foto bawaan tema. Kosongkan
   field tersebut untuk kembali memakai foto bawaan.

## Pengaturan awal (sudah dikerjakan)

- Ke-19 gambar bawaan (`src/assets/images/`) sudah diunggah ke Cloudinary
  dengan nama berkas persis sama, dan URL publiknya terverifikasi aktif.
- Variabel `VITE_MEDIA_BASE_URL=https://res.cloudinary.com/hx0nvgca/image/upload`
  sudah disetel di `.env.local`. Di Vercel, setel variabel yang sama
  (Project Settings → Environment Variables) sebelum deploy pertama —
  nilainya URL publik, bukan rahasia. **Jangan pernah** menaruh API
  key/secret Cloudinary di variabel `VITE_*`.

## Catatan

- Jangan tempel URL bertanda tangan (signed URL) — gunakan URL publik
  `res.cloudinary.com` apa adanya.
- Perubahan panel admin saat ini tersimpan di browser pengelola
  (localStorage). Sinkronisasi untuk semua pengunjung lewat Neon Postgres
  adalah tahap berikutnya.
