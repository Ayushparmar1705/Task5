import { useEffect, useRef, useState } from 'react';
import { getStickySectionProgress, prefersReducedMotion } from '../../utils/scrollProgress.js';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

const SPEC_TARGETS = [
  { targetNum: 3.0, decimals: 1, rpm: 2800 },
  { targetNum: 286, decimals: 0, rpm: 4600 },
  { targetNum: 6.1, decimals: 1, rpm: 5800 },
  { targetNum: 248, decimals: 0, rpm: 6600 },
  { targetNum: 1180, decimals: 0, rpm: 7100 },
  { targetNum: 12, decimals: 0, rpm: 7200 },
];

const SHIFT_LIGHT_THRESHOLDS = [4000, 5000, 5900, 6600, 7100];

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export default function SpecificationSection() {
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [targetRpm, setTargetRpm] = useState(SPEC_TARGETS[0].rpm);
  const [targetVal, setTargetVal] = useState(SPEC_TARGETS[0].targetNum);
  const [manualLock, setManualLock] = useState(false);
  const activeCurve = useDomeCurve(trackRef, 0.68);

  const [displayVal, setDisplayVal] = useState(SPEC_TARGETS[0].targetNum);
  const [displayRpm, setDisplayRpm] = useState(SPEC_TARGETS[0].rpm);

  const animRef = useRef({
    val: SPEC_TARGETS[0].targetNum,
    rpm: SPEC_TARGETS[0].rpm,
    lastIndex: 0,
    raf: null,
  });

  // Scroll-driven monotonic RPM sweep (2,800 -> 7,200 RPM)
  useEffect(() => {
    const onScroll = () => {
      const track = trackRef.current;
      if (manualLock) return;
      const p = getStickySectionProgress(track);
      const nextIdx = Math.min(5, Math.floor(p * 6));
      const sliceStart = nextIdx / 6;
      const rawLocal = (p - sliceStart) * 6 * 1.45;
      const localP = nextIdx === 0 && p <= 0.02 ? 1 : Math.max(0, Math.min(1, rawLocal));
      const easedLocal = 1 - Math.pow(1 - localP, 2.2);

      const nextRpm = SPEC_TARGETS[0].rpm + p * (SPEC_TARGETS[5].rpm - SPEC_TARGETS[0].rpm);
      const nextVal = SPEC_TARGETS[nextIdx].targetNum * easedLocal;

      if (nextIdx !== animRef.current.lastIndex) {
        animRef.current.val = 0;
        animRef.current.lastIndex = nextIdx;
      }

      setActiveIndex(nextIdx);
      setTargetRpm(nextRpm);
      setTargetVal(nextVal);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [manualLock]);

  const reducedMotion = prefersReducedMotion();
  const archDip = (109 - activeCurve * 101).toFixed(1);
  const domeFillPath = `M0,110 C380,${archDip} 1060,${archDip} 1440,110 L1440,110 L0,110 Z`;
  const domeStrokePath = `M0,109 C380,${archDip} 1060,${archDip} 1440,109`;
  const currentSpec = SPEC_TARGETS[activeIndex];
  const shownVal = reducedMotion ? targetVal : displayVal;
  const shownRpm = reducedMotion ? Math.round(targetRpm) : displayRpm;

  // Exponential spring-damping loop for smooth tachometer needle and counter
  useEffect(() => {
    const anim = animRef.current;
    if (reducedMotion) {
      anim.val = targetVal;
      anim.rpm = targetRpm;
      return undefined;
    }

    const step = () => {
      const dVal = targetVal - anim.val;
      const dRpm = targetRpm - anim.rpm;

      const settled = Math.abs(dVal) < 0.03 && Math.abs(dRpm) < 2;
      if (settled) {
        anim.val = targetVal;
        anim.rpm = targetRpm;
        setDisplayVal(targetVal);
        setDisplayRpm(Math.round(targetRpm));
        anim.raf = null;
        return;
      }

      anim.val += dVal * 0.11;
      anim.rpm += dRpm * 0.095;

      setDisplayVal(anim.val);
      setDisplayRpm(Math.round(anim.rpm));

      anim.raf = window.requestAnimationFrame(step);
    };

    if (!anim.raf) {
      anim.raf = window.requestAnimationFrame(step);
    }

    return () => {
      if (anim.raf) {
        window.cancelAnimationFrame(anim.raf);
        anim.raf = null;
      }
    };
  }, [targetVal, targetRpm, reducedMotion]);

  const handleSelectSpec = (idx) => {
    setManualLock(true);
    if (idx !== animRef.current.lastIndex) {
      animRef.current.val = 0;
      animRef.current.lastIndex = idx;
    }
    setActiveIndex(idx);
    setTargetRpm(SPEC_TARGETS[idx].rpm);
    setTargetVal(SPEC_TARGETS[idx].targetNum);
    window.setTimeout(() => setManualLock(false), 1600);
  };

  const formattedCounter =
    currentSpec.decimals > 0
      ? shownVal.toFixed(currentSpec.decimals)
      : Math.round(shownVal).toLocaleString('en-US');

  const rpmRatio = Math.max(0, Math.min(1, shownRpm / 8000));
  const needleAngle = -130 + rpmRatio * 260;

  return (
    <section
      id="specification"
      ref={trackRef}
      data-page-id="home"
      data-section-id="home-specification"
      className="relative bg-[var(--color-background)] md:min-h-[240vh]"
    >
      {/* Curved dome arch that morphs swiftly into a straight line on arrival */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[8] h-[clamp(3.2rem,6.2vw,5.8rem)] -translate-y-[99%] overflow-hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="block h-full w-full">
          <path d={domeFillPath} fill="var(--color-background)" />
          <path
            d={domeStrokePath}
            fill="none"
            stroke="var(--color-highlight-soft)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="relative flex items-start overflow-hidden pt-[calc(var(--header-height)+1.75rem)] pb-[clamp(2.5rem,5vh,4rem)] md:sticky md:top-0 md:min-h-[100svh]">
        <div
          className="pointer-events-none absolute top-[44%] left-[22%] h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-accent)] opacity-22 blur-[130px]"
          aria-hidden="true"
        />

        <div className="relative z-[1] mx-auto grid w-[min(100%-3rem,80rem)] grid-cols-1 items-center gap-[clamp(2.5rem,4.5vw,4.5rem)] lg:grid-cols-2">
          {/* Left: Precision Analog-Digital Tachometer */}
          <div className="flex flex-col items-center">
            <div className="mb-4 flex gap-2.5" aria-hidden="true">
              {SHIFT_LIGHT_THRESHOLDS.map((threshold, dotIdx) => {
                const isLit = shownRpm >= threshold;
                const isRed = dotIdx >= 3;
                return (
                  <span
                    key={dotIdx}
                    className={`h-2 w-2 rounded-full border border-[var(--color-border)] transition-[background-color,box-shadow] duration-200 ${
                      isLit
                        ? isRed
                          ? 'bg-[var(--color-redline)] shadow-[0_0_0.8rem_var(--color-redline)]'
                          : 'bg-[var(--color-highlight)] shadow-[0_0_0.65rem_var(--color-highlight)]'
                        : 'bg-[var(--color-surface-elevated)]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="relative aspect-square w-[min(100%,26.25rem)]">
              <svg viewBox="0 0 360 360" className="block h-full w-full" aria-hidden="true">
                <circle
                  cx="180"
                  cy="180"
                  r="168"
                  fill="var(--color-surface)"
                  stroke="var(--color-highlight-soft)"
                  strokeWidth="1.5"
                />
                <circle
                  cx="180"
                  cy="180"
                  r="154"
                  fill="none"
                  stroke="var(--color-border)"
                  strokeWidth="1"
                />

                {/* Minor & major tick marks (0..8) */}
                {Array.from({ length: 41 }).map((_, tickIdx) => {
                  const isMajor = tickIdx % 5 === 0;
                  const angle = -130 + (tickIdx / 40) * 260;
                  const isRedzone = tickIdx >= 35;
                  const pOuter = polarToCartesian(180, 180, 146, angle);
                  const pInner = polarToCartesian(180, 180, isMajor ? 131 : 138, angle);
                  return (
                    <line
                      key={tickIdx}
                      x1={pOuter.x}
                      y1={pOuter.y}
                      x2={pInner.x}
                      y2={pInner.y}
                      stroke={
                        isRedzone
                          ? 'var(--color-redline)'
                          : isMajor
                            ? 'var(--color-text)'
                            : 'var(--color-muted)'
                      }
                      strokeWidth={isMajor ? 1.8 : 1.2}
                    />
                  );
                })}

                {/* Dial numerals 0..8 */}
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
                  const angle = -130 + (num / 8) * 260;
                  const pos = polarToCartesian(180, 180, 114, angle);
                  return (
                    <text
                      key={num}
                      x={pos.x}
                      y={pos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={num >= 7 ? 'var(--color-redline)' : 'var(--color-muted)'}
                      fontFamily="var(--font-mono)"
                      fontSize="13"
                    >
                      {num}
                    </text>
                  );
                })}

                {/* Idle gold arc 0..0.8 */}
                <path
                  d={`M ${polarToCartesian(180, 180, 154, -130).x} ${
                    polarToCartesian(180, 180, 154, -130).y
                  } A 154 154 0 0 1 ${polarToCartesian(180, 180, 154, -104).x} ${
                    polarToCartesian(180, 180, 154, -104).y
                  }`}
                  fill="none"
                  stroke="var(--color-highlight)"
                  strokeWidth="2.6"
                  opacity="0.75"
                />

                {/* Redline arc 7..8 */}
                <path
                  d={`M ${polarToCartesian(180, 180, 154, 97.5).x} ${
                    polarToCartesian(180, 180, 154, 97.5).y
                  } A 154 154 0 0 1 ${polarToCartesian(180, 180, 154, 130).x} ${
                    polarToCartesian(180, 180, 154, 130).y
                  }`}
                  fill="none"
                  stroke="var(--color-redline)"
                  strokeWidth="3"
                />

                {/* Sweeping needle */}
                <g transform={`rotate(${needleAngle.toFixed(2)} 180 180)`}>
                  <line
                    x1="180"
                    y1="196"
                    x2="180"
                    y2="38"
                    stroke={rpmRatio > 0.875 ? 'var(--color-redline)' : 'var(--color-text)'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    className="transition-[stroke] duration-200"
                  />
                  <circle
                    cx="180"
                    cy="180"
                    r="9"
                    fill="var(--color-surface-elevated)"
                    stroke="var(--color-highlight)"
                    strokeWidth="2"
                  />
                </g>
              </svg>

              <div
                className="pointer-events-none absolute top-[64%] left-1/2 w-[72%] -translate-x-1/2 -translate-y-1/2 text-center"
                aria-live="polite"
              >
                <div className="inline-flex items-baseline gap-1.5">
                  <span className="font-display text-[clamp(2.3rem,4.2vw,3.25rem)] leading-none font-light text-[var(--color-text)] tabular-nums">
                    {formattedCounter}
                  </span>
                  <span className="font-serif text-[1.3rem] italic text-[var(--color-highlight)]">
                    <span className={activeIndex === 0 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit1">L</span>
                    </span>
                    <span className={activeIndex === 1 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit2">hp</span>
                    </span>
                    <span className={activeIndex === 2 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit3">s</span>
                    </span>
                    <span className={activeIndex === 3 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit4">km/h</span>
                    </span>
                    <span className={activeIndex === 4 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit5">kg</span>
                    </span>
                    <span className={activeIndex === 5 ? 'inline' : 'hidden'}>
                      <span data-editable="home-spec-gauge-unit6">cars</span>
                    </span>
                  </span>
                </div>

                <div className="mt-2 font-mono text-[0.62rem] tracking-[0.18em] text-[var(--color-text)]">
                  <span className={activeIndex === 0 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption1">NATURALLY ASPIRATED V12</span>
                  </span>
                  <span className={activeIndex === 1 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption2">AT 7,200 RPM</span>
                  </span>
                  <span className={activeIndex === 2 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption3">0–100 KM/H</span>
                  </span>
                  <span className={activeIndex === 3 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption4">TOP SPEED</span>
                  </span>
                  <span className={activeIndex === 4 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption5">DRY WEIGHT</span>
                  </span>
                  <span className={activeIndex === 5 ? 'inline' : 'hidden'}>
                    <span data-editable="home-spec-gauge-caption6">CARS, EVER</span>
                  </span>
                </div>

                <span
                  data-editable="home-spec-gauge-rpm-scale"
                  className="mt-1.5 block font-mono text-[0.56rem] tracking-[0.22em] text-[var(--color-muted)]"
                >
                  RPM × 1000
                </span>
              </div>
            </div>

            <div className="mt-4.5 font-mono text-[0.76rem] tracking-[0.2em] text-[var(--color-muted)] tabular-nums">
              <span>{shownRpm.toLocaleString('en-US')} RPM</span>
            </div>
          </div>

          {/* Right: Specification Table */}
          <div>
            <span
              data-editable="home-spec-eyebrow"
              className="mb-4 block font-mono text-[0.6875rem] font-medium tracking-[0.24em] text-[var(--color-highlight)] uppercase"
            >
              SPECIFICATION
            </span>
            <h2
              data-editable="home-spec-title"
              className="m-0 mb-9 max-w-[32rem] font-display text-[clamp(1.95rem,3.3vw,2.95rem)] leading-[1.08] font-light tracking-[0.03em] text-[var(--color-text)]"
            >
              NUMBERS FROM ANOTHER TIME.
            </h2>

            <div
              className="flex flex-col border-t border-[var(--color-border)]"
              role="listbox"
              aria-label="Technical specifications"
            >
              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 0}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 0
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 0
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(0)}
                onMouseEnter={() => handleSelectSpec(0)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row1-index">01</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row1-label">NATURALLY ASPIRATED V12</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row1-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    3.0
                  </span>
                  <em
                    data-editable="home-spec-row1-unit"
                    className="font-serif text-[1.05rem] italic text-[var(--color-highlight)]"
                  >
                    L
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 1}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 1
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 1
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(1)}
                onMouseEnter={() => handleSelectSpec(1)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row2-index">02</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row2-label">AT 7,200 RPM</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row2-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    286
                  </span>
                  <em
                    data-editable="home-spec-row2-unit"
                    className="font-serif text-[1.05rem] italic text-[var(--color-highlight)]"
                  >
                    hp
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 2}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 2
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 2
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(2)}
                onMouseEnter={() => handleSelectSpec(2)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row3-index">03</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row3-label">0–100 KM/H</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row3-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    6.1
                  </span>
                  <em
                    data-editable="home-spec-row3-unit"
                    className="font-serif text-[1.05rem] italic text-[var(--color-highlight)]"
                  >
                    s
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 3}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 3
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 3
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(3)}
                onMouseEnter={() => handleSelectSpec(3)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row4-index">04</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row4-label">TOP SPEED</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row4-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    248
                  </span>
                  <em
                    data-editable="home-spec-row4-unit"
                    className="font-serif text-[1.05rem] italic text-[var(--color-highlight)]"
                  >
                    km/h
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 4}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 4
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 4
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(4)}
                onMouseEnter={() => handleSelectSpec(4)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row5-index">05</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row5-label">DRY WEIGHT</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row5-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    1,180
                  </span>
                  <em
                    data-editable="home-spec-row5-unit"
                    className="font-serif text-[1.05rem] italic text-[var(--color-highlight)]"
                  >
                    kg
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 5}
                className={`spec-row-btn relative flex min-h-[3.75rem] w-full cursor-pointer items-center justify-between gap-4 border-0 border-b border-[var(--color-border)] bg-transparent py-4 text-left transition-[opacity,color,border-color] duration-[480ms] ease-[var(--ease-luxury)] hover:border-b-[var(--color-highlight-soft)] hover:text-[var(--color-text)] hover:opacity-100 ${
                  activeIndex === 5
                    ? 'is-active border-b-[var(--color-highlight-soft)] text-[var(--color-text)] opacity-100'
                    : activeIndex >= 5
                      ? 'text-[var(--color-text)] opacity-76'
                      : 'text-[var(--color-muted)] opacity-34'
                }`}
                onClick={() => handleSelectSpec(5)}
                onMouseEnter={() => handleSelectSpec(5)}
              >
                <span className="inline-flex items-baseline gap-2.5 font-mono text-[0.76rem] tracking-[0.16em]">
                  <span data-editable="home-spec-row6-index">06</span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row6-label">CARS, EVER</span>
                </span>
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  <span
                    data-editable="home-spec-row6-value"
                    className="font-display text-[1.35rem] font-normal tabular-nums"
                  >
                    12
                  </span>
                </span>
              </button>
            </div>

            <p
              data-editable="home-spec-footnote"
              className="mt-5.5 font-mono text-[0.66rem] tracking-[0.18em] text-[var(--color-muted)]"
            >
              CONCEPT FIGURES — ILLUSTRATIVE.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
