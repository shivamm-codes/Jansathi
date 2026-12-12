import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DOCUMENTS_DATA,
  DocStatus,
  DocumentId,
  SCHEMES_DATA,
  UI_COPY,
  WelfareScheme,
} from './data/jansathiData';
import {
  INDIAN_LANGUAGES_CHART,
  IndianLanguageCode,
  IndianLanguageOption,
  getIndianLanguageMeta,
} from './data/indianLanguages';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { VillageFieldStrip } from './components/VillageFieldStrip';
import { SchemeFinder } from './components/SchemeFinder';
import { SchemeDocsModal } from './components/SchemeDocsModal';
import { FarmerChatWidget } from './components/FarmerChatWidget';
import { LanguageChartModal } from './components/LanguageChartModal';
import { LanguageSelectedPopup } from './components/LanguageSelectedPopup';
import { CitizenSession, LandingPage } from './components/LandingPage';
import { AccountPage } from './components/AccountPage';
import {
  UploadedDocFile,
  fetchCitizenProfile,
  fetchDocumentFiles,
  fetchDocuments,
  updateCitizenProfile,
  updateDocumentStatus,
  uploadDocumentPdf,
} from './services/api';

const STORAGE_DOCS_KEY = 'jansathi_doc_statuses_v1';
const STORAGE_DOC_FILES_KEY = 'jansathi_doc_files_v1';
const STORAGE_LANG_KEY = 'jansathi_language_v1';
const STORAGE_SESSION_KEY = 'jansathi_session_v1';

const DEFAULT_DOC_STATUSES: Record<DocumentId, DocStatus> = {
  aadhaar: 'pending',
  satbara: 'pending',
  income: 'pending',
  ration: 'pending',
};

function loadInitialDocFiles(): Partial<Record<DocumentId, UploadedDocFile>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_DOC_FILES_KEY);
    return raw ? (JSON.parse(raw) as Partial<Record<DocumentId, UploadedDocFile>>) : {};
  } catch {
    return {};
  }
}

function loadInitialDocStatuses(
  files: Partial<Record<DocumentId, UploadedDocFile>>
): Record<DocumentId, DocStatus> {
  try {
    const raw = window.localStorage.getItem(STORAGE_DOCS_KEY);
    if (!raw) return DEFAULT_DOC_STATUSES;
    const parsed = JSON.parse(raw) as Partial<Record<DocumentId, DocStatus>>;
    return {
      aadhaar: parsed.aadhaar === 'ready' && files.aadhaar ? 'ready' : 'pending',
      satbara: parsed.satbara === 'ready' && files.satbara ? 'ready' : 'pending',
      income: parsed.income === 'ready' && files.income ? 'ready' : 'pending',
      ration: parsed.ration === 'ready' && files.ration ? 'ready' : 'pending',
    };
  } catch {
    return DEFAULT_DOC_STATUSES;
  }
}

function loadInitialLanguageCode(): IndianLanguageCode {
  try {
    const raw = window.localStorage.getItem(STORAGE_LANG_KEY);
    if (
      raw &&
      INDIAN_LANGUAGES_CHART.some((item) => item.code === raw)
    ) {
      return raw as IndianLanguageCode;
    }
    return 'en';
  } catch {
    return 'en';
  }
}

