# PRD — Rancangan Website GenBI Maluku

**Versi:** 1.2  
**Tanggal:** 26 Oktober 2026  
**Status:** Diperbarui: struktur wilayah, komisariat, dan lima divisi  
**Produk:** Website publik dan panel administrasi GenBI Maluku

---

## 1. Ringkasan produk

Website GenBI Maluku adalah pusat informasi resmi komunitas Generasi Baru Indonesia (GenBI) wilayah Maluku. Website harus memudahkan masyarakat, mahasiswa, mitra, serta anggota untuk mengetahui identitas komunitas, program kerja, kegiatan, berita, peluang bantuan pendidikan Bank Indonesia, dan kanal kontak resmi.

Sistem dibangun sebagai **satu aplikasi dengan dua sisi**:

- **Website publik:** dapat diakses masyarakat tanpa login.
- **Panel admin:** hanya dapat diakses pengurus yang diberi wewenang untuk mengelola informasi publik.

Prinsip utama sistem adalah **single source of truth**: informasi dimasukkan sekali melalui admin, lalu otomatis tampil pada halaman publik setelah disetujui dan dipublikasikan. Admin tidak boleh perlu mengubah kode untuk mengganti berita, agenda, pengurus, banner, galeri, atau informasi beasiswa.

> Catatan: GenBI Maluku berbeda dengan GenBI Maluku Utara. Identitas, konten, akun media sosial, dan data komisariatnya harus dipisahkan tegas.

---

## 2. Tujuan

1. Menjadi kanal resmi dan mudah dipercaya bagi GenBI Maluku.
2. Menampilkan kegiatan, karya, dampak sosial, dan kolaborasi GenBI secara rapi.
3. Mempermudah publikasi informasi bantuan pendidikan Bank Indonesia tanpa mengelola data pendaftaran pribadi di website.
4. Memudahkan pengurus memperbarui konten melalui admin.
5. Menjaga keamanan, jejak perubahan, dan konsistensi informasi antara admin dan publik.
6. Menyediakan fondasi yang dapat dikembangkan untuk kepengurusan wilayah, tiga komisariat kampus, alumni, agenda, relawan, dan laporan dampak.

---

## 3. Pengguna dan kebutuhan

| Pengguna | Kebutuhan utama |
|---|---|
| Masyarakat umum | Mengenal GenBI Maluku, melihat kegiatan, berita, galeri, dan kontak resmi. |
| Mahasiswa | Mengetahui informasi bantuan pendidikan, syarat, tenggat, kegiatan, dan kanal resmi. |
| Calon mitra | Melihat profil, program, dampak, komisariat, serta cara menghubungi pengurus. |
| Anggota GenBI | Mengakses publikasi kegiatan, agenda, dokumen yang memang dibuka untuk anggota, dan informasi komisariat. |
| Editor/pengurus | Membuat, memperbarui, menjadwalkan, dan mengajukan konten untuk ditinjau. |
| Admin utama | Menyetujui, menerbitkan, mengatur pengguna, hak akses, menu, dan konfigurasi situs. |

---

## 4. Ruang lingkup rilis pertama

Rilis pertama berfokus pada **profil, publikasi, kegiatan, dokumentasi, dan CMS admin**.

### Termasuk

- Website responsif untuk ponsel, tablet, dan desktop.
- Delapan halaman inti: Beranda, Tentang Kami, Program Kerja, Berita & Kegiatan, Galeri, Bantuan Pendidikan BI, Pengurus & Komisariat, dan Kontak.
- Struktur organisasi dua tingkat: **GenBI Maluku (wilayah)** dan **komisariat kampus** di Universitas Pattimura, UKIM, serta UIN Abdul Muthalib Sangadji Ambon.
- Lima divisi kanonis: **Pendidikan**, **Kewirausahaan**, **Kreativitas dan Seni**, **Kominfo**, dan **Lingkungan Hidup**.
- Halaman/section pendukung: kebijakan privasi, halaman 404, mitra & kolaborasi, serta Pojok Edukasi/BI Corner. Halaman pendukung tidak perlu menjadi menu utama.
- Panel admin untuk mengelola seluruh konten publik.
- Sistem peran dan izin akses.
- Status konten: draf, menunggu tinjauan, terjadwal, terbit, arsip.
- Galeri dan pengelolaan media.
- Jejak aktivitas admin.
- Formulir kontak dengan perlindungan spam.
- Optimasi dasar mesin pencari, metadata sosial, dan sitemap.

### Tidak termasuk pada rilis pertama

- Pendaftaran bantuan pendidikan langsung di website.
- Penyimpanan KTP, transkrip, IPK, atau dokumen pribadi pendaftar.
- Forum publik, chat publik, dan komentar artikel.
- Aplikasi mobile mandiri.
- Sistem donasi/pembayaran.

Pendaftaran bantuan pendidikan sebaiknya tetap memakai tautan/formulir resmi Bank Indonesia atau kampus. Ini mengurangi risiko kebocoran data pribadi dan beban kepatuhan keamanan.

---

## 5. Arsitektur informasi halaman publik

