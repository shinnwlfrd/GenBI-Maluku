# GenBI Maluku — Review Desain & Susunan Komponen

Dasar penilaian: 8 screenshot (desktop 1440, mobile 390) dan kode sumber di zip (`src/`, ±4.300 baris). Setiap temuan menyebut buktinya. Nilai kontras dihitung dengan rumus WCAG, bukan perkiraan.

---

## 1. Penilaian singkat

**Secara visual: bagus. Secara kesiapan rilis: belum.**

Bahasa visualnya kohesif dan tenang (ivory, maroon, aksen emas dan teal, judul serif Fraunces). Kesannya institusional tapi tidak kaku, dan cocok untuk komunitas di bawah KPwBI. Palet dari papan desain terpasang konsisten di navbar, kartu, badge, form, dan modal.

Masalah terbesar justru bukan di tampilan:

1. **Konten tampak resmi tapi tidak terverifikasi** (angka statistik, sumber data, akun media sosial, alur beasiswa). Untuk situs yang membawa nama Bank Indonesia, ini risiko terbesar.
2. **Teks sampel dari papan desain ikut terbawa jadi copy produksi.**
3. **Arsitektur belum siap tumbuh**: tidak ada URL per halaman, 606 warna hex tertanam langsung di komponen, dan tidak ada komponen dasar bersama.

Catatan atas pekerjaan saya sebelumnya: klaim di papan desain bahwa "semua pasangan teks-latar memenuhi 4.5:1" **salah**. Teal pada latar surface (4.24:1) dan teks badge Pendidikan (4.37:1) gagal. Label sampel seperti "Email (contoh error)" dan teks tombol "Daftar Sekarang / Pelajari Lagi / Ajukan Beasiswa / Lihat semua" juga seharusnya saya tandai jelas sebagai placeholder. Karena tidak ditandai, semuanya terbawa ke produksi (lihat P0-2).

---

## 2. Yang sudah benar (pertahankan)

| Aspek | Bukti |
|---|---|
| Palet diterapkan konsisten dan mudah dikenali | Maroon untuk navbar dan aksi utama, emas untuk CTA, teal untuk tautan, navy untuk footer dan blok gelap |
| Aksesibilitas dasar sudah dipikirkan | `aria-current="page"` di Breadcrumb, `aria-label` pada tombol ikon, `role="dialog" aria-modal`, `focus-visible:ring` di navbar |
| Validasi form inline, pesan error spesifik | Halaman Kontak: "Nama lengkap minimal 3 karakter", dst. |
| Logika dipisah dari tampilan dan ada tes | `utils/cmsLogic.ts` (751 baris) dan `cmsLogic.test.ts` (tes belum saya jalankan) |
| Tipe data lengkap | `types.ts`: status editorial, kategori, peran RBAC |
| Pendaftaran beasiswa digerakkan data | `isScholarshipOpen(scholarship, referenceDate)` mengatur buka/tutup berdasarkan tanggal |
| Responsif | Navbar jadi hamburger di mobile; hero menumpuk satu kolom |

---

## 3. Temuan dan perbaikan

Prioritas: **P0** wajib sebelum publik, **P1** arsitektur, **P2** desain/UX, **P3** polesan.

### P0 — Kepercayaan dan kebenaran konten

**P0-1. Statistik dummy dengan atribusi sumber yang tampak resmi**
- Bukti: `utils/cmsLogic.ts` ±baris 133–163. Angka "175 penerima aktif", "42 program terlaksana", "18 desa binaan" diberi sumber "SK KPwBI Provinsi Maluku" dan "Laporan Dampak Wilayah Maluku". Begitu pula capaian program ("1.240 siswa", "95 UMKM"). Tidak ada dokumen yang mendasarinya.
- Risiko: angka palsu bernama BI di situs publik. Mengoreksi lebih mahal daripada mengosongkannya.
- Perbaikan: ganti dengan data asli dari pengurus/KPwBI, atau tampilkan sebagai placeholder yang jelas ("Data menyusul") dan jangan tampilkan `source` sampai ada dokumennya. Tambahkan field `verified: boolean` di `ImpactStat`, dan sembunyikan kartu yang belum terverifikasi dari publik.

