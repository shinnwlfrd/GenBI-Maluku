import React, { useEffect, useId, useRef, useState } from 'react';
import { ScholarshipAnnouncement } from '../types';
import { BadgeKategori, Button, FadeInUp, KonfirmasiModal } from './DesignSystemUI';
import { formatIndonesianDate, isScholarshipOpen } from '../utils/cmsLogic';
import {
  X,
  CheckCircle2,
  ShieldAlert,
  ExternalLink,
  AlertCircle,
  FileText,
  ListChecks,
  HelpCircle,
} from 'lucide-react';

interface ScholarshipModalProps {
  isOpen: boolean;
  scholarship: ScholarshipAnnouncement;
  referenceDate: string;
  onClose: () => void;
}

type ModalTab = 'syarat' | 'alur' | 'faq';

export const ScholarshipModal: React.FC<ScholarshipModalProps> = ({
  isOpen,
  scholarship,
  referenceDate,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('syarat');
  const [confirmPortalOpen, setConfirmPortalOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const scholarshipOpen = isScholarshipOpen(scholarship, referenceDate);

  useEffect(() => {
    const dialogNode = dialogRef.current;
    if (!dialogNode) return;

    if (isOpen) {
      if (typeof dialogNode.showModal === 'function' && !dialogNode.open) {
        dialogNode.showModal();
      }
    } else {
      if (typeof dialogNode.close === 'function' && dialogNode.open) {
        dialogNode.close();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || confirmPortalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, confirmPortalOpen, onClose]);

  const handleConfirmOpenExternalPortal = () => {
    setConfirmPortalOpen(false);
    window.open(scholarship.officialPortalUrl, '_blank', 'noopener,noreferrer');
  };

  if (!isOpen) return null;

  return (
    <>
      <dialog
        ref={dialogRef}
        onClose={() => {
          if (!confirmPortalOpen) {
            onClose();
          }
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current && !confirmPortalOpen) {
            onClose();
          }
        }}
        aria-labelledby={titleId}
        className="fixed inset-0 z-50 m-auto w-[calc(100%-1.5rem)] sm:w-[calc(100%-2.5rem)] max-w-4xl max-h-[90vh] rounded-2xl p-0 bg-paper text-ink shadow-2xl border border-line backdrop:bg-black/65 open:flex open:flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="bg-navy-900 text-white px-5 sm:px-6 md:px-8 py-4 sm:py-5 flex items-start justify-between gap-4 border-b border-white/15 shrink-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <BadgeKategori category="Pengumuman" />
              <span className="text-gold-500 font-semibold">
                {scholarship.period}
              </span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="text-white/85">
                {formatIndonesianDate(scholarship.startsAt)} s/d{' '}
                {formatIndonesianDate(scholarship.endsAt)}
              </span>
            </div>
            <h3
              id={titleId}
              className="text-xl sm:text-2xl font-bold leading-snug text-white"
            >
              {scholarship.batchTitle}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup rincian Bantuan Pendidikan BI"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white hover-btn-glide shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs: Syarat, Alur, FAQ */}
        <div className="bg-surface border-b border-line px-5 sm:px-6 md:px-8 py-3 shrink-0">
          <div
            role="tablist"
            aria-label="Rincian Bantuan Pendidikan Bank Indonesia"
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'syarat'}
              onClick={() => setActiveTab('syarat')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'syarat'
                  ? 'bg-brand-700 text-white shadow-2xs'
                  : 'bg-white text-ink border border-line hover:bg-paper'
              }`}
            >
              <FileText className="w-4 h-4" /> Syarat & Berkas
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'alur'}
              onClick={() => setActiveTab('alur')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'alur'
                  ? 'bg-brand-700 text-white shadow-2xs'
                  : 'bg-white text-ink border border-line hover:bg-paper'
              }`}
            >
              <ListChecks className="w-4 h-4" /> Alur Seleksi (5 Tahap)
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'faq'}
              onClick={() => setActiveTab('faq')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover-btn-glide whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'faq'
                  ? 'bg-brand-700 text-white shadow-2xs'
                  : 'bg-white text-ink border border-line hover:bg-paper'
              }`}
            >
              <HelpCircle className="w-4 h-4" /> FAQ & Privasi
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 md:p-8 overflow-y-auto space-y-6 flex-1">
          <FadeInUp key={activeTab} animateOnMount yOffset={8}>
          {activeTab === 'syarat' && (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-surface border border-line flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-ink leading-relaxed">
                  <strong className="font-bold text-brand-700">
                    Perlindungan Data Pribadi Pendaftar:
                  </strong>{' '}
                  {scholarship.announcementSummary}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-white border border-line space-y-3">
                  <h4 className="text-base font-bold text-brand-700">
                    Persyaratan Umum Calon Penerima
                  </h4>
                  <ul className="space-y-2.5 text-sm text-ink">
                    {scholarship.requirements.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-1" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-5 rounded-xl bg-white border border-line space-y-4">
                  <div className="space-y-3">
                    <h4 className="text-base font-bold text-navy-900">
                      Berkas Administrasi yang Disiapkan
                    </h4>
                    <ul className="space-y-2.5 text-sm text-ink">
                      {scholarship.requiredDocuments.map((doc, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-1" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-line text-xs text-ink-muted space-y-1">
                    <div>
                      <strong className="text-ink">Kampus Mitra Terdaftar:</strong>{' '}
                      {scholarship.eligibleCampuses.join(' · ')}
                    </div>
                    <div>
                      <strong className="text-ink">Kuota:</strong>{' '}
                      {scholarship.quotaInfo}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'alur' && (
            <div className="space-y-4">
              <p className="text-sm text-ink-muted">
                Seluruh tahapan seleksi diselenggarakan bersama oleh Bagian Kemahasiswaan perguruan tinggi mitra dan Kantor Perwakilan Bank Indonesia Provinsi Maluku.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {scholarship.stages.map((st) => (
                  <div
                    key={st.stepNumber}
                    className="p-5 rounded-xl bg-white border border-line flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-lg font-bold font-mono text-brand-700 tabular-nums">
                          Tahap {st.stepNumber}
                        </span>
                        <span className="text-xs font-semibold text-teal-700">
                          {st.dateRange}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-ink leading-snug">
                        {st.title}
                      </h4>
                      <p className="text-sm text-ink-muted leading-relaxed">
                        {st.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'faq' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {scholarship.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-xl bg-white border border-line space-y-2"
                >
                  <h4 className="text-sm font-bold text-brand-700 leading-snug">
                    {faq.question}
                  </h4>
                  <p className="text-sm text-ink leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          )}
          </FadeInUp>
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 md:px-8 py-4 bg-surface border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-ink-muted">
            Sumber verifikasi: <strong className="text-ink">{scholarship.linkVerificationSource}</strong>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="ghost" onClick={onClose}>
              Tutup
            </Button>
            {scholarshipOpen ? (
              <Button
                variant="accent"
                onClick={() => setConfirmPortalOpen(true)}
              >
                Buka tautan pendaftaran resmi <ExternalLink className="w-4 h-4" />
              </Button>
            ) : (
              <span className="px-4 py-2 rounded-lg text-xs font-semibold bg-danger text-white inline-flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> Pendaftaran telah ditutup
              </span>
            )}
          </div>
        </div>
      </dialog>

      {/* Honest Portal Interstitial Confirmation Modal */}
      <KonfirmasiModal
        isOpen={confirmPortalOpen}
        title="Anda akan membuka portal resmi Bank Indonesia"
        description="Pendaftaran dan verifikasi berkas dilakukan melalui kanal resmi Bank Indonesia serta Bagian Kemahasiswaan kampus mitra, bukan di situs GenBI Maluku ini."
        onCancel={() => setConfirmPortalOpen(false)}
        onConfirm={handleConfirmOpenExternalPortal}
        confirmLabel="Buka Portal"
        cancelLabel="Batal"
      />
    </>
  );
};
