import React from 'react';
import { ArrowRight, Sparkles, Trophy } from 'lucide-react';
import { getDict } from '../i18n.js';

export default function ResultCard({
  revealData,
  lang,
  isLastRound,
  onNext,
}) {
  if (!revealData) return null;

  const t = getDict(lang);
  const { score, tier, gem_hit, percentile, fact, source_note } = revealData;

  return (
    <div className="animate-card-up w-full rounded-2xl border-[2.5px] border-ink bg-white/95 p-3 shadow-editorial">
      {/* Top score & badges row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-baseline gap-0.5 rounded-xl border-2 border-ink bg-paper px-2.5 py-1">
            <span className="font-mono text-2xl font-extrabold leading-none text-ink tabular-nums">
              {score}
            </span>
            <span className="font-mono text-[11px] font-bold text-inkMuted">/100</span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold text-ink">
                {tier.emoji} {tier.label}
              </span>
              {gem_hit && (
                <span className="animate-gem-pop inline-flex items-center gap-0.5 rounded-full border border-cyan-800 bg-cyan-100 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-950">
                  <Sparkles className="h-2.5 w-2.5" />
                  💎 PLUMB
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-inkMuted">
              {t.betterThanPrefix} <strong className="text-ink tabular-nums">{percentile}%</strong> {t.betterThanSuffix}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="btn-editorial inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm"
        >
          {isLastRound ? (
            <>
              <Trophy className="h-4 w-4" />
              <span>{t.summary}</span>
            </>
          ) : (
            <>
              <span>{t.next}</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* 1-sentence memorable micro-fact */}
      <div className="mt-2 border-t border-ink/10 pt-2">
        <p className="text-xs font-medium leading-snug text-ink sm:text-[13px]">
          {fact}
        </p>
        {source_note && (
          <p className="mt-0.5 text-[10px] font-semibold text-inkMuted">
            {t.source}: {source_note}
          </p>
        )}
      </div>
    </div>
  );
}