function loadInitialSession(): CitizenSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CitizenSession>;
    if (parsed.citizenId && parsed.name && parsed.phone) {
      return parsed as CitizenSession;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState<CitizenSession | null>(loadInitialSession);
  const [activeView, setActiveView] = useState<'dashboard' | 'account'>('dashboard');
  const [selectedLangCode, setSelectedLangCode] = useState<IndianLanguageCode>(
    loadInitialLanguageCode
  );
  const [isLanguageChartOpen, setIsLanguageChartOpen] = useState(false);
  const [popupLanguageOption, setPopupLanguageOption] =
    useState<IndianLanguageOption | null>(null);
  const [docFiles, setDocFiles] = useState<Partial<Record<DocumentId, UploadedDocFile>>>(
    loadInitialDocFiles
  );
  const [docStatuses, setDocStatuses] = useState<Record<DocumentId, DocStatus>>(() =>
    loadInitialDocStatuses(loadInitialDocFiles())
  );
  const [activeSchemeModal, setActiveSchemeModal] =
    useState<WelfareScheme | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [queuedQuestion, setQueuedQuestion] = useState<{
    id: number;
    text: string;
  } | null>(null);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  const popupTimerRef = useRef<number | null>(null);

  const selectedLanguageMeta = getIndianLanguageMeta(selectedLangCode);
  const language = selectedLanguageMeta.contentLang;
  const copy = UI_COPY[language];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, selectedLangCode);
    } catch {
      // Ignore storage quota errors
    }
    document.documentElement.lang = selectedLangCode;
  }, [selectedLangCode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(docStatuses));
    } catch {
      // Ignore storage quota errors
    }
  }, [docStatuses]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (popupTimerRef.current) {
        window.clearTimeout(popupTimerRef.current);
      }
    };
  }, [selectedLangCode]);

  const handleSelectLanguage = useCallback((code: IndianLanguageCode) => {
    const meta = getIndianLanguageMeta(code);
    setSelectedLangCode(code);
    setIsLanguageChartOpen(false);
    setPopupLanguageOption(meta);

    if (popupTimerRef.current) {
      window.clearTimeout(popupTimerRef.current);
    }
    popupTimerRef.current = window.setTimeout(() => {
      setPopupLanguageOption(null);
    }, 3200);
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    fetchDocuments(session.citizenId).then((remote) => {
      if (!remote || cancelled) return;
      setDocStatuses((prev) => ({
        aadhaar:
          remote.aadhaar === 'ready' || remote.aadhaar === 'pending'
            ? remote.aadhaar
            : prev.aadhaar,
        satbara:
          remote.satbara === 'ready' || remote.satbara === 'pending'
            ? remote.satbara
            : prev.satbara,
        income:
          remote.income === 'ready' || remote.income === 'pending'
            ? remote.income
            : prev.income,
        ration:
          remote.ration === 'ready' || remote.ration === 'pending'
            ? remote.ration
            : prev.ration,
      }));
    });
    fetchDocumentFiles(session.citizenId).then((remoteFiles) => {
      if (!remoteFiles || cancelled) return;
      setDocFiles(remoteFiles);
      try {
        window.localStorage.setItem(STORAGE_DOC_FILES_KEY, JSON.stringify(remoteFiles));
      } catch {
        // Ignore storage quota errors
      }
    });
    fetchCitizenProfile(session.citizenId).then((remoteProf) => {
      if (!remoteProf || cancelled) return;
      setSession((prev) => {
        if (!prev) return prev;
        const merged: CitizenSession = {
          ...prev,
          name: remoteProf.name || prev.name,
          phone: remoteProf.phone || prev.phone,
          aadhaarNumber: remoteProf.aadhaar_number || prev.aadhaarNumber,
          state: remoteProf.state || prev.state,
          city: remoteProf.city || prev.city,
          age: remoteProf.age ?? prev.age,
          occupation: remoteProf.occupation || prev.occupation,
        };
        try {
          window.localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage quota errors
        }
        return merged;
      });
    });
    return () => {
      cancelled = true;
    };
  }, [session?.citizenId]);

  const handleLogin = useCallback(
    (nextSession: CitizenSession) => {
      setSession(nextSession);
      setActiveView('dashboard');
      try {
        window.localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(nextSession));
      } catch {
        // Ignore storage quota errors
      }
      void updateCitizenProfile(
        {
          name: nextSession.name,
          phone: nextSession.phone,
          aadhaar_number: nextSession.aadhaarNumber,
          state: nextSession.state || 'Odisha',
          city: nextSession.city,
          age: nextSession.age,
          occupation: nextSession.occupation,
          preferred_language: language,
        },
        nextSession.citizenId
      );
    },
    [language]
  );

  const handleSaveAccountProfile = useCallback(
    async (updated: CitizenSession): Promise<boolean> => {
      setSession(updated);
      try {
        window.localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage quota errors
      }
      return updateCitizenProfile(
        {
          name: updated.name,
          phone: updated.phone,
          aadhaar_number: updated.aadhaarNumber,
          state: updated.state || 'Odisha',
          city: updated.city,
          age: updated.age,
          occupation: updated.occupation,
          preferred_language: language,
        },
        updated.citizenId
      );
    },
    [language]
  );

  const handleLogout = useCallback(() => {
    setSession(null);
    setActiveView('dashboard');
    setIsChatOpen(false);
    setActiveSchemeModal(null);
    setDocFiles({});
    setDocStatuses(DEFAULT_DOC_STATUSES);
    try {
      window.localStorage.removeItem(STORAGE_SESSION_KEY);
      window.localStorage.removeItem(STORAGE_DOCS_KEY);
      window.localStorage.removeItem(STORAGE_DOC_FILES_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleToggleDocStatus = useCallback(
    (id: DocumentId) => {
      setDocStatuses((prev) => {
        const currentlyReady = prev[id] === 'ready';
        if (!currentlyReady && !docFiles[id]) {
          // Cannot transition from pending to ready without an attached PDF
          return prev;
        }
        const nextStatus: DocStatus = currentlyReady ? 'pending' : 'ready';
        if (session) {
          void updateDocumentStatus(id, nextStatus, session.citizenId);
        }
        return {
          ...prev,
          [id]: nextStatus,
        };
      });
    },
    [session, docFiles]
  );

  const handleUploadDocPdf = useCallback(
    async (id: DocumentId, file: File): Promise<{ ok: boolean; error?: string }> => {
      const citizenId = session?.citizenId ?? 'default';
      const res = await uploadDocumentPdf(id, file, citizenId);
      if (!res.ok || !res.file) {
        return { ok: false, error: res.error || 'Could not upload PDF.' };
      }

      setDocFiles((prev) => {
        const next = { ...prev, [id]: res.file };
        try {
          window.localStorage.setItem(STORAGE_DOC_FILES_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      setDocStatuses((prev) => ({
        ...prev,
        [id]: 'ready',
      }));
      return { ok: true };
    },
    [session]
  );

  const handleSpeakText = useCallback(
    (speechId: string, text: string) => {
      if (!('speechSynthesis' in window)) return;

      if (activeSpeechId === speechId) {
        window.speechSynthesis.cancel();
        setActiveSpeechId(null);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedLanguageMeta.speechLocale;
      utterance.rate = 0.95;
      utterance.onend = () => setActiveSpeechId(null);
      utterance.onerror = () => setActiveSpeechId(null);
      setActiveSpeechId(speechId);
      window.speechSynthesis.speak(utterance);
    },
    [activeSpeechId, selectedLanguageMeta.speechLocale]
  );

  const handleAskFarmerFromModal = useCallback(
    (scheme: WelfareScheme) => {
      setActiveSchemeModal(null);
      setIsChatOpen(true);
      setQueuedQuestion({
        id: Date.now(),
        text: scheme.title[language],
      });
    },
    [language]
  );

  const handleOpenDocuments = useCallback(() => {
    setActiveView('account');
    window.setTimeout(() => {
      document.getElementById('documents')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  const handleNavigateDashboard = useCallback((sectionId?: string) => {
    setActiveView('dashboard');
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, []);

  const readyCount = DOCUMENTS_DATA.filter(
    (doc) => docStatuses[doc.id] === 'ready'
  ).length;

  if (!session) {
    return (
      <>
        <LandingPage
          language={language}
          selectedLanguageMeta={selectedLanguageMeta}
          onOpenLanguageChart={() => setIsLanguageChartOpen(true)}
          onLogin={handleLogin}
        />

        <LanguageSelectedPopup
          languageOption={popupLanguageOption}
          onDismiss={() => setPopupLanguageOption(null)}
        />

        <LanguageChartModal
          isOpen={isLanguageChartOpen}
          selectedCode={selectedLangCode}
          onSelectLanguage={handleSelectLanguage}
          onClose={() => setIsLanguageChartOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#1E241E] flex flex-col">
      <Navbar
        language={language}
        selectedLanguageMeta={selectedLanguageMeta}
        onOpenLanguageChart={() => setIsLanguageChartOpen(true)}
        citizenName={session.name}
        activeView={activeView}
        onOpenAccount={handleOpenDocuments}
        onNavigateDashboard={handleNavigateDashboard}
        onLogout={handleLogout}
      />

      <LanguageSelectedPopup
        languageOption={popupLanguageOption}
        onDismiss={() => setPopupLanguageOption(null)}
      />

      <main className="flex-1 pb-24">
        {activeView === 'account' ? (
          <AccountPage
            language={language}
            session={session}
            docStatuses={docStatuses}
            docFiles={docFiles}
            readyDocsCount={readyCount}
            totalDocsCount={DOCUMENTS_DATA.length}
            onToggleDocStatus={handleToggleDocStatus}
            onUploadDocPdf={handleUploadDocPdf}
            onSaveProfile={handleSaveAccountProfile}
            onBack={() => setActiveView('dashboard')}
            onLogout={handleLogout}
          />
        ) : (
          <>
            <HeroSection
              language={language}
              heroTitleOverride={selectedLanguageMeta.heroTitleOverride}
              readyCount={readyCount}
              totalDocs={DOCUMENTS_DATA.length}
              totalSchemes={SCHEMES_DATA.length}
              isSpeaking={activeSpeechId === 'hero'}
              onToggleSpeak={(text) => handleSpeakText('hero', text)}
              onOpenDocuments={handleOpenDocuments}
            />

            <VillageFieldStrip language={language} />

            <SchemeFinder
              language={language}
              docStatuses={docStatuses}
              onOpenSchemeDocs={setActiveSchemeModal}
            />
          </>
        )}
      </main>

      <footer className="border-t border-[#2E5A36]/15 bg-[#F3EDE0] paper-grain py-7 pb-24 sm:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-sm text-[#1E241E]/80">
          <div>
            <p className="font-semibold text-[#1E241E]">{copy.footerNote}</p>
            <p className="text-xs text-[#1E241E]/70 mt-1 tabular-nums">
              {copy.footerSecondary}
            </p>
          </div>
          <div className="flex items-center gap-5 font-semibold text-[#2E5A36]">
            <a
              href="#documents"
              onClick={(e) => {
                e.preventDefault();
                handleOpenDocuments();
              }}
              className="hover:underline underline-offset-4"
            >
              {copy.navDocuments}
            </a>
            <a
              href="#village-desk"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateDashboard('village-desk');
              }}
              className="hover:underline underline-offset-4"
            >
              {copy.navFieldNotes}
            </a>
            <a
              href="#schemes"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateDashboard('schemes');
              }}
              className="hover:underline underline-offset-4"
            >
              {copy.navSchemes}
            </a>
          </div>
        </div>
      </footer>

      <LanguageChartModal
        isOpen={isLanguageChartOpen}
        selectedCode={selectedLangCode}
        onSelectLanguage={handleSelectLanguage}
        onClose={() => setIsLanguageChartOpen(false)}
      />

      <SchemeDocsModal
        scheme={activeSchemeModal}
        language={language}
        docStatuses={docStatuses}
        docFiles={docFiles}
        onToggleStatus={handleToggleDocStatus}
        onGoToDocumentVault={() => handleOpenDocuments()}
        onClose={() => setActiveSchemeModal(null)}
        onAskFarmer={handleAskFarmerFromModal}
      />

      <FarmerChatWidget
        language={language}
        citizenId={session.citizenId}
        isOpen={isChatOpen}
        onToggleOpen={() => setIsChatOpen((prev) => !prev)}
        queuedQuestion={queuedQuestion}
        activeSpeechId={activeSpeechId}
        onSpeakText={handleSpeakText}
      />
    </div>
  );
}
