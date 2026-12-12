import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ClipboardList,
  HeartPulse,
  Home,
  Landmark,
  LayoutGrid,
  Search,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import {
  DocStatus,
  DocumentId,
  Language,
  SCHEMES_DATA,
  SchemeCategory,
  UI_COPY,
  WelfareScheme,
} from '../data/jansathiData';

interface SchemeFinderProps {
  language: Language;
  docStatuses: Record<DocumentId, DocStatus>;
  onOpenSchemeDocs: (scheme: WelfareScheme) => void;
}

const CATEGORY_CONFIG: {
  id: SchemeCategory;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'all', icon: LayoutGrid },
  { id: 'farming', icon: Sprout },
  { id: 'housing', icon: Home },
  { id: 'healthcare', icon: HeartPulse },
  { id: 'women-seniors', icon: Users },
];

function getEditorialSpan(index: number, total: number): string {
  if (total === 1) return 'lg:col-span-8';
  if (total === 2) return index === 0 ? 'lg:col-span-7' : 'lg:col-span-5';
  if (total === 3) {
    return index === 0 ? 'lg:col-span-12' : 'lg:col-span-6';
  }
  if (total === 4) {
    const pattern = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-5', 'lg:col-span-7'];
    return pattern[index] ?? 'lg:col-span-6';
  }
  if (total === 5) {
    const pattern = [
      'lg:col-span-7',
      'lg:col-span-5',
      'lg:col-span-4',
      'lg:col-span-4',
      'lg:col-span-4',
    ];
    return pattern[index] ?? 'lg:col-span-6';
  }
  const sixPattern = [
    'lg:col-span-7',
    'lg:col-span-5',
    'lg:col-span-5',
    'lg:col-span-7',
    'lg:col-span-6',
    'lg:col-span-6',
  ];
  return sixPattern[index % sixPattern.length];
}