| Halaman | Tujuan | Informasi/fitur yang ditampilkan |
|---|---|---|
| Beranda | Ringkasan cepat dan pintu masuk utama | Hero, pengumuman penting, statistik dampak, program unggulan, kegiatan terdekat, berita terbaru, galeri pilihan, CTA kontak dan media sosial. |
| Tentang Kami | Menjelaskan identitas organisasi | Pengertian GenBI, nilai, visi, misi, peran Frontliners/Change Agents/Future Leaders, sejarah singkat, serta ringkasan model kepengurusan wilayah dan komisariat. |
| Program Kerja | Mendokumentasikan fokus kerja | Filter/landing per lima divisi: **Pendidikan**, **Kewirausahaan**, **Kreativitas dan Seni**, **Kominfo**, dan **Lingkungan Hidup**. Program dapat memiliki tema tambahan (mis. literasi kebanksentralan, UMKM, atau kepemimpinan), tetapi tema tidak menggantikan divisi. |
| Berita & Kegiatan | Publikasi informasi dan agenda dalam satu menu | Tab/filter **Berita** dan **Kegiatan**. Berita memuat artikel, kategori, pencarian, artikel terkait, dan tombol berbagi. Kegiatan memuat kalender/list agenda, tanggal, lokasi, CTA, status selesai, serta dokumentasi setelah kegiatan. |
| Bantuan Pendidikan BI | Informasi bagi calon penerima | Pengantar program, syarat, berkas, alur, FAQ, tenggat, pengumuman resmi, tautan pendaftaran resmi. Jangan menampung dokumen pendaftar. |
| Galeri | Bukti visual kegiatan | Foto/video per album, kategori, kegiatan terkait, caption, tanggal, atribusi, tampilan ringan untuk ponsel. |
| Pengurus & Komisariat | Menampilkan organisasi secara transparan | Dua tampilan yang dipisahkan tegas: **Pengurus GenBI Maluku (wilayah)** dan **Pengurus Komisariat**. Tampilan komisariat menggunakan tab/pemilih kampus: Universitas Pattimura, UKIM, dan UIN Abdul Muthalib Sangadji Ambon. Setiap tampilan memuat periode, nama/jabatan/foto yang telah disetujui, divisi bila relevan, serta tautan akun komisariat. Jangan membuat direktori seluruh anggota. |
| Kontak | Kanal komunikasi | Formulir kontak, email organisasi, akun media sosial, alamat umum bila disetujui, peta Kantor Perwakilan BI Maluku hanya bila relevan dan akurat. |
| Mitra & Kolaborasi (pendukung) | Membangun kepercayaan | Section di Beranda/Tentang/Program atau halaman turunan bila kontennya cukup: logo/nama mitra, bentuk kolaborasi, tautan bila disetujui, dan cerita kolaborasi pilihan. |
| Pojok Edukasi / BI Corner (pendukung) | Materi belajar yang tahan lama | Kategori pada Program atau Berita & Kegiatan, atau halaman turunan bila konten rutin: Cinta, Bangga, Paham Rupiah, QRIS, inflasi, UMKM, dan tautan sumber resmi BI. |
| Kebijakan Privasi | Transparansi pengelolaan data | Data yang dikumpulkan dari formulir, tujuan, retensi, kanal penghapusan data, dan larangan mengirim dokumen sensitif. |
| 404 | Menangani tautan tidak ditemukan | Pesan singkat, pencarian, tautan kembali ke beranda dan berita. |

---

## 6. Konten khusus halaman beranda

Beranda harus memberi gambaran utuh dalam kurang dari satu menit tanpa membuat pengunjung membuka banyak halaman.

### Urutan komponen yang direkomendasikan

1. **Header dan navigasi**
   - Logo GenBI Maluku.
   - Menu utama.
   - Tombol “Hubungi Kami” atau “Info Bantuan Pendidikan”.

2. **Hero section**
   - Judul ringkas, misalnya: *Generasi Muda Maluku untuk Indonesia*.
   - Deskripsi satu sampai dua kalimat tentang GenBI Maluku.
   - Foto/video resmi yang telah diberi izin.
   - CTA menuju halaman Tentang dan Program.

3. **Pengumuman prioritas**
   - Maksimal satu sampai tiga kartu.
   - Contoh: pembukaan bantuan pendidikan, jadwal kegiatan, pengumuman mitra.
   - Hanya konten berstatus `published` dan masih berada dalam masa tayang.

4. **Tentang singkat GenBI Maluku**
   - Pengertian singkat.
   - Tiga peran utama GenBI.
   - Tautan “Kenali GenBI Maluku”.

5. **Dampak dan capaian**
   - Angka yang telah diverifikasi, misalnya jumlah kegiatan, penerima manfaat, komisariat aktif, atau mitra.
   - Setiap angka wajib memiliki periode dan sumber internal agar tidak menjadi klaim tanpa dasar.

6. **Program unggulan**
   - Lima kartu awal untuk Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup.
   - Setiap kartu mengarah ke daftar program/kegiatan divisi terkait; kartu dapat menampilkan program unggulan terbaru tanpa mengubah nama divisi.

7. **Agenda terdekat**
   - Maksimal tiga acara mendatang.
   - Tanggal, tempat, penyelenggara, dan CTA detail/pendaftaran.

8. **Berita terbaru**
   - Tiga artikel terbaru atau artikel yang dipilih editor.
   - Foto, kategori, tanggal, dan judul.

9. **Galeri pilihan**
   - Enam hingga delapan foto teroptimasi dari kegiatan.
   - Tautan ke halaman galeri.

10. **Struktur dan kolaborasi**
    - Ringkasan **Pengurus GenBI Maluku (wilayah)** dan tiga kartu komisariat yang aktif dan sudah diverifikasi.
    - Kartu komisariat hanya menaut ke struktur komisariatnya; tidak mencampurkan nama pengurus wilayah dan komisariat dalam satu daftar.
    - Logo mitra hanya dengan izin penggunaan.

11. **CTA penutup dan footer**
    - Tautan media sosial resmi, formulir kontak, kebijakan privasi, hak cipta, dan kredit seperlunya.

### Aturan beranda

- Tidak ada teks berita yang diketik langsung di kode halaman.
- Hero, statistik, kartu program, pengumuman, dan CTA dikelola dari admin.
- Beranda mengambil konten menggunakan relasi data, bukan duplikasi salinan artikel.
- Konten sensitif atau tenggat waktu harus mempunyai tanggal mulai dan tanggal selesai tayang.

### Model organisasi untuk halaman publik dan admin