**P0-2. Teks sampel bocor ke produksi**
- `PublicPagesPart2.tsx:455` menampilkan label `'Email (contoh error)'` saat email salah. Ini label demo, bukan copy. Ganti jadi `Email` dan tampilkan error di bawah input saja.
- `HomePage.tsx:66-98` (komentar kode: "Exact Button Set from Design System PDF") memakai empat aksi hero persis seperti sampel tombol: "Daftar Sekarang", "Pelajari Lagi", "Ajukan Beasiswa", "Lihat semua →". "Daftar Sekarang" dan "Ajukan Beasiswa" menuju halaman yang sama. "Lihat semua" tidak menyebut apa yang dilihat. Lihat P2-1.
- Modal "Konfirmasi Pendaftaran / Data kamu akan dikirim ke panitia GenBI Maluku" juga dari sampel. Lihat P0-3.

**P0-3. Alur beasiswa menyesatkan**
- `PublicPagesPart2.tsx:204-210`: modal berkata data akan "dikirim ke panitia GenBI Maluku", padahal situs ini tidak mengumpulkan data pendaftaran. Setelah "Kirim", kode hanya mengubah `confirmedRedirect` menjadi true.
- `officialPortalUrl: 'https://bicara131.bi.go.id'` (`cmsLogic.ts:625`). Dari hasil pencarian saya, "Bicara 131" adalah nama contact center BI, bukan portal pendaftaran beasiswa. Pastikan URL pendaftaran yang benar, lalu uji tautannya.
- Perbaikan: hilangkan kesan bahwa situs ini menerima pendaftaran. Ganti modal dengan interstisial jujur: judul "Anda akan membuka portal resmi Bank Indonesia", isi "Pendaftaran dilakukan di situs BI, bukan di situs ini", tombol "Buka Portal" (emas) dan "Batal". Atau cukup tautan keluar biasa dengan `rel="noopener noreferrer"`.

**P0-4. Kanal kontak tidak terverifikasi**
- `PublicPagesPart2.tsx:575-635`: email `sekretariat@genbimaluku.or.id` dan akun `@genbi_maluku`, `@genbi_unpatti`, `@genbi_iainambon`, `@genbi_ukim`.
- Pencarian saya sebelumnya menemukan akun Instagram wilayah ini tertulis **`@genbimaluku`** (tanpa garis bawah) di daftar kampus mitra pihak ketiga. Pihak ketiga bisa keliru, tapi ini cukup untuk dicek langsung di Instagram.
- Tidak ada bukti domain `genbimaluku.or.id` ada, dan kelurahan/kecamatan pada alamat (Uritetu, Sirimau) tidak ada di sumber yang saya temukan (hanya "Jl. Raya Pattimura No. 7, Ambon 97124").
- Perbaikan: verifikasi semuanya ke pengurus. Jadikan handle sebagai tautan (`<a href>`), bukan teks mono biasa. Sebelum terverifikasi, sembunyikan atau beri tanda "menyusul".

**P0-5. Ilustrasi diberi label "dokumentasi"**
- Hero memberi badge "Dokumentasi Wilayah Maluku" pada ilustrasi vektor (`ThematicVisualCard`). Itu bukan dokumentasi.
- Perbaikan: ganti dengan foto kegiatan asli (hero, kartu program, galeri), atau hapus label "Dokumentasi" dan "Kegiatan Unggulan" selama masih ilustrasi.

**P0-6. Detail internal CMS terlihat publik**
- Halaman Kontak: "Pesan Anda langsung tercatat di kotak masuk Panel Admin CMS". Pengunjung tidak perlu tahu mekanisme ini. Cukup "Pengurus akan membalas dalam [X] hari kerja", dengan angka yang benar-benar bisa dipenuhi.
- Tombol "Panel Admin CMS" ada di navbar publik (desktop dan mobile), dan panel menyediakan dropdown ganti peran RBAC serta "Simulasi Tanggal Sistem" yang bisa diubah siapa saja. Untuk prototipe tidak masalah, untuk produksi ini lubang akses. Lihat P1-5.

