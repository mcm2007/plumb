import React from 'react';
import { X } from 'lucide-react';
import { getDict } from '../i18n.js';

export default function HowToPlayModal({ isOpen, lang, onClose }) {
  if (!isOpen) return null;
  const t = getDict(lang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.howToTitle}
        className="animate-card-up w-full max-w-md rounded-3xl border-[2.5px] border-ink bg-paper p-5 shadow-editorialLg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-ink/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-black text-ink">{t.howToTitle}</h2>
            <p className="text-xs font-semibold text-inkMuted">{t.howToSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-white text-ink"
            aria-label={t.closeAria}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="mt-4 space-y-3 text-sm text-ink">
          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-amber-100 font-mono text-xs font-extrabold">
              1
            </span>
            <p className="leading-snug">{t.howToStep1}</p>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-cyan-100 text-xs">
              💎
            </span>
            <p className="leading-snug">{t.howToStep2}</p>
          </li>

          <li className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-rose-100 font-mono text-xs font-extrabold">
              2→6
            </span>
            <p className="leading-snug">{t.howToStep3}</p>
          </li>
        </ul>

        <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-ink bg-white p-2 text-center text-[10px] font-bold">
          <div>
            <div className="text-sm">💎</div>
            <div>95–100</div>
            <div className="text-inkMuted">{t.tierPlumb}</div>
          </div>
          <div>
            <div className="text-sm">🟢</div>
            <div>85–94</div>
            <div className="text-inkMuted">{t.tierDialed}</div>
          </div>
          <div>
            <div className="text-sm">🟡</div>
            <div>70–84</div>
            <div className="text-inkMuted">{t.tierClose}</div>
          </div>
          <div>
            <div className="text-sm">🔴</div>
            <div>&lt; 70</div>
            <div className="text-inkMuted">{t.tierOffShort}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-editorial mt-4 w-full rounded-2xl py-3 text-sm"
        >
          {t.letsGo}
        </button>
      </div>
    </div>
  );
}