Struktur bukan satu daftar pengurus datar. Sistem harus membedakan asal mandat setiap orang agar publik tidak menganggap pengurus komisariat sebagai pengurus wilayah, atau sebaliknya.

| Tingkat | Unit yang ditampilkan | Fungsi di situs |
|---|---|---|
| Wilayah | **GenBI Maluku** | Memuat pengurus tingkat wilayah dan penugasan pada lima divisi: Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup. |
| Komisariat | **Universitas Pattimura**, **UKIM**, **UIN Abdul Muthalib Sangadji Ambon** | Memuat kepengurusan tiap kampus secara mandiri, beserta tautan akun resmi dan periode aktifnya. |

Aturan tampilan:

- Halaman **Pengurus & Komisariat** membuka tab **GenBI Maluku (Wilayah)** terlebih dahulu, lalu menyediakan tab untuk masing-masing dari tiga komisariat.
- Setiap kartu pengurus wajib menampilkan `tingkat organisasi`, `unit`, dan `periode`; contoh label: “Wilayah · Divisi Kominfo · 2026–2027” atau “Komisariat UKIM · 2026–2027”.
- Nama jabatan tingkat komisariat mengikuti data periode yang disahkan (misalnya Ketua/Koordinator Komisariat). Sistem tidak boleh memaksakan satu istilah bila nomenklatur periode berbeda.
- Lima divisi adalah data master yang dikelola Super Admin. Editor boleh mengaitkan konten/program ke divisi, tetapi tidak boleh mengganti nama atau menghapus divisi secara sembarang.
- Foto dan nama hanya tampil setelah persetujuan publikasi dicatat. Jika data komisariat belum lengkap atau belum disetujui, tampilkan state “Struktur akan diperbarui” alih-alih menampilkan data lama.

---

## 6A. Design system publik

Design system berikut adalah token awal yang dipakai konsisten pada semua halaman publik dan komponen admin yang berhubungan dengan konten.

### 6A.1 Token warna

| Peran | Nama | Token / nilai | Penggunaan |
|---|---|---|---|
| Primary | Maroon | `#7A1F2B` | Navbar, judul utama, tombol primary, header modal. |
| Secondary | Navy | `#1B2A4A` | Footer dan elemen gelap pendukung. |
| Accent | Emas | `#D4A017` | CTA sekunder, highlight, underline aktif, dan aksi yang memerlukan perhatian. |
| Accent | Teal | `#0E7C86` | Tautan, badge, dan aksen visual yang merepresentasikan nuansa laut Maluku. |
| Background | Ivory | `#FAF8F5` | Latar dominan halaman. |
| Surface | Surface | `#F1EDE6` | Latar card, section, dan state pasif. |
| Border | Border | `#E0DACD` | Garis pemisah dan border input/card. |
| Text | Teks utama | `#2B2620` | Isi teks utama dan teks pada tombol emas. |
| Semantic | Success / Warning / Error / Info | `#2E7D32` / `#F59E0B` / `#C0392B` / `#2563EB` | Status form, notifikasi, dan informasi sistem. |

Komposisi warna mengikuti prinsip **60-30-10**: ivory/netral sebagai dominan, maroon/navy sebagai warna institusional pendukung, serta emas/teal sebagai aksen terbatas. Prinsip ini menjadi panduan visual, bukan aturan yang mengalahkan kebutuhan kontras dan keterbacaan.

### 6A.2 Aturan kontras dan penggunaan warna

- Teks putih pada Maroon, Navy, dan Teal dapat digunakan untuk teks normal.
- Tombol Emas dan Warning wajib menggunakan teks gelap `#2B2620`; teks putih pada Emas tidak memenuhi kontras teks normal.
- Tautan Teal pada latar Ivory dipakai minimal pada ukuran teks normal dan tidak boleh dibuat lebih pucat tanpa uji kontras ulang.
- Semua teks normal harus mencapai kontras minimal **4,5:1**; teks besar mengikuti ketentuan aksesibilitas yang relevan.
- Warna semantik tidak boleh menjadi satu-satunya penanda kesalahan/keberhasilan. Sertakan ikon atau teks status.

### 6A.3 Kelompok komponen wajib

| Kelompok | Komponen |
|---|---|
| Navigasi | Navbar desktop dan mobile, footer, breadcrumb. |
| Konten | Hero section, card program/berita/galeri, blok statistik, kutipan/testimoni, metadata artikel dan agenda. |
| Interaksi | Tombol primary/outline/CTA/ghost, badge kategori, input dan validasi form, modal/pop-up, pagination, state kosong, loading, dan notifikasi sukses/gagal. |

### 6A.4 Aturan interaksi

- Modal wajib dapat ditutup dengan tombol tutup, tombol Escape, dan klik overlay bila tidak sedang memproses data; fokus keyboard harus kembali ke pemicu modal saat ditutup.
- Form wajib memiliki label, pesan validasi di dekat field, status loading, notifikasi hasil, dan validasi server-side.
- Modal formulir kontak menggunakan kalimat: **"Pesan Anda akan dikirim kepada tim GenBI Maluku."**
- CTA bantuan pendidikan menggunakan teks **"Lihat informasi pendaftaran"** atau **"Buka tautan pendaftaran resmi"**, bukan "Ajukan Beasiswa", karena situs tidak menyimpan berkas pendaftar.
- Jika tenggat telah lewat, CTA berubah otomatis menjadi **"Pendaftaran telah ditutup"**.

---

## 7. Halaman admin

