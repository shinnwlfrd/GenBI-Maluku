import React from 'react';
import { AppLink, Breadcrumb, Card, PageTitleBlock, SectionBand } from './DesignSystemUI';
import { FileCheck } from 'lucide-react';

// ============================================================================
// SUPPORTING PAGE: KEBIJAKAN PRIVASI (PRD v1.2 Section 5)
// ============================================================================
export const PrivacyPolicyPage: React.FC<{
  onNavigate: (path: string) => void;
}> = ({ onNavigate }) => {
  return (
    <div>
      <SectionBand
        variant="surface"
        animateOnMount
        className="py-10 md:py-12 lg:py-14"
        innerClassName="max-w-5xl"
      >
        <Breadcrumb
          items={[{ label: 'Kebijakan Privasi' }]}
          onNavigate={onNavigate}
        />

        <PageTitleBlock
          eyebrow="Transparansi Pengelolaan Data"
          title="Kebijakan Privasi Website GenBI Maluku"
          description="Prinsip pengelolaan data dan persetujuan publikasi profil pada situs ini."
        />
      </SectionBand>

      <SectionBand
        variant="paper"
        className="py-10 sm:py-12 md:py-14 lg:py-16"
        innerClassName="max-w-5xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 text-sm text-ink leading-relaxed">
          <Card className="p-6 sm:p-7 space-y-2.5 h-full">
            <h2 className="text-lg font-bold text-brand-700 flex items-start gap-2">
              <FileCheck className="w-5 h-5 shrink-0 mt-0.5" />{' '}
              <span>1. Larangan Pengumpulan Dokumen Sensitif Beasiswa</span>
            </h2>
            <p className="text-ink-muted">
              Website GenBI Maluku <strong className="text-ink">tidak menyelenggarakan pendaftaran langsung</strong> bantuan pendidikan Bank Indonesia dan tidak pernah meminta pengunjung mengunggah KTP, Kartu Keluarga, Nomor Induk Mahasiswa (NIM), maupun transkrip akademik. Seluruh proses pendaftaran mengikuti saluran resmi Bagian Kemahasiswaan kampus mitra dan Bank Indonesia.
            </p>
          </Card>

          <Card className="p-6 sm:p-7 space-y-2.5 h-full">
            <h2 className="text-lg font-bold text-brand-700">
              2. Tidak Menghimpun Data Formulir Pengunjung
            </h2>
            <p className="text-ink-muted">
              Situs publik GenBI Maluku berfungsi sebagai pusat informasi resmi dan tidak menyediakan formulir pengumpulan data pengunjung. Untuk pertanyaan kemitraan maupun informasi kegiatan, pengunjung dapat menghubungi akun media sosial resmi GenBI Maluku yang tercantum pada bagian Footer.
            </p>
          </Card>

          <Card className="p-6 sm:p-7 space-y-2.5 h-full">
            <h2 className="text-lg font-bold text-brand-700">
              3. Persetujuan Publikasi Profil Pengurus
            </h2>
            <p className="text-ink-muted">
              Nama, jabatan, asal unit (Wilayah atau Komisariat Universitas Pattimura, UKIM, dan UIN A. M. Sangadji), serta foto pengurus hanya ditampilkan pada halaman Tentang Kami apabila pengurus yang bersangkutan telah memberikan persetujuan publikasi.
            </p>
          </Card>

          <Card className="p-6 sm:p-7 space-y-2.5 h-full">
            <h2 className="text-lg font-bold text-brand-700">
              4. Verifikasi Tautan & Kanal Media Sosial Resmi
            </h2>
            <p className="text-ink-muted">
              Seluruh tautan Gmail, Instagram, dan YouTube tingkat Wilayah maupun Komisariat hanya ditayangkan secara aktif setelah diverifikasi oleh pengurus periode berjalan. Lihat daftar kanal resmi pada{' '}
              <AppLink
                to="#kontak"
                onNavigate={onNavigate}
                className="text-teal-700 font-semibold hover-link-underline"
              >
                bagian Media Sosial di Footer
              </AppLink>
              .
            </p>
          </Card>
        </div>
      </SectionBand>
    </div>
  );
};

// ============================================================================
// SUPPORTING PAGE: 404 HALAMAN TIDAK DITEMUKAN
// ============================================================================
export const NotFoundPage: React.FC<{
  currentPath: string;
  onNavigate: (path: string) => void;
}> = ({ currentPath, onNavigate }) => {
  return (
    <SectionBand
      variant="paper"
      animateOnMount
      className="py-14 sm:py-16 md:py-20 pb-24"
      innerClassName="max-w-3xl text-center space-y-6"
    >
      <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-brand-100 text-brand-700 font-bold text-2xl font-display">
        404
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-ink">
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-lg mx-auto">
          Maaf, alamat tautan <code className="px-2 py-0.5 rounded bg-surface text-brand-700 font-mono text-xs">{currentPath}</code> tidak tersedia atau artikel yang Anda tuju telah dipindahkan ke arsip.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <AppLink
          to="/"
          onNavigate={onNavigate}
          className="inline-flex min-h-11 items-center px-5 py-2.5 rounded-lg text-sm font-semibold bg-brand-700 text-white hover:bg-brand-800 hover-btn-glide shadow-2xs hover:shadow-sm"
        >
          Kembali ke Beranda
        </AppLink>
        <AppLink
          to="/berita"
          onNavigate={onNavigate}
          className="inline-flex min-h-11 items-center px-5 py-2.5 rounded-lg text-sm font-semibold border-2 border-brand-700 text-brand-700 hover:bg-brand-700/5 hover-btn-glide"
        >
          Lihat Berita & Kegiatan
        </AppLink>
      </div>
    </SectionBand>
  );
};
