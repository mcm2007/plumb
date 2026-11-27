/**
 * Curated Editorial SVG Object Library for PLUMB (16 hand-crafted shapes)
 * All objects share viewBox="0 0 300 400".
 *
 * Each object separates:
 * - innerClipPath: Closed SVG path defining the fillable interior (<clipPath>)
 * - fillBounds: Exact vertical { top, bottom } and horizontal { left, right, centerX } of the fillable region
 * - backDecor: Subtle editorial accents rendered behind the fill (shadow ellipse, saucer, orbit back)
 * - outerStrokes: Bold 3px dark-ink outlines & charming physical details drawn OVER the fill
 */

const SAFE_PATH_REGEX = /^[MmLlHhVvCcSsQqTtAaZz0-9.,+\-\s]+$/;

export const OBJECT_LIBRARY = {
  coffee_cup: {
    id: 'coffee_cup',
    name: 'Chávena de Café',
    fillBounds: { top: 94, bottom: 332, left: 48, right: 222, centerX: 135 },
    innerClipPath:
      'M 52 94 L 218 94 L 204 294 C 201 322 178 332 135 332 C 92 332 69 322 66 294 Z',
    backDecor: [
      { type: 'ellipse', cx: 135, cy: 356, rx: 94, ry: 15, fill: '#E5DEC9', stroke: '#18181B', strokeWidth: 3 },
      { type: 'path', d: 'M 98 68 Q 90 52 100 38', fill: 'none', stroke: '#18181B', strokeWidth: 2.5, opacity: 0.35, linecap: 'round' },
      { type: 'path', d: 'M 135 64 Q 127 46 138 30', fill: 'none', stroke: '#18181B', strokeWidth: 2.5, opacity: 0.35, linecap: 'round' },
      { type: 'path', d: 'M 172 68 Q 164 52 174 38', fill: 'none', stroke: '#18181B', strokeWidth: 2.5, opacity: 0.35, linecap: 'round' },
    ],
    outerStrokes: [
      // Cup handle (outside fill!)
      {
        d: 'M 213 128 C 266 126 268 232 208 242',
        fill: 'none',
        strokeWidth: 14,
        stroke: '#18181B',
        linecap: 'round',
      },
      {
        d: 'M 213 128 C 266 126 268 232 208 242',
        fill: 'none',
        strokeWidth: 7,
        stroke: '#F6F3EB',
        linecap: 'round',
      },
      // Cup body crisp ink outline
      {
        d: 'M 52 94 L 218 94 L 204 294 C 201 322 178 332 135 332 C 92 332 69 322 66 294 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Rim highlight bar
      {
        d: 'M 45 94 L 225 94',
        fill: 'none',
        strokeWidth: 4.5,
        linecap: 'round',
      },
      // Specular glass/ceramic highlight
      {
        d: 'M 68 122 L 75 268',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 4,
        opacity: 0.35,
        linecap: 'round',
      },
    ],
  },

  planet: {
    id: 'planet',
    name: 'Planeta',
    fillBounds: { top: 72, bottom: 328, left: 22, right: 278, centerX: 150 },
    innerClipPath:
      'M 150 72 A 128 128 0 1 0 150 328 A 128 128 0 1 0 150 72 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 360, rx: 72, ry: 10, fill: '#E5DEC9', stroke: 'none' },
      // Orbit ring behind planet
      {
        type: 'path',
        d: 'M 14 232 C 12 192 86 156 150 154 C 214 152 288 164 286 196',
        fill: 'none',
        stroke: '#18181B',
        strokeWidth: 2.5,
        dashArray: '6 5',
        opacity: 0.45,
      },
      // Little editorial stars
      { type: 'circle', cx: 36, cy: 62, r: 3.5, fill: '#18181B', opacity: 0.5 },
      { type: 'circle', cx: 266, cy: 80, r: 2.5, fill: '#18181B', opacity: 0.4 },
      { type: 'circle', cx: 254, cy: 332, r: 3, fill: '#18181B', opacity: 0.45 },
    ],
    outerStrokes: [
      {
        d: 'M 150 72 A 128 128 0 1 0 150 328 A 128 128 0 1 0 150 72 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Subtle atmospheric outer ring
      {
        d: 'M 150 62 A 138 138 0 1 0 150 338 A 138 138 0 1 0 150 62 Z',
        fill: 'none',
        strokeWidth: 1.5,
        dashArray: '4 6',
        opacity: 0.35,
      },
      // Front gloss arc
      {
        d: 'M 64 148 A 104 104 0 0 1 118 96',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.35,
        linecap: 'round',
      },
    ],
  },

  smartphone: {
    id: 'smartphone',
    name: 'Smartphone',
    fillBounds: { top: 52, bottom: 348, left: 66, right: 234, centerX: 150 },
    innerClipPath:
      'M 88 52 L 212 52 Q 234 52 234 74 L 234 326 Q 234 348 212 348 L 88 348 Q 66 348 66 326 L 66 74 Q 66 52 88 52 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 374, rx: 74, ry: 9, fill: '#E5DEC9', stroke: 'none' },
      // Outer chassis frame
      {
        type: 'path',
        d: 'M 84 36 L 216 36 Q 246 36 246 66 L 246 334 Q 246 364 216 364 L 84 364 Q 54 364 54 334 L 54 66 Q 54 36 84 36 Z',
        fill: '#27272A',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
    ],
    outerStrokes: [
      // Side power & volume buttons
      { d: 'M 248 112 L 248 152', fill: 'none', strokeWidth: 4.5, linecap: 'round' },
      { d: 'M 52 98 L 52 126', fill: 'none', strokeWidth: 4.5, linecap: 'round' },
      { d: 'M 52 138 L 52 166', fill: 'none', strokeWidth: 4.5, linecap: 'round' },
      // Inner screen border
      {
        d: 'M 88 52 L 212 52 Q 234 52 234 74 L 234 326 Q 234 348 212 348 L 88 348 Q 66 348 66 326 L 66 74 Q 66 52 88 52 Z',
        fill: 'none',
        strokeWidth: 3,
      },
      // Dynamic island / camera notch
      {
        d: 'M 128 63 L 172 63',
        fill: 'none',
        stroke: '#18181B',
        strokeWidth: 8,
        linecap: 'round',
      },
      // Bottom home indicator
      {
        d: 'M 122 338 L 178 338',
        fill: 'none',
        stroke: '#18181B',
        strokeWidth: 3.5,
        opacity: 0.65,
        linecap: 'round',
      },
    ],
  },

  chip_bag: {
    id: 'chip_bag',
    name: 'Saco de Batatas Fritas',
    fillBounds: { top: 62, bottom: 338, left: 56, right: 244, centerX: 150 },
    innerClipPath:
      'M 64 62 L 236 62 C 246 135 248 265 236 338 L 64 338 C 52 265 54 135 64 62 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 374, rx: 80, ry: 10, fill: '#E5DEC9', stroke: 'none' },
      // Top crimped foil seal
      {
        type: 'path',
        d: 'M 58 40 L 72 48 L 86 40 L 100 48 L 114 40 L 128 48 L 142 40 L 156 48 L 170 40 L 184 48 L 198 40 L 212 48 L 226 40 L 242 48 L 236 64 L 64 64 Z',
        fill: '#ECE6D8',
        stroke: '#18181B',
        strokeWidth: 3,
      },
      // Bottom crimped foil seal
      {
        type: 'path',
        d: 'M 64 336 L 236 336 L 242 354 L 226 362 L 212 354 L 198 362 L 184 354 L 170 362 L 156 354 L 142 362 L 128 354 L 114 362 L 100 354 L 86 362 L 72 354 L 58 362 Z',
        fill: '#ECE6D8',
        stroke: '#18181B',
        strokeWidth: 3,
      },
    ],
    outerStrokes: [
      {
        d: 'M 64 62 L 236 62 C 246 135 248 265 236 338 L 64 338 C 52 265 54 135 64 62 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Subtle puffy bag highlight crease
      {
        d: 'M 74 96 C 68 165 68 235 74 306',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.3,
        linecap: 'round',
      },
    ],
  },

  brain: {
    id: 'brain',
    name: 'Cérebro Humano',
    fillBounds: { top: 76, bottom: 326, left: 32, right: 268, centerX: 150 },
    innerClipPath:
      'M 150 82 C 118 70 76 82 62 114 C 34 126 26 168 42 198 C 30 226 42 268 74 282 C 88 308 122 316 144 304 L 152 326 L 172 324 L 170 296 C 204 304 242 292 256 260 C 274 236 272 196 254 176 C 266 144 244 106 212 100 C 196 78 170 74 150 82 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 356, rx: 78, ry: 10, fill: '#E5DEC9', stroke: 'none' },
    ],
    outerStrokes: [
      {
        d: 'M 150 82 C 118 70 76 82 62 114 C 34 126 26 168 42 198 C 30 226 42 268 74 282 C 88 308 122 316 144 304 L 152 326 L 172 324 L 170 296 C 204 304 242 292 256 260 C 274 236 272 196 254 176 C 266 144 244 106 212 100 C 196 78 170 74 150 82 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Delicate editorial sulci curves (subtle so they don't obscure labels)
      {
        d: 'M 72 152 C 92 146 102 162 94 178',
        fill: 'none',
        strokeWidth: 2.2,
        opacity: 0.35,
        linecap: 'round',
      },
      {
        d: 'M 226 148 C 206 142 196 158 206 176',
        fill: 'none',
        strokeWidth: 2.2,
        opacity: 0.35,
        linecap: 'round',
      },
      {
        d: 'M 150 86 L 150 122',
        fill: 'none',
        strokeWidth: 2.2,
        opacity: 0.3,
        linecap: 'round',
      },
    ],
  },

  battery: {
    id: 'battery',
    name: 'Bateria',
    fillBounds: { top: 76, bottom: 352, left: 66, right: 234, centerX: 150 },
    innerClipPath:
      'M 86 76 L 214 76 Q 234 76 234 96 L 234 332 Q 234 352 214 352 L 86 352 Q 66 352 66 332 L 66 96 Q 66 76 86 76 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 374, rx: 78, ry: 10, fill: '#E5DEC9', stroke: 'none' },
      // Positive terminal nub on top
      {
        type: 'path',
        d: 'M 116 76 L 116 54 Q 116 44 126 44 L 174 44 Q 184 44 184 54 L 184 76 Z',
        fill: '#D4D4D8',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
    ],
    outerStrokes: [
      {
        d: 'M 86 76 L 214 76 Q 234 76 234 96 L 234 332 Q 234 352 214 352 L 86 352 Q 66 352 66 332 L 66 96 Q 66 76 86 76 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Subtle lightning emblem at top-right corner
      {
        d: 'M 84 96 L 84 332',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.25,
        linecap: 'round',
      },
    ],
  },

  pizza_slice: {
    id: 'pizza_slice',
    name: 'Fatia de Pizza',
    fillBounds: { top: 82, bottom: 356, left: 46, right: 254, centerX: 150 },
    innerClipPath:
      'M 48 92 Q 150 64 252 92 L 156 352 Q 150 362 144 352 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 372, rx: 64, ry: 8, fill: '#E5DEC9', stroke: 'none' },
      // Puffy outer crust along top
      {
        type: 'path',
        d: 'M 38 84 Q 150 42 262 84 C 270 96 264 114 248 112 Q 150 84 52 112 C 36 114 30 96 38 84 Z',
        fill: '#D99B52',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
    ],
    outerStrokes: [
      {
        d: 'M 48 92 Q 150 64 252 92 L 156 352 Q 150 362 144 352 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Crust ridge line
      {
        d: 'M 52 94 Q 150 68 248 94',
        fill: 'none',
        strokeWidth: 3,
      },
    ],
  },

  water_drop: {
    id: 'water_drop',
    name: 'Gota de Água',
    fillBounds: { top: 46, bottom: 356, left: 44, right: 256, centerX: 150 },
    innerClipPath:
      'M 150 46 C 150 46 254 176 254 252 A 104 104 0 1 1 46 252 C 46 176 150 46 150 46 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 374, rx: 74, ry: 9, fill: '#E5DEC9', stroke: 'none' },
    ],
    outerStrokes: [
      {
        d: 'M 150 46 C 150 46 254 176 254 252 A 104 104 0 1 1 46 252 C 46 176 150 46 150 46 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Water specular reflection
      {
        d: 'M 80 256 C 78 220 96 184 114 154',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 6,
        opacity: 0.4,
        linecap: 'round',
      },
    ],
  },

  wine_glass: {
    id: 'wine_glass',
    name: 'Copo de Vinho',
    fillBounds: { top: 52, bottom: 266, left: 66, right: 234, centerX: 150 },
    innerClipPath:
      'M 76 52 L 224 52 C 234 148 222 256 150 266 C 78 256 66 148 76 52 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 368, rx: 64, ry: 10, fill: '#E5DEC9', stroke: '#18181B', strokeWidth: 3 },
      // Stem
      { type: 'path', d: 'M 150 266 L 150 362', fill: 'none', stroke: '#18181B', strokeWidth: 6 },
      { type: 'path', d: 'M 150 266 L 150 362', fill: 'none', stroke: '#F6F3EB', strokeWidth: 2 },
    ],
    outerStrokes: [
      {
        d: 'M 76 52 L 224 52 C 234 148 222 256 150 266 C 78 256 66 148 76 52 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Glass rim
      { d: 'M 72 52 L 228 52', fill: 'none', strokeWidth: 4, linecap: 'round' },
      // Glass reflection
      {
        d: 'M 90 80 C 86 135 90 190 108 226',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.35,
        linecap: 'round',
      },
    ],
  },

  house: {
    id: 'house',
    name: 'Casa',
    fillBounds: { top: 74, bottom: 350, left: 50, right: 250, centerX: 150 },
    innerClipPath:
      'M 150 74 L 250 162 L 236 162 L 236 350 L 64 350 L 64 162 L 50 162 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 366, rx: 98, ry: 9, fill: '#E5DEC9', stroke: 'none' },
      // Chimney
      {
        type: 'path',
        d: 'M 196 116 L 196 72 L 222 72 L 222 138 Z',
        fill: '#D6CFC0',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
    ],
    outerStrokes: [
      {
        d: 'M 150 74 L 250 162 L 236 162 L 236 350 L 64 350 L 64 162 L 50 162 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Bold roof overhang
      {
        d: 'M 34 174 L 150 70 L 266 174',
        fill: 'none',
        strokeWidth: 6,
        linecap: 'round',
        linejoin: 'round',
      },
    ],
  },

  lightbulb: {
    id: 'lightbulb',
    name: 'Lâmpada',
    fillBounds: { top: 52, bottom: 298, left: 54, right: 246, centerX: 150 },
    innerClipPath:
      'M 150 52 C 94 52 56 94 56 148 C 56 190 86 218 102 248 L 106 298 L 194 298 L 198 248 C 214 218 244 190 244 148 C 244 94 206 52 150 52 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 374, rx: 56, ry: 8, fill: '#E5DEC9', stroke: 'none' },
      // Rays
      { type: 'path', d: 'M 150 22 L 150 36', fill: 'none', stroke: '#18181B', strokeWidth: 3, linecap: 'round', opacity: 0.45 },
      { type: 'path', d: 'M 54 62 L 66 72', fill: 'none', stroke: '#18181B', strokeWidth: 3, linecap: 'round', opacity: 0.45 },
      { type: 'path', d: 'M 246 62 L 234 72', fill: 'none', stroke: '#18181B', strokeWidth: 3, linecap: 'round', opacity: 0.45 },
      { type: 'path', d: 'M 26 146 L 40 146', fill: 'none', stroke: '#18181B', strokeWidth: 3, linecap: 'round', opacity: 0.45 },
      { type: 'path', d: 'M 260 146 L 274 146', fill: 'none', stroke: '#18181B', strokeWidth: 3, linecap: 'round', opacity: 0.45 },
      // Screw base
      {
        type: 'path',
        d: 'M 108 298 L 192 298 L 188 344 Q 186 358 150 360 Q 114 358 112 344 Z',
        fill: '#D4D4D8',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
    ],
    outerStrokes: [
      {
        d: 'M 150 52 C 94 52 56 94 56 148 C 56 190 86 218 102 248 L 106 298 L 194 298 L 198 248 C 214 218 244 190 244 148 C 244 94 206 52 150 52 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Screw threads
      { d: 'M 110 314 L 190 314', fill: 'none', strokeWidth: 2.5 },
      { d: 'M 112 330 L 188 330', fill: 'none', strokeWidth: 2.5 },
      { d: 'M 122 346 L 178 346', fill: 'none', strokeWidth: 2.5 },
      // Specular glass arc
      {
        d: 'M 80 144 A 72 72 0 0 1 118 82',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.4,
        linecap: 'round',
      },
    ],
  },

  soda_can: {
    id: 'soda_can',
    name: 'Lata de Bebida',
    fillBounds: { top: 72, bottom: 348, left: 72, right: 228, centerX: 150 },
    innerClipPath:
      'M 86 72 L 214 72 L 228 96 L 228 326 L 214 348 L 86 348 L 72 326 L 72 96 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 370, rx: 72, ry: 9, fill: '#E5DEC9', stroke: 'none' },
      // Top aluminum rim
      {
        type: 'path',
        d: 'M 86 72 L 86 58 Q 150 50 214 58 L 214 72 Z',
        fill: '#D4D4D8',
        stroke: '#18181B',
        strokeWidth: 3,
      },
      // Pull tab
      {
        type: 'path',
        d: 'M 136 54 L 164 42 L 178 46 L 166 56 Z',
        fill: '#ECE6D8',
        stroke: '#18181B',
        strokeWidth: 2.5,
      },
    ],
    outerStrokes: [
      {
        d: 'M 86 72 L 214 72 L 228 96 L 228 326 L 214 348 L 86 348 L 72 326 L 72 96 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Metallic highlight band
      {
        d: 'M 90 104 L 90 320',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 6,
        opacity: 0.3,
        linecap: 'round',
      },
    ],
  },

  egg: {
    id: 'egg',
    name: 'Ovo',
    fillBounds: { top: 52, bottom: 356, left: 50, right: 250, centerX: 150 },
    innerClipPath:
      'M 150 52 C 204 52 248 158 248 246 C 248 318 206 356 150 356 C 94 356 52 318 52 246 C 52 158 96 52 150 52 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 372, rx: 68, ry: 9, fill: '#E5DEC9', stroke: 'none' },
    ],
    outerStrokes: [
      {
        d: 'M 150 52 C 204 52 248 158 248 246 C 248 318 206 356 150 356 C 94 356 52 318 52 246 C 52 158 96 52 150 52 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      {
        d: 'M 80 200 C 86 142 108 98 128 80',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5.5,
        opacity: 0.4,
        linecap: 'round',
      },
    ],
  },

  tshirt: {
    id: 'tshirt',
    name: 'T-Shirt',
    fillBounds: { top: 70, bottom: 348, left: 40, right: 260, centerX: 150 },
    innerClipPath:
      'M 106 70 Q 150 100 194 70 L 264 114 L 242 174 L 218 164 L 218 348 L 82 348 L 82 164 L 58 174 L 36 114 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 368, rx: 78, ry: 9, fill: '#E5DEC9', stroke: 'none' },
      // Back collar shadow
      {
        type: 'path',
        d: 'M 106 70 Q 150 58 194 70 Q 150 100 106 70 Z',
        fill: '#D6CFC0',
        stroke: '#18181B',
        strokeWidth: 3,
      },
    ],
    outerStrokes: [
      {
        d: 'M 106 70 Q 150 100 194 70 L 264 114 L 242 174 L 218 164 L 218 348 L 82 348 L 82 164 L 58 174 L 36 114 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
      // Collar rib
      {
        d: 'M 102 78 Q 150 112 198 78',
        fill: 'none',
        strokeWidth: 2.5,
        opacity: 0.55,
      },
    ],
  },

  hourglass: {
    id: 'hourglass',
    name: 'Ampulheta',
    fillBounds: { top: 68, bottom: 332, left: 66, right: 234, centerX: 150 },
    innerClipPath:
      'M 72 68 L 228 68 C 228 140 176 184 166 200 C 176 216 228 260 228 332 L 72 332 C 72 260 124 216 134 200 C 124 184 72 140 72 68 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 368, rx: 88, ry: 9, fill: '#E5DEC9', stroke: 'none' },
      // Top & bottom wooden plates
      {
        type: 'path',
        d: 'M 52 48 L 248 48 Q 254 48 254 58 Q 254 68 248 68 L 52 68 Q 46 68 46 58 Q 46 48 52 48 Z',
        fill: '#D4A373',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
      {
        type: 'path',
        d: 'M 52 332 L 248 332 Q 254 332 254 342 Q 254 352 248 352 L 52 352 Q 46 352 46 342 Q 46 332 52 332 Z',
        fill: '#D4A373',
        stroke: '#18181B',
        strokeWidth: 3.5,
      },
      // Side pillars
      { type: 'path', d: 'M 64 68 L 64 332', fill: 'none', stroke: '#18181B', strokeWidth: 3, opacity: 0.45 },
      { type: 'path', d: 'M 236 68 L 236 332', fill: 'none', stroke: '#18181B', strokeWidth: 3, opacity: 0.45 },
    ],
    outerStrokes: [
      {
        d: 'M 72 68 L 228 68 C 228 140 176 184 166 200 C 176 216 228 260 228 332 L 72 332 C 72 260 124 216 134 200 C 124 184 72 140 72 68 Z',
        fill: 'none',
        strokeWidth: 3.5,
      },
    ],
  },

  beaker: {
    id: 'beaker',
    name: 'Gobelé de Laboratório',
    fillBounds: { top: 74, bottom: 348, left: 66, right: 234, centerX: 150 },
    innerClipPath:
      'M 64 74 L 232 74 L 232 324 Q 232 348 208 348 L 92 348 Q 68 348 68 324 L 68 92 Z',
    backDecor: [
      { type: 'ellipse', cx: 150, cy: 368, rx: 84, ry: 9, fill: '#E5DEC9', stroke: 'none' },
    ],
    outerStrokes: [
      // Beaker outline with pouring spout
      {
        d: 'M 54 74 L 240 74 M 64 74 L 68 92 L 68 324 Q 68 348 92 348 L 208 348 Q 232 348 232 324 L 232 74',
        fill: 'none',
        strokeWidth: 3.5,
        linecap: 'round',
        linejoin: 'round',
      },
      // Measurement ticks on right wall
      { d: 'M 212 130 L 232 130', fill: 'none', strokeWidth: 2.5, opacity: 0.6 },
      { d: 'M 218 175 L 232 175', fill: 'none', strokeWidth: 2.5, opacity: 0.6 },
      { d: 'M 212 220 L 232 220', fill: 'none', strokeWidth: 2.5, opacity: 0.6 },
      { d: 'M 218 265 L 232 265', fill: 'none', strokeWidth: 2.5, opacity: 0.6 },
      { d: 'M 212 310 L 232 310', fill: 'none', strokeWidth: 2.5, opacity: 0.6 },
      // Specular glass highlight
      {
        d: 'M 84 102 L 84 318',
        fill: 'none',
        stroke: '#FFFFFF',
        strokeWidth: 5,
        opacity: 0.35,
        linecap: 'round',
      },
    ],
  },
};

/**
 * Resolves either a validated custom_svg payload or a curated object from OBJECT_LIBRARY,
 * automatically falling back to `beaker` if malformed.
 */
export function resolveObjectShape(objectId, customSvg) {
  if (customSvg && typeof customSvg === 'object') {
    const clip = typeof customSvg.inner_clip_path === 'string' ? customSvg.inner_clip_path.trim() : '';
    const outer = typeof customSvg.outer_stroke_path === 'string' ? customSvg.outer_stroke_path.trim() : clip;
    const isClipSafe = clip.length >= 6 && SAFE_PATH_REGEX.test(clip) && /^[Mm]/.test(clip) && /[Zz]$/.test(clip);
    const isOuterSafe = outer.length >= 6 && SAFE_PATH_REGEX.test(outer) && /^[Mm]/.test(outer);

    if (isClipSafe && isOuterSafe) {
      const top = Number(customSvg.fill_bounds?.top) || 50;
      const bottom = Number(customSvg.fill_bounds?.bottom) || 350;
      return {
        id: 'custom',
        name: 'Objeto Personalizado',
        fillBounds: { top, bottom, left: 45, right: 255, centerX: 150 },
        innerClipPath: clip,
        backDecor: [
          { type: 'ellipse', cx: 150, cy: Math.min(380, bottom + 20), rx: 76, ry: 9, fill: '#E5DEC9', stroke: 'none' },
        ],
        outerStrokes: [{ d: outer, fill: 'none', strokeWidth: 3.5 }],
      };
    }
  }

  return OBJECT_LIBRARY[objectId] || OBJECT_LIBRARY.beaker;
}
