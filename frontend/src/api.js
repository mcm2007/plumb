/**
 * PLUMB Frontend API Client & localStorage Persistence
 * Stores anonymous session_uuid, daily progress per date, and player streak.
 */

const STORAGE_KEYS = {
  SESSION_UUID: 'plumb_session_uuid_v1',
  PROGRESS: 'plumb_progress_v2',
  STREAK: 'plumb_streak_v2',
  SEEN_INTRO: 'plumb_seen_intro_v1',
};

function generateUuid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'plumb-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

export function getSessionUuid() {
  let id = localStorage.getItem(STORAGE_KEYS.SESSION_UUID);
  if (!id) {
    id = generateUuid();
    localStorage.setItem(STORAGE_KEYS.SESSION_UUID, id);
  }
  return id;
}

export function hasSeenIntro() {
  return localStorage.getItem(STORAGE_KEYS.SEEN_INTRO) === '1';
}

export function markIntroSeen() {
  localStorage.setItem(STORAGE_KEYS.SEEN_INTRO, '1');
}

export function loadAllProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PROGRESS) || '{}');
  } catch {
    return {};
  }
}

export function loadDateProgress(date) {
  const all = loadAllProgress();
  return all[date] || null;
}

export function saveDateProgress(date, entry) {
  const all = loadAllProgress();
  all[date] = entry;
  localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(all));
}

export function loadStreak() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.STREAK) || 'null');
    if (raw && typeof raw.current === 'number') return raw;
  } catch {
    // ignore
  }
  return { current: 0, best: 0, lastCompletedDate: null, totalPlayed: 0, totalGems: 0 };
}

function daysBetweenIso(a, b) {
  if (!a || !b) return 999;
  const da = new Date(a + 'T00:00:00Z');
  const db = new Date(b + 'T00:00:00Z');
  return Math.round((db - da) / (1000 * 60 * 60 * 24));
}

export function recordDailyCompletion(date, gemsEarned, isToday = true) {
  const streak = loadStreak();
  if (streak.lastCompletedDate === date) {
    return streak;
  }

  let nextCurrent = streak.current;
  if (isToday) {
    const diff = daysBetweenIso(streak.lastCompletedDate, date);
    if (diff === 1) {
      nextCurrent = streak.current + 1;
    } else if (diff > 1 || !streak.lastCompletedDate) {
      nextCurrent = 1;
    }
  }

  const updated = {
    current: nextCurrent,
    best: Math.max(streak.best || 0, nextCurrent),
    lastCompletedDate: isToday ? date : streak.lastCompletedDate,
    totalPlayed: (streak.totalPlayed || 0) + 1,
    totalGems: (streak.totalGems || 0) + (gemsEarned || 0),
  };
  localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(updated));
  return updated;
}

// --- Backend API calls ---

export async function fetchDailyPuzzle(lang = 'pt') {
  const res = await fetch(`/api/daily?lang=${encodeURIComponent(lang)}`);
  if (!res.ok) throw new Error(lang === 'en' ? 'Could not load today’s puzzle.' : 'Não foi possível carregar o puzzle de hoje.');
  return res.json();
}

export async function fetchArchiveList(lang = 'pt') {
  const res = await fetch(`/api/archive?lang=${encodeURIComponent(lang)}`);
  if (!res.ok) throw new Error(lang === 'en' ? 'Could not load archive.' : 'Não foi possível carregar o arquivo.');
  return res.json();
}

export async function fetchArchivePuzzle(date, lang = 'pt') {
  const res = await fetch(`/api/archive/${encodeURIComponent(date)}?lang=${encodeURIComponent(lang)}`);
  if (!res.ok) throw new Error(lang === 'en' ? 'Puzzle not found.' : 'Puzzle não encontrado.');
  return res.json();
}

export async function submitRoundGuess({ puzzleDate, roundId, guesses, lang = 'pt' }) {
  const res = await fetch('/api/daily/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      puzzle_date: puzzleDate,
      session_uuid: getSessionUuid(),
      round_id: roundId,
      guesses,
      lang,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || (lang === 'en' ? 'Failed to submit guess.' : 'Erro ao submeter palpite.'));
  }
  return res.json();
}

export function buildEqualSegments(segments) {
  const n = segments.length;
  const base = Math.floor(100 / n);
  const rem = 100 - base * n;
  return segments.map((seg, idx) => ({
    ...seg,
    index: Number.isInteger(seg.index) ? seg.index : idx,
    value: base + (idx < rem ? 1 : 0),
  }));
}

export function formatLocalizedDate(isoDate, lang = 'pt') {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const monthsPt = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const months = lang === 'en' ? monthsEn : monthsPt;
  return `${d} ${months[(m || 1) - 1]} ${y}`;
}

export const formatPortugueseDate = formatLocalizedDate;
