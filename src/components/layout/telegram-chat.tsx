'use client';
import * as React from 'react';
import { Send, X } from 'lucide-react';
import { useApp } from '@/components/layout/providers';

const TELEGRAM_HANDLE = 'MYNUMEROLOGIST8';

export function TelegramChat() {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const [open, setOpen] = React.useState(false);
  const [msg, setMsg] = React.useState('');

  const quickTopics = hi
    ? [
        'नमस्ते आचार्य जी, मुझे संपूर्ण जीवन रिपोर्ट के बारे में जानना है।',
        'नमस्ते आचार्य जी, मुझे शिशु नाम अंक ज्योतिष के बारे में पूछना है।',
        'नमस्ते आचार्य जी, मुझे हस्ताक्षर / नाम सुधार के बारे में सहायता चाहिए।',
      ]
    : [
        'Namaste Acharya ji, I would like to know about the Complete Life Report.',
        'Namaste Acharya ji, I have a question about Baby Name Numerology.',
        'Namaste Acharya ji, I need help with Signature / Name Correction.',
      ];

  const openTelegram = (text: string) => {
    const clean = text.trim();
    const url = clean
      ? `https://t.me/${TELEGRAM_HANDLE}?text=${encodeURIComponent(clean)}`
      : `https://t.me/${TELEGRAM_HANDLE}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    setOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 print:hidden sm:bottom-5 sm:right-5">
      {open && (
        <div
          className="glass mb-3 w-[300px] rounded-2xl border border-[#229ED9]/50 bg-background/95 p-4 shadow-2xl backdrop-blur-md sm:w-[330px]"
          role="dialog"
          aria-label={hi ? 'टेलीग्राम चैट' : 'Telegram Chat'}
        >
          <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                <span className="inline-grid h-6 w-6 place-items-center rounded-full bg-[#229ED9] text-white">
                  <Send className="h-3.5 w-3.5" />
                </span>
                {hi ? 'Telegram पर बात करें' : 'Chat on Telegram'}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                @{TELEGRAM_HANDLE} · {hi ? 'आचार्य नंदराम सहायता' : 'Acharya Nandram Support'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={hi ? 'बंद करें' : 'Close'}
              className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-1.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              {hi ? 'तुरंत विषय चुनें:' : 'Quick questions:'}
            </p>
            {quickTopics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => openTelegram(t)}
                className="block w-full rounded-lg border border-border/70 bg-muted/30 px-2.5 py-1.5 text-left text-xs text-foreground/90 transition hover:border-[#229ED9]/60 hover:bg-[#229ED9]/10"
              >
                {t}
              </button>
            ))}
          </div>

          <form
            className="mt-3 flex gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              openTelegram(msg);
            }}
          >
            <input
              type="text"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder={hi ? 'अपना संदेश लिखें…' : 'Type your message…'}
              maxLength={300}
              className="h-9 flex-1 rounded-lg border border-input bg-background px-2.5 text-xs focus:border-[#229ED9] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#229ED9] px-3 text-xs font-semibold text-white transition hover:brightness-110"
            >
              <Send className="h-3.5 w-3.5" />
              {hi ? 'भेजें' : 'Send'}
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={hi ? 'Telegram पर चैट करें' : 'Chat on Telegram'}
        className="ml-auto flex items-center gap-2 rounded-full border border-[#229ED9]/60 bg-[#229ED9] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-[#229ED9]/30 transition hover:scale-105 hover:brightness-110"
      >
        <Send className="h-4 w-4" />
        <span className="hidden sm:inline">{hi ? 'Telegram चैट' : 'Telegram'}</span>
      </button>
    </div>
  );
}
