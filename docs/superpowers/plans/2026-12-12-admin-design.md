# Penyegaran Panel Admin Implementation Plan

> **For agentic workers:** Use executing-plans to implement this plan.

**Goal:** Memperjelas penggunaan panel admin tanpa mengubah perilaku pengelolaan konten.

**Architecture:** Gunakan shell dan komponen admin yang sudah ada. Perbaikan visual dan aksesibilitas dibatasi pada panel admin; fungsi data dan API tetap sama.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vite.

**Spec:** `docs/superpowers/specs/2026-12-12-admin-design.md`

## Global Constraints

- Pertahankan identitas GenBI, semua modul, dan aksi yang sudah ada.
- Jangan mengubah data server atau mekanisme autentikasi.
- Pastikan desain beradaptasi pada layar sempit dan dapat digunakan dengan keyboard.

## Review Focus

- Layar sempit: navigasi, formulir, dan tabel tetap dapat dijangkau tanpa halaman meluap.
- Peran dan tanggal acuan: pilihan tetap bekerja dan tidak disalahartikan sebagai autentikasi server.
- Status server: kondisi belum dikonfigurasi, belum masuk, dan masuk tetap terbaca.
- Konten kosong atau panjang: konten tetap terbaca dan kontrol tidak terpotong.
- Perubahan lokal: tidak memicu sinkronisasi atau pemulihan data secara tidak sengaja.

### Task 1: Rapikan shell dan navigasi panel

**Files:** Modify `src/components/AdminCMSPage.tsx`; modify `src/index.css` only if needed.

- [ ] Periksa modul, komponen bersama, serta tampilan admin pada desktop dan ponsel.
- [ ] Rapikan bagian atas, navigasi dan status sinkronisasi tanpa mengganti fungsinya.
- [ ] Periksa fokus keyboard, label kontrol, dan tata letak responsif.

### Task 2: Periksa modul dan verifikasi

**Files:** Modify `src/components/AdminCMSPage.tsx` only where needed.

- [ ] Periksa keterbacaan formulir dan tabel pada tiap modul dan perbaiki masalah yang ditemukan tanpa mengubah data.
- [ ] Jalankan `npm test`, `npm run lint`, dan `npm run build`; harapkan semuanya berhasil.
- [ ] Uji navigasi, kontrol yang aman, dan tampilan desktop serta ponsel di browser; catat keterbatasan login dan sinkronisasi.
