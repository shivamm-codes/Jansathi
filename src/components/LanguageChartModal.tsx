import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Languages, Search, X } from 'lucide-react';
import {
  INDIAN_LANGUAGES_CHART,
  IndianLanguageCode,
} from '../data/indianLanguages';

interface LanguageChartModalProps {
  isOpen: boolean;
  selectedCode: IndianLanguageCode;
  onSelectLanguage: (code: IndianLanguageCode) => void;
  onClose: () => void;
}

export function LanguageChartModal({
  isOpen,
  selectedCode,
  onSelectLanguage,
  onClose,
}: LanguageChartModalProps) {
  const [filterQuery, setFilterQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setFilterQuery('');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const filteredLanguages = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return INDIAN_LANGUAGES_CHART;
    return INDIAN_LANGUAGES_CHART.filter(
      (lang) =>
        lang.nativeName.toLowerCase().includes(q) ||
        lang.englishName.toLowerCase().includes(q) ||
        lang.regionHint.toLowerCase().includes(q)
    );
  }, [filterQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1E241E]/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="language-chart-title"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full sm:max-w-3xl bg-[#FAF6EE] rounded-t-3xl sm:rounded-3xl border border-[#2E5A36]/25 shadow-xl max-h-[88vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag handle */}
            <div className="sm:hidden pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1.5 rounded-full bg-[#2E5A36]/25" />
            </div>

            {/* Header */}
            <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-4 border-b border-[#2E5A36]/15 flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#2E5A36] mb-1">
                  <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>22 Scheduled Indian Languages + English</span>
                </div>
                <h2
                  id="language-chart-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#1E241E]"
                >
                  Choose Your Language · अपनी भाषा चुनें
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close language chart"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[#EBF1E8] hover:bg-[#dfe8da] text-[#1E241E] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Search bar inside chart */}
            <div className="px-5 sm:px-6 py-3 bg-[#F3EDE0] border-b border-[#2E5A36]/12">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#2E5A36] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  placeholder="Search language or state (e.g., Tamil, मराठी, Assam)..."
                  aria-label="Search Indian language"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/20 text-sm text-[#1E241E] placeholder:text-[#1E241E]/55"
                />
              </div>
            </div>

            {/* Full Chart Grid */}
            <div className="p-4 sm:p-6 overflow-y-auto paper-grain">
              {filteredLanguages.length === 0 ? (
                <p className="text-center py-8 text-sm font-semibold text-[#1E241E]/75">
                  No language matched "{filterQuery}".
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                  {filteredLanguages.map((lang) => {
                    const isSelected = lang.code === selectedCode;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => onSelectLanguage(lang.code)}
                        aria-pressed={isSelected}
                        className={`min-h-[76px] p-3 rounded-2xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#2E5A36] text-[#FAF6EE] border-[#2E5A36]'
                            : 'bg-[#EBF1E8] hover:bg-[#e1eadc] text-[#1E241E] border-[#2E5A36]/18'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-bold text-base leading-tight">
                            {lang.nativeName}
                          </span>
                          {isSelected && (
                            <span className="w-5 h-5 rounded-full bg-[#E08A1E] text-[#1E241E] flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div>
                          <span
                            className={`block text-xs font-semibold leading-tight ${
                              isSelected ? 'text-[#FAF6EE]/90' : 'text-[#2E5A36]'
                            }`}
                          >
                            {lang.englishName}
                          </span>
                          <span
                            className={`block text-[11px] leading-tight mt-0.5 truncate ${
                              isSelected
                                ? 'text-[#FAF6EE]/75'
                                : 'text-[#1E241E]/65'
                            }`}
                          >
                            {lang.regionHint}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
