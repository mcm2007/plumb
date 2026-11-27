import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { resolveObjectShape } from '../svg/objectLibrary.js';
import { TextureDefs, getContrastColors } from '../svg/Textures.jsx';

const VIEWBOX_W = 300;
const VIEWBOX_H = 400;

// Elastic ease-out matching cubic-bezier(0.34, 1.56, 0.64, 1) feel
function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Generates sample points along a horizontal divider at yBase according to material_style.
 * Returns array of { x, y } from x=0 to x=300.
 */
function sampleDividerPoints(yBase, materialStyle, time, energy, dividerIdx) {
  const steps = materialStyle === 'liquid' ? 24 : materialStyle === 'gas' ? 16 : 8;
  const pts = [];
  const phaseOffset = dividerIdx * 1.9;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = t * VIEWBOX_W;
    let dy = 0;

    if (materialStyle === 'liquid') {
      // Gentle continuous slosh + velocity-amplified wave
      const ambientAmp = 2.6;
      const sloshAmp = Math.min(11, Math.abs(energy) * 7.5);
      const speed = 2.2 + Math.min(5, Math.abs(energy) * 3.5);
      const w1 = Math.sin(t * Math.PI * 2.2 + time * speed + phaseOffset) * (ambientAmp + sloshAmp);
      const w2 = Math.cos(t * Math.PI * 3.6 - time * (speed * 0.75) + phaseOffset) * (1.1 + sloshAmp * 0.35);
      dy = w1 + w2;
    } else if (materialStyle === 'gas') {
      // Soft drifting organic cloud boundary
      const amp = 3.8 + Math.min(7, Math.abs(energy) * 5);
      const w1 = Math.sin(t * Math.PI * 1.6 + time * 1.15 + phaseOffset) * amp;
      const w2 = Math.sin(t * Math.PI * 2.8 - time * 0.7 + phaseOffset) * 1.6;
      dy = w1 + w2;
    } else {
      // solid / tech: crisp line with subtle spring deflection in middle when dragged
      const bow = Math.max(-10, Math.min(10, energy * 6));
      dy = Math.sin(t * Math.PI) * bow;
    }

    pts.push({ x, y: yBase + dy });
  }
  return pts;
}

function pointsToLinePath(pts, reverse = false) {
  const ordered = reverse ? [...pts].reverse() : pts;
  return ordered.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
}

function buildLayerPolygonPath(topPts, bottomPts, fillTop, fillBottom) {
  const topSeg = topPts
    ? topPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
    : `M 0 ${(fillTop - 30).toFixed(1)} L ${VIEWBOX_W} ${(fillTop - 30).toFixed(1)}`;

  const botSeg = bottomPts
    ? [...bottomPts]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ')
    : `L ${VIEWBOX_W} ${(fillBottom + 30).toFixed(1)} L 0 ${(fillBottom + 30).toFixed(1)}`;

  return `${topSeg} ${botSeg} Z`;
}

/**
 * Separates label pill vertical positions so narrow layers (even 1%!) never overlap.
 */
function resolveLabelPositions(rawPositions, minGap = 32, minY = 44, maxY = 356) {
  const pos = rawPositions.map((y) => Math.max(minY, Math.min(maxY, y)));
  // Forward pass (push down)
  for (let i = 1; i < pos.length; i++) {
    if (pos[i] - pos[i - 1] < minGap) {
      pos[i] = pos[i - 1] + minGap;
    }
  }
  // Clamp bottom & backward pass (push up)
  if (pos.length > 0 && pos[pos.length - 1] > maxY) {
    pos[pos.length - 1] = maxY;
  }
  for (let i = pos.length - 2; i >= 0; i--) {
    if (pos[i + 1] - pos[i] < minGap) {
      pos[i] = pos[i + 1] - minGap;
    }
  }
  return pos;
}