| Modul admin | Fungsi | Dampak di publik |
|---|---|---|
| Dashboard | Ringkasan konten, agenda terdekat, pesan baru, konten menunggu review, statistik dasar | Tidak langsung tampil; membantu pengurus mengambil tindakan. |
| Berita & Kegiatan | Buat, edit, kategori, tag, penulis, SEO, gambar utama, jadwal terbit/arsip; kelola tanggal/lokasi kegiatan dan dokumentasinya | Muncul pada satu menu publik dengan filter/tab Berita dan Kegiatan, serta blok “Berita terbaru” dan “Agenda terdekat” di beranda. |
| Divisi & Program | Lima divisi master serta program unggulan, deskripsi, indikator dampak, gambar, unit pelaksana, dan urutan tampil | Program muncul dalam filter divisi di halaman Program dan pilihan di beranda. Divisi tidak diubah lewat editor konten biasa. |
| Bantuan Pendidikan | Kelola pengumuman, syarat, FAQ, berkas informasi, **tautan pendaftaran resmi per periode**, tenggat, dan status buka/tutup | Muncul pada halaman Bantuan Pendidikan dan pengumuman beranda. Tidak menerima atau menyimpan dokumen pendaftar. |
| Pengurus & Komisariat | Periode, tingkat organisasi (`wilayah` atau `komisariat`), unit, kampus bila komisariat, jabatan, divisi bila relevan, profil ringkas, dan izin publikasi foto | Muncul terpisah pada tab Wilayah dan tab masing-masing komisariat; tidak tercampur. |
| Galeri & Media | Upload/optimasi media, album, alt text, caption, hak pakai, keterkaitan dengan acara | Muncul pada Galeri dan pilihan beranda. |
| Mitra | Kelola profil/logo mitra dan bentuk kolaborasi | Muncul pada section kolaborasi; halaman mandiri hanya bila jumlah konten memadai. |
| Halaman statis | Tentang, visi-misi, kontak, privasi, footer, FAQ, Pojok Edukasi/BI Corner bila diperlukan | Memperbarui halaman statis tanpa edit kode. |
| Beranda | Atur hero, urutan section, CTA, konten unggulan, statistik tervalidasi | Mengubah susunan/isi beranda. |
| Pesan kontak | Membaca, menandai, meneruskan, mengarsipkan pesan | Tidak tampil publik. |
| Pengguna & Hak Akses | Kelola akun pengurus, peran, izin, nonaktifkan akun | Mengontrol siapa yang dapat mengubah konten. |
| Audit Log | Rekam login, tambah, ubah, hapus, publish, dan rollback | Tidak tampil publik; untuk akuntabilitas. |
| Pengaturan | Identitas organisasi, media sosial, email, SEO dasar, integrasi, batas upload | Dipakai pada header, footer, metadata, dan formulir. |

---

## 8. PRD sinkronisasi admin dan halaman publik

### 8.1 Prinsip data

1. **Satu entitas, satu sumber data.** Contoh: data satu acara hanya disimpan sekali pada tabel `events`; halaman Agenda, Beranda, dan Galeri mengambil relasi dari data itu.
2. **Publik hanya membaca konten yang layak tayang.** Konten draf, ditolak, dan arsip tidak dapat dibuka lewat URL publik.
3. **Perubahan penting harus dapat ditelusuri.** Setiap publish, unpublish, penghapusan, dan perubahan penanggung jawab dicatat.
4. **Informasi kadaluarsa harus berhenti tampil otomatis.** Pengumuman dan beasiswa memiliki `published_at`, `starts_at`, dan `ends_at`.
5. **Data pribadi tidak dimasukkan ke konten publik.** Nomor telepon pribadi, NIM, alamat rumah, dokumen identitas, dan data pendaftar dilarang tampil tanpa dasar dan izin yang jelas.
6. **Asal struktur wajib eksplisit.** Setiap pengurus tersimpan pada satu `organization_unit` aktif: GenBI Maluku (wilayah) atau satu komisariat kampus. Satu orang dapat mempunyai riwayat lintas unit/periode, tetapi setiap penugasan disimpan sebagai record terpisah.

### 8.2 Status editorial

| Status | Arti | Visibilitas publik | Siapa dapat mengubah |
|---|---|---|---|
| Draft | Masih disusun | Tidak tampil | Author, Editor, Admin |
| In Review | Menunggu pemeriksaan | Tidak tampil | Reviewer, Admin |
| Scheduled | Diset untuk terbit otomatis | Tidak tampil sampai waktunya | Editor, Admin |
| Published | Sudah resmi terbit | Tampil sesuai aturan halaman | Editor dengan izin publish, Admin |
| Archived | Riwayat yang tidak dipromosikan | Bisa tampil sebagai arsip bila dipilih | Editor, Admin |
| Rejected | Perlu diperbaiki | Tidak tampil | Reviewer, Admin |

### 8.3 Alur penerbitan

1. Author membuat konten dan menyimpan sebagai **Draft**.
2. Author mengirim konten untuk **In Review**.
3. Reviewer memeriksa fakta, ejaan, foto, hak pakai, tautan, dan tanggal.
4. Editor/Admin memilih salah satu: kembalikan ke draf, jadwalkan, atau terbitkan.
5. Sistem membuat slug, memperbarui sitemap/metadata, membersihkan cache terkait, dan menampilkan konten di publik.
6. Jika ada koreksi, perubahan berikutnya dicatat pada audit log; versi terdahulu dapat dipulihkan oleh Admin utama.

### 8.4 Aturan hubungan data

