import { useEffect, useRef, useState } from 'react';
import { Calendar, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { AMRAPALI_SHOWROOM } from '../../data/brand';

interface ConciergeMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface ConciergeDrawerProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  'Showroom hours & holidays?',
  'Directions from Jaipur Airport',
  'Kundan Polki vs. Jadau',
  'Meenakari & Polki care',
  'Private bridal appointments',
];

export function ConciergeDrawer({ isOpen, onOpen, onClose }: ConciergeDrawerProps) {
  const [messages, setMessages] = useState<ConciergeMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: `Namaste from ${AMRAPALI_SHOWROOM.storeName}. Ask about our K-14 Ashok Marg salon hours, directions, Kundan Polki, Meenakari, Jadau craftsmanship, care guidance, or private bridal viewings.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sourceTag, setSourceTag] = useState<'gemini' | 'grounded-fallback' | null>(
    null,
  );

  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || sending) return;

    setErrorMsg(null);
    const userMessage: ConciergeMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMessage];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const response = await fetch('/api/concierge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory
            .filter((m) => m.id !== 'welcome')
            .map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const payload = (await response.json()) as {
        reply?: string;
        source?: 'gemini' | 'grounded-fallback';
        error?: string;
      };

      if (!response.ok || !payload.reply) {
        throw new Error(
          payload.error || 'Unable to reach the Jaipur Concierge at the moment.',
        );
      }

      if (payload.source) {
        setSourceTag(payload.source);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: payload.reply!,
        },
      ]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Jaipur Concierge.',
      );
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <>
      {!isOpen && (
        <div className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5">
          <a
            href="#showroom"
            className="inline-flex items-center gap-2 bg-[#2B0912] text-[#FAF5EE] border border-[#D4A64A]/50 px-4 py-3.5 text-xs tracking-[0.14em] uppercase font-semibold shadow-lg hover:border-[#D4A64A] hover:text-[#D4A64A] transition-colors"
          >
            <Calendar className="w-4 h-4 text-[#D4A64A]" />
            <span className="hidden sm:inline">Bespoke Consultation</span>
          </a>
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex items-center gap-2.5 bg-[#1B050B] text-[#FAF5EE] border border-[#D4A64A]/75 px-5 py-3.5 text-xs tracking-[0.16em] uppercase font-semibold shadow-lg hover:bg-[#D4A64A] hover:text-[#1B050B] transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Jaipur Concierge</span>
          </button>
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#100307]/80 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Amrapali Jaipur AI Concierge"
          onClick={onClose}
        >
          <div
            className="w-full max-w-md bg-[#2B0912] text-[#FAF5EE] h-full border-l border-[#D4A64A]/45 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#D4A64A]/25 bg-[#1B050B] text-[#FAF5EE] flex items-center justify-between">
              <div>
                <p className="text-[10px] tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
                  C-Scheme Atelier Assistant
                </p>
                <h2 className="font-display text-2xl font-medium">
                  Jaipur Heritage Concierge
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Jaipur Concierge"
                className="p-2 border border-[#D4A64A]/30 text-[#FAF5EE] hover:border-[#D4A64A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Grounding Telemetry */}
            <div className="px-5 py-2.5 border-b border-[#D4A64A]/15 bg-[#1B050B] flex items-center justify-between text-[11px] text-[#DECDB8]">
              <span>Grounded on verified Jaipur showroom facts</span>
              <span className="font-mono-tabular text-[#D4A64A]">
                {sourceTag === 'gemini'
                  ? 'Gemini Live'
                  : sourceTag === 'grounded-fallback'
                    ? 'Grounded Mode'
                    : 'Server-Side API'}
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-4 py-3 text-xs leading-relaxed border ${
                        isUser
                          ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-medium'
                          : 'bg-[#1B050B] text-[#FAF5EE] border-[#D4A64A]/25'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center gap-1.5 text-[10px] tracking-[0.14em] uppercase text-[#D4A64A] font-semibold mb-1">
                          <Sparkles className="w-3 h-3" />
                          <span>Amrapali Concierge</span>
                        </div>
                      )}
                      <p className="whitespace-pre-line">{msg.text}</p>
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="text-xs text-[#B59E8C] italic">
                  Consulting C-Scheme salon desk...
                </div>
              )}

              {errorMsg && (
                <div className="border border-[#D4A64A] bg-[#3B0E1A] px-3.5 py-2.5 text-xs text-[#FAF5EE]">
                  {errorMsg}
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Quick Prompts */}
            <div className="px-5 py-3 border-t border-[#D4A64A]/15 bg-[#1B050B] flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendPrompt(prompt)}
                  className="text-[11px] bg-[#2B0912] border border-[#D4A64A]/25 px-2.5 py-1 text-[#DECDB8] hover:border-[#D4A64A] hover:text-[#FAF5EE] cursor-pointer disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleFormSubmit}
              className="p-4 border-t border-[#D4A64A]/25 bg-[#1B050B] flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about hours, polki, directions, or care..."
                aria-label="Message the Jaipur Concierge"
                className="flex-1 bg-[#2B0912] border border-[#D4A64A]/25 px-3.5 py-2.5 text-xs text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
              />
              <button
                type="submit"
                disabled={sending || input.trim().length === 0}
                aria-label="Send message"
                className="bg-[#D4A64A] text-[#1B050B] p-2.5 border border-[#D4A64A] hover:bg-[#FAF5EE] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
