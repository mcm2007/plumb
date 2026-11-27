import Fastify from 'fastify';
import cors from '@fastify/cors';
import { initDb, getDb, getTodayIsoDate, getSqliteDriverName } from './db.js';
import {
  evaluateRound,
  computePercentile,
  getTotalTier,
} from './scoring.js';
import { localizeRound, localizeTier, normalizeLang } from './translationsEn.js';

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Strips spoilers (`value`, `fact`, `source_note`, `gem_segment_index`) before sending to the client.
 * Applies PT-PT or EN localization cleanly.
 */
function sanitizePuzzleForClient(puzzle, lang = 'pt') {
  return {
    date: puzzle.date,
    puzzle_number: puzzle.puzzle_number,
    lang,
    rounds: puzzle.rounds.map((rawRound) => {
      const round = localizeRound(rawRound, puzzle.puzzle_number, lang);
      return {
        id: round.id,
        difficulty: round.difficulty,
        category: round.category,
        title: round.title,
        object_id: round.object_id,
        custom_svg: round.custom_svg ?? null,
        material_style: round.material_style,
        segments: round.segments.map((seg, idx) => ({
          index: idx,
          label: seg.label,
          color: seg.color,
          texture: seg.texture || 'none',
        })),
      };
    }),
  };
}

function findPuzzleByDate(db, targetDate, { allowFallback = false } = {}) {
  const row = db
    .prepare("SELECT date, puzzle_number, data_json FROM puzzles WHERE date = ? AND status = 'published'")
    .get(targetDate);

  if (row) {
    return JSON.parse(row.data_json);
  }
  if (!allowFallback) return null;

  const allRows = db
    .prepare("SELECT date, puzzle_number, data_json FROM puzzles WHERE status = 'published' ORDER BY date DESC")
    .all();
  if (allRows.length === 0) return null;

  const daySeed = targetDate.split('-').reduce((acc, part) => acc * 31 + Number(part), 0);
  const picked = allRows[Math.abs(daySeed) % allRows.length];
  const parsed = JSON.parse(picked.data_json);
  return {
    ...parsed,
    date: targetDate,
  };
}

function getAllRoundScores(db, puzzleDate, roundId) {
  const rows = db
    .prepare('SELECT guesses_json FROM submissions WHERE puzzle_date = ?')
    .all(puzzleDate);
  const scores = [];
  for (const row of rows) {
    try {
      const data = JSON.parse(row.guesses_json);
      const rScore = data?.rounds?.[roundId]?.score;
      if (typeof rScore === 'number') scores.push(rScore);
    } catch {
      // ignore
    }
  }
  return scores;
}

function getAllTotalScores(db, puzzleDate, expectedRounds) {
  const rows = db
    .prepare('SELECT total_score, guesses_json FROM submissions WHERE puzzle_date = ?')
    .all(puzzleDate);
  const scores = [];
  for (const row of rows) {
    try {
      const data = JSON.parse(row.guesses_json);
      const completedCount = data?.rounds ? Object.keys(data.rounds).length : 0;
      if (completedCount >= expectedRounds) {
        scores.push(row.total_score);
      }
    } catch {
      // ignore
    }
  }
  return scores;
}

