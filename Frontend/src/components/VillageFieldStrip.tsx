import { useState } from 'react';
import { CalendarClock } from 'lucide-react';
import {
  FIELD_NOTES_DATA,
  Language,
  UI_COPY,
  VILLAGE_PHOTO_URL,
} from '../data/jansathiData';

interface VillageFieldStripProps {
  language: Language;
}

export function VillageFieldStrip({ language }: VillageFieldStripProps) {
  const copy = UI_COPY[language];
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="village-desk"
      aria-labelledby="field-notes-heading"
      className="py-6 sm:py-8"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden border border-[#2E5A36]/20 bg-[#2E5A36]">
          {/* Real-world Village Photo Backdrop cropped to the hillside waterfall & green slopes */}
          {!imgError && (
            <img
              src={VILLAGE_PHOTO_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 w-full h-full object-cover object-[18%_32%]"
            />
          )}

          {/* Warm Cossack Green & Deep Charcoal scrim for crisp Warm Ivory contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#1E241E]/88 via-[#2E5A36]/82 to-[#1E241E]/85"
          />

          <div className="relative z-10 p-5 sm:p-8">
            <div className="max-w-2xl mb-6">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#E08A1E] mb-1.5">
                <CalendarClock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.fieldBannerKicker}</span>
              </div>
              <h2
                id="field-notes-heading"
                className="font-display text-2xl sm:text-3xl font-bold text-[#FAF6EE] text-balance"
              >
                {copy.fieldBannerTitle}
              </h2>
              <p className="text-sm sm:text-base text-[#FAF6EE]/85 mt-1.5 leading-relaxed">
                {copy.fieldBannerSubtitle}
              </p>
            </div>

            {/* Horizontal smooth thumb-scroll on mobile; asymmetric 12-col editorial strip on desktop */}
            <div className="flex lg:grid lg:grid-cols-12 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-1">
              {FIELD_NOTES_DATA.map((note, index) => {
                const desktopSpan =
                  index === 0
                    ? 'lg:col-span-5'
                    : index === 1
                    ? 'lg:col-span-4'
                    : 'lg:col-span-3';

                return (
                  <article
                    key={note.id}
                    className={`min-w-[82%] sm:min-w-[60%] lg:min-w-0 snap-start ${desktopSpan} rounded-2xl bg-[#FAF6EE] border border-[#2E5A36]/15 p-4 sm:p-5 flex flex-col justify-between gap-3`}
                  >
                    <div>
                      <p className="text-xs font-bold text-[#B85D3B] mb-1">
                        {note.tag[language]}
                      </p>
                      <h3 className="text-base sm:text-lg font-bold text-[#1E241E] leading-snug mb-1.5">
                        {note.title[language]}
                      </h3>
                      <p className="text-sm text-[#1E241E]/80 leading-relaxed">
                        {note.detail[language]}
                      </p>
                    </div>
                    <p className="text-xs font-semibold text-[#2E5A36] pt-2.5 border-t border-[#2E5A36]/12 tabular-nums">
                      {note.meta[language]}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