---

### P1 — Arsitektur dan susunan komponen

**P1-1. Routing berbasis state, tidak ada URL**
- `App.tsx`: `useState<PublicPageId>('beranda')`, dan navigasi memakai `<button>`, bukan `<a href>`.
- Akibatnya: tombol Back browser tidak berfungsi, artikel/beasiswa tidak bisa dibagikan lewat tautan, tidak ada deep link, dan mesin pencari hanya melihat satu halaman. Untuk situs yang tujuan utamanya menyebarkan berita dan info beasiswa, ini cacat fungsional.
- Perbaikan (minimal): router dengan rute berikut. Jika SEO penting, pakai SSR/SSG (Next.js, Astro, atau Inertia SSR bila backend Laravel).

```
/                    Beranda
/tentang             Tentang Kami
/program             Program Kerja         /program/:slug
/berita              Berita & Kegiatan     /berita/:slug
/galeri
/beasiswa
/anggota
/kontak
/admin/*             CMS (lazy-load, dilindungi login)
```
Ganti `<button onClick={onNavigate}>` menjadi `<Link to>` / `<a href>`; `onNavigate` yang diteruskan sebagai prop ke hampir semua halaman bisa dihapus.

**P1-2. 606 warna hex tertanam, tanpa token**
- Hitungan hex literal: AdminCMSPage 138, PublicPagesPart2 139, PublicPagesPart1 131, HomePage 101, DesignSystemUI 78, NavbarFooter 17, App 2. Totalnya **606** literal dari **34** nilai unik.
- Ada duplikat dan turunan liar: maroon gelap `#5E1620` / `#5e1620` / `#651822`; emas hover `#B98B12` / `#E5B023` / `#E3AF22`; teks emas gelap `#8F6806` vs `#8A6508` (komentar kode berbeda dengan nilai); `#38B2AC` (teal bawaan Tailwind di luar palet); `#524B42` dipakai 33 kali tapi tidak ada di sistem warna.
- Risiko: mengganti satu warna berarti mengedit ratusan baris; hover/active state tidak konsisten.
- Perbaikan: definisikan token di Tailwind v4 (`src/index.css`) dan pakai nama semantik.

```css
@theme {
  --color-brand-700: #7A1F2B;   /* primary */
  --color-brand-800: #5E1620;   /* hover/pressed */
  --color-navy-900:  #1B2A4A;
  --color-gold-500:  #D4A017;   /* CTA */
  --color-gold-600:  #B98B12;   /* hover CTA */
  --color-gold-800:  #8F6806;   /* teks emas di latar terang (4.77:1 di ivory) */
  --color-teal-600:  #0E7C86;   /* ikon, border, elemen non-teks */
  --color-teal-700:  #0B6B74;   /* TEKS/tautan (lolos 4.5:1, lihat tabel) */
  --color-paper:     #FAF8F5;
  --color-surface:   #F1EDE6;
  --color-line:      #E0DACD;
  --color-ink:       #2B2620;
  --color-ink-muted: #6E665E;
  --color-danger:    #C0392B;
  --color-success:   #2E7D32;
}
```
Lalu `bg-[#7A1F2B]` menjadi `bg-brand-700`, `text-[#0E7C86]` menjadi `text-teal-700`, dan seterusnya. Pencarian-ganti massal bisa menyelesaikan ini dalam satu sesi.

**P1-3. Tidak ada komponen dasar bersama**
- `DesignSystemUI.tsx` hanya berisi 4 komponen: `BadgeKategori`, `Breadcrumb`, `ThematicVisualCard`, `KonfirmasiModal`. Tidak ada `Button`, `Card`, `Field/Input/Select/Textarea`, `SectionHeader`, `StatCard`, `Tabs`. Tombol ditulis ulang dengan string class panjang di setiap tempat (empat tombol hero saja sudah 4 string berbeda).
- Penamaan file `PublicPagesPart1` / `Part2` menunjukkan pemecahan karena ukuran, bukan karena domain. `AdminCMSPage` satu komponen 829 baris; `NewsPage` memuat daftar, detail, dan filter sekaligus.
- Perbaikan: struktur berikut.

