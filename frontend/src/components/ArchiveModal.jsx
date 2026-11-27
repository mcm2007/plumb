import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, X } from 'lucide-react';
import { fetchArchiveList, formatLocalizedDate, loadAllProgress } from '../api.js';
import { getDict } from '../i18n.js';

export default function ArchiveModal({ isOpen, lang, currentDate, onSelectDate, onClose }) {
  const [loading, setLoading] = useState(false);
  const [puzzles, setPuzzles] = useState([]);
  const [error, setError] = useState('');
  const progress = loadAllProgress();
  const t = getDict(lang);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchArchiveList(lang)
      .then((data) => {
        if (!cancelled) setPuzzles(data.puzzles || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Error');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, lang]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-3 backdrop-blur-[2px] sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.archiveTitle}
        className="animate-card-up flex max-h-[82dvh] w-full max-w-md flex-col rounded-3xl border-[2.5px] border-ink bg-paper p-4 shadow-editorialLg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-ink/10 pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-ink" />
            <h2 className="font-display text-xl font-black text-ink">{t.archiveTitle}</h2>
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

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {loading && (
            <div className="py-10 text-center text-sm font-semibold text-inkMuted">
              {t.loadingArchive}
            </div>
          )}

          {error && (
            <div className="rounded-xl border-2 border-rose-700 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
              {error}
            </div>
          )}

          {!loading &&
            puzzles.map((item) => {
              const saved = progress[item.date];
              const isCompleted = saved?.completed;
              const isSelected = item.date === currentDate;
              const savedTotal = isCompleted
                ? Object.values(saved.results || {}).reduce((acc, r) => acc + (r.score || 0), 0)
                : null;
              const maxScore = (item.round_count || item.rounds?.length || 5) * 100;

              return (
                <button
                  key={item.date}
                  type="button"
                  onClick={() => {
                    onSelectDate(item.date, item.is_today);
                    onClose();
                  }}
                  className={[
                    'flex w-full items-center justify-between rounded-2xl border-2 border-ink p-3 text-left transition-all',
                    isSelected
                      ? 'bg-amber-100 shadow-editorialSm'
                      : 'bg-white hover:-translate-y-0.5 hover:shadow-editorialSm',
                  ].join(' ')}
                >
                  <div className="min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-ink">
                        #{item.puzzle_number}
                      </span>
                      <span className="text-xs font-semibold text-inkMuted">
                        {formatLocalizedDate(item.date, lang)}
                      </span>
                      {item.is_today && (
                        <span className="rounded-full bg-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-paper">
                          {t.todayBadge}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs font-medium text-inkMuted">
                      {item.rounds.map((r) => r.title).join(' · ')}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    {isCompleted ? (
                      <div className="inline-flex items-center gap-1 rounded-full border border-emerald-700 bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-extrabold text-emerald-900 tabular-nums">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{savedTotal}/{maxScore}</span>
                      </div>
                    ) : (
                      <span className="rounded-full border border-ink/25 bg-paper px-2.5 py-0.5 text-[11px] font-bold text-ink">
                        {t.play}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
}