| Data admin | Dipakai oleh halaman publik | Aturan sinkronisasi |
|---|---|---|
| `posts` / berita | Berita & Kegiatan, Beranda, pencarian, sitemap | Hanya `published`; artikel unggulan dapat dipilih tanpa menduplikasi isi. |
| `events` | Berita & Kegiatan, Beranda, Galeri | Agenda mendatang tampil otomatis berdasarkan tanggal; acara selesai dapat memiliki album dokumentasi. |
| `divisions` dan `programs` | Program, Beranda, Berita & Kegiatan | `divisions` berisi tepat lima data master; setiap program/kegiatan memiliki satu divisi utama dan dapat memiliki tema tambahan. Program `active` dapat tampil; dampak harus memiliki periode pelaporan. |
| `scholarship_announcements` | Bantuan Pendidikan, Beranda | Menyimpan `official_registration_url` dan sumber verifikasi per periode. Tenggat berakhir memindahkan pengumuman ke arsip/menutup CTA secara otomatis. |
| `organization_units` dan `officers` | Pengurus & Komisariat, Beranda | Unit bertipe `wilayah` atau `komisariat`; komisariat memiliki induk GenBI Maluku dan kampus terkait. Query publik wajib memfilter tingkat, unit, dan periode aktif agar struktur wilayah dan komisariat tidak bercampur. Tampilan foto membutuhkan persetujuan publikasi. |
| `media` dan `albums` | Galeri, berita, acara, beranda | Media harus memiliki alt text, ukuran versi web, caption, dan relasi pemilik. |
| `homepage_sections` | Beranda | Section mengambil ID konten yang valid; tidak menyimpan salinan judul/deskripsi artikel. |
| `settings` | Header, footer, kontak, SEO, token visual | Hanya Admin utama; perubahan dicatat. Token inti tidak diubah bebas per halaman. |

### 8.5 Hak akses minimum

| Peran | Hak utama | Larangan utama |
|---|---|---|
| Super Admin | Konfigurasi kritis, role, pemulihan, audit | Digunakan hanya akun terbatas; bukan akun operasional harian. |
| Admin Konten | Publish konten, kelola semua modul konten | Tidak boleh mengubah Super Admin atau kredensial infrastruktur. |
| Editor | Review dan edit konten; publish sesuai izin | Tidak mengelola pengguna/peran atau konfigurasi keamanan. |
| Author | Membuat dan mengubah draf miliknya | Tidak dapat publish atau menghapus konten terbit. |
| Media Manager | Upload, kategorikan, dan kelola aset media | Tidak dapat menerbitkan berita atau mengubah peran. |
| Event Coordinator | Kelola agenda dan dokumentasi acara miliknya | Tidak dapat mengubah halaman, pengaturan, atau pengguna. |
| Viewer/Auditor | Membaca dashboard/audit sesuai kebutuhan | Tidak dapat membuat perubahan. |

### 8.6 Kriteria penerimaan sinkronisasi

- Ketika berita diterbitkan dari admin, berita tampil pada tab Berita dan dapat dipilih otomatis sebagai berita terbaru di beranda.
- Ketika kegiatan diterbitkan dari admin, kegiatan tampil pada tab Kegiatan dan dapat dipilih otomatis sebagai agenda terdekat di beranda.
- Ketika berita diubah menjadi draf atau diarsipkan, URL publik tidak lagi menampilkan isi yang tidak boleh tayang.
- Ketika agenda melewati tanggal selesai, agenda tidak muncul lagi dalam “Agenda terdekat” tetapi tetap dapat tersimpan sebagai dokumentasi.
- Ketika tenggat bantuan pendidikan berakhir, tombol daftar berubah menjadi status “Pendaftaran telah ditutup” tanpa perubahan kode.
- Ketika nama pengurus untuk periode baru diaktifkan, halaman Pengurus menggunakan data periode tersebut.
- Ketika pengunjung memilih tab Wilayah, hanya pengurus GenBI Maluku tingkat wilayah yang tampil. Ketika memilih satu komisariat, hanya pengurus komisariat kampus tersebut yang tampil.
- Program atau kegiatan yang diberi divisi Kominfo, misalnya, hanya tampil pada filter Kominfo; editor tidak dapat membuat label divisi baru di luar lima data master tanpa persetujuan Super Admin.
- Ketika media dihapus, sistem menolak penghapusan bila media masih dipakai oleh artikel/acara; admin harus mengganti atau melepas relasinya dahulu.
- Setiap aksi publish, unpublish, hapus, dan perubahan izin tercatat pada audit log dengan pengguna dan waktu.

---

## 9. Rancangan data inti

| Entitas | Data inti |
|---|---|
| Users | nama, email, status, login terakhir, MFA bila tersedia. |
| Roles & Permissions | nama peran, izin per modul/aksi. |
| Posts | judul, slug, ringkasan, isi, kategori, penulis, gambar utama, status, jadwal terbit, SEO. |
| Events | nama, slug, deskripsi, mulai/selesai, lokasi, pendaftaran, status, dokumentasi. |
| Divisions | kode tetap, nama, urutan, deskripsi ringkas, status aktif. Data awal: Pendidikan; Kewirausahaan; Kreativitas dan Seni; Kominfo; Lingkungan Hidup. |
| Programs | nama, ringkasan, tujuan, `division_id` utama, tema/tag tambahan, unit pelaksana, periode, indikator dampak, status. |
| Scholarship Announcements | periode, sasaran, syarat, dokumen informasi, `official_registration_url`, sumber verifikasi tautan, tenggat, FAQ, status buka/tutup. |
| Organization Units | `scope` (`wilayah`/`komisariat`), nama unit, `parent_unit_id`, kampus (wajib untuk komisariat), kontak publik, status aktif. |
| Officers | unit, periode, nama, jabatan, `division_id` opsional, foto, bio singkat, izin tampil publik. `unit_id` wajib agar asal kepengurusan tidak ambigu. |
| Media | file, checksum, alt text, caption, kredit, lisensi/izin, ukuran, pemilik. |
| Albums | nama album, tanggal, kegiatan terkait, cover, media. |
| Partners | nama, logo, jenis kerja sama, URL, status tampil. |
| Homepage Sections | tipe section, urutan, konfigurasi, referensi konten; tidak menyimpan salinan isi berita/kegiatan. |
| Contact Messages | nama, email, isi, status penanganan, catatan internal. |
| Activity Logs | pelaku, aksi, model/data sasaran, perubahan, IP yang dipseudonimkan bila diperlukan, waktu. |

---

## 10. Teknologi yang direkomendasikan

### 10.1 Aplikasi inti