```
src/
  components/ui/      Button, Card, Field, Badge, Modal, Tabs, SectionHeader, StatCard, Breadcrumb
  components/layout/  Navbar, Footer, PageShell
  features/
    home/  about/  program/  news/  gallery/  scholarship/  members/  contact/
    admin/            (route terpisah)
  lib/                cmsLogic, format tanggal, slug
```
Prioritas pertama: `Button` (varian `primary | outline | accent | link`) dan `Field` (label + input + error + hint). Itu menghapus puluhan duplikasi.

```tsx
// components/ui/Button.tsx (ringkas)
const base = 'inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2';
const variants = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800',
  outline: 'border-2 border-brand-700 text-brand-700 hover:bg-brand-700/5',
  accent:  'bg-gold-500 text-ink hover:bg-gold-600',
  link:    'px-2 text-teal-700 hover:underline',
};
```

**P1-4. Modal belum aksesibel penuh**
- `KonfirmasiModal` punya `role="dialog"` tapi tidak ada penanganan Escape, focus trap, maupun pengembalian fokus (tidak ada `keydown`/`focus` di berkasnya). Keyboard user bisa Tab keluar ke halaman di belakang overlay.
- Perbaikan paling murah: pakai elemen `<dialog>` bawaan browser, yang memberi Escape, focus trap, dan latar inert secara otomatis.

```tsx
const ref = useRef<HTMLDialogElement>(null);
const titleId = useId();
useEffect(() => {
  const d = ref.current; if (!d) return;
  if (isOpen && !d.open) d.showModal();
  if (!isOpen && d.open) d.close();
}, [isOpen]);

<dialog ref={ref} onClose={onCancel} aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl p-0 backdrop:bg-black/60">
  …
</dialog>
```

**P1-5. CMS hanya simulasi, dan terbuka dari situs publik**
- Semua data hidup di `useState` (`App.tsx`). Refresh halaman menghapus semua perubahan.
- `programs`, `events`, `gallery`, `stats` dibuat tanpa setter, dan `AdminCMSPage` hanya menerima handler untuk post, beasiswa, anggota, dan kontak. Jadi program, agenda, galeri, dan statistik tidak bisa diubah dari panel, padahal tab "Program Kerja (6)" ada.
- Peran RBAC dipilih lewat dropdown di UI, bukan hasil login.
- Perbaikan: CMS dipindah ke rute `/admin` yang dilindungi autentikasi, dengan backend sungguhan (mis. Laravel + database); peran berasal dari sesi, bukan dropdown. Hapus tombol admin dari navbar publik; admin masuk lewat URL sendiri. "Simulasi tanggal" dan pengganti peran dibuang dari produksi atau dibatasi ke mode dev.
- Sementara masih prototipe: beri banner jelas "Mode demo — data tidak tersimpan".

**P1-6. Dependensi tidak terpakai**
- `@google/genai`, `express`, `dotenv`, `motion` ada di `package.json` tapi tidak diimpor di berkas mana pun di `src/`. Hapus untuk memperkecil permukaan serangan dan waktu install. Cek juga `.env.example` agar tidak mengesankan butuh API key.

---

### P2 — Desain dan UX

**P2-1. Hero: terlalu banyak aksi, prioritas tidak jelas**
- Hero punya 4 aksi bertingkat (tombol maroon, outline, emas, tautan teal) ditambah kartu pengumuman beasiswa di bawahnya. Di mobile tombol pecah jadi dua baris tak rata (lihat screenshot mobile).
- Pesan terpenting hero adalah status beasiswa, tapi ia berada paling bawah dan paling kecil.
- Perbaikan:
  - Satu CTA utama yang mengikuti `isScholarshipOpen`: buka → "Lihat Pendaftaran Beasiswa"; tutup → "Kenali Program Kami".
  - Satu CTA sekunder (outline): "Tentang GenBI Maluku".
  - Hapus "Lihat semua →" dari hero.
  - Pindahkan kartu pengumuman ke strip tipis di atas hero, dan tampilkan hanya saat pendaftaran buka.