export function SchemeFinder({
  language,
  docStatuses,
  onOpenSchemeDocs,
}: SchemeFinderProps) {
  const copy = UI_COPY[language];
  const [selectedCategory, setSelectedCategory] = useState<SchemeCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCHEMES_DATA.filter((scheme) => {
      const matchesCat =
        selectedCategory === 'all' || scheme.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;

      const searchable = [
        scheme.title[language],
        scheme.summary[language],
        scheme.categoryLabel[language],
        scheme.benefitAmount[language],
        scheme.cycleWindow[language],
        ...scheme.eligibility[language],
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(q);
    });
  }, [selectedCategory, searchQuery, language]);

  return (
    <section
      id="schemes"
      className="py-10 sm:py-14 border-t border-[#2E5A36]/12"
      aria-labelledby="schemes-heading"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Title + Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-7">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2.5 text-[#2E5A36] mb-2">
              <Landmark className="w-6 h-6 shrink-0" aria-hidden="true" />
              <h2
                id="schemes-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-[#1E241E] text-balance"
              >
                {copy.schemesTitle}
              </h2>
            </div>
            <p className="text-[15px] sm:text-base text-[#1E241E]/80 leading-relaxed">
              {copy.schemesSubtitle}
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full lg:w-80 relative shrink-0">
            <Search
              className="w-5 h-5 text-[#2E5A36] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              aria-label={copy.searchPlaceholder}
              className="w-full min-h-[48px] pl-11 pr-11 py-2.5 rounded-2xl bg-[#EBF1E8] border border-[#2E5A36]/20 text-[15px] text-[#1E241E] placeholder:text-[#1E241E]/55"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={copy.clearSearch}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl text-[#1E241E]/70 hover:text-[#1E241E] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Thumb-Friendly Category Filter Bar (Horizontal scroll on small screens, wrap on larger) */}
        <div
          role="tablist"
          aria-label="Scheme categories"
          className="flex items-center gap-2.5 overflow-x-auto no-scrollbar sm:flex-wrap pb-2 sm:pb-0 mb-7"
        >
          {CATEGORY_CONFIG.map(({ id, icon: Icon }) => {
            const isActive = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(id)}
                className={`min-h-[48px] px-4 sm:px-5 py-2.5 rounded-full font-bold text-sm sm:text-[15px] inline-flex items-center gap-2 transition-all active:scale-[0.985] whitespace-nowrap shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#2E5A36] text-[#FAF6EE] border-[#2E5A36]'
                    : 'bg-[#EBF1E8] text-[#1E241E] border-[#2E5A36]/20 hover:bg-[#e1eadc]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.categories[id]}</span>
              </button>
            );
          })}
        </div>

        {/* Asymmetric Editorial Scheme Grid or Empty State */}
        {filteredSchemes.length === 0 ? (
          <div className="bg-[#EBF1E8] rounded-3xl p-8 text-center border border-[#2E5A36]/18">
            <p className="text-base sm:text-lg font-semibold text-[#1E241E] mb-4">
              {copy.noSchemesMatch}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#E08A1E] hover:bg-[#cf7d18] text-[#1E241E] font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{copy.resetFilters}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
            {filteredSchemes.map((scheme, idx) => {
              const readyDocsCount = scheme.requiredDocs.filter(
                (docId) => docStatuses[docId] === 'ready'
              ).length;
              const totalReqDocs = scheme.requiredDocs.length;
              const spanClass = getEditorialSpan(idx, filteredSchemes.length);
              const isLeadWide =
                spanClass === 'lg:col-span-7' || spanClass === 'lg:col-span-12';

              return (
                <motion.article
                  key={scheme.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: idx * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={`${spanClass} bg-[#EBF1E8] rounded-3xl p-5 sm:p-6 border border-[#2E5A36]/18 flex flex-col justify-between gap-5`}
                >
                  <div>
                    {/* Quiet Unboxed Kicker with Cycle Date */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm mb-2">
                      <span className="font-bold text-[#2E5A36]">
                        {scheme.categoryLabel[language]}
                      </span>
                      <span aria-hidden="true" className="text-[#1E241E]/35">
                        ·
                      </span>
                      <span className="text-[#1E241E]/75 font-medium">
                        {scheme.authorityLabel[language]}
                      </span>
                      <span aria-hidden="true" className="text-[#1E241E]/35">
                        ·
                      </span>
                      <span className="text-[#B85D3B] font-semibold">
                        {scheme.cycleWindow[language]}
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold text-[#1E241E] leading-snug mb-3.5">
                      {scheme.title[language]}
                    </h3>

                    <div
                      className={`grid gap-4 ${
                        isLeadWide ? 'sm:grid-cols-12 items-start' : 'grid-cols-1'
                      }`}
                    >
                      {/* Warm Ivory Benefit Block */}
                      <div
                        className={`${
                          isLeadWide ? 'sm:col-span-5' : ''
                        } py-3.5 px-4 rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/14`}
                      >
                        <span className="block text-xs font-semibold text-[#1E241E]/65">
                          {copy.benefitLabel}
                        </span>
                        <span className="block text-2xl font-bold text-[#2E5A36] tabular-nums mt-0.5">
                          {scheme.benefitAmount[language]}
                        </span>
                        <span className="block text-xs sm:text-sm text-[#1E241E]/80 mt-0.5 leading-snug">
                          {scheme.benefitFrequency[language]}
                        </span>
                      </div>

                      {/* Plain-language Summary & Eligibility */}
                      <div className={isLeadWide ? 'sm:col-span-7' : ''}>
                        <p className="text-sm sm:text-[15px] text-[#1E241E]/85 leading-relaxed mb-3.5">
                          {scheme.summary[language]}
                        </p>

                        <div>
                          <p className="text-xs font-bold text-[#1E241E]/70 mb-2">
                            {copy.eligibilityHeading}
                          </p>
                          <ul className="space-y-1.5">
                            {scheme.eligibility[language].map((rule, rIdx) => (
                              <li
                                key={rIdx}
                                className="flex items-start gap-2 text-sm text-[#1E241E] leading-snug"
                              >
                                <Check
                                  className="w-4 h-4 text-[#2E5A36] shrink-0 mt-0.5"
                                  aria-hidden="true"
                                />
                                <span>{rule}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-4 border-t border-[#2E5A36]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm font-semibold text-[#1E241E]/80 tabular-nums">
                      {readyDocsCount}/{totalReqDocs} {copy.docsReadyCountText}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenSchemeDocs(scheme)}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#E08A1E] hover:bg-[#cf7d18] active:scale-[0.985] text-[#1E241E] font-bold text-sm sm:text-[15px] inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
                    >
                      <ClipboardList className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{copy.checkDocsButton}</span>
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
