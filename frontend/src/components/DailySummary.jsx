import React, { useState } from 'react';
import { CalendarDays, Check, Flame, RotateCcw, Share2, Sparkles } from 'lucide-react';
import { formatPortugueseDate } from '../api.js';
import { trackEvent } from '../analytics.js';

function getTierMeta(total, roundCount = 5) {
  const avg = total / Math.max(1, roundCount);
  if (avg >= 95) return { emoji: '💎', label: 'Plumb Absoluto' };
  if (avg >= 85) return { emoji: '🟢', label: 'Calibrado' };
  if (avg >= 70) return { emoji: '🟡', label: 'Próximo' };
  return { emoji: '🔴', label: 'Desequilibrado' };
}

function buildBarEmoji(score) {
  const filled = Math.max(1, Math.min(5, Math.round(score / 20)));
  return '█'.repeat(filled) + '░'.repeat(5 - filled);
}

export default function DailySummary({
  puzzle,
  roundResults,
  dailySummary,
  streak,
  isArchiveMode,
  onOpenArchive,
  onGoToday,
  onReplayReview,
}) {
  const [copied, setCopied] = useState(false);

  const rounds = puzzle.rounds.map((r) => ({
    round: r,
    result: roundResults[r.id],
  }));

  const maxScore = rounds.length * 100;
  const totalScore = rounds.reduce((acc, item) => acc + (item.result?.score || 0), 0);
  const gemsCount = rounds.filter((item) => item.result?.gem_hit).length;
  const totalTier = getTierMeta(totalScore, rounds.length);
  const percentile = dailySummary?.percentile ?? null;

  const generateShareText = () => {
    const lines = [
      `PLUMB #${puzzle.puzzle_number} — ${totalScore}/${maxScore} ${totalTier.emoji}`,
      '',
      ...rounds.map((item, idx) => {
        const res = item.result;
        if (!res) return `R${idx + 1}: —`;
        const gemTag = res.gem_hit ? ' 💎' : '';
        return `R${idx + 1} (${item.round.segments.length}c) ${res.tier.emoji} ${buildBarEmoji(res.score)} ${res.score}${gemTag}`;
      }),
      '',
    ];
    if (percentile !== null) {
      lines.push(`Melhor do que ${percentile}% dos jogadores hoje`);
    }
    const url = typeof window !== 'undefined' ? window.location.origin : 'https://plumb.game';
    lines.push(url);
    return lines.join('\n');
  };

  const handleShare = async () => {
    const text = generateShareText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      trackEvent('share_clicked', {
        puzzleDate: puzzle.date,
        meta: { total_score: totalScore, max_score: maxScore, gems: gemsCount },
      });
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="animate-card-up mx-auto flex h-full w-full max-w-md flex-col justify-between overflow-y-auto px-4 pb-5 pt-2">
      <div className="space-y-3">
        {/* Hero Score Card */}
        <div className="rounded-3xl border-[2.5px] border-ink bg-white p-4 text-center shadow-editorial">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-ink/20 bg-paper px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-inkMuted">
            <span>PLUMB #{puzzle.puzzle_number}</span>
            <span>·</span>
            <span>{formatPortugueseDate(puzzle.date)}</span>
          </div>

          <div className="mt-2 flex items-baseline justify-center gap-1">
            <span className="font-display text-5xl font-black tracking-tight text-ink tabular-nums">
              {totalScore}
            </span>
            <span className="font-mono text-lg font-bold text-inkMuted">/{maxScore}</span>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-xs font-extrabold text-ink">
              {totalTier.emoji} {totalTier.label}
            </span>
            {gemsCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border-2 border-cyan-800 bg-cyan-100 px-2.5 py-0.5 text-xs font-extrabold text-cyan-950">
                <Sparkles className="h-3 w-3" />
                {gemsCount} {gemsCount === 1 ? 'Gema' : 'Gemas'} 💎
              </span>
            )}
          </div>

          {percentile !== null && (
            <p className="mt-2 text-xs font-semibold text-inkMuted">
              Melhor do que <strong className="text-ink">{percentile}%</strong> dos jogadores hoje
            </p>
          )}
        </div>

        {/* 3 Rounds Breakdown */}
        <div className="space-y-2">
          {rounds.map(({ round, result }, idx) => (
            <button
              key={round.id}
              type="button"
              onClick={() => onReplayReview(idx)}
              className="flex w-full items-center justify-between rounded-2xl border-2 border-ink bg-white/90 px-3.5 py-2.5 text-left shadow-editorialSm transition-transform hover:-translate-y-0.5"
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-inkMuted">
                  <span>Ronda {idx + 1}</span>
                  <span>·</span>
                  <span>{round.category}</span>
                </div>
                <div className="truncate font-display text-sm font-extrabold text-ink">
                  {round.title}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {result?.gem_hit && (
                  <span className="rounded-full border border-cyan-800 bg-cyan-100 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-950">
                    💎
                  </span>
                )}
                <span className="text-base">{result?.tier?.emoji || '—'}</span>
                <span className="font-mono text-sm font-extrabold text-ink tabular-nums">
                  {result?.score ?? 0}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Streak Stats Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl border-2 border-ink bg-paperDark/70 p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 font-mono text-lg font-extrabold text-ink tabular-nums">
              <Flame className="h-4 w-4 fill-amber-500 text-amber-600" />
              {streak.current}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Série</div>
          </div>
          <div className="rounded-2xl border-2 border-ink bg-paperDark/70 p-2.5 text-center">
            <div className="font-mono text-lg font-extrabold text-ink tabular-nums">
              {streak.best}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Melhor</div>
          </div>
          <div className="rounded-2xl border-2 border-ink bg-paperDark/70 p-2.5 text-center">
            <div className="font-mono text-lg font-extrabold text-ink tabular-nums">
              💎 {streak.totalGems}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-inkMuted">Gemas</div>
          </div>
        </div>
      </div>

      {/* Share & Navigation Actions */}
      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={handleShare}
          className="btn-editorial flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              <span>Resultado copiado (sem spoilers)!</span>
            </>
          ) : (
            <>
              <Share2 className="h-4 w-4" />
              <span>Partilhar Resultado</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenArchive}
            className="btn-editorial-light flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs"
          >
            <CalendarDays className="h-4 w-4" />
            <span>Explorar Arquivo</span>
          </button>

          {isArchiveMode ? (
            <button
              type="button"
              onClick={onGoToday}
              className="btn-editorial-light flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Puzzle de Hoje</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onReplayReview(0)}
              className="btn-editorial-light flex items-center justify-center gap-1.5 rounded-2xl py-2.5 text-xs"
            >
              <span>Rever Rondas</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
