import { SEED_PUZZLES } from '../src/seedData.js';
import { validatePuzzle } from '../src/validator.js';

let allValid = true;
for (const puzzle of SEED_PUZZLES) {
  const res = validatePuzzle(puzzle);
  if (!res.valid) {
    allValid = false;
    console.error(`FAIL Puzzle #${puzzle.puzzle_number}:`, res.errors);
  } else {
    console.log(
      `OK   Puzzle #${puzzle.puzzle_number}: ${puzzle.rounds.map((r) => `${r.title} (${r.object_id})`).join(' | ')}`
    );
  }
}

if (!allValid) process.exit(1);
console.log(`\nAll ${SEED_PUZZLES.length} seed puzzles (${SEED_PUZZLES.length * 5} rounds) passed strict validation!`);