- Judul hero 4 baris di 1440px (±13 kata) terlalu panjang. Pangkas jadi ±8 kata, mis. "Generasi Muda Maluku untuk Literasi Rupiah dan Kemandirian Negeri", lalu pindahkan penjelasan ke subjudul.

**P2-2. Kontras: beberapa pasangan warna gagal**

| Pasangan | Rasio | Status | Perbaikan |
|---|---|---|---|
| Teal `#0E7C86` di surface `#F1EDE6` (tautan, kartu) | 4.24 | Gagal (teks < 18px) | `#0B6B74` → 5.34 |
| Badge Pendidikan `#0E7C86` di `#E3F4F6` | 4.37 | Gagal | `#0B6B74` → 5.50 |
| Teal di ivory `#FAF8F5` | 4.67 | Lolos tipis | Tetap, tapi pakai `teal-700` untuk konsistensi |
| `#ABA398` (chevron breadcrumb) di ivory | 2.35 | Gagal sebagai teks | Dekoratif dan `aria-hidden`, boleh; naikkan ke `#8A8578`+ bila ingin terbaca |
| `#8A8578` (label di papan desain saya) di ivory | 3.47 | Gagal | Pakai `ink-muted #6E665E` (5.32) |
| Emas `#D4A017` di navy | 5.99 | Lolos | Aman untuk eyebrow gelap |
| Emas di ivory sebagai teks | 2.24 | Gagal | Jangan pernah pakai emas sebagai teks di latar terang; pakai `gold-800 #8F6806` (4.77) |
| Putih di maroon (navbar) | 10.20 | Lolos | |
| Teks gelap di tombol emas | 6.31 | Lolos | |

**P2-3. Ukuran teks terlalu kecil**
- `text-xs` (12px) muncul **164 kali** dan `text-[11px]` 11 kali, termasuk catatan wilayah di footer, metadata kartu, dan label form. Di layar ponsel dan untuk pembaca dewasa, ini melelahkan.
- Perbaikan: minimum 13–14px untuk teks yang harus dibaca (isi kartu, hint form, footer); 12px hanya untuk label ringkas seperti badge.

**P2-4. Tipografi: tiga keluarga, penggunaan tidak konsisten**
- Fraunces (judul), Plus Jakarta Sans (isi), JetBrains Mono (angka, tanggal, handle, status). Mono di halaman publik (tanggal "Tenggat: 2026-11-30", akun media sosial, email) membuat situs komunitas terasa seperti dasbor developer.
- Wordmark tidak konsisten: navbar memakai sans, footer memakai `font-display` (serif).
- Dalam Plus Jakarta Sans, huruf "I" kapital pada "GenBI" terbaca mirip "l" kecil ("GenBl" di navbar).
- Perbaikan: mono hanya untuk area admin. Tanggal publik pakai format manusiawi ("30 November 2026"). Satukan wordmark (disarankan serif Fraunces di navbar dan footer) atau buat logotype dengan "BI" yang tegas.

**P2-5. Gradien SVG dengan teks tertanam**
- Ilustrasi memakai gradien tiga warna (navy → teal → emas) dengan teks ditanam di dalam SVG dan `aria-hidden`. Teks itu tidak terbaca screen reader, tidak bisa diterjemahkan, tidak terindeks, dan gradien ini yang paling mendekati kesan template AI.
- Perbaikan: foto asli kegiatan (lihat P0-5). Bila tetap pakai ilustrasi, keluarkan teks dari SVG menjadi `<figcaption>` HTML dan hentikan gradien tiga warna.

**P2-6. Peta palsu di halaman Kontak**
- Kotak "Peta Orientasi Pusat Kota Ambon" adalah gambar skematik dengan koordinat tertulis. Pengunjung tidak bisa memperbesar atau menavigasi.
- Perbaikan: tautan "Buka di Google Maps" ke kantor KPwBI Maluku, atau embed peta sungguhan. Koordinat tampil hanya jika sudah dicek.

**P2-7. Mobile header**
- Tombol "Admin CMS" tampil di samping hamburger di ponsel. Pengunjung publik tidak butuh ini (lihat P1-5). Setelah dihapus, ruang header lega dan wordmark tidak terjepit.

