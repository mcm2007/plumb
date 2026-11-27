import React from 'react';
import { CalendarDays, Flame, HelpCircle } from 'lucide-react';
import { formatLocalizedDate } from '../api.js';
import { getDict } from '../i18n.js';

const DIFFICULTY_DOTS = {
  easy: 'bg-emerald-600',
  medium: 'bg-amber-500',
  hard: 'bg-orange-600',
  challenge: 'bg-rose-600',
};

export default function Header({
  puzzle,
  lang,
  onToggleLang,
  isArchiveMode,
  currentRoundIndex,
  roundResults,
  streak,
  onOpenArchive,
  onOpenHelp,
  onGoToday,
  showRoundMeta = true,
}) {
  const t = getDict(lang);
  const totalRounds = puzzle?.rounds?.length || 5;
  const round = puzzle?.rounds?.[currentRoundIndex];
  const diffDot = DIFFICULTY_DOTS[round?.difficulty] || DIFFICULTY_DOTS.easy;
  const layerCount = round?.segments?.length || 0;

  return (
    <header className="w-full shrink-0 px-4 pt-2.5 pb-1">
      {/* Top utility row */}
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <button
            type="button"
            onClick={isArchiveMode ? onGoToday : undefined}
            className="font-display text-2xl font-black tracking-tight text-ink leading-none hover:opacity-80"
            title={isArchiveMode ? t.backToTodayTitle : 'PLUMB'}
          >
            PLUMB
          </button>
          {puzzle && (
            <span className="font-mono text-[11px] font-bold text-inkMuted">
              #{puzzle.puzzle_number}
              {isArchiveMode && ` · ${formatLocalizedDate(puzzle.date, lang)}`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {streak.current > 0 && (
            <div
              className="flex items-center gap-1 rounded-full border-2 border-ink bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-ink"
              title={t.streakTitle(streak.current)}
            >
              <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-600" />
              <span className="font-mono tabular-nums">{streak.current}</span>
            </div>
          )}

          {/* Crisp PT / EN language toggle */}
          <button
            type="button"
            onClick={onToggleLang}
            className="flex h-8 items-center justify-center rounded-full border-2 border-ink bg-paper px-2 font-mono text-[11px] font-extrabold uppercase text-ink shadow-editorialSm transition-transform active:translate-y-0.5"
            aria-label={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
            title={lang === 'pt' ? 'Switch to English' : 'Mudar para Português'}
          >
            {lang === 'pt' ? 'PT' : 'EN'}
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-paper text-ink shadow-editorialSm transition-transform active:translate-y-0.5"
            aria-label={t.archiveAria}
            title={t.archiveTitle}
          >
            <CalendarDays className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-paper text-ink shadow-editorialSm transition-transform active:translate-y-0.5"
            aria-label={t.helpAria}
            title={t.helpAria}
          >
            <HelpCircle className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Round context bar: Category pill + layer count + 1/5 progress + Title */}
      {showRoundMeta && round && (
        <div className="mt-2 flex flex-col items-center text-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-paperDark px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              <span className={`h-1.5 w-1.5 rounded-full ${diffDot}`} />
              {round.category}
            </span>

            <span className="inline-flex items-center rounded-full border-[1.5px] border-ink/25 bg-white/80 px-2 py-0.5 font-mono text-[10px] font-bold text-ink">
              {t.layers(layerCount)}
            </span>

            {/* 1/5 Progress indicator */}
            <div className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-ink/20 bg-white/60 px-2 py-0.5">
              {puzzle.rounds.map((r, idx) => {
                const res = roundResults?.[r.id];
                const isCurrent = idx === currentRoundIndex;
                return (
                  <span
                    key={r.id}
                    className={[
                      'h-2 rounded-full transition-all duration-300',
                      isCurrent ? 'w-4 bg-ink' : res ? 'w-2 bg-emerald-600' : 'w-2 bg-ink/20',
                    ].join(' ')}
                  />
                );
              })}
              <span className="ml-1 font-mono text-[10px] font-bold text-inkMuted tabular-nums">
                {currentRoundIndex + 1}/{totalRounds}
              </span>
            </div>
          </div>

          <h1 className="mt-1 font-display text-xl font-extrabold leading-tight text-ink sm:text-2xl">
            {round.title}
          </h1>
        </div>
      )}
    </header>
  );
}