| Lapisan | Pilihan | Alasan |
|---|---|---|
| Backend | Laravel versi stabil yang kompatibel dengan server | Satu codebase untuk publik, admin, API internal, antrean, otorisasi, dan cache. |
| Bahasa | PHP 8.3+ | Kompatibel dengan ekosistem Laravel modern dan paket yang direkomendasikan. |
| Frontend publik | Blade + Livewire + Tailwind CSS | Lebih ringan daripada SPA penuh; cepat dibangun, mudah dipelihara, dan ramah SEO. |
| Panel admin | Filament | Membuat CRUD, form, tabel, filter, dashboard, notifikasi, dan policy Laravel lebih cepat. |
| Basis data | MySQL 8 / MariaDB yang didukung | Stabil untuk CMS dan relasi konten. |
| Cache & antrean | Redis | Mempercepat halaman publik, cache konfigurasi, pengiriman email, dan pemrosesan media. |
| Penyimpanan media | Object storage S3-compatible atau storage server dengan backup | Memisahkan file media dari kode aplikasi dan memudahkan backup. |
| Web server | Nginx + PHP-FPM | Sesuai untuk aplikasi Laravel dan deployment Linux. |
| CDN/WAF | Cloudflare atau layanan setara | TLS, cache aset, pembatasan bot, dan lapisan perlindungan dasar. |
| Monitoring | Sentry (opsional) + log aplikasi | Menangkap error produksi agar cepat diperbaiki. |

### 10.2 Paket aplikasi yang disarankan

| Kebutuhan | Rekomendasi | Keterangan |
|---|---|---|
| Panel admin | `filamentphp/filament` | Admin panel Laravel; gunakan resource/policy agar konsisten. |
| Otorisasi | `spatie/laravel-permission` | Role dan permission granular; jangan hanya cek nama role di view. |
| Media | `spatie/laravel-medialibrary` | Relasi media, konversi ukuran, dan koleksi file. |
| Audit | `spatie/laravel-activitylog` | Jejak perubahan konten dan akun. |
| Testing | `pestphp/pest` + plugin Laravel | Test singkat dan mudah dibaca untuk fitur/policy. |
| Analisis statis | `larastan/larastan` | Memeriksa kesalahan PHP/Laravel sebelum deploy. |
| Format kode | `laravel/pint` | Menjaga format kode konsisten secara otomatis. |

### 10.3 Standar keamanan aplikasi

- Gunakan autentikasi Laravel yang aman, reset kata sandi, rate limiting, dan verifikasi email untuk akun admin.
- Terapkan MFA untuk Super Admin dan Admin Konten bila tersedia.
- Gunakan Laravel Policy/Gate pada setiap resource admin; jangan mengandalkan menu yang disembunyikan sebagai keamanan.
- Validasi file upload: tipe MIME, ukuran, ekstensi, nama acak, pemeriksaan gambar, dan simpan di luar web root bila tidak memakai object storage.
- Jangan menyimpan kunci API, token, atau sandi di kode; simpan pada `.env`/secret manager.
- Gunakan HTTPS, cookie `secure` dan `httpOnly`, CSRF, CSP yang diuji bertahap, security headers, serta backup terenkripsi.
- Gunakan akun database terpisah dengan hak minimum; aplikasi tidak memakai akun root.
- Pisahkan environment lokal, staging, dan produksi.
- Terapkan retensi dan penghapusan pesan kontak secara berkala.

---

## 11. Repositori dan tool yang direkomendasikan

Rekomendasi berikut dipilih karena aktif, berasal dari organisasi yang dikenal, dan relevan untuk Laravel serta Antigravity yang mendukung MCP. Jangan memasang semuanya sekaligus; mulai dari paket inti, lalu tambah sesuai kebutuhan.

### 11.1 Prioritas implementasi

