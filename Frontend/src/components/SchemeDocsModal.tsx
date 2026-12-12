import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  DOCUMENTS_DATA,
  DocStatus,
  DocumentId,
  Language,
  UI_COPY,
  WelfareScheme,
} from '../data/jansathiData';
import type { UploadedDocFile } from '../services/api';

interface SchemeDocsModalProps {
  scheme: WelfareScheme | null;
  language: Language;
  docStatuses: Record<DocumentId, DocStatus>;
  docFiles?: Partial<Record<DocumentId, UploadedDocFile>>;
  onToggleStatus: (id: DocumentId) => void;
  onGoToDocumentVault: (docId?: DocumentId) => void;
  onClose: () => void;
  onAskFarmer: (scheme: WelfareScheme) => void;
}

export function SchemeDocsModal({
  scheme,
  language,
  docStatuses,
  docFiles = {},
  onToggleStatus,
  onGoToDocumentVault,
  onClose,
  onAskFarmer,
}: SchemeDocsModalProps) {
  const copy = UI_COPY[language];
  const [verifyingDocId, setVerifyingDocId] = useState<DocumentId | null>(null);

  useEffect(() => {
    if (!scheme) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [scheme, onClose]);

  if (!scheme) return null;

  const requiredDocItems = DOCUMENTS_DATA.filter((d) =>
    scheme.requiredDocs.includes(d.id)
  );
  const missingDocs = requiredDocItems.filter((d) => docStatuses[d.id] !== 'ready');

  const handleDocClick = (docId: DocumentId) => {
    const isReady = docStatuses[docId] === 'ready';
    const hasPdf = Boolean(docFiles[docId]);

    // If pending without an attached PDF, route directly to Account Document Vault
    if (!isReady && !hasPdf) {
      onClose();
      onGoToDocumentVault(docId);
      return;
    }

    // If pending with a PDF already attached, simulate verification delay before Ready
    if (!isReady && hasPdf) {
      setVerifyingDocId(docId);
      window.setTimeout(() => {
        setVerifyingDocId(null);
        onToggleStatus(docId);
      }, 1400);
      return;
    }

    onToggleStatus(docId);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E241E]/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheme-docs-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-[#FAF6EE] rounded-t-3xl sm:rounded-3xl border border-[#2E5A36]/22 shadow-xl max-h-[88vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-[#2E5A36]/25" />
        </div>

        {/* Modal Header */}
        <div className="px-5 sm:px-6 pt-4 sm:pt-6 pb-4 border-b border-[#2E5A36]/12 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-[#2E5A36] mb-1">
              {scheme.title[language]}
            </p>
            <h3
              id="scheme-docs-modal-title"
              className="font-display text-xl sm:text-2xl font-bold text-[#1E241E]"
            >
              {copy.modalDocsTitle}
            </h3>
            <p className="text-sm text-[#1E241E]/75 mt-1">
              {copy.modalDocsSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.modalCloseButton}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#EBF1E8] hover:bg-[#dfe8da] text-[#1E241E] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Missing Required Documents Alert */}
          {missingDocs.length > 0 && (
            <div
              role="alert"
              className="p-4 rounded-2xl bg-[#B85D3B]/10 border border-[#B85D3B]/35 flex items-start gap-3"
            >
              <AlertTriangle className="w-5 h-5 text-[#B85D3B] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-[#B85D3B]">
                  All required documents are not ready yet ({missingDocs.length} missing)
                </p>
                <p className="text-xs text-[#1E241E]/80 mt-1 leading-relaxed">
                  Missing: {missingDocs.map((d) => d.title[language]).join(', ')}. Click any Pending button below to attach its PDF in your Account Document Vault.
                </p>
              </div>
            </div>
          )}

          <div>
            <p className="text-sm font-bold text-[#1E241E] mb-3">
              {copy.modalRequiredDocsHeading}
            </p>
            <div className="space-y-3">
              {requiredDocItems.map((doc) => {
                const isReady = docStatuses[doc.id] === 'ready';
                const isVerifying = verifyingDocId === doc.id;
                const hasPdf = Boolean(docFiles[doc.id]);

                return (
                  <button
                    key={doc.id}
                    type="button"
                    disabled={isVerifying}
                    onClick={() => handleDocClick(doc.id)}
                    className="w-full min-h-[60px] p-3.5 rounded-2xl bg-[#EBF1E8] hover:bg-[#e1eadc] border border-[#2E5A36]/18 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-75"
                  >
                    <div className="min-w-0">
                      <span className="block font-bold text-[15px] text-[#1E241E]">
                        {doc.title[language]}
                      </span>
                      <span className="block text-xs text-[#1E241E]/70 mt-0.5">
                        {isVerifying
                          ? 'Verifying attached PDF...'
                          : !isReady && !hasPdf
                            ? 'Tap Pending to open Account Document Vault & attach PDF'
                            : copy.tapToUpdateStatus}
                      </span>
                    </div>
                    <span
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 ${
                        isVerifying
                          ? 'bg-[#E08A1E] text-[#1E241E]'
                          : isReady
                            ? 'bg-[#2E5A36] text-[#FAF6EE]'
                            : 'bg-[#B85D3B] text-[#FAF6EE]'
                      }`}
                    >
                      {isVerifying ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                          <span>Verifying...</span>
                        </>
                      ) : isReady ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>{copy.statusReady}</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-4 h-4" aria-hidden="true" />
                          <span>{copy.statusPending}</span>
                          {!hasPdf && <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Extra Helpful Note */}
          <div className="p-4 rounded-2xl bg-[#F3EDE0] border border-[#B85D3B]/25 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#B85D3B] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-xs font-bold text-[#B85D3B] mb-1">
                {copy.modalExtraNoteHeading}
              </p>
              <p className="text-sm text-[#1E241E]/85 leading-relaxed">
                {scheme.extraNotes[language]}
              </p>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 sm:p-6 pt-3 border-t border-[#2E5A36]/12 flex flex-col sm:flex-row gap-3 bg-[#FAF6EE]">
          <button
            type="button"
            onClick={() => onAskFarmer(scheme)}
            className="min-h-[48px] flex-1 px-4 py-2.5 rounded-xl bg-[#E08A1E] hover:bg-[#cf7d18] active:scale-[0.985] text-[#1E241E] font-bold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{copy.modalAskFarmerButton}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#EBF1E8] hover:bg-[#dfe8da] border border-[#2E5A36]/20 text-[#1E241E] font-bold text-sm sm:text-[15px] cursor-pointer"
          >
            {copy.modalCloseButton}
          </button>
        </div>
      </div>
    </div>
  );
}
