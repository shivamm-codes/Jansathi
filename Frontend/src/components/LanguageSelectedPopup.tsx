import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, X } from 'lucide-react';
import {
  IndianLanguageOption,
  LOGO_EMBLEM_URL,
} from '../data/indianLanguages';

interface LanguageSelectedPopupProps {
  languageOption: IndianLanguageOption | null;
  onDismiss: () => void;
}

export function LanguageSelectedPopup({
  languageOption,
  onDismiss,
}: LanguageSelectedPopupProps) {
  return (
    <AnimatePresence>
      {languageOption && (
        <div
          aria-live="polite"
          className="fixed top-20 inset-x-0 z-50 flex justify-center px-4 pointer-events-none"
        >
          <motion.div
            key={languageOption.code}
            initial={{ opacity: 0, y: -18, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 26,
              mass: 0.8,
            }}
            role="status"
            className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#FAF6EE] border-2 border-[#2E5A36] shadow-xl p-3.5 sm:p-4 flex items-center gap-3.5"
          >
            {/* Circular Jansathi AI Emblem Badge */}
            <div className="w-11 h-11 rounded-full overflow-hidden border border-[#B85D3B]/60 bg-[#FAF6EE] shrink-0">
              <img
                src={LOGO_EMBLEM_URL}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-[2.48] translate-y-[6%]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#2E5A36]">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#E08A1E]" aria-hidden="true" />
                <span className="truncate">
                  {languageOption.nativeName} · {languageOption.englishName}
                </span>
              </div>
              <p className="font-bold text-sm sm:text-[15px] text-[#1E241E] leading-snug mt-0.5">
                {languageOption.switchedHeadline}
              </p>
              <p className="text-xs text-[#1E241E]/75 leading-snug mt-0.5">
                {languageOption.switchedSubtext}
              </p>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss language confirmation"
              className="min-h-[36px] min-w-[36px] rounded-xl bg-[#EBF1E8] hover:bg-[#dfe8da] text-[#1E241E] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
