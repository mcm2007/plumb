import React, { useState } from 'react';
import { getGaConsent, isGaConfigured, setGaConsent } from '../analytics.js';
import { getDict } from '../i18n.js';

export default function ConsentBanner({ lang = 'pt' }) {
  const [visible, setVisible] = useState(() => isGaConfigured() && !getGaConsent());
  const t = getDict(lang);

  if (!visible) return null;

  const choose = (choice) => {
    setGaConsent(choice);
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Analytics preferences"
      className="fixed bottom-3 left-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[416px] -translate-x-1/2 rounded-2xl border-2 border-ink bg-paper/95 p-3 shadow-editorial backdrop-blur-sm"
    >
      <p className="text-[11px] font-medium leading-snug text-ink">{t.consentText}</p>
      <div className="mt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => choose('denied')}
          className="rounded-xl border-[1.5px] border-ink/30 bg-white px-2.5 py-1 text-[11px] font-bold text-inkMuted hover:text-ink"
        >
          {t.consentDecline}
        </button>
        <button
          type="button"
          onClick={() => choose('granted')}
          className="rounded-xl border-[1.5px] border-ink bg-ink px-3 py-1 text-[11px] font-bold text-paper"
        >
          {t.consentAccept}
        </button>
      </div>
    </div>
  );
}
