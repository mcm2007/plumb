import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildEqualSegments,
  fetchArchivePuzzle,
  fetchDailyPuzzle,
  hasSeenIntro,
  loadDateProgress,
  loadStreak,
  markIntroSeen,
  recordDailyCompletion,
  saveDateProgress,
  submitRoundGuess,
} from './api.js';
import { initAnalytics, trackEvent } from './analytics.js';
import { detectInitialLang, getDict, saveLang } from './i18n.js';
import Header from './components/Header.jsx';
import PlumbContainer from './components/PlumbContainer.jsx';
import ResultCard from './components/ResultCard.jsx';
import DailySummary from './components/DailySummary.jsx';
import ArchiveModal from './components/ArchiveModal.jsx';
import HowToPlayModal from './components/HowToPlayModal.jsx';
import AnalyticsDashboard from './components/AnalyticsDashboard.jsx';
import ConsentBanner from './components/ConsentBanner.jsx';

export default function App() {
  const [lang, setLang] = useState(() => detectInitialLang());
  const t = getDict(lang);

  const [showAnalytics, setShowAnalytics] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('analytics') === '1';
  });
  const roundStartedAtRef = useRef(Date.now());
  const trackedPageViewRef = useRef(false);

  const [puzzle, setPuzzle] = useState(null);
  const [isArchiveMode, setIsArchiveMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentRoundIdx, setCurrentRoundIdx] = useState(0);
  const [segmentsByRound, setSegmentsByRound] = useState({});
  const [submittedByRound, setSubmittedByRound] = useState({});
  const [resultsByRound, setResultsByRound] = useState({});
  const [dailySummary, setDailySummary] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [streak, setStreak] = useState(() => loadStreak());
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const hydratePuzzle = useCallback((loadedPuzzle, archiveFlag, { preserveCurrentValues = false } = {}) => {
    setPuzzle(loadedPuzzle);
    setIsArchiveMode(archiveFlag);

    const saved = loadDateProgress(loadedPuzzle.date);

    setSegmentsByRound((prev) => {
      const next = {};
      loadedPuzzle.rounds.forEach((r) => {
        const existingVals = preserveCurrentValues ? prev[r.id] : saved?.guesses?.[r.id];
        if (existingVals && existingVals.length === r.segments.length) {
          // Keep numeric values while updating localized labels cleanly
          next[r.id] = r.segments.map((seg, idx) => ({
            ...seg,
            value: existingVals[idx]?.value ?? Math.round(100 / r.segments.length),
          }));
        } else {
          next[r.id] = buildEqualSegments(r.segments);
        }
      });
      return next;
    });

    if (!preserveCurrentValues) {
      setSubmittedByRound(saved?.guesses || {});
      setResultsByRound(saved?.results || {});
      setDailySummary(saved?.dailySummary || null);

      if (saved?.completed) {
        setShowSummary(true);
        setCurrentRoundIdx(0);
      } else {
        const firstUnplayed = loadedPuzzle.rounds.findIndex((r) => !saved?.results?.[r.id]);
        setCurrentRoundIdx(firstUnplayed === -1 ? 0 : firstUnplayed);
        setShowSummary(false);
      }
    }
  }, []);

  const loadToday = useCallback(
    async (targetLang = lang, opts = {}) => {
      if (!opts.preserveCurrentValues) setLoading(true);
      setError('');
      try {
        const data = await fetchDailyPuzzle(targetLang);
        hydratePuzzle(data, false, opts);
      } catch (err) {
        setError(err.message || 'Connection error.');
      } finally {
        if (!opts.preserveCurrentValues) setLoading(false);
      }
    },
    [hydratePuzzle, lang]
  );

  const loadArchiveDate = useCallback(
    async (date, isToday, targetLang = lang, opts = {}) => {
      if (isToday) {
        return loadToday(targetLang, opts);
      }
      if (!opts.preserveCurrentValues) setLoading(true);
      setError('');
      try {
        const data = await fetchArchivePuzzle(date, targetLang);
        hydratePuzzle(data, true, opts);
      } catch (err) {
        setError(err.message || 'Error loading puzzle.');
      } finally {
        if (!opts.preserveCurrentValues) setLoading(false);
      }
    },
    [hydratePuzzle, loadToday, lang]
  );

  const handleToggleLang = useCallback(() => {
    const nextLang = lang === 'pt' ? 'en' : 'pt';
    setLang(nextLang);
    saveLang(nextLang);
    if (puzzle) {
      if (isArchiveMode) {
        loadArchiveDate(puzzle.date, false, nextLang, { preserveCurrentValues: true });
      } else {
        loadToday(nextLang, { preserveCurrentValues: true });
      }
    }
  }, [lang, puzzle, isArchiveMode, loadArchiveDate, loadToday]);

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    if (!showAnalytics) {
      loadToday(lang);
    }
    // Only run on initial mount or exiting analytics
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showAnalytics]);

  const currentRound = useMemo(
    () => puzzle?.rounds?.[currentRoundIdx] || null,
    [puzzle, currentRoundIdx]
  );

  useEffect(() => {
    if (!puzzle || showAnalytics || trackedPageViewRef.current) return;
    trackedPageViewRef.current = true;
    trackEvent('page_view', {
      puzzleDate: puzzle.date,
      meta: { is_archive: isArchiveMode, lang },
    });
  }, [puzzle, isArchiveMode, showAnalytics, lang]);

  const currentReveal = currentRound ? resultsByRound[currentRound.id] || null : null;
  const isRevealed = Boolean(currentReveal);

  useEffect(() => {
    if (!puzzle || !currentRound || showSummary || isRevealed || showAnalytics) return;
    roundStartedAtRef.current = Date.now();
    trackEvent('round_started', {
      puzzleDate: puzzle.date,
      roundId: currentRound.id,
      meta: { layers: currentRound.segments.length, lang },
    });
  }, [puzzle, currentRound, showSummary, isRevealed, showAnalytics, lang]);

  const currentSegments = currentRound ? segmentsByRound[currentRound.id] || [] : [];
  const currentSubmitted = currentRound ? submittedByRound[currentRound.id] || null : null;

  const handleChangeSegments = (nextSegments) => {
    if (!currentRound || isRevealed) return;
    setSegmentsByRound((prev) => ({
      ...prev,
      [currentRound.id]: nextSegments,
    }));
  };

  const handleConfirm = async () => {
    if (!puzzle || !currentRound || isRevealed || submitting) return;
    setSubmitting(true);
    setError('');

    const guessPayload = currentSegments.map((s, idx) => ({
      index: Number.isInteger(s.index) ? s.index : idx,
      label: s.label,
      value: s.value,
    }));

    try {
      const resp = await submitRoundGuess({
        puzzleDate: puzzle.date,
        roundId: currentRound.id,
        guesses: guessPayload,
        lang,
      });

      const nextSubmitted = {
        ...submittedByRound,
        [currentRound.id]: currentSegments,
      };
      const nextResults = {
        ...resultsByRound,
        [currentRound.id]: resp.round,
      };
      const nextSummary = resp.daily_summary || dailySummary;
      const allDone = puzzle.rounds.every((r) => Boolean(nextResults[r.id]));

      setSubmittedByRound(nextSubmitted);
      setResultsByRound(nextResults);
      if (nextSummary) setDailySummary(nextSummary);

      saveDateProgress(puzzle.date, {
        guesses: nextSubmitted,
        results: nextResults,
        dailySummary: nextSummary,
        completed: allDone,
      });

      const durationMs = Math.max(0, Date.now() - roundStartedAtRef.current);
      trackEvent('round_submitted', {
        puzzleDate: puzzle.date,
        roundId: currentRound.id,
        meta: {
          score: resp.round.score,
          gem_hit: resp.round.gem_hit,
          duration_ms: durationMs,
          layers: currentRound.segments.length,
          lang,
        },
      });

      if (allDone) {
        const gemsEarned = Object.values(nextResults).filter((r) => r.gem_hit).length;
        const totalScore = Object.values(nextResults).reduce((acc, r) => acc + (r.score || 0), 0);
        const updatedStreak = recordDailyCompletion(puzzle.date, gemsEarned, !isArchiveMode);
        setStreak(updatedStreak);
        trackEvent('daily_completed', {
          puzzleDate: puzzle.date,
          meta: { total_score: totalScore, gems: gemsEarned, is_archive: isArchiveMode, lang },
        });
      }

      if (!hasSeenIntro()) {
        markIntroSeen();
      }
    } catch (err) {
      setError(err.message || 'Error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!puzzle) return;
    const isLast = currentRoundIdx >= puzzle.rounds.length - 1;
    if (isLast) {
      setShowSummary(true);
    } else {
      setCurrentRoundIdx((i) => i + 1);
    }
  };

  if (showAnalytics) {
    return (
      <AnalyticsDashboard
        onExit={() => {
          const url = new URL(window.location.href);
          url.searchParams.delete('analytics');
          window.history.replaceState({}, '', url.toString());
          setShowAnalytics(false);
        }}
      />
    );
  }

  return (
    <div className="mx-auto flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-paper/70 sm:border-x-2 sm:border-ink/10">
      <Header
        puzzle={puzzle}
        lang={lang}
        onToggleLang={handleToggleLang}
        isArchiveMode={isArchiveMode}
        currentRoundIndex={currentRoundIdx}
        roundResults={resultsByRound}
        streak={streak}
        onOpenArchive={() => {
          setArchiveOpen(true);
          trackEvent('archive_opened', { puzzleDate: puzzle?.date, meta: { lang } });
        }}
        onOpenHelp={() => {
          setHelpOpen(true);
          trackEvent('help_opened', { puzzleDate: puzzle?.date, meta: { lang } });
        }}
        onGoToday={() => loadToday(lang)}
        showRoundMeta={!showSummary && !loading && Boolean(currentRound)}
      />

      {loading ? (
        <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="animate-gentle-float flex h-16 w-16 items-center justify-center rounded-2xl border-[2.5px] border-ink bg-white font-display text-3xl font-black shadow-editorial">
            P
          </div>
          <p className="mt-4 text-sm font-bold text-inkMuted">{t.loadingPuzzle}</p>
        </main>
      ) : error && !puzzle ? (
        <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-editorial">
            <p className="font-display text-lg font-extrabold text-ink">{t.errorTitle}</p>
            <p className="mt-1 text-xs font-medium text-inkMuted">{error}</p>
            <button
              type="button"
              onClick={() => loadToday(lang)}
              className="btn-editorial mt-4 rounded-xl px-4 py-2 text-xs"
            >
              {t.tryAgain}
            </button>
          </div>
        </main>
      ) : showSummary && puzzle ? (
        <main className="min-h-0 flex-1 overflow-hidden">
          <DailySummary
            puzzle={puzzle}
            lang={lang}
            roundResults={resultsByRound}
            dailySummary={dailySummary}
            streak={streak}
            isArchiveMode={isArchiveMode}
            onOpenArchive={() => setArchiveOpen(true)}
            onGoToday={() => loadToday(lang)}
            onReplayReview={(idx) => {
              setCurrentRoundIdx(idx);
              setShowSummary(false);
            }}
          />
        </main>
      ) : (
        <>
          <main className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-1">
            {currentRound && (
              <PlumbContainer
                key={`${puzzle.date}-${currentRound.id}`}
                round={currentRound}
                segments={currentSegments}
                onChangeSegments={handleChangeSegments}
                revealed={isRevealed}
                revealData={currentReveal}
                submittedGuessSegments={currentSubmitted}
              />
            )}
          </main>

          <footer className="w-full shrink-0 px-4 pb-4 pt-1">
            {error && (
              <p className="mb-2 text-center text-xs font-bold text-rose-700">{error}</p>
            )}

            {isRevealed ? (
              <ResultCard
                revealData={currentReveal}
                lang={lang}
                isLastRound={currentRoundIdx >= (puzzle?.rounds?.length || 5) - 1}
                onNext={handleNext}
              />
            ) : (
              <div className="space-y-1.5">
                <p className="text-center text-[11px] font-semibold text-inkMuted">
                  {t.dragHintPrefix} <span className="font-mono font-bold text-ink">100%</span>
                </p>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting}
                  className="btn-editorial flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base disabled:opacity-60"
                >
                  {submitting ? t.measuring : t.confirm}
                </button>
              </div>
            )}
          </footer>
        </>
      )}

      <ArchiveModal
        isOpen={archiveOpen}
        lang={lang}
        currentDate={puzzle?.date}
        onSelectDate={(date, isToday) => {
          trackEvent('archive_selected', { puzzleDate: date, meta: { is_today: isToday, lang } });
          loadArchiveDate(date, isToday, lang);
        }}
        onClose={() => setArchiveOpen(false)}
      />

      <HowToPlayModal
        isOpen={helpOpen}
        lang={lang}
        onClose={() => {
          markIntroSeen();
          setHelpOpen(false);
        }}
      />

      <ConsentBanner lang={lang} />
    </div>
  );
}
