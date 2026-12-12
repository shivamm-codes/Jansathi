import { useState } from 'react';
import { ChevronDown, Languages, LogOut, Sprout, User } from 'lucide-react';
import { Language, UI_COPY } from '../data/jansathiData';
import {
  IndianLanguageOption,
  LOGO_EMBLEM_URL,
} from '../data/indianLanguages';

interface NavbarProps {
  language: Language;
  selectedLanguageMeta: IndianLanguageOption;
  onOpenLanguageChart: () => void;
  citizenName?: string;
  activeView?: 'dashboard' | 'account';
  onOpenAccount?: () => void;
  onNavigateDashboard?: (sectionId?: string) => void;
  onLogout?: () => void;
}

export function Navbar({
  language,
  selectedLanguageMeta,
  onOpenLanguageChart,
  citizenName,
  activeView = 'dashboard',
  onOpenAccount,
  onNavigateDashboard,
  onLogout,
}: NavbarProps) {
  const copy = UI_COPY[language];
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FAF6EE]/95 backdrop-blur-sm border-b border-[#2E5A36]/15 paper-grain">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Emblem + Jansathi AI Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateDashboard?.('top');
          }}
          className="flex items-center gap-2.5 text-[#2E5A36] whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-[#2E5A36]/25 bg-[#FAF6EE] flex items-center justify-center shrink-0">
            {!logoError ? (
              <img
                src={LOGO_EMBLEM_URL}
                alt="Jansathi AI emblem"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover scale-[2.48] translate-y-[6%]"
              />
            ) : (
              <Sprout className="w-5 h-5 text-[#2E5A36]" aria-hidden="true" />
            )}
          </span>
          <span className="font-display text-xl sm:text-2xl font-bold tracking-tight">
            {copy.brandName}
          </span>
        </a>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[15px] font-semibold text-[#1E241E]"
        >
          <a
            href="#documents"
            onClick={(e) => {
              e.preventDefault();
              onOpenAccount?.();
            }}
            className="hover:text-[#2E5A36] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            {copy.navDocuments}
          </a>
          <a
            href="#village-desk"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDashboard?.('village-desk');
            }}
            className="hover:text-[#2E5A36] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            {copy.navFieldNotes}
          </a>
          <a
            href="#schemes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateDashboard?.('schemes');
            }}
            className="hover:text-[#2E5A36] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 py-2"
          >
            {copy.navSchemes}
          </a>
        </nav>

        {/* Zone 3: Language Chart Trigger + Citizen Session */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenLanguageChart}
            aria-haspopup="dialog"
            aria-label={`Change language, currently ${selectedLanguageMeta.englishName}`}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EBF1E8] hover:bg-[#e1eadc] active:scale-[0.985] border border-[#2E5A36]/22 text-[#1E241E] text-sm font-bold inline-flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Languages className="w-4 h-4 text-[#2E5A36] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{selectedLanguageMeta.nativeName}</span>
            <ChevronDown className="w-4 h-4 text-[#2E5A36] shrink-0" aria-hidden="true" />
          </button>

          {citizenName && onOpenAccount && (
            <button
              type="button"
              onClick={onOpenAccount}
              title="Open Account Page"
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'account'
                  ? 'bg-[#2E5A36] border-[#2E5A36] text-[#FAF6EE]'
                  : 'bg-[#FAF6EE] hover:bg-[#F3EDE0] border-[#2E5A36]/22 text-[#1E241E]'
              }`}
            >
              <User
                className={`w-4 h-4 shrink-0 ${
                  activeView === 'account' ? 'text-[#FAF6EE]' : 'text-[#2E5A36]'
                }`}
                aria-hidden="true"
              />
              <span className="hidden md:inline max-w-[110px] truncate">{citizenName}</span>
              <span className="md:hidden">Account</span>
            </button>
          )}

          {citizenName && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              title="Logout"
              aria-label="Logout"
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#2E5A36]/22 text-[#B85D3B] font-bold inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
