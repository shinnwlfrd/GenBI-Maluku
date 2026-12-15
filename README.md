<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# GenBI Maluku — Website Resmi & Panel CMS

Website publik + panel CMS untuk komunitas Generasi Baru Indonesia (GenBI)
Wilayah Maluku di bawah binaan Kantor Perwakilan Bank Indonesia Provinsi Maluku.
Stack: Vite + React 19 + Tailwind CSS 4 (SPA), hosting Vercel, database
Neon Postgres lewat Vercel Serverless Function `/api/content`.

## Run Locally

**Prerequisites:** Node.js 20+

1. Install dependencies: `npm install`
2. (Opsional) Salin `.env.example` ke `.env.local` dan isi `DATABASE_URL` Neon.
3. Run: `npm run dev` (port 3000)

## Deploy ke Vercel

1. Import repo ini di Vercel (framework terdeteksi otomatis: Vite,
   build `npm run build`, output `dist`). SPA fallback & cache header
   diatur di `vercel.json` — refresh di `/admin` atau `/berita/<slug>` aman.
2. Neon: buat project di [console.neon.tech](https://console.neon.tech),
   salin connection string (pooled).
3. Di Neon SQL editor jalankan `db/schema.sql`, lalu `db/seed.sql`.
   (Regenerasi seed dari data bawaan kapan saja: `npm run db:seed`.)
4. Di Vercel → Settings → Environment Variables, set `DATABASE_URL`
   (Production + Preview). Jangan pernah pakai prefix `VITE_` untuk
   kredensial ini — nilainya hanya dibaca server di `api/content.ts`.
   Set juga `VITE_MEDIA_BASE_URL=https://res.cloudinary.com/hx0nvgca/image/upload`
   agar gambar bawaan dilayani dari Cloudinary (URL publik, aman terekspos;
   lihat `docs/PANDUAN-ADMIN.md`). Terakhir set `ADMIN_PASSWORD` (kata sandi
   admin server, hanya di server) agar panel admin bisa masuk dan
   menyinkronkan perubahan ke Neon lewat tombol "Sinkronkan ke Neon".
5. Redeploy. Cek `GET /api/content` — respons harus `"source": "neon"`.
   Tanpa `DATABASE_URL`, endpoint yang sama melayani data bawaan
   (`"source": "bundled"`) sehingga situs tetap hidup.

## Cara kerja data

- Halaman publik & panel admin membaca satu dokumen konten
  (`posts`, `programs`, `members`, `scholarship`, `galleryAlbums`,
  `subscribers`, `auditLogs`, dst.) dengan bentuk di `src/types.ts`.
- Di Neon dokumen itu tersimpan sebagai satu baris JSONB
  (`site_content.data`) — lihat `db/schema.sql` untuk alasannya.
- Frontend membaca dokumen dari `/api/content` saat halaman dimuat:
  data Neon dipakai bila lebih baru daripada salinan lokal; perubahan
  panel admin tersimpan di `localStorage` browser yang sedang dipakai
  (kunci `genbi-maluku-cms-v1`, bisa direset lewat tombol "Pulihkan data
  awal" di panel admin). Panel admin juga bisa menulis ke Neon:
  masuk dengan kata sandi admin (`ADMIN_PASSWORD`, sesi cookie httpOnly
  dari `/api/admin/login`), lalu klik **Sinkronkan ke Neon** — endpoint
  `POST /api/content` menolak semua permintaan tanpa sesi valid.
- Gambar dilayani dari Cloudinary (`VITE_MEDIA_BASE_URL`, lihat
  `docs/PANDUAN-ADMIN.md`); berkas asli di `src/assets/images/` adalah
  arsip sumber dan tidak lagi ikut ter-build.

## Referensi desain (dipilih via riset ChatGPT web)

- **Publik: Indonesia Mengajar** (https://www.indonesiamengajar.org) —
  narasi komunitas pendidikan & pengabdian, CTA, statistik dampak,
  dokumentasi kegiatan. Paling dekat dengan misi GenBI dibanding
  referensi institusi akademik (UGM).
- **Admin: Dashboard Jabar** (https://dashboard.jabarprov.go.id) —
  kartu statistik yang sekaligus navigasi, pengelompokan modul, pencarian.
  Sudah diterapkan: KPI admin bisa diklik ke modulnya.
- Beranda sudah mengikuti pola editorial Indonesia Mengajar: hero →
  statistik dampak terverifikasi → tiga pilar → lima divisi → berita →
  struktur pengurus → galeri → informasi beasiswa → buletin (footer).
- Panel admin sudah punya: pencarian/filter artikel, aksi massal status
  artikel (pilih semua hasil filter), editor dengan pratinjau langsung +
  autosave draf (localStorage), dan pagination log audit (15 entri terbaru).
- Panel pelanggan memakai pagination 10 baris/halaman; halaman `/admin`
  berjalan sebagai shell terpisah (topbar admin sendiri, tanpa navbar/
  footer publik). Roadmap tersisa: library tabel/form (TanStack) hanya
  bila daftar editorial tumbuh besar.

## Scripts

| Script | Fungsi |
| --- | --- |
| `npm run dev` | Dev server (port 3000) |
| `npm run build` | Production build ke `dist/` |
| `npm run lint` | Type-check (`tsc --noEmit`) |
| `npm test` | Unit test logika CMS (`node:test` via tsx) |
| `npm run db:seed` | Regenerasi `db/seed.sql` dari data bawaan |