export async function buildServer() {
  initDb();

  const fastify = Fastify({ logger: true, trustProxy: true });

  const corsOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
    : true;
  await fastify.register(cors, { origin: corsOrigins });

  // Security headers + lightweight sliding-window rate limiter for POST endpoints (120 req/min/IP)
  const postHits = new Map();
  fastify.addHook('onSend', async (_req, reply, payload) => {
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    return payload;
  });

  fastify.addHook('onRequest', async (request, reply) => {
    if (request.method !== 'POST') return;
    const ip = request.ip || 'local';
    const now = Date.now();
    const windowStart = now - 60_000;
    const recent = (postHits.get(ip) || []).filter((ts) => ts > windowStart);
    if (recent.length >= 120) {
      return reply.code(429).send({ error: 'Demasiados pedidos. Tenta novamente dentro de momentos.' });
    }
    recent.push(now);
    postHits.set(ip, recent);
    if (postHits.size > 5000) postHits.clear();
  });

  fastify.get('/api/health', async () => {
    return { ok: true, driver: getSqliteDriverName(), date: getTodayIsoDate() };
  });

  // 1. GET /api/daily — Today's 5-round puzzle stripped of spoilers
  fastify.get('/api/daily', async (request, reply) => {
    const db = getDb();
    const today = getTodayIsoDate();
    const lang = normalizeLang(request.query?.lang);
    const puzzle = findPuzzleByDate(db, today, { allowFallback: true });
    if (!puzzle) {
      return reply.code(404).send({ error: 'Nenhum puzzle disponível para hoje.' });
    }
    return sanitizePuzzleForClient(puzzle, lang);
  });

  // 2. GET /api/archive — List of available puzzles
  fastify.get('/api/archive', async (request) => {
    const db = getDb();
    const today = getTodayIsoDate();
    const lang = normalizeLang(request.query?.lang);
    const rows = db
      .prepare("SELECT date, puzzle_number, data_json FROM puzzles WHERE status = 'published' ORDER BY date DESC")
      .all();

    return {
      today,
      lang,
      puzzles: rows.map((row) => {
        const parsed = JSON.parse(row.data_json);
        return {
          date: row.date,
          puzzle_number: row.puzzle_number,
          is_today: row.date === today,
          round_count: parsed.rounds.length,
          rounds: parsed.rounds.map((rawRound) => {
            const r = localizeRound(rawRound, row.puzzle_number, lang);
            return {
              id: r.id,
              difficulty: r.difficulty,
              category: r.category,
              title: r.title,
              object_id: r.object_id,
              layer_count: r.segments.length,
            };
          }),
        };
      }),
    };
  });

  // 3. GET /api/archive/:date — Past puzzle stripped of spoilers
  fastify.get('/api/archive/:date', async (request, reply) => {
    const { date } = request.params;
    const lang = normalizeLang(request.query?.lang);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return reply.code(400).send({ error: 'Formato de data inválido. Usa YYYY-MM-DD.' });
    }
    const db = getDb();
    const puzzle = findPuzzleByDate(db, date, { allowFallback: false });
    if (!puzzle) {
      return reply.code(404).send({ error: 'Puzzle não encontrado para esta data.' });
    }
    return sanitizePuzzleForClient(puzzle, lang);
  });

  // 4. POST /api/daily/submit — Per-round reveal OR full 5-round submission
  fastify.post('/api/daily/submit', async (request, reply) => {
    const body = request.body || {};
    const db = getDb();
    const lang = normalizeLang(body.lang);
    const puzzleDate = body.puzzle_date || getTodayIsoDate();
    const sessionUuid =
      typeof body.session_uuid === 'string' && body.session_uuid.trim()
        ? body.session_uuid.trim().slice(0, 80)
        : null;

    if (!sessionUuid) {
      return reply.code(400).send({ error: 'session_uuid obrigatório.' });
    }

    const puzzle = findPuzzleByDate(db, puzzleDate, { allowFallback: puzzleDate === getTodayIsoDate() });
    if (!puzzle) {
      return reply.code(404).send({ error: 'Puzzle não encontrado.' });
    }

    const totalRounds = puzzle.rounds.length;
    const maxScore = totalRounds * 100;

    const existing = db
      .prepare('SELECT id, total_score, guesses_json FROM submissions WHERE puzzle_date = ? AND session_uuid = ?')
      .get(puzzleDate, sessionUuid);

    let state = { rounds: {} };
    if (existing) {
      try {
        state = JSON.parse(existing.guesses_json) || { rounds: {} };
        if (!state.rounds) state.rounds = {};
      } catch {
        state = { rounds: {} };
      }
    }

    // Mode A: Single round reveal
    if (body.round_id) {
      const rawRound = puzzle.rounds.find((r) => r.id === body.round_id);
      if (!rawRound) {
        return reply.code(400).send({ error: `Ronda "${body.round_id}" inválida.` });
      }
      const round = localizeRound(rawRound, puzzle.puzzle_number, lang);
      const evaluation = evaluateRound(round, body.guesses);
      evaluation.tier = localizeTier(evaluation.tier, lang);

      state.rounds[round.id] = {
        score: evaluation.score,
        gem_hit: evaluation.gem_hit,
        guesses: body.guesses,
      };

      const totalScore = Object.values(state.rounds).reduce((acc, r) => acc + (r.score || 0), 0);
      const completedCount = Object.keys(state.rounds).length;

      if (existing) {
        db.prepare('UPDATE submissions SET total_score = ?, guesses_json = ? WHERE id = ?').run(
          totalScore,
          JSON.stringify(state),
          existing.id
        );
      } else {
        db.prepare(
          'INSERT INTO submissions (puzzle_date, session_uuid, total_score, guesses_json) VALUES (?, ?, ?, ?)'
        ).run(puzzleDate, sessionUuid, totalScore, JSON.stringify(state));
      }

      const roundScores = getAllRoundScores(db, puzzleDate, round.id);
      const roundPercentile = computePercentile(evaluation.score, roundScores);

      let dailySummary = null;
      if (completedCount >= totalRounds) {
        const allTotals = getAllTotalScores(db, puzzleDate, totalRounds);
        const dailyPercentile = computePercentile(totalScore, allTotals);
        dailySummary = {
          total_score: totalScore,
          max_score: maxScore,
          tier: localizeTier(getTotalTier(totalScore, totalRounds), lang),
          percentile: dailyPercentile,
          players_today: allTotals.length,
        };
      }

      return {
        puzzle_date: puzzleDate,
        puzzle_number: puzzle.puzzle_number,
        round: {
          ...evaluation,
          percentile: roundPercentile,
          players_count: roundScores.length,
        },
        daily_summary: dailySummary,
      };
    }

    // Mode B: Full 5-round submission
    if (Array.isArray(body.rounds) && body.rounds.length > 0) {
      const evaluatedRounds = [];
      let totalScore = 0;

      for (const entry of body.rounds) {
        const rawRound = puzzle.rounds.find((r) => r.id === entry.round_id);
        if (!rawRound) continue;
        const round = localizeRound(rawRound, puzzle.puzzle_number, lang);
        const evaluation = evaluateRound(round, entry.guesses);
        evaluation.tier = localizeTier(evaluation.tier, lang);
        totalScore += evaluation.score;
        state.rounds[round.id] = {
          score: evaluation.score,
          gem_hit: evaluation.gem_hit,
          guesses: entry.guesses,
        };
        evaluatedRounds.push(evaluation);
      }

      if (existing) {
        db.prepare('UPDATE submissions SET total_score = ?, guesses_json = ? WHERE id = ?').run(
          totalScore,
          JSON.stringify(state),
          existing.id
        );
      } else {
        db.prepare(
          'INSERT INTO submissions (puzzle_date, session_uuid, total_score, guesses_json) VALUES (?, ?, ?, ?)'
        ).run(puzzleDate, sessionUuid, totalScore, JSON.stringify(state));
      }

      const enrichedRounds = evaluatedRounds.map((ev) => {
        const roundScores = getAllRoundScores(db, puzzleDate, ev.round_id);
        return {
          ...ev,
          percentile: computePercentile(ev.score, roundScores),
          players_count: roundScores.length,
        };
      });

      const allTotals = getAllTotalScores(db, puzzleDate, totalRounds);
      const dailyPercentile = computePercentile(totalScore, allTotals);

      return {
        puzzle_date: puzzleDate,
        puzzle_number: puzzle.puzzle_number,
        rounds: enrichedRounds,
        daily_summary: {
          total_score: totalScore,
          max_score: maxScore,
          tier: localizeTier(getTotalTier(totalScore, totalRounds), lang),
          percentile: dailyPercentile,
          players_today: allTotals.length,
        },
      };
    }

    return reply.code(400).send({ error: 'Envia round_id + guesses ou rounds[].' });
  });

  // --- Privacy-friendly Self-Hosted Analytics ---
  const ALLOWED_EVENTS = new Set([
    'page_view',
    'round_started',
    'round_submitted',
    'daily_completed',
    'share_clicked',
    'archive_opened',
    'archive_selected',
    'help_opened',
  ]);

  // 5. POST /api/analytics/event — Fire-and-forget anonymous event ingestion
  fastify.post('/api/analytics/event', async (request, reply) => {
    const body = request.body || {};
    const eventName = typeof body.event_name === 'string' ? body.event_name.trim() : '';
    const sessionUuid =
      typeof body.session_uuid === 'string' && body.session_uuid.trim()
        ? body.session_uuid.trim().slice(0, 80)
        : null;

    if (!ALLOWED_EVENTS.has(eventName) || !sessionUuid) {
      return reply.code(400).send({ error: 'Evento ou session_uuid inválido.' });
    }

    const puzzleDate =
      typeof body.puzzle_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.puzzle_date)
        ? body.puzzle_date
        : null;
    const roundId =
      typeof body.round_id === 'string' ? body.round_id.trim().slice(0, 16) : null;
    const deviceType = body.device_type === 'mobile' || body.device_type === 'desktop'
      ? body.device_type
      : 'unknown';
    const referrer =
      typeof body.referrer === 'string' ? body.referrer.trim().slice(0, 120) : null;
    const meta = body.meta && typeof body.meta === 'object' ? JSON.stringify(body.meta).slice(0, 500) : null;

    const db = getDb();
    db.prepare(`
      INSERT INTO analytics_events (event_name, session_uuid, puzzle_date, round_id, device_type, referrer, meta_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(eventName, sessionUuid, puzzleDate, roundId, deviceType, referrer, meta);

    return reply.code(204).send();
  });

  // 6. GET /api/analytics/summary — Product KPIs, Funnel, Device Split & Retention
  fastify.get('/api/analytics/summary', async (request, reply) => {
    const requiredToken = process.env.ANALYTICS_TOKEN;
    if (requiredToken) {
      const provided = request.headers['x-analytics-token'] || request.query?.token;
      if (provided !== requiredToken) {
        return reply.code(401).send({ error: 'Token de analytics inválido.' });
      }
    }

    const days = Math.max(1, Math.min(90, Number(request.query?.days) || 14));
    const db = getDb();
    const today = getTodayIsoDate();
    const sinceExpr = `datetime('now', '-${days} days')`;

    const totalSessionsRow = db
      .prepare(`SELECT COUNT(DISTINCT session_uuid) as cnt FROM analytics_events WHERE created_at >= ${sinceExpr}`)
      .get();

    const dauTodayRow = db
      .prepare("SELECT COUNT(DISTINCT session_uuid) as cnt FROM analytics_events WHERE date(created_at) = date('now')")
      .get();

    const returningRow = db
      .prepare(`
        SELECT COUNT(*) as cnt FROM (
          SELECT session_uuid
          FROM analytics_events
          WHERE created_at >= ${sinceExpr}
          GROUP BY session_uuid
          HAVING COUNT(DISTINCT date(created_at)) >= 2
        )
      `)
      .get();

    const deviceRows = db
      .prepare(`
        SELECT device_type, COUNT(DISTINCT session_uuid) as sessions
        FROM analytics_events
        WHERE created_at >= ${sinceExpr} AND device_type IN ('mobile', 'desktop')
        GROUP BY device_type
      `)
      .all();

    const devices = { mobile: 0, desktop: 0 };
    for (const r of deviceRows) {
      if (r.device_type === 'mobile' || r.device_type === 'desktop') {
        devices[r.device_type] = r.sessions;
      }
    }

    // Funnel: distinct sessions reaching each stage
    const countEventSessions = (eventName, roundId = null) => {
      if (roundId) {
        return (
          db
            .prepare(
              `SELECT COUNT(DISTINCT session_uuid) as cnt FROM analytics_events WHERE event_name = ? AND round_id = ? AND created_at >= ${sinceExpr}`
            )
            .get(eventName, roundId)?.cnt || 0
        );
      }
      return (
        db
          .prepare(
            `SELECT COUNT(DISTINCT session_uuid) as cnt FROM analytics_events WHERE event_name = ? AND created_at >= ${sinceExpr}`
          )
          .get(eventName)?.cnt || 0
      );
    };

    const funnel = [
      { stage: 'Visitas', key: 'page_view', sessions: countEventSessions('page_view') },
      { stage: 'Ronda 1', key: 'r1', sessions: countEventSessions('round_submitted', 'r1') },
      { stage: 'Ronda 2', key: 'r2', sessions: countEventSessions('round_submitted', 'r2') },
      { stage: 'Ronda 3', key: 'r3', sessions: countEventSessions('round_submitted', 'r3') },
      { stage: 'Ronda 4', key: 'r4', sessions: countEventSessions('round_submitted', 'r4') },
      { stage: 'Ronda 5', key: 'r5', sessions: countEventSessions('round_submitted', 'r5') },
      { stage: 'Completo', key: 'daily_completed', sessions: countEventSessions('daily_completed') },
      { stage: 'Partilha', key: 'share_clicked', sessions: countEventSessions('share_clicked') },
    ];

    // Average duration & score from round_submitted meta
    const submittedRows = db
      .prepare(
        `SELECT round_id, meta_json FROM analytics_events WHERE event_name = 'round_submitted' AND created_at >= ${sinceExpr}`
      )
      .all();

    let totalDurationMs = 0;
    let durationCount = 0;
    let totalRoundScore = 0;
    let scoreCount = 0;
    let gemHits = 0;
    for (const row of submittedRows) {
      try {
        const m = JSON.parse(row.meta_json || '{}');
        if (typeof m.duration_ms === 'number' && m.duration_ms > 0 && m.duration_ms < 600000) {
          totalDurationMs += m.duration_ms;
          durationCount += 1;
        }
        if (typeof m.score === 'number') {
          totalRoundScore += m.score;
          scoreCount += 1;
        }
        if (m.gem_hit) gemHits += 1;
      } catch {
        // ignore
      }
    }

    // Daily timeline
    const timelineRows = db
      .prepare(`
        SELECT
          date(created_at) as day,
          COUNT(DISTINCT session_uuid) as players,
          COUNT(DISTINCT CASE WHEN event_name = 'daily_completed' THEN session_uuid END) as completions,
          COUNT(DISTINCT CASE WHEN event_name = 'share_clicked' THEN session_uuid END) as shares
        FROM analytics_events
        WHERE created_at >= ${sinceExpr}
        GROUP BY date(created_at)
        ORDER BY day DESC
      `)
      .all();

    const totalSessions = totalSessionsRow?.cnt || 0;
    const completedSessions = funnel.find((f) => f.key === 'daily_completed')?.sessions || 0;
    const shareSessions = funnel.find((f) => f.key === 'share_clicked')?.sessions || 0;
    const totalDeviceSessions = devices.mobile + devices.desktop;

    return {
      window_days: days,
      today,
      kpis: {
        dau_today: dauTodayRow?.cnt || 0,
        unique_players: totalSessions,
        returning_players: returningRow?.cnt || 0,
        completion_rate_pct: totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0,
        share_rate_pct: completedSessions > 0 ? Math.round((shareSessions / completedSessions) * 100) : 0,
        avg_round_seconds: durationCount > 0 ? Math.round(totalDurationMs / durationCount / 1000) : 0,
        avg_round_score: scoreCount > 0 ? Math.round(totalRoundScore / scoreCount) : 0,
        gem_hit_rate_pct: scoreCount > 0 ? Math.round((gemHits / scoreCount) * 100) : 0,
      },
      devices: {
        mobile: devices.mobile,
        desktop: devices.desktop,
        mobile_pct: totalDeviceSessions > 0 ? Math.round((devices.mobile / totalDeviceSessions) * 100) : 0,
        desktop_pct: totalDeviceSessions > 0 ? Math.round((devices.desktop / totalDeviceSessions) * 100) : 0,
      },
      funnel,
      timeline: timelineRows,
    };
  });

  return fastify;
}

const isMain =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());
if (isMain) {
  const server = await buildServer();
  try {
    await server.listen({ port: PORT, host: HOST });
    console.log(`PLUMB API ready on http://${HOST}:${PORT} (SQLite: ${getSqliteDriverName()})`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
}
