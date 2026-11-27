#!/usr/bin/env node
/**
 * PLUMB AI Puzzle & Dynamic SVG Generator CLI Worker
 *
 * Usage:
 *   LLM_API_KEY=... LLM_API_URL=https://api.openai.com/v1/chat/completions LLM_MODEL=gpt-4o-mini \
 *     node scripts/generate-puzzles.js --days 3 --start-date 2026-12-01
 *
 * Flags:
 *   --days <N>           Number of daily puzzles to generate (default: 1)
 *   --start-date <ISO>   Starting YYYY-MM-DD date (default: tomorrow)
 *   --dry-run            Validate & print JSON without writing to SQLite
 */

import { initDb, getDb, getTodayIsoDate } from '../src/db.js';
import { CURATED_OBJECT_IDS, validatePuzzle } from '../src/validator.js';

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const idx = args.indexOf(name);
  if (idx !== -1 && args[idx + 1]) return args[idx + 1];
  return fallback;
}
const DRY_RUN = args.includes('--dry-run');
const DAYS = Math.max(1, Math.min(14, Number(getArg('--days', '1'))));

function addDays(isoDate, delta) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

const START_DATE = getArg('--start-date', addDays(getTodayIsoDate(), 1));
const API_URL = process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions';
const API_KEY = process.env.LLM_API_KEY || '';
const MODEL = process.env.LLM_MODEL || 'gpt-4o-mini';

const SYSTEM_PROMPT = `És o editor-chefe de conteúdo do jogo diário PLUMB (em Português de Portugal, PT-PT).
O espírito do jogo é inspirado no Farflung: curioso, quotidiano-a-surpreendente, tátil, rigoroso e nunca aborrecido.
Cada puzzle diário tem EXATAMENTE 5 rondas com dificuldade e número de camadas crescentes:
- r1: difficulty="easy", 2 segmentos (1 divisória)
- r2: difficulty="easy", 3 segmentos (2 divisórias)
- r3: difficulty="medium", 4 segmentos (3 divisórias)
- r4: difficulty="hard", 5 segmentos (4 divisórias)
- r5: difficulty="challenge", 6 segmentos (5 divisórias)

REGRAS ESTRITAS:
1. Os valores inteiros dos segmentos de cada ronda somam EXATAMENTE 100.
2. Cada valor inteiro deve estar entre 1 e 95.
3. Cada ronda tem um "gem_segment_index" (0..segments.length-1) apontando para a camada mais contraintuitiva ou surpreendente.
4. "fact" tem de ser uma única frase memorável em PT-PT com NO MÁXIMO 140 caracteres.
5. "material_style" deve ser um de: "liquid", "gas", "solid", "tech".
6. "texture" em cada segmento deve ser um de: "none", "foam_bubbles", "gas_particles", "grain", "dots", "stripes", "grid".
7. "object_id" deve ser um dos objetos curados: ${[...CURATED_OBJECT_IDS].join(', ')}.
   Opcionalmente, para um tema muito específico, podes fornecer "custom_svg" com:
   { "inner_clip_path": "M ... Z", "outer_stroke_path": "M ...", "fill_bounds": { "top": 50, "bottom": 350 } }
   dentro de viewBox="0 0 300 400" (caminho fechado obrigatório em inner_clip_path). Caso contrário usa custom_svg: null.
8. Cores hex harmoniosas, editoriais e amigas de daltónicos (sem neons estridentes).
9. Inclui SEMPRE em cada ronda um bloco "i18n": { "en": { "category": "...", "title": "...", "fact": "... (<=140 chars)", "labels": ["...", ...] } } com a tradução idiomática em Inglês alinhada na mesma ordem dos segmentos.

Devolve APENAS JSON válido seguindo este schema:
{
  "rounds": [
    {
      "id": "r1",
      "difficulty": "easy",
      "category": "Dia a Dia",
      "title": "...",
      "object_id": "coffee_cup",
      "custom_svg": null,
      "material_style": "liquid",
      "shuffle_labels": false,
      "gem_segment_index": 0,
      "fact": "...",
      "source_note": "...",
      "segments": [
        { "label": "...", "value": 35, "color": "#F7EBD5", "texture": "foam_bubbles" }
      ]
    }
  ]
}`;

async function requestPuzzleFromLlm(dateStr, existingTitles) {
  const userPrompt = `Cria o puzzle diário PLUMB para a data ${dateStr}.
Evita repetir estes temas já existentes: ${existingTitles.slice(-25).join(', ') || 'nenhum'}.
Certifica-te que os dados são reais, verificáveis e surpreendentes, em Português de Portugal (PT-PT).`;

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.7,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`LLM API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty LLM response');

  const cleaned = content.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

async function main() {
  if (!API_KEY) {
    console.error('Erro: define a variável de ambiente LLM_API_KEY antes de executar.');
    console.error('Exemplo: LLM_API_KEY=sk-... npm run generate-puzzles -- --days 3 --dry-run');
    process.exit(1);
  }

  initDb();
  const db = getDb();

  const existingRows = db.prepare('SELECT puzzle_number, data_json FROM puzzles ORDER BY puzzle_number ASC').all();
  let nextNumber = existingRows.length > 0
    ? Math.max(...existingRows.map((r) => r.puzzle_number)) + 1
    : 1;
  const existingTitles = [];
  for (const row of existingRows) {
    try {
      const p = JSON.parse(row.data_json);
      p.rounds.forEach((r) => existingTitles.push(r.title));
    } catch {
      // ignore
    }
  }

  const insert = db.prepare(`
    INSERT OR REPLACE INTO puzzles (date, puzzle_number, data_json, status)
    VALUES (?, ?, ?, 'published')
  `);

  for (let i = 0; i < DAYS; i++) {
    const targetDate = addDays(START_DATE, i);
    console.log(`\n[${i + 1}/${DAYS}] A gerar puzzle #${nextNumber} para ${targetDate}...`);

    let accepted = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const raw = await requestPuzzleFromLlm(targetDate, existingTitles);
        const candidate = {
          date: targetDate,
          puzzle_number: nextNumber,
          rounds: raw.rounds,
        };

        // Strict validation with automatic SVG fallback if custom_svg is malformed
        const check = validatePuzzle(candidate, { fallbackInvalidSvg: true });
        if (check.valid) {
          accepted = candidate;
          break;
        }
        console.warn(`  Tentativa ${attempt} rejeitada pelo validador:`, check.errors);
      } catch (err) {
        console.warn(`  Tentativa ${attempt} falhou:`, err.message);
      }
    }

    if (!accepted) {
      console.error(`Falha ao gerar puzzle válido para ${targetDate} após 3 tentativas.`);
      continue;
    }

    accepted.rounds.forEach((r) => existingTitles.push(r.title));

    if (DRY_RUN) {
      console.log('  [DRY-RUN] Puzzle válido:');
      console.log(JSON.stringify(accepted, null, 2));
    } else {
      insert.run(targetDate, accepted.puzzle_number, JSON.stringify(accepted));
      console.log(`  Guardado em SQLite: ${targetDate} (#${accepted.puzzle_number}) — ${accepted.rounds.map((r) => r.title).join(' | ')}`);
    }
    nextNumber += 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
