import { ChangeEvent, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  FileUp,
  FolderCheck,
  ListOrdered,
  Map as MapIcon,
  Users,
} from 'lucide-react';
import {
  DOCUMENTS_DATA,
  DocStatus,
  DocumentGuideItem,
  DocumentId,
  Language,
  UI_COPY,
} from '../data/jansathiData';
import { UploadedDocFile, getDocumentDownloadUrl } from '../services/api';

interface DocumentVaultProps {
  language: Language;
  citizenId?: string;
  docStatuses: Record<DocumentId, DocStatus>;
  docFiles?: Partial<Record<DocumentId, UploadedDocFile>>;
  onToggleStatus: (id: DocumentId) => void;
  onUploadPdf: (id: DocumentId, file: File) => Promise<{ ok: boolean; error?: string }>;
}

function getDocumentIcon(iconName: DocumentGuideItem['iconName']) {
  switch (iconName) {
    case 'credit-card':
      return CreditCard;
    case 'map':
      return MapIcon;
    case 'file-text':
      return FileText;
    case 'users':
      return Users;
  }
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentVault({
  language,
  citizenId = 'default',
  docStatuses,
  docFiles = {},
  onToggleStatus,
  onUploadPdf,
}: DocumentVaultProps) {
  const copy = UI_COPY[language];
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [uploadingId, setUploadingId] = useState<DocumentId | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Partial<Record<DocumentId, string>>>({});
  const fileInputRefs = useRef<Partial<Record<DocumentId, HTMLInputElement | null>>>({});

  const readyCount = DOCUMENTS_DATA.filter(
    (doc) => docStatuses[doc.id] === 'ready'
  ).length;
  const totalCount = DOCUMENTS_DATA.length;
  const progressPercent = Math.round((readyCount / totalCount) * 100);

  const toggleGuide = (id: DocumentId) => {
    setExpandedGuides((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleFileChange = async (id: DocumentId, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      setUploadErrors((prev) => ({
        ...prev,
        [id]: 'Please select a PDF (.pdf) file.',
      }));
      return;
    }

    setUploadErrors((prev) => ({ ...prev, [id]: undefined }));
    setUploadingId(id);
    const [res] = await Promise.all([
      onUploadPdf(id, file),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]);
    setUploadingId(null);

    if (!res.ok) {
      setUploadErrors((prev) => ({
        ...prev,
        [id]: res.error || 'Upload failed.',
      }));
    }
  };

  return (
    <section
      id="documents"
      className="py-10 sm:py-14 border-t border-[#2E5A36]/12"
      aria-labelledby="vault-heading"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Asymmetric Left Editorial Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
            <div>
              <div className="flex items-center gap-2.5 text-[#2E5A36] mb-2.5">
                <FolderCheck className="w-6 h-6 shrink-0" aria-hidden="true" />
                <h2
                  id="vault-heading"
                  className="font-display text-2xl sm:text-3xl font-bold text-[#1E241E] text-balance"
                >
                  {copy.vaultTitle}
                </h2>
              </div>
              <p className="text-[15px] sm:text-base text-[#1E241E]/80 leading-relaxed">
                {copy.vaultSubtitle}
              </p>
            </div>

            {/* Folder Readiness Meter */}
            <div className="bg-[#EBF1E8] rounded-2xl p-4 sm:p-5 border border-[#2E5A36]/18">
              <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#1E241E] mb-2.5">
                <span>{copy.vaultReadinessLabel}</span>
                <span className="tabular-nums text-[#2E5A36] font-bold text-base">
                  {readyCount} / {totalCount}
                </span>
              </div>
              <div
                className="w-full h-3 rounded-full bg-[#FAF6EE] overflow-hidden border border-[#2E5A36]/15"
                role="progressbar"
                aria-valuenow={progressPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={copy.vaultReadinessLabel}
              >
                <div
                  className="h-full bg-[#2E5A36] rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <ul className="mt-3.5 pt-3 border-t border-[#2E5A36]/12 space-y-1.5 text-xs sm:text-sm text-[#1E241E]/80">
                {DOCUMENTS_DATA.map((d) => {
                  const ready = docStatuses[d.id] === 'ready';
                  return (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <span className="truncate font-medium">
                        {d.title[language]}
                      </span>
                      <span
                        className={`font-bold shrink-0 ${
                          ready ? 'text-[#2E5A36]' : 'text-[#B85D3B]'
                        }`}
                      >
                        {ready ? copy.statusReady : copy.statusPending}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Grounded Parchment Visit Tip */}
            <div className="bg-[#F3EDE0] rounded-2xl p-4 sm:p-5 border border-[#B85D3B]/25 paper-grain">
              <p className="text-xs font-bold text-[#B85D3B] mb-1">
                {copy.vaultPouchTipTitle}
              </p>
              <p className="text-sm text-[#1E241E]/85 leading-relaxed">
                {copy.vaultPouchTipBody}
              </p>
            </div>
          </div>

          {/* Right Document Ledger List */}
          <div className="lg:col-span-8 space-y-4">
            {DOCUMENTS_DATA.map((doc) => {
              const IconComponent = getDocumentIcon(doc.iconName);
              const status = docStatuses[doc.id];
              const isReady = status === 'ready';
              const isGuideOpen = Boolean(expandedGuides[doc.id]);
              const savedFile = docFiles[doc.id];
              const isUploading = uploadingId === doc.id;
              const uploadError = uploadErrors[doc.id];

              return (
                <article
                  key={doc.id}
                  className="bg-[#EBF1E8] rounded-3xl p-5 sm:p-6 border border-[#2E5A36]/18 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    {/* Left Info */}
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/18 text-[#2E5A36] flex items-center justify-center shrink-0 mt-0.5">
                        <IconComponent className="w-6 h-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-semibold text-[#1E241E]/65 mb-1">
                          <span>{doc.referenceHint[language]}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              isReady ? 'text-[#2E5A36]' : 'text-[#B85D3B]'
                            }
                          >
                            {doc.lastChecked[language]}
                          </span>
                        </div>
                        <h3 className="text-lg sm:text-xl font-bold text-[#1E241E] leading-snug">
                          {doc.title[language]}
                        </h3>
                        <p className="text-sm sm:text-[15px] text-[#1E241E]/82 mt-1 leading-relaxed">
                          {doc.subtitle[language]}
                        </p>
                      </div>
                    </div>

                    {/* Status Toggle + PDF Upload */}
                    <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isReady && !savedFile) {
                            setUploadErrors((prev) => ({
                              ...prev,
                              [doc.id]: 'Attach a valid PDF (.pdf) file first to mark this document Ready.',
                            }));
                            fileInputRefs.current[doc.id]?.click();
                            return;
                          }
                          onToggleStatus(doc.id);
                        }}
                        aria-pressed={isReady}
                        aria-label={`${doc.title[language]}: ${
                          isReady ? copy.toggleToPending : copy.toggleToReady
                        }`}
                        className={`min-h-[46px] sm:min-w-[144px] px-4 py-2 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] cursor-pointer whitespace-nowrap ${
                          isReady
                            ? 'bg-[#2E5A36] text-[#FAF6EE] hover:bg-[#25492c]'
                            : 'bg-[#B85D3B] text-[#FAF6EE] hover:bg-[#9f4f31]'
                        }`}
                      >
                        {isReady ? (
                          <>
                            <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{copy.statusReady}</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                            <span>{copy.statusPending}</span>
                          </>
                        )}
                      </button>

                      <input
                        ref={(el) => {
                          fileInputRefs.current[doc.id] = el;
                        }}
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) => void handleFileChange(doc.id, e)}
                        className="hidden"
                        aria-label={`Upload PDF for ${doc.title[language]}`}
                      />
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => fileInputRefs.current[doc.id]?.click()}
                        className="min-h-[42px] sm:min-w-[144px] px-3.5 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#2E5A36]/25 text-[#2E5A36] font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      >
                        <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isUploading
                            ? 'Saving PDF...'
                            : savedFile
                              ? 'Replace PDF'
                              : 'Add PDF'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Saved PDF File Banner or Upload Error */}
                  {(savedFile || uploadError) && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/18 px-3.5 py-2.5 text-xs sm:text-sm">
                      {uploadError ? (
                        <span className="font-semibold text-[#B85D3B]">{uploadError}</span>
                      ) : savedFile ? (
                        <>
                          <div className="flex items-center gap-2 min-w-0 text-[#1E241E]">
                            <FileText className="w-4 h-4 text-[#2E5A36] shrink-0" aria-hidden="true" />
                            <span className="font-semibold truncate">{savedFile.filename}</span>
                            <span className="text-xs text-[#1E241E]/60 shrink-0 tabular-nums">
                              ({formatFileSize(savedFile.size_bytes)})
                            </span>
                          </div>
                          <a
                            href={
                              savedFile.localDataUrl ||
                              getDocumentDownloadUrl(doc.id, citizenId)
                            }
                            download={savedFile.localDataUrl ? savedFile.filename : undefined}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#2E5A36] hover:underline shrink-0"
                          >
                            <span>View PDF</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        </>
                      ) : null}
                    </div>
                  )}

                  {/* Metadata + 3-Step Guide Trigger */}
                  <div className="mt-4 pt-3.5 border-t border-[#2E5A36]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-[#1E241E]/75">
                      <span className="font-semibold text-[#2E5A36]">
                        {copy.whereToApplyLabel}:
                      </span>
                      <span>{doc.whereToGet[language]}</span>
                      <span aria-hidden="true" className="text-[#1E241E]/35">
                        ·
                      </span>
                      <span className="tabular-nums font-medium">
                        {doc.estimatedTime[language]}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleGuide(doc.id)}
                      aria-expanded={isGuideOpen}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#2E5A36]/22 text-[#1E241E] font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ListOrdered
                        className="w-4 h-4 text-[#2E5A36] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        {isGuideOpen
                          ? copy.hideThreeStepGuide
                          : copy.viewThreeStepGuide}
                      </span>
                      {isGuideOpen ? (
                        <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* Smooth Settling 3-Step Guide */}
                  <AnimatePresence initial={false}>
                    {isGuideOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="mt-4 pt-4 border-t border-[#2E5A36]/15"
                      >
                        <ol className="space-y-3 bg-[#FAF6EE] rounded-2xl p-4 border border-[#2E5A36]/12">
                          {doc.steps[language].map((stepText, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-3 text-[15px] text-[#1E241E] leading-relaxed"
                            >
                              <span className="w-7 h-7 rounded-lg bg-[#2E5A36] text-[#FAF6EE] font-bold text-sm tabular-nums flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ol>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