const SPARKLES = [
  { tx: '-54px', ty: '-44px', delay: '0ms', color: '#0E7490' },
  { tx: '58px', ty: '-38px', delay: '40ms', color: '#F59E0B' },
  { tx: '-68px', ty: '12px', delay: '80ms', color: '#06B6D4' },
  { tx: '66px', ty: '18px', delay: '60ms', color: '#F59E0B' },
  { tx: '-34px', ty: '-64px', delay: '30ms', color: '#18181B' },
  { tx: '38px', ty: '-60px', delay: '90ms', color: '#0E7490' },
  { tx: '-42px', ty: '48px', delay: '50ms', color: '#06B6D4' },
  { tx: '44px', ty: '44px', delay: '100ms', color: '#18181B' },
];

export default function PlumbContainer({
  round,
  segments,
  onChangeSegments,
  revealed,
  revealData,
  submittedGuessSegments,
}) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef(null);

  const shape = useMemo(
    () => resolveObjectShape(round.object_id, round.custom_svg),
    [round.object_id, round.custom_svg]
  );
  const { top: fillTop, bottom: fillBottom, centerX } = shape.fillBounds;
  const fillHeight = fillBottom - fillTop;
  const materialStyle = round.material_style || 'solid';

  // Dragging state
  const [activeDivider, setActiveDivider] = useState(null);
  const dragMetaRef = useRef(null);

  // Living animation state (supports up to 6 layers / 5 dividers)
  const sloshEnergyRef = useRef([0, 0, 0, 0, 0, 0]);
  const animTimeRef = useRef(0);
  const [animFrame, setAnimFrame] = useState(0);

  // Elastic reveal interpolation state (used ONLY when revealed === true)
  const [animatedRevealValues, setAnimatedRevealValues] = useState(null);
  const revealAnimRef = useRef(null);

  // During gameplay, always drive layers & dividers synchronously from `segments` (zero lag).
  // During reveal, drive from the elastic interpolation towards real values.
  const displayValues = useMemo(() => {
    if (revealed && animatedRevealValues && animatedRevealValues.length === segments.length) {
      return animatedRevealValues;
    }
    return segments.map((s) => s.value);
  }, [revealed, animatedRevealValues, segments]);

  // Reset active drag when round changes or revealed
  useEffect(() => {
    setActiveDivider(null);
  }, [round.id, revealed]);

  // Animate elastically on reveal
  useEffect(() => {
    if (!revealed || !revealData) {
      if (revealAnimRef.current) cancelAnimationFrame(revealAnimRef.current);
      setAnimatedRevealValues(null);
      return;
    }

    // Build target values aligned by canonical index (fallback to label)
    const realByIdx = new Map(revealData.segments.map((s, i) => [Number.isInteger(s.index) ? s.index : i, s.real]));
    const realMap = new Map(revealData.segments.map((s) => [s.label, s.real]));
    const startVals = (submittedGuessSegments || segments).map((s) => s.value);
    const targetVals = segments.map((s, i) => realByIdx.get(Number.isInteger(s.index) ? s.index : i) ?? realMap.get(s.label) ?? s.value);

    // Give liquid/gas/solid a celebratory slosh impulse on reveal
    sloshEnergyRef.current = sloshEnergyRef.current.map((_, i) => (i % 2 === 0 ? 1.5 : -1.5));

    const duration = 760;
    const startTime = performance.now();

    const step = (now) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = easeOutBack(t);
      const current = startVals.map((sv, idx) => {
        const val = sv + (targetVals[idx] - sv) * eased;
        return Math.max(0.5, val);
      });
      // Normalize so total remains 100% during elastic overshoot
      const sum = current.reduce((a, b) => a + b, 0) || 100;
      setAnimatedRevealValues(current.map((v) => (v / sum) * 100));

      if (t < 1) {
        revealAnimRef.current = requestAnimationFrame(step);
      } else {
        setAnimatedRevealValues(targetVals);
      }
    };

    revealAnimRef.current = requestAnimationFrame(step);
    return () => {
      if (revealAnimRef.current) cancelAnimationFrame(revealAnimRef.current);
    };
  }, [revealed, revealData]);

  // Continuous 60fps physics & living-divider loop
  useEffect(() => {
    let rafId;
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      animTimeRef.current += dt;

      // Decay slosh/spring energy smoothly
      let hasEnergy = false;
      for (let i = 0; i < sloshEnergyRef.current.length; i++) {
        const e = sloshEnergyRef.current[i];
        if (Math.abs(e) > 0.008) {
          sloshEnergyRef.current[i] = e * Math.pow(0.06, dt);
          hasEnergy = true;
        } else {
          sloshEnergyRef.current[i] = 0;
        }
      }

      // Always animate liquid & gas continuously; animate solid/tech whenever spring energy is active
      if (materialStyle === 'liquid' || materialStyle === 'gas' || hasEnergy) {
        setAnimFrame((f) => (f + 1) % 100000);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [materialStyle]);

  // Compute current cumulative divider Y coordinates
  const dividerYs = useMemo(() => {
    const ys = [];
    let cum = 0;
    for (let i = 0; i < displayValues.length - 1; i++) {
      cum += displayValues[i];
      ys.push(fillTop + (cum / 100) * fillHeight);
    }
    return ys;
  }, [displayValues, fillTop, fillHeight]);

  // Compute dashed guess divider Y coordinates on reveal
  const guessDividerYs = useMemo(() => {
    if (!revealed || !submittedGuessSegments) return [];
    const ys = [];
    let cum = 0;
    for (let i = 0; i < submittedGuessSegments.length - 1; i++) {
      cum += submittedGuessSegments[i].value;
      ys.push(fillTop + (cum / 100) * fillHeight);
    }
    return ys;
  }, [revealed, submittedGuessSegments, fillTop, fillHeight]);

  // Sample dynamic wave/curve paths for each divider
  const dividerSamplePoints = useMemo(() => {
    const t = animTimeRef.current;
    return dividerYs.map((y, idx) =>
      sampleDividerPoints(y, materialStyle, t, sloshEnergyRef.current[idx] || 0, idx)
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dividerYs, materialStyle, animFrame]);

  // Pointer drag handlers for dividers
  const handleDividerPointerDown = (dividerIdx, e) => {
    if (revealed) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const rect = svgRef.current.getBoundingClientRect();
    const pairStart = segments.slice(0, dividerIdx).reduce((a, s) => a + s.value, 0);
    const pairSum = segments[dividerIdx].value + segments[dividerIdx + 1].value;
    const currentDividerY = fillTop + ((pairStart + segments[dividerIdx].value) / 100) * fillHeight;
    const pointerSvgY = ((e.clientY - rect.top) / rect.height) * VIEWBOX_H;

    dragMetaRef.current = {
      dividerIdx,
      pairStart,
      pairSum,
      svgRect: rect,
      grabOffsetY: pointerSvgY - currentDividerY,
      lastClientY: e.clientY,
      lastTime: performance.now(),
    };
    setActiveDivider(dividerIdx);
  };

  const handleDividerPointerMove = (e) => {
    const meta = dragMetaRef.current;
    if (!meta || revealed) return;
    e.preventDefault();

    const { dividerIdx, pairStart, pairSum, svgRect, grabOffsetY } = meta;
    const now = performance.now();
    const dt = Math.max(8, now - meta.lastTime);
    const vy = (e.clientY - meta.lastClientY) / dt; // px per ms
    meta.lastClientY = e.clientY;
    meta.lastTime = now;

    // Feed velocity into living wave/spring physics
    const clampedImpulse = Math.max(-2.4, Math.min(2.4, vy * 1.8));
    sloshEnergyRef.current[dividerIdx] = sloshEnergyRef.current[dividerIdx] * 0.5 + clampedImpulse;

    // Map clientY to SVG Y (0..400) preserving initial grab offset so handle never jumps
    const relY = ((e.clientY - svgRect.top) / svgRect.height) * VIEWBOX_H - grabOffsetY;
    const pctFromTop = ((relY - fillTop) / fillHeight) * 100;

    // Clamp so each adjacent layer stays >= 1% (allows 1% gems like Argon / Rivers)
    const minTopLayerVal = 1;
    const maxTopLayerVal = pairSum - 1;
    const rawTopVal = Math.round(pctFromTop - pairStart);
    const nextTopVal = Math.max(minTopLayerVal, Math.min(maxTopLayerVal, rawTopVal));
    const nextBotVal = pairSum - nextTopVal;

    if (segments[dividerIdx].value !== nextTopVal) {
      const updated = segments.map((s, idx) => {
        if (idx === dividerIdx) return { ...s, value: nextTopVal };
        if (idx === dividerIdx + 1) return { ...s, value: nextBotVal };
        return s;
      });
      onChangeSegments(updated);
    }
  };

  const handleDividerPointerUp = (e) => {
    if (!dragMetaRef.current) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    dragMetaRef.current = null;
    setActiveDivider(null);
  };

  // Keyboard support for divider handles (accessibility)
  const handleDividerKeyDown = (dividerIdx, e) => {
    if (revealed) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const step = e.shiftKey ? 5 : 1;
    const pairSum = segments[dividerIdx].value + segments[dividerIdx + 1].value;
    const nextTop = Math.max(1, Math.min(pairSum - 1, segments[dividerIdx].value + delta * step));
    const nextBot = pairSum - nextTop;
    sloshEnergyRef.current[dividerIdx] = delta * 0.8;
    const updated = segments.map((s, idx) => {
      if (idx === dividerIdx) return { ...s, value: nextTop };
      if (idx === dividerIdx + 1) return { ...s, value: nextBot };
      return s;
    });
    onChangeSegments(updated);
  };

  // Compute layer midpoints & collision-free pill positions (scales smoothly from 2 to 6 layers)
  const layerBands = useMemo(() => {
    let cum = 0;
    const rawBands = segments.map((seg, idx) => {
      const val = displayValues[idx] ?? seg.value;
      const yTop = fillTop + (cum / 100) * fillHeight;
      cum += val;
      const yBot = fillTop + (cum / 100) * fillHeight;
      return {
        idx,
        seg,
        yTop,
        yBot,
        height: yBot - yTop,
        midY: (yTop + yBot) / 2,
      };
    });

    const minGap = segments.length >= 6 ? 24 : segments.length === 5 ? 28 : 34;
    const resolvedYs = resolveLabelPositions(
      rawBands.map((b) => b.midY),
      minGap,
      fillTop + 15,
      fillBottom - 15
    );

    return rawBands.map((b, i) => ({
      ...b,
      labelY: resolvedYs[i],
    }));
  }, [segments, displayValues, fillTop, fillBottom, fillHeight]);

  // Lookup reveal info per canonical index (language-safe) with label fallback
  const revealByIndex = useMemo(() => {
    if (!revealData?.segments) return new Map();
    return new Map(revealData.segments.map((s, i) => [Number.isInteger(s.index) ? s.index : i, s]));
  }, [revealData]);

  // Locate gem layer band for micro-celebration
  const gemBand = useMemo(() => {
    if (!revealed || !revealData?.gem_hit) return null;
    return layerBands.find((b) => revealByIndex.get(Number.isInteger(b.seg.index) ? b.seg.index : b.idx)?.is_gem) || null;
  }, [revealed, revealData, layerBands, revealByIndex]);

  return (
    <div className="relative mx-auto flex h-full w-full max-w-[330px] items-center justify-center select-none">
      {/* Aspect-locked 3:4 stage matching viewBox 0 0 300 400 */}
      <div className="relative aspect-[3/4] h-full max-h-[430px] w-auto max-w-full">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
          className="h-full w-full overflow-visible"
          style={{ touchAction: 'none' }}
          role="img"
          aria-label={round.title}
        >
          <defs>
            <clipPath id={`${uid}-clip`}>
              <path d={shape.innerClipPath} />
            </clipPath>
            <TextureDefs prefix={uid} />
          </defs>

          {/* 1. Back editorial decor (shadow, saucer, frame, base, stems) */}
          <g>
            {(shape.backDecor || []).map((el, i) => {
              if (el.type === 'ellipse') {
                return (
                  <ellipse
                    key={i}
                    cx={el.cx}
                    cy={el.cy}
                    rx={el.rx}
                    ry={el.ry}
                    fill={el.fill || 'none'}
                    stroke={el.stroke || 'none'}
                    strokeWidth={el.strokeWidth || 0}
                    opacity={el.opacity ?? 1}
                  />
                );
              }
              if (el.type === 'circle') {
                return (
                  <circle
                    key={i}
                    cx={el.cx}
                    cy={el.cy}
                    r={el.r}
                    fill={el.fill || 'none'}
                    stroke={el.stroke || 'none'}
                    strokeWidth={el.strokeWidth || 0}
                    opacity={el.opacity ?? 1}
                  />
                );
              }
              return (
                <path
                  key={i}
                  d={el.d}
                  fill={el.fill || 'none'}
                  stroke={el.stroke || '#18181B'}
                  strokeWidth={el.strokeWidth || 3}
                  strokeDasharray={el.dashArray}
                  strokeLinecap={el.linecap || 'round'}
                  strokeLinejoin={el.linejoin || 'round'}
                  opacity={el.opacity ?? 1}
                />
              );
            })}
          </g>

          {/* 2. Clipped interior layers + living textures + animated dividers */}
          <g clipPath={`url(#${uid}-clip)`}>
            {/* Paper base inside container */}
            <rect x="0" y="0" width={VIEWBOX_W} height={VIEWBOX_H} fill="#FAF8F3" />

            {/* Stacked living layers */}
            {segments.map((seg, idx) => {
              const topPts = idx === 0 ? null : dividerSamplePoints[idx - 1];
              const botPts = idx === segments.length - 1 ? null : dividerSamplePoints[idx];
              const polyD = buildLayerPolygonPath(topPts, botPts, fillTop, fillBottom);

              return (
                <g key={seg.label}>
                  <path d={polyD} fill={seg.color} />
                  {seg.texture && seg.texture !== 'none' && (
                    <path d={polyD} fill={`url(#${uid}-tex-${seg.texture})`} pointerEvents="none" />
                  )}
                </g>
              );
            })}

            {/* Divider crisp visual lines inside clipped shape */}
            {dividerSamplePoints.map((pts, idx) => {
              const lineD = pointsToLinePath(pts);
              const isActive = activeDivider === idx;
              return (
                <g key={`div-line-${idx}`} pointerEvents="none">
                  {materialStyle === 'gas' && (
                    <path
                      d={lineD}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={6}
                      strokeOpacity={0.35}
                      strokeLinecap="round"
                    />
                  )}
                  <path
                    d={lineD}
                    fill="none"
                    stroke="#18181B"
                    strokeWidth={isActive ? 3.2 : 2.2}
                    strokeDasharray={materialStyle === 'gas' ? '5 4' : undefined}
                    strokeOpacity={isActive ? 1 : 0.78}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Dashed markers at the player's previous guess positions on reveal */}
            {revealed &&
              guessDividerYs.map((gy, idx) => (
                <g key={`guess-mark-${idx}`} pointerEvents="none">
                  <line
                    x1="0"
                    y1={gy}
                    x2={VIEWBOX_W}
                    y2={gy}
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeDasharray="6 5"
                    strokeOpacity="0.85"
                  />
                  <line
                    x1="0"
                    y1={gy}
                    x2={VIEWBOX_W}
                    y2={gy}
                    stroke="#18181B"
                    strokeWidth="2.2"
                    strokeDasharray="6 5"
                  />
                </g>
              ))}
          </g>

          {/* 3. Bold 3px outer strokes & object details (handles, bezels, rims, specular arcs) */}
          <g pointerEvents="none">
            {shape.outerStrokes.map((st, idx) => (
              <path
                key={idx}
                d={st.d}
                fill={st.fill || 'none'}
                stroke={st.stroke || '#18181B'}
                strokeWidth={st.strokeWidth || 3.5}
                strokeDasharray={st.dashArray}
                strokeLinecap={st.linecap || 'round'}
                strokeLinejoin={st.linejoin || 'round'}
                opacity={st.opacity ?? 1}
              />
            ))}
          </g>

          {/* 4. Dashed guess edge ticks (outside clip, high-contrast halo for dark bezels) */}
          {revealed &&
            guessDividerYs.map((gy, idx) => (
              <g key={`guess-tick-${idx}`} pointerEvents="none">
                <polygon
                  points={`${shape.fillBounds.left - 11},${gy - 5} ${shape.fillBounds.left - 2},${gy} ${shape.fillBounds.left - 11},${gy + 5}`}
                  fill="#18181B"
                  stroke="#F6F3EB"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </g>
            ))}

          {/* 5. Interactive tactile divider drag handles (centered in the object, 44px touch targets) */}
          {!revealed &&
            dividerYs.map((y, idx) => {
              const isActive = activeDivider === idx;
              // Center handle cleanly on the object's center axis; only split slightly if two dividers collide
              const nearPrev = idx > 0 && Math.abs(y - dividerYs[idx - 1]) < 24;
              const nearNext = idx < dividerYs.length - 1 && Math.abs(y - dividerYs[idx + 1]) < 24;
              let handleX = centerX;
              if (nearPrev && !nearNext) handleX = centerX + 24;
              else if (nearNext && !nearPrev) handleX = centerX - 24;
              else if (nearPrev && nearNext) handleX = idx % 2 === 0 ? centerX - 24 : centerX + 24;

              // Follow the living wave/curve height right at handleX so the pill rides the divider seamlessly
              const pts = dividerSamplePoints[idx];
              let handleY = y;
              if (pts && pts.length > 1) {
                const normX = Math.max(0, Math.min(1, handleX / VIEWBOX_W));
                const fIdx = normX * (pts.length - 1);
                const i0 = Math.floor(fIdx);
                const i1 = Math.min(pts.length - 1, i0 + 1);
                const frac = fIdx - i0;
                handleY = pts[i0].y + (pts[i1].y - pts[i0].y) * frac;
              }

              return (
                <g
                  key={`handle-${idx}`}
                  role="slider"
                  tabIndex={0}
                  aria-label={`Ajustar divisória entre ${segments[idx].label} e ${segments[idx + 1].label}`}
                  aria-valuemin={1}
                  aria-valuemax={99}
                  aria-valuenow={segments[idx].value}
                  onPointerDown={(e) => handleDividerPointerDown(idx, e)}
                  onPointerMove={handleDividerPointerMove}
                  onPointerUp={handleDividerPointerUp}
                  onPointerCancel={handleDividerPointerUp}
                  onKeyDown={(e) => handleDividerKeyDown(idx, e)}
                  className="cursor-ns-resize focus:outline-none"
                  style={{ touchAction: 'none' }}
                >
                  {/* Generous 44px touch hitbox across the full width */}
                  <rect
                    x={shape.fillBounds.left - 16}
                    y={y - 22}
                    width={shape.fillBounds.right - shape.fillBounds.left + 32}
                    height={44}
                    fill="transparent"
                  />

                  {/* Tactile pill drag grip centered on the divider */}
                  <g
                    transform={`translate(${handleX}, ${handleY}) scale(${isActive ? 1.14 : 1})`}
                    style={{ transition: isActive ? 'none' : 'transform 160ms ease-out' }}
                  >
                    <rect
                      x="-17"
                      y="-8.5"
                      width="34"
                      height="17"
                      rx="8.5"
                      fill={isActive ? '#18181B' : '#F6F3EB'}
                      stroke="#18181B"
                      strokeWidth="2.5"
                    />
                    {/* Grip bars */}
                    <line
                      x1="-6.5"
                      y1="-2.5"
                      x2="6.5"
                      y2="-2.5"
                      stroke={isActive ? '#F6F3EB' : '#18181B'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="-6.5"
                      y1="2.5"
                      x2="6.5"
                      y2="2.5"
                      stroke={isActive ? '#F6F3EB' : '#18181B'}
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </g>
                </g>
              );
            })}
        </svg>

        {/* 6. Crisp editorial layer labels & percentage pills overlay */}
        <div className="pointer-events-none absolute inset-0">
          {layerBands.map((band) => {
            const { seg, idx, labelY } = band;
            const rev = revealByIndex.get(Number.isInteger(seg.index) ? seg.index : idx);
            const contrast = getContrastColors(seg.color);
            const isDense = segments.length >= 5;
            const topPct = (labelY / VIEWBOX_H) * 100;
            const leftPct = (centerX / VIEWBOX_W) * 100;

            return (
              <div
                key={seg.label}
                style={{
                  top: `${topPct}%`,
                  left: `${leftPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-10 flex items-center gap-1 transition-[top] duration-150"
              >
                <div
                  style={{
                    backgroundColor: contrast.pillBg,
                    color: contrast.text,
                    borderColor: contrast.pillBorder,
                  }}
                  className={[
                    'flex items-center gap-1 rounded-full border-[1.5px] backdrop-blur-[2px] shadow-sm whitespace-nowrap',
                    isDense ? 'px-2 py-0' : 'px-2 py-0.5',
                  ].join(' ')}
                >
                  {revealed && rev?.is_gem && (
                    <span className="text-[10px]" title="Camada Gema">
                      💎
                    </span>
                  )}
                  <span
                    className={[
                      'max-w-[148px] truncate font-bold tracking-tight',
                      isDense ? 'text-[10px] sm:text-[10.5px]' : 'text-[10.5px] sm:text-[11.5px]',
                    ].join(' ')}
                  >
                    {seg.label}
                  </span>
                  <span
                    className={[
                      'font-mono font-bold tabular-nums',
                      isDense ? 'text-[10px] sm:text-[10.5px]' : 'text-[10.5px] sm:text-[11.5px]',
                    ].join(' ')}
                  >
                    {revealed && rev ? `${rev.real}%` : `${seg.value}%`}
                  </span>
                  {revealed && rev && rev.diff > 0 && (
                    <span className="font-mono text-[9.5px] opacity-80 tabular-nums">
                      ({rev.guess > rev.real ? '+' : ''}
                      {rev.guess - rev.real})
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* 7. 💎 PLUMB Gem micro-celebration burst */}
          {gemBand && (
            <div
              style={{
                top: `${(gemBand.labelY / VIEWBOX_H) * 100}%`,
                left: `${(centerX / VIEWBOX_W) * 100}%`,
              }}
              className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            >
              {SPARKLES.map((sp, i) => (
                <span
                  key={i}
                  style={{
                    '--tx': sp.tx,
                    '--ty': sp.ty,
                    animationDelay: sp.delay,
                    backgroundColor: sp.color,
                  }}
                  className="animate-sparkle absolute h-2.5 w-2.5 rounded-full"
                />
              ))}
              <div className="animate-gem-pop -mt-12 inline-flex items-center gap-1 rounded-full border-2 border-ink bg-cyan-100 px-3 py-1 text-xs font-extrabold tracking-wide text-cyan-950 shadow-editorialSm">
                <span>💎</span>
                <span>PLUMB!</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
