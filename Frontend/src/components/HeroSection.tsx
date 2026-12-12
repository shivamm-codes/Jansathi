import { useState } from 'react';
import { motion } from 'motion/react';
import { FolderCheck, Search, Sprout, Square, Volume2 } from 'lucide-react';
import { Language, UI_COPY, VILLAGE_PHOTO_URL } from '../data/jansathiData';

interface HeroSectionProps {
  language: Language;
  heroTitleOverride?: string;
  readyCount: number;
  totalDocs: number;
  totalSchemes: number;
  isSpeaking: boolean;
  onToggleSpeak: (text: string) => void;
  onOpenDocuments: () => void;
}

export function HeroSection({
  language,
  heroTitleOverride,
  readyCount,
  totalDocs,
  totalSchemes,
  isSpeaking,
  onToggleSpeak,
  onOpenDocuments,
}: HeroSectionProps) {
  const copy = UI_COPY[language];
  const [imgError, setImgError] = useState(false);

  const displayTitle = heroTitleOverride ?? copy.heroTitle;
  const spokenSummary = `${displayTitle} ${copy.heroSubtitle}`;

  return (
    <section id="top" className="pt-7 pb-10 sm:pt-11 sm:pb-14 paper-grain">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
          {/* Editorial Copy & Primary Actions (6 columns on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex flex-col justify-between py-1"
          >
            <div>
              <p className="text-sm sm:text-[15px] font-semibold text-[#2E5A36] mb-3">
                {copy.heroKicker}
              </p>

              <h1
                className="font-display font-bold text-[#1E241E] tracking-tight leading-[1.13] text-balance mb-4"
                style={{ fontSize: 'clamp(1.95rem, 3.8vw, 3.15rem)' }}
              >
                {displayTitle}
              </h1>

              <p className="text-base sm:text-[17px] text-[#1E241E]/85 leading-relaxed max-w-[56ch] mb-7">
                {copy.heroSubtitle}
              </p>

              {/* Primary Action Buttons in Harvest Marigold (#E08A1E) */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 mb-7">
                <a
                  href="#schemes"
                  className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#E08A1E] hover:bg-[#cf7d18] active:scale-[0.985] text-[#1E241E] font-bold text-base inline-flex items-center justify-center gap-2.5 transition-all whitespace-nowrap shrink-0 border border-[#1E241E]/10"
                >
                  <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{copy.ctaFindSchemes}</span>
                </a>

                <button
                  type="button"
                  onClick={onOpenDocuments}
                  className="min-h-[52px] px-6 py-3 rounded-2xl bg-[#E08A1E] hover:bg-[#cf7d18] active:scale-[0.985] text-[#1E241E] font-bold text-base inline-flex items-center justify-center gap-2.5 transition-all whitespace-nowrap shrink-0 border border-[#1E241E]/10 cursor-pointer"
                >
                  <FolderCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{copy.ctaMyDocuments}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSpeak(spokenSummary)}
                  className="min-h-[52px] px-5 py-3 rounded-2xl bg-[#EBF1E8] hover:bg-[#e1eadc] active:scale-[0.985] border border-[#2E5A36]/25 text-[#2E5A36] font-bold text-base inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  aria-pressed={isSpeaking}
                >
                  {isSpeaking ? (
                    <>
                      <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                      <span>{copy.ctaStopListening}</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{copy.ctaListenPage}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quiet Paper Ledger Line */}
            <div className="pt-4 border-t border-[#2E5A36]/15 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-[#1E241E]/80">
              <span className="tabular-nums font-bold text-[#2E5A36]">
                {readyCount}/{totalDocs} {copy.heroSummaryDocsReady}
              </span>
              <span aria-hidden="true" className="text-[#1E241E]/35">
                ·
              </span>
              <span className="tabular-nums font-semibold text-[#1E241E]">
                {totalSchemes} {copy.heroSummaryActiveSchemes}
              </span>
              <span aria-hidden="true" className="text-[#1E241E]/35">
                ·
              </span>
              <span className="text-[#1E241E]/70">{copy.heroCycleLabel}</span>
            </div>
          </motion.div>

          {/* Real Rural Village Photograph Frame (6 columns on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 flex"
          >
            <figure className="w-full rounded-3xl overflow-hidden border border-[#2E5A36]/20 bg-[#EBF1E8] relative min-h-[260px] sm:min-h-[340px] lg:min-h-full">
              {!imgError ? (
                <>
                  {/* object-[68%_65%] on mobile frames the tiled-roof homes and villagers walking along the path */}
                  <img
                    src={VILLAGE_PHOTO_URL}
                    alt="Lush green terraced hillside with a waterfall behind mud and tiled-roof village houses as villagers walk along the path"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-[68%_65%] sm:object-[55%_55%] aspect-[16/11] lg:aspect-auto"
                  />
                  {/* Subtle warm dark scrim at bottom for legible Warm Ivory caption */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#1E241E]/80 via-[#1E241E]/20 to-transparent"
                  />
                  <figcaption className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-[#FAF6EE]">
                    <p className="font-bold text-sm sm:text-base leading-snug">
                      {copy.heroPhotoCaption}
                    </p>
                    <p className="text-xs sm:text-sm text-[#FAF6EE]/85 mt-0.5 leading-snug">
                      {copy.heroPhotoSubcaption}
                    </p>
                  </figcaption>
                </>
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 bg-[#EBF1E8] text-center">
                  <div className="w-14 h-14 rounded-2xl bg-[#2E5A36] text-[#FAF6EE] flex items-center justify-center mb-3">
                    <Sprout className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <p className="font-display text-xl font-bold text-[#2E5A36]">
                    {copy.brandName}
                  </p>
                </div>
              )}
            </figure>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