| Prioritas | Repositori | Kegunaan | Nilai untuk proyek |
|---|---|---|---|
| Wajib | [filamentphp/filament](https://github.com/filamentphp/filament) | Panel admin Laravel | Mempercepat pembuatan CRUD berita, agenda, galeri, pengguna, dashboard, dan form tanpa membangun panel dari nol. |
| Wajib | [spatie/laravel-permission](https://github.com/spatie/laravel-permission) | Role dan permission | Mencegah pengurus biasa melakukan publish, pengaturan, atau manajemen role di luar wewenangnya. |
| Wajib | [spatie/laravel-medialibrary](https://github.com/spatie/laravel-medialibrary) | Upload dan relasi media | Membuat pengelolaan gambar artikel/galeri lebih konsisten dan dapat dikaitkan ke banyak konten. |
| Wajib | [spatie/laravel-activitylog](https://github.com/spatie/laravel-activitylog) | Audit perubahan | Penting untuk mengetahui siapa yang mengubah atau menerbitkan konten. |
| Wajib | [pestphp/pest](https://github.com/pestphp/pest) | Unit/feature testing | Test mudah dibaca untuk publish workflow, policy, tenggat acara, dan validasi form. |
| Wajib | [larastan/larastan](https://github.com/larastan/larastan) | Analisis statis Laravel | Membantu menemukan kesalahan tipe/relasi sebelum error terjadi di produksi. |
| Wajib | [laravel/pint](https://github.com/laravel/pint) | Format PHP | Mengurangi variasi gaya kode dan review kecil yang menghabiskan waktu/token agent. |

### 11.2 MCP dan penghematan konteks agent

| Repositori MCP | Peran | Cara menghemat pekerjaan agent |
|---|---|---|
| [laravel/boost](https://github.com/laravel/boost) | MCP resmi Laravel | Agent dapat memahami struktur Laravel, schema, route, log, dan dokumentasi versi paket yang digunakan tanpa menebak atau membaca banyak file secara manual. |
| [upstash/context7](https://github.com/upstash/context7) | Dokumentasi versi-terarah | Ambil potongan dokumentasi yang relevan untuk Laravel/Filament/Pest, sehingga context agent tidak dipenuhi dokumentasi umum yang panjang. |
| [github/github-mcp-server](https://github.com/github/github-mcp-server) | Integrasi GitHub | Membantu agent melihat issue, pull request, Actions, security alerts, dan status repository dari konteks tugas. |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | Uji UI lewat browser | Agent dapat memeriksa alur login admin, publikasi berita, responsif, dan form secara nyata; gunakan pada staging/lokal, bukan produksi. |
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | Katalog referensi MCP | Digunakan hanya sebagai referensi saat benar-benar membutuhkan integrasi baru; bukan alasan memasang banyak server MCP. |

### 11.3 Security dan CI/CD

| Repositori/tool | Fungsi | Catatan implementasi |
|---|---|---|
| [semgrep/semgrep](https://github.com/semgrep/semgrep) | SAST untuk PHP, Blade, JavaScript, YAML | Gunakan rule security untuk PHP/Laravel pada pull request. CodeQL **tidak mendukung PHP**; CodeQL hanya boleh dipakai bila ada JavaScript/TypeScript yang ingin dianalisis. |
| [gitleaks/gitleaks](https://github.com/gitleaks/gitleaks) | Deteksi token, password, dan API key yang bocor | Jalankan pada pre-commit dan CI. Jika rahasia terlanjur masuk git, segera rotasi; menghapus commit saja tidak cukup. |
| [owasp-dep-scan/dep-scan](https://github.com/owasp-dep-scan/dep-scan) | Audit dependency dan risiko lisensi | Jalankan berkala/CI sebagai pemeriksaan tambahan terhadap `composer.lock` dan `package-lock.json`. |
| [zaproxy/action-baseline](https://github.com/zaproxy/action-baseline) | DAST pasif | Jalankan terjadwal terhadap staging; baseline scan aman sebagai awal. Full scan hanya pada staging dan setelah disetujui karena aktif menguji aplikasi. |
| `composer audit` | Pemeriksaan kerentanan dependency PHP | Jalankan di CI pada setiap pull request dan pembaruan dependency. |
| GitHub Dependabot | Update dependency | Aktifkan pembaruan terjadwal dan review sebelum merge. |

### 11.4 Konfigurasi MCP yang aman dan hemat token

1. Mulai dengan **Laravel Boost**, **Context7**, dan **Playwright MCP** saja.
2. Aktifkan GitHub MCP jika repository sudah berada di GitHub dan agent memang perlu membaca issue/PR/Actions.
3. Berikan akses **read-only** secara default untuk GitHub MCP. Akses tulis hanya untuk tugas yang benar-benar memerlukan pembuatan branch, pull request, atau issue.
4. Jangan hubungkan MCP langsung ke database produksi. Untuk debugging gunakan database lokal atau staging yang disamarkan.
5. Batasi tool yang diizinkan per MCP; tool yang tidak digunakan menambah daftar kemampuan agent dan dapat menambah context/token.
6. Simpan instruksi proyek yang ringkas pada `AGENTS.md`: arsitektur, command test, standar keamanan, aturan media, dan batasan role. Hindari memasukkan dokumentasi panjang.
7. Tulis tugas agent secara spesifik: modul mana, kriteria selesai, test yang wajib lewat, dan file yang tidak boleh diubah.
8. Jangan memasang MCP dari penerbit tidak jelas, dan audit pembaruan server MCP. MCP dapat memiliki akses yang setara dengan agent sehingga prinsip least privilege wajib diterapkan.

---

## 12. Strategi testing dan kualitas

| Lapisan | Contoh yang diuji | Tool |
|---|---|---|
| Unit test | Format slug, tenggat beasiswa, status editorial, perhitungan statistik | Pest |
| Feature test | Author tidak bisa publish, editor bisa review, publik hanya melihat konten terbit | Pest + Laravel |
| Browser/E2E | Login admin, membuat berita, review, publish, berita muncul di beranda, form kontak | Playwright / Playwright MCP |
| Static analysis | Tipe data, relasi model, kode tidak aman/keliru | Larastan + Semgrep |
| Format | Konsistensi PHP | Pint |
| Dependency security | Kerentanan dependency Composer dan Node | `composer audit`, Dependabot, dep-scan |
| Secret scanning | Token/kunci tidak masuk repository | Gitleaks |
| DAST | Header dan kerentanan dasar di staging | OWASP ZAP Baseline |

### Quality gate sebelum merge

Pull request tidak boleh di-merge bila salah satu kondisi berikut gagal:

- Test Pest gagal.
- Larastan gagal pada level yang sudah disepakati.
- Pint mendeteksi format yang belum diperbaiki.
- Gitleaks menemukan secret.
- `composer audit` menemukan kerentanan yang belum ditangani/diwaiver secara tertulis.
- Semgrep menemukan temuan critical/high yang belum ditinjau.
- Perubahan otorisasi, upload, atau publish workflow belum memiliki test feature.

---

## 13. Non-functional requirements

| Area | Target awal |
|---|---|
| Responsif | Seluruh halaman utama nyaman digunakan di lebar 360 px ke atas. |
| Performa | Gambar menggunakan versi terkompresi; halaman publik memakai cache; target pengalaman cepat di jaringan seluler. |
| Aksesibilitas | Kontras teks minimal 4,5:1, navigasi keyboard, focus state terlihat, modal dengan focus management, alt text gambar, label form, pesan error berbasis teks, dan heading berurutan. |
| SEO | URL bersih, metadata, Open Graph, sitemap, robots, canonical URL. |
| Ketersediaan | Backup basis data harian dan backup media terjadwal; prosedur restore diuji. |
| Privasi | Tidak mengumpulkan data pendaftar beasiswa; formulir kontak hanya menyimpan data minimum. |
| Bahasa | Bahasa Indonesia sebagai utama; desain siap ditambah bahasa Inggris bila diperlukan. |
| Audit | Semua perubahan sensitif dapat ditelusuri. |

---

## 14. Tahapan pengerjaan

### Tahap 0 — Keputusan organisasi

- Tetapkan nama resmi, logo, palet warna/token visual, tagline, serta daftar akun resmi.
- Tetapkan siapa pemilik sistem, Super Admin, Admin Konten, dan Editor.
- Verifikasi GenBI Maluku sebagai unit wilayah; tiga komisariat (Universitas Pattimura, UKIM, dan UIN Abdul Muthalib Sangadji Ambon); pengurus per unit/periode; serta izin foto/logo.
- Masukkan lima divisi sebagai data master: Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, serta Lingkungan Hidup.
- Menentukan domain dan email organisasi.

### Tahap 1 — Fondasi teknis

- Buat repository GitHub privat.
- Siapkan Laravel, Filament, role/permission, media library, audit log, dan environment lokal/staging.
- Buat `AGENTS.md`, standar commit, branch protection, dan CI dasar.
- Tambah test dasar untuk autentikasi dan policy.

### Tahap 2 — CMS admin dan model data

- Bangun modul berita, program, agenda, pengurus, komisariat, media, beasiswa, mitra, dan halaman statis.
- Terapkan editorial workflow dan audit log.
- Migrasikan contoh data secara bertahap.

### Tahap 3 — Website publik

- Bangun beranda dan halaman utama.
- Hubungkan seluruh section dengan data CMS.
- Terapkan SEO, aksesibilitas, optimasi gambar, dan pencarian.

### Tahap 4 — Quality assurance dan keamanan

- Jalankan test Pest, Larastan, Pint, Semgrep, Gitleaks, dan composer audit.
- Uji E2E Playwright pada staging.
- Jalankan ZAP baseline terhadap staging.
- Lakukan uji peran: Author, Editor, Admin, dan akun nonaktif.

### Tahap 5 — Peluncuran dan operasi

- Deploy ke server produksi.
- Aktifkan backup, monitoring, dan jadwal pembaruan dependency.
- Latih pengurus menggunakan admin.
- Dokumentasikan SOP publikasi, koreksi, serta tanggap insiden.

---

## 15. Keputusan yang perlu dikonfirmasi sebelum pengembangan

1. Nama domain yang dipilih, misalnya `genbimaluku.id` atau domain lain yang tersedia.
2. Identitas visual resmi: logo, warna, font, pedoman penggunaan foto.
3. Daftar komisariat yang aktif dan akun resmi masing-masing: **Universitas Pattimura**, **UKIM**, dan **UIN Abdul Muthalib Sangadji Ambon**; gunakan nama kampus terkini, bukan IAIN Ambon.
4. Struktur pengurus yang boleh ditampilkan publik, dipisahkan antara **GenBI Maluku (wilayah)** dan masing-masing komisariat.
5. Nomenklatur jabatan per periode untuk wilayah dan tiap komisariat, serta penugasan pada lima divisi: Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, dan Lingkungan Hidup.
6. Siapa yang memiliki hak publish dan siapa yang menjadi Super Admin.
7. Apakah halaman bantuan pendidikan hanya informasi/tautan atau juga akan menampilkan pengumuman penerima.
8. Lokasi hosting, layanan email, object storage, dan anggaran operasional.
9. Apakah diperlukan bilingual Indonesia–Inggris pada rilis pertama.
10. Data capaian yang sudah tervalidasi untuk statistik beranda.
11. Persetujuan penggunaan nama/logo KPw BI Maluku serta formulasi footer yang tepat.

---

## 16. Referensi repositori dan sumber yang diperiksa

- [Laravel Boost](https://github.com/laravel/boost) — MCP resmi Laravel untuk pengembangan berbantuan AI.
- [Filament](https://github.com/filamentphp/filament) — framework admin panel Laravel.
- [Pest](https://github.com/pestphp/pest) — testing PHP/Laravel.
- [Larastan](https://github.com/larastan/larastan) — static analysis Laravel.
- [Laravel Pint](https://github.com/laravel/pint) — formatter PHP.
- [Spatie Laravel Permission](https://github.com/spatie/laravel-permission), [Media Library](https://github.com/spatie/laravel-medialibrary), dan [Activitylog](https://github.com/spatie/laravel-activitylog).
- [Context7](https://github.com/upstash/context7), [GitHub MCP Server](https://github.com/github/github-mcp-server), dan [Playwright MCP](https://github.com/microsoft/playwright-mcp).
- [Semgrep](https://github.com/semgrep/semgrep), [Gitleaks](https://github.com/gitleaks/gitleaks), [OWASP dep-scan](https://github.com/owasp-dep-scan/dep-scan), dan [OWASP ZAP Baseline Action](https://github.com/zaproxy/action-baseline).

**Catatan teknis penting:** CodeQL tidak mendukung analisis PHP pada konfigurasi CodeQL saat ini. Bila aplikasi utama memakai Laravel/PHP, gunakan Semgrep dan pemeriksaan dependency PHP sebagai lapisan SAST/SCA utama; CodeQL dapat dipakai untuk JavaScript/TypeScript apabila proyek memiliki kode tersebut.

---

## 17. Riwayat perubahan

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.2 | 26 Oktober 2026 | Menetapkan lima divisi kanonis: Pendidikan, Kewirausahaan, Kreativitas dan Seni, Kominfo, dan Lingkungan Hidup. Mengubah model organisasi agar pengurus GenBI Maluku (wilayah) dibedakan tegas dari tiga komisariat: Universitas Pattimura, UKIM, dan UIN Abdul Muthalib Sangadji Ambon. Menambahkan aturan model data, tampilan tab, filter, dan uji sinkronisasi. |
| 1.1 | 26 Oktober 2026 | Menyelaraskan ruang lingkup dengan design system dan delapan halaman inti. |
