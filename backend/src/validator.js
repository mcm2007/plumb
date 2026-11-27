export const CURATED_OBJECT_IDS = new Set([
  'coffee_cup',
  'planet',
  'smartphone',
  'chip_bag',
  'brain',
  'battery',
  'pizza_slice',
  'water_drop',
  'wine_glass',
  'house',
  'lightbulb',
  'soda_can',
  'egg',
  'tshirt',
  'hourglass',
  'beaker',
]);

export const VALID_MATERIALS = new Set(['liquid', 'gas', 'solid', 'tech']);
export const VALID_TEXTURES = new Set([
  'none',
  'foam_bubbles',
  'gas_particles',
  'grain',
  'dots',
  'stripes',
  'grid',
]);
export const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'challenge']);

// Strict SVG path data validator: only allows valid SVG path commands, numbers, commas, whitespace.
const SVG_PATH_SAFE_REGEX = /^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/;

export function isValidSvgPath(d, { requireClosed = false } = {}) {
  if (typeof d !== 'string') return false;
  const trimmed = d.trim();
  if (trimmed.length < 6 || trimmed.length > 4000) return false;
  if (!SVG_PATH_SAFE_REGEX.test(trimmed)) return false;
  if (!/^[Mm]/.test(trimmed)) return false;
  if (requireClosed && !/[Zz]\s*$/.test(trimmed)) return false;
  return true;
}

export function validateCustomSvg(customSvg) {
  if (customSvg === null || customSvg === undefined) {
    return { valid: true, sanitized: null };
  }
  if (typeof customSvg !== 'object') {
    return { valid: false, error: 'custom_svg must be an object or null' };
  }
  const { inner_clip_path, outer_stroke_path, fill_bounds } = customSvg;
  if (!isValidSvgPath(inner_clip_path, { requireClosed: true })) {
    return { valid: false, error: 'custom_svg.inner_clip_path must be a valid closed SVG path' };
  }
  if (outer_stroke_path && !isValidSvgPath(outer_stroke_path, { requireClosed: false })) {
    return { valid: false, error: 'custom_svg.outer_stroke_path must be a valid SVG path' };
  }
  let bounds = { top: 45, bottom: 355 };
  if (fill_bounds && typeof fill_bounds === 'object') {
    const top = Number(fill_bounds.top);
    const bottom = Number(fill_bounds.bottom);
    if (!Number.isFinite(top) || !Number.isFinite(bottom) || top < 0 || bottom > 400 || bottom - top < 80) {
      return { valid: false, error: 'custom_svg.fill_bounds invalid (must be within 0..400 and height >= 80)' };
    }
    bounds = { top, bottom };
  }
  return {
    valid: true,
    sanitized: {
      inner_clip_path: inner_clip_path.trim(),
      outer_stroke_path: outer_stroke_path ? outer_stroke_path.trim() : inner_clip_path.trim(),
      fill_bounds: bounds,
    },
  };
}

export function validateRound(round, index, { fallbackInvalidSvg = false } = {}) {
  const errors = [];
  if (!round || typeof round !== 'object') {
    return { valid: false, errors: [`Round ${index + 1} is not an object`] };
  }

  if (!round.id || typeof round.id !== 'string') {
    errors.push(`Round ${index + 1}: missing id`);
  }
  if (!VALID_DIFFICULTIES.has(round.difficulty)) {
    errors.push(`Round ${index + 1}: invalid difficulty "${round.difficulty}"`);
  }
  if (!round.category || typeof round.category !== 'string' || round.category.length > 40) {
    errors.push(`Round ${index + 1}: invalid category`);
  }
  if (!round.title || typeof round.title !== 'string' || round.title.length > 70) {
    errors.push(`Round ${index + 1}: invalid title`);
  }
  if (!VALID_MATERIALS.has(round.material_style)) {
    errors.push(`Round ${index + 1}: invalid material_style "${round.material_style}"`);
  }
  if (typeof round.fact !== 'string' || round.fact.trim().length < 10 || round.fact.length > 140) {
    errors.push(`Round ${index + 1}: fact must be 10..140 chars (got ${round.fact?.length ?? 0})`);
  }

  // Validate SVG object or custom_svg
  const hasCuratedObject = CURATED_OBJECT_IDS.has(round.object_id);
  const svgCheck = validateCustomSvg(round.custom_svg);
  if (round.custom_svg !== null && round.custom_svg !== undefined && !svgCheck.valid) {
    if (fallbackInvalidSvg) {
      round.custom_svg = null;
      if (!hasCuratedObject) round.object_id = 'beaker';
    } else {
      errors.push(`Round ${index + 1}: ${svgCheck.error}`);
    }
  } else if (!hasCuratedObject && !round.custom_svg) {
    if (fallbackInvalidSvg) {
      round.object_id = 'beaker';
    } else {
      errors.push(`Round ${index + 1}: unknown object_id "${round.object_id}" and no custom_svg`);
    }
  }

  // Validate segments (2 to 6 layers, scaling cleanly across the 5 rounds)
  if (!Array.isArray(round.segments) || round.segments.length < 2 || round.segments.length > 6) {
    errors.push(`Round ${index + 1}: segments must have 2 to 6 items`);
  } else {
    let sum = 0;
    const seenLabels = new Set();
    round.segments.forEach((seg, sIdx) => {
      if (!seg.label || typeof seg.label !== 'string') {
        errors.push(`Round ${index + 1} segment ${sIdx}: missing label`);
      } else if (seenLabels.has(seg.label)) {
        errors.push(`Round ${index + 1} segment ${sIdx}: duplicate label "${seg.label}"`);
      } else {
        seenLabels.add(seg.label);
      }

      if (!Number.isInteger(seg.value) || seg.value < 1 || seg.value > 95) {
        errors.push(`Round ${index + 1} segment ${sIdx} (${seg.label}): value ${seg.value} must be integer in [1, 95]`);
      } else {
        sum += seg.value;
      }

      if (typeof seg.color !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(seg.color)) {
        errors.push(`Round ${index + 1} segment ${sIdx}: invalid hex color "${seg.color}"`);
      }

      if (seg.texture && !VALID_TEXTURES.has(seg.texture)) {
        errors.push(`Round ${index + 1} segment ${sIdx}: invalid texture "${seg.texture}"`);
      }
    });

    if (sum !== 100) {
      errors.push(`Round ${index + 1}: segments sum to ${sum}, expected 100`);
    }

    if (
      !Number.isInteger(round.gem_segment_index) ||
      round.gem_segment_index < 0 ||
      round.gem_segment_index >= round.segments.length
    ) {
      errors.push(`Round ${index + 1}: invalid gem_segment_index ${round.gem_segment_index}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validatePuzzle(puzzle, options = {}) {
  const errors = [];
  if (!puzzle || typeof puzzle !== 'object') {
    return { valid: false, errors: ['Puzzle must be an object'] };
  }
  if (!Array.isArray(puzzle.rounds) || puzzle.rounds.length !== 5) {
    errors.push(`Puzzle must contain exactly 5 rounds (got ${puzzle.rounds?.length ?? 0})`);
  } else {
    puzzle.rounds.forEach((round, i) => {
      const check = validateRound(round, i, options);
      if (!check.valid) errors.push(...check.errors);
    });
  }
  return { valid: errors.length === 0, errors };
}
