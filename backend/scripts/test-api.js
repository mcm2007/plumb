import { buildServer } from '../src/server.js';
import { getDb } from '../src/db.js';
import { validatePuzzle } from '../src/validator.js';

async function runTests() {
  const app = await buildServer();
  const db = getDb();

  db.prepare("DELETE FROM submissions WHERE session_uuid LIKE 'test-session-%'").run();

  // 1. Health check
  const health = await app.inject({ method: 'GET', url: '/api/health' });
  if (health.statusCode !== 200 || !health.json().ok) {
    throw new Error('Health check failed');
  }

  // 2. Daily endpoint (5 rounds, escalating 2->3->4->5->6 layers, zero spoilers)
  const dailyRes = await app.inject({ method: 'GET', url: '/api/daily' });
  if (dailyRes.statusCode !== 200) throw new Error('GET /api/daily failed');
  const daily = dailyRes.json();
  if (daily.rounds.length !== 5) {
    throw new Error(`Expected 5 rounds, got ${daily.rounds.length}`);
  }
  const layerCounts = daily.rounds.map((r) => r.segments.length);
  if (layerCounts.join(',') !== '2,3,4,5,6') {
    throw new Error(`Expected 2,3,4,5,6 layers, got ${layerCounts.join(',')}`);
  }
  const hasSpoiler = daily.rounds.some(
    (r) =>
      r.fact !== undefined ||
      r.gem_segment_index !== undefined ||
      r.segments.some((s) => s.value !== undefined)
  );
  if (hasSpoiler) throw new Error('Spoiler leaked in GET /api/daily!');

  // 2b. English (?lang=en) localization check
  const dailyEn = (await app.inject({ method: 'GET', url: '/api/daily?lang=en' })).json();
  if (dailyEn.rounds[1].title !== 'Classic Cappuccino' || dailyEn.rounds[1].segments[0].label !== 'Milk Foam') {
    throw new Error(`English localization mismatch: ${JSON.stringify(dailyEn.rounds[1])}`);
  }

  // 3. Archive list & past date
  const archive = (await app.inject({ method: 'GET', url: '/api/archive' })).json();
  if (archive.puzzles.length < 7) {
    throw new Error(`Expected >= 7 seeded puzzles, got ${archive.puzzles.length}`);
  }
  const pastDate = archive.puzzles[archive.puzzles.length - 1].date;
  const pastRes = await app.inject({ method: 'GET', url: `/api/archive/${pastDate}` });
  if (pastRes.statusCode !== 200) throw new Error('GET /api/archive/:date failed');

  // 4. Submit all 5 rounds and verify /500 daily summary & Gem detection
  const sid = `test-session-${Date.now()}`;
  const submissions = [
    {
      round_id: 'r1',
      guesses: [
        { label: 'Oceanos e Mares', value: 70 },
        { label: 'Terra Firme', value: 30 },
      ],
    },
    {
      round_id: 'r2',
      guesses: [
        { label: 'Espuma', value: 35 },
        { label: 'Leite Vaporizado', value: 40 },
        { label: 'Expresso', value: 25 },
      ],
    },
    {
      round_id: 'r3',
      guesses: [
        { label: 'Ecrã OLED', value: 24 },
        { label: 'Processador e Memória', value: 33 },
        { label: 'Câmaras', value: 18 },
        { label: 'Bateria e Resto', value: 25 },
      ],
    },
    {
      round_id: 'r4',
      guesses: [
        { label: 'Duche e Banho', value: 34 },
        { label: 'Autoclismo', value: 26 },
        { label: 'Máquina da Roupa', value: 16 },
        { label: 'Torneiras', value: 14 },
        { label: 'Cozinha e Rega', value: 10 },
      ],
    },
    {
      round_id: 'r5',
      guesses: [
        { label: 'Oxigénio (O)', value: 65 },
        { label: 'Carbono (C)', value: 18 },
        { label: 'Hidrogénio (H)', value: 10 },
        { label: 'Azoto (N)', value: 3 },
        { label: 'Cálcio (Ca)', value: 2 },
        { label: 'Outros Minerais', value: 2 },
      ],
    },
  ];

  let lastResp = null;
  for (const sub of submissions) {
    lastResp = (
      await app.inject({
        method: 'POST',
        url: '/api/daily/submit',
        payload: {
          puzzle_date: daily.date,
          session_uuid: sid,
          ...sub,
        },
      })
    ).json();
  }

  if (
    lastResp.round.score !== 100 ||
    !lastResp.round.gem_hit ||
    lastResp.daily_summary?.total_score !== 499 ||
    lastResp.daily_summary?.max_score !== 500
  ) {
    throw new Error(`Unexpected R5/summary: ${JSON.stringify(lastResp)}`);
  }

  db.prepare('DELETE FROM submissions WHERE session_uuid = ?').run(sid);

  // 5. Validator rejects bad sums and unsafe SVGs
  const badSvg = {
    rounds: [1, 2, 3, 4, 5].map((n) => ({
      id: `r${n}`,
      difficulty: n <= 2 ? 'easy' : n === 3 ? 'medium' : n === 4 ? 'hard' : 'challenge',
      category: 'Cat',
      title: `Title ${n}`,
      object_id: 'unknown_obj',
      custom_svg: { inner_clip_path: '<script>alert(1)</script>' },
      material_style: 'solid',
      gem_segment_index: 0,
      fact: 'Uma frase valida e curta em portugues.',
      segments: [
        { label: 'A', value: 60, color: '#111111' },
        { label: 'B', value: 40, color: '#222222' },
      ],
    })),
  };
  if (validatePuzzle(badSvg, { fallbackInvalidSvg: false }).valid) {
    throw new Error('Validator accepted unsafe custom_svg in strict mode');
  }
  const fallbackCopy = structuredClone(badSvg);
  if (!validatePuzzle(fallbackCopy, { fallbackInvalidSvg: true }).valid) {
    throw new Error('Validator failed to fallback malformed custom_svg');
  }

  // 6. Analytics ingestion & summary
  const evRes = await app.inject({
    method: 'POST',
    url: '/api/analytics/event',
    payload: {
      event_name: 'page_view',
      session_uuid: sid,
      puzzle_date: daily.date,
      device_type: 'mobile',
      meta: { is_archive: false },
    },
  });
  if (evRes.statusCode !== 204) throw new Error(`Analytics event failed: ${evRes.statusCode}`);

  const summaryRes = await app.inject({ method: 'GET', url: '/api/analytics/summary?days=7' });
  if (summaryRes.statusCode !== 200) throw new Error('Analytics summary failed');
  const summaryData = summaryRes.json();
  if (summaryData.kpis.unique_players < 1 || summaryData.devices.mobile < 1) {
    throw new Error(`Unexpected analytics summary: ${JSON.stringify(summaryData)}`);
  }

  db.prepare('DELETE FROM analytics_events WHERE session_uuid = ?').run(sid);

  await app.close();
  console.log('ALL 5-ROUND (2->6 LAYERS) API, SCORING, GEM, ARCHIVE, VALIDATOR & ANALYTICS TESTS PASSED!');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
