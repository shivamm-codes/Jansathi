import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RotateCcw,
  Send,
  Square,
  Sprout,
  Volume2,
  X,
} from 'lucide-react';
import {
  FARMER_AVATAR_URL,
  Language,
  QUICK_PROMPTS,
  UI_COPY,
  generateFarmerReply,
} from '../data/jansathiData';
import { sendFarmerChat } from '../services/api';

export interface ChatMessage {
  id: string;
  sender: 'farmer' | 'user';
  bullets: string[];
}

interface FarmerChatWidgetProps {
  language: Language;
  citizenId?: string;
  isOpen: boolean;
  onToggleOpen: () => void;
  queuedQuestion: { id: number; text: string } | null;
  activeSpeechId: string | null;
  onSpeakText: (speechId: string, text: string) => void;
}

export function FarmerChatWidget({
  language,
  citizenId = 'default',
  isOpen,
  onToggleOpen,
  queuedQuestion,
  activeSpeechId,
  onSpeakText,
}: FarmerChatWidgetProps) {
  const copy = UI_COPY[language];
  const [avatarError, setAvatarError] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'farmer',
      bullets: UI_COPY[language].farmerChatWelcome,
    },
  ]);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const lastHandledQuestionIdRef = useRef<number | null>(null);
  const replyTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [
          {
            id: 'welcome',
            sender: 'farmer',
            bullets: UI_COPY[language].farmerChatWelcome,
          },
        ];
      }
      return prev;
    });
  }, [language]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  useEffect(() => {
    return () => {
      if (replyTimeoutRef.current) {
        window.clearTimeout(replyTimeoutRef.current);
      }
    };
  }, []);

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      bullets: [trimmed],
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    if (replyTimeoutRef.current) {
      window.clearTimeout(replyTimeoutRef.current);
    }

    const remote = await sendFarmerChat(trimmed, language, citizenId);
    const replyBullets =
      remote && remote.bullets.length > 0
        ? remote.bullets
        : generateFarmerReply(trimmed, language);

    const farmerMsg: ChatMessage = {
      id: `farmer-${Date.now()}`,
      sender: 'farmer',
      bullets: replyBullets,
    };
    setMessages((prev) => [...prev, farmerMsg]);
    setIsTyping(false);
  };

  useEffect(() => {
    if (
      queuedQuestion &&
      queuedQuestion.id !== lastHandledQuestionIdRef.current
    ) {
      lastHandledQuestionIdRef.current = queuedQuestion.id;
      submitQuestion(queuedQuestion.text);
    }
  }, [queuedQuestion, language]);

  const handleSubmitForm = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(inputValue);
  };

  const handleResetChat = () => {
    if (replyTimeoutRef.current) {
      window.clearTimeout(replyTimeoutRef.current);
    }
    setIsTyping(false);
    setMessages([
      {
        id: 'welcome',
        sender: 'farmer',
        bullets: copy.farmerChatWelcome,
      },
    ]);
  };

  return (
    <>
      {/* Conversational Helper Drawer Above Corner Mascot */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            aria-label={copy.farmerChatName}
            className="fixed bottom-[84px] right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-[390px] max-h-[min(74vh,560px)] bg-[#FAF6EE] rounded-3xl border border-[#2E5A36]/25 shadow-xl flex flex-col overflow-hidden origin-bottom-right"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[#2E5A36] text-[#FAF6EE] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full border-2 border-[#B85D3B] bg-[#EBF1E8] overflow-hidden shrink-0 flex items-center justify-center">
                  {!avatarError ? (
                    <img
                      src={FARMER_AVATAR_URL}
                      alt={copy.farmerChatName}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Sprout className="w-5 h-5 text-[#2E5A36]" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base leading-tight truncate">
                    {copy.farmerChatName}
                  </h3>
                  <p className="text-xs text-[#FAF6EE]/85 truncate">
                    {copy.farmerChatSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetChat}
                className="min-h-[38px] px-2.5 py-1 rounded-xl bg-[#FAF6EE]/15 hover:bg-[#FAF6EE]/25 text-[#FAF6EE] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                title={copy.farmerChatClear}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.farmerChatClear}</span>
              </button>
            </div>

            {/* Scrollable Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FAF6EE] paper-grain">
              {messages.map((msg) => {
                const isFarmer = msg.sender === 'farmer';
                const speechKey = `chat-${msg.id}`;
                const isSpeakingThis = activeSpeechId === speechKey;

                return (
                  <div
                    key={msg.id}
                    className={`flex ${isFarmer ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isFarmer
                          ? 'bg-[#EBF1E8] text-[#1E241E] border border-[#2E5A36]/15'
                          : 'bg-[#2E5A36] text-[#FAF6EE]'
                      }`}
                    >
                      {isFarmer ? (
                        <>
                          <ul className="space-y-1.5">
                            {msg.bullets.map((line, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span
                                  aria-hidden="true"
                                  className="w-1.5 h-1.5 rounded-full bg-[#2E5A36] mt-2 shrink-0"
                                />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-2.5 pt-2 border-t border-[#2E5A36]/12 flex justify-end">
                            <button
                              type="button"
                              onClick={() =>
                                onSpeakText(speechKey, msg.bullets.join('. '))
                              }
                              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#E08A1E] hover:bg-[#cf7d18] text-[#1E241E] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              {isSpeakingThis ? (
                                <>
                                  <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                                  <span>{copy.stopReplyAloud}</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>{copy.readReplyAloud}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      ) : (
                        <p className="font-medium">{msg.bullets[0]}</p>
                      )}
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-[#EBF1E8] border border-[#2E5A36]/15 rounded-2xl px-4 py-2.5 text-sm font-medium text-[#2E5A36]">
                    ...
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Quick-Question Chips */}
            <div className="px-3.5 pt-2.5 pb-2 bg-[#EBF1E8] border-t border-[#2E5A36]/12 shrink-0">
              <p className="text-[11px] font-bold text-[#2E5A36] mb-1.5 px-0.5">
                {copy.quickQuestionsLabel}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.id}
                    type="button"
                    onClick={() => submitQuestion(qp.query[language])}
                    className="min-h-[36px] px-3 py-1 rounded-xl bg-[#FAF6EE] hover:bg-[#F3EDE0] border border-[#2E5A36]/20 text-xs font-bold text-[#1E241E] transition-colors cursor-pointer text-left"
                  >
                    {qp.label[language]}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Form */}
            <form
              onSubmit={handleSubmitForm}
              className="p-3 bg-[#EBF1E8] border-t border-[#2E5A36]/10 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={copy.farmerChatPlaceholder}
                aria-label={copy.farmerChatPlaceholder}
                className="flex-1 min-h-[48px] px-3.5 py-2 rounded-xl bg-[#FAF6EE] border border-[#2E5A36]/20 text-sm text-[#1E241E] placeholder:text-[#1E241E]/55"
              />
              <button
                type="submit"
                aria-label={copy.farmerChatSend}
                className="min-h-[48px] min-w-[48px] px-3.5 rounded-xl bg-[#E08A1E] hover:bg-[#cf7d18] text-[#1E241E] font-bold flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Send className="w-5 h-5" aria-hidden="true" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Compact Circular Floating Farmer Mascot Icon (56px x 56px, lower-right) */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        aria-label={isOpen ? copy.farmerChatCloseAria : copy.farmerChatOpenAria}
        className={`fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full border-2 border-[#B85D3B] shadow-md flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer ${
          isOpen
            ? 'bg-[#2E5A36] text-[#FAF6EE]'
            : 'bg-[#EBF1E8] hover:scale-105'
        }`}
      >
        {isOpen ? (
          <X className="w-6 h-6" aria-hidden="true" />
        ) : (
          <>
            {!avatarError ? (
              <img
                src={FARMER_AVATAR_URL}
                alt={copy.farmerChatName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <Sprout className="w-7 h-7 text-[#2E5A36]" aria-hidden="true" />
            )}
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#E08A1E] border-2 border-[#FAF6EE]"
            />
          </>
        )}
      </button>
    </>
  );
}