**P2-8. Panel CMS: bahasa dan tampilan**
- Eyebrow "SINGLE SOURCE OF TRUTH · PANEL ADMINISTRASI" adalah jargon developer. Ganti dengan "Panel Pengurus".
- Angka ringkasan (5 Artikel, 1 Artikel, 9 Orang, 2 Pesan) berwarna hijau/emas/maroon tanpa penjelasan arti warnanya. Warna harus bermakna konsisten: pakai semantik (`success`, `warning`, `danger`) atau netral.
- Form "Buat Berita Baru" panjang dalam kolom sempit di sisi kanan. Pecah jadi halaman/panel penuh dengan pratinjau, atau minimal buat sticky.

---

### P3 — Polesan

- Kartu statistik beranda: batasi satu baris sumber pendek. Sumber panjang membuat tinggi kartu tidak seragam.
- Tombol/tautan "Baca selengkapnya →" yang berulang: tambahkan konteks untuk screen reader (`aria-label="Baca selengkapnya: {judul}"`).
- Footer: pindahkan catatan "GenBI Maluku (Ambon) terpisah secara organisasi dari GenBI Maluku Utara (Ternate)" ke halaman Tentang atau FAQ. Teks emas 11px di footer adalah tempat yang salah untuk disclaimer.
- Tambah state kosong, loading, dan error di setiap daftar (berita, galeri, anggota), serta halaman 404.
- Tambah `<title>` dan meta per halaman (sekarang satu judul statis di `index.html`).
- Dukungan `prefers-reduced-motion` bila nanti menambahkan animasi.

---

## 4. Urutan pengerjaan yang disarankan

| # | Pekerjaan | Perkiraan | Alasan urutan |
|---|---|---|---|
| 1 | P0-1 s/d P0-5: bersihkan konten palsu/sampel, verifikasi kontak dan URL portal | S (bergantung data dari pengurus) | Risiko reputasi, tidak butuh refactor |
| 2 | P1-2: token warna di `@theme`, ganti hex massal, perbaiki kontras teal (P2-2) | S | Mengunci konsistensi sebelum menyentuh yang lain |
| 3 | P1-3: `Button`, `Field`, `Card`, `SectionHeader`, `StatCard`; pecah `PublicPagesPart1/2` per fitur | M | Mengurangi kode berulang sebelum rute dan CMS |
| 4 | P1-1: router dengan URL nyata (+ SSR/SSG bila SEO penting) | M | Prasyarat berbagi tautan berita/beasiswa |
| 5 | P1-4: modal berbasis `<dialog>` | S | Perbaikan cepat |
| 6 | P2-1: rapikan hero (1 CTA utama, banner beasiswa kondisional, H1 ringkas) | S | Dampak terbesar pada kesan pertama |
| 7 | P1-5: pindahkan CMS ke `/admin` dengan autentikasi dan backend, hapus tombol admin dari navbar publik | L | Pekerjaan terbesar; bisa paralel setelah #4 |
| 8 | P2-3 s/d P2-8, P3 | M | Polesan |
| 9 | P1-6: hapus dependensi tak terpakai | S | Kapan saja |

*S = < 1 hari, M = 1–3 hari, L = > 3 hari. Perkiraan kasar, bergantung pada jumlah data nyata yang tersedia.*

## 5. Yang belum saya periksa

- Isi lengkap `AdminCMSPage.tsx`, `PublicPagesPart1.tsx` (Tentang, Program, Berita, Galeri), dan `Footer` secara visual. Saya membaca kode-nya sebagian dan melihat screenshot Beranda, Beasiswa (modal), Kontak, dan CMS saja.
- Tes unit (`cmsLogic.test.ts`) belum dijalankan.
- Tampilan tablet dan layar sangat lebar (hanya 1440 dan 390 yang ada).
- Isi data bahasa/klaim lain (misalnya "Frontliners, Change Agents, Future Leaders" sebagai tiga peran GenBI). Sumber yang saya temukan menyebut peran komunikasi kebijakan BI dan agen perubahan; pastikan rumusan tiga peran itu sesuai pedoman resmi BI.
