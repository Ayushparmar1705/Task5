import { useEffect, useRef, useState } from 'react';
import { getStickySectionProgress, prefersReducedMotion } from '../../utils/scrollProgress.js';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

const SPEC_TARGETS = [
  { targetNum: 3.0, decimals: 1, rpm: 2800 },
  { targetNum: 286, decimals: 0, rpm: 4600 },
  { targetNum: 6.1, decimals: 1, rpm: 5800 },
  { targetNum: 248, decimals: 0, rpm: 6600 },
  { targetNum: 1180, decimals: 0, rpm: 7100 },
  { targetNum: 12, decimals: 0, rpm: 7350 },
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

  // Scroll-driven monotonic RPM sweep (2,800 -> 7,400 RPM)
  useEffect(() => {
    const onScroll = () => {
      const track = trackRef.current;
      if (manualLock) return;
      const p = getStickySectionProgress(track);
      const nextIdx = Math.min(5, Math.floor(p * 6));
      const sliceStart = nextIdx / 6;
      const rawLocal = (p - sliceStart) * 6 * 1.45;
      // Keep row 01 at full value (3.4 L) upon initial section arrival (p <= 0.02)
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
  // Morph SVG Bezier control point from rounded dome (y=8) to crisp straight line (y=109)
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

  // Tachometer sweep from -130deg (0 RPM) to +130deg (8,000 RPM)
  const rpmRatio = Math.max(0, Math.min(1, shownRpm / 8000));
  const needleAngle = -130 + rpmRatio * 260;

  return (
    <section
      id="specification"
      ref={trackRef}
      data-page-id="home"
      data-section-id="home-specification"
      className="spec-section"
    >
      {/* Curved dome arch that morphs smoothly into a crisp straight 1.5px gold line as Specification enters */}
      <div className="spec-section__dome-top" aria-hidden="true">
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d={domeFillPath} className="spec-section__dome-fill" />
          <path d={domeStrokePath} className="spec-section__dome-stroke" />
        </svg>
      </div>

      <div className="spec-section__sticky">
        <div className="spec-section__ambient-glow" aria-hidden="true" />
        <div className="spec-section__inner">
          {/* Left: Precision Analog-Digital Tachometer */}
          <div className="spec-section__gauge-col">
            <div className="spec-gauge__shift-lights" aria-hidden="true">
              {SHIFT_LIGHT_THRESHOLDS.map((threshold, dotIdx) => (
                <span
                  key={dotIdx}
                  className={`spec-gauge__led${
                    shownRpm >= threshold ? (dotIdx >= 3 ? ' is-red' : ' is-lit') : ''
                  }`}
                />
              ))}
            </div>

            <div className="spec-gauge__dial">
              <svg viewBox="0 0 360 360" className="spec-gauge__svg" aria-hidden="true">
                <circle cx="180" cy="180" r="168" className="spec-gauge__outer-ring" />
                <circle cx="180" cy="180" r="154" className="spec-gauge__inner-ring" />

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
                      className={`spec-gauge__tick${isMajor ? ' is-major' : ''}${
                        isRedzone ? ' is-redline' : ''
                      }`}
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
                      className={`spec-gauge__numeral${num >= 7 ? ' is-redline' : ''}`}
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
                  className="spec-gauge__idle-arc"
                />

                {/* Redline arc 7..8 */}
                <path
                  d={`M ${polarToCartesian(180, 180, 154, 97.5).x} ${
                    polarToCartesian(180, 180, 154, 97.5).y
                  } A 154 154 0 0 1 ${polarToCartesian(180, 180, 154, 130).x} ${
                    polarToCartesian(180, 180, 154, 130).y
                  }`}
                  className="spec-gauge__red-arc"
                />

                {/* Sweeping needle */}
                <g transform={`rotate(${needleAngle.toFixed(2)} 180 180)`}>
                  <line
                    x1="180"
                    y1="196"
                    x2="180"
                    y2="38"
                    className={`spec-gauge__needle${rpmRatio > 0.875 ? ' is-redline' : ''}`}
                  />
                  <circle cx="180" cy="180" r="9" className="spec-gauge__hub" />
                </g>
              </svg>

              <div className="spec-gauge__readout" aria-live="polite">
                <div className="spec-gauge__value-row">
                  <span className="spec-gauge__number">{formattedCounter}</span>
                  <span className="spec-gauge__unit-stack">
                    <span className={activeIndex === 0 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit1">L</span>
                    </span>
                    <span className={activeIndex === 1 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit2">hp</span>
                    </span>
                    <span className={activeIndex === 2 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit3">s</span>
                    </span>
                    <span className={activeIndex === 3 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit4">km/h</span>
                    </span>
                    <span className={activeIndex === 4 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit5">kg</span>
                    </span>
                    <span className={activeIndex === 5 ? 'is-active' : 'is-hidden'}>
                      <span data-editable="home-spec-gauge-unit6">cars</span>
                    </span>
                  </span>
                </div>

                <div className="spec-gauge__sublabel">
                  <span className={activeIndex === 0 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption1">NATURALLY ASPIRATED V12</span>
                  </span>
                  <span className={activeIndex === 1 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption2">AT 7,200 RPM</span>
                  </span>
                  <span className={activeIndex === 2 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption3">0-100 KM/H</span>
                  </span>
                  <span className={activeIndex === 3 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption4">TOP SPEED</span>
                  </span>
                  <span className={activeIndex === 4 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption5">DRY WEIGHT</span>
                  </span>
                  <span className={activeIndex === 5 ? 'is-active' : 'is-hidden'}>
                    <span data-editable="home-spec-gauge-caption6">CARS, EVER</span>
                  </span>
                </div>

                <span data-editable="home-spec-gauge-rpm-scale" className="spec-gauge__rpm-scale">
                  RPM × 1000
                </span>
              </div>
            </div>

            <div className="spec-gauge__rpm-footer">
              <span>{shownRpm.toLocaleString('en-US')} RPM</span>
            </div>
          </div>

          {/* Right: Specification Table */}
          <div className="spec-section__list-col">
            <span data-editable="home-spec-eyebrow" className="section-eyebrow">
              SPECIFICATION
            </span>
            <h2 data-editable="home-spec-title" className="spec-section__title">
              NUMBERS FROM ANOTHER TIME.
            </h2>

            <div className="spec-table" role="listbox" aria-label="Technical specifications">
              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 0}
                className={`spec-table__row${activeIndex >= 0 ? ' is-revealed' : ''}${
                  activeIndex === 0 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(0)}
                onMouseEnter={() => handleSelectSpec(0)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row1-index" className="spec-table__index">
                    01
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row1-label" className="spec-table__label">
                    NATURALLY ASPIRATED V12
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row1-value" className="spec-table__value">
                    3.0
                  </span>
                  <em data-editable="home-spec-row1-unit" className="spec-table__unit">
                    L
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 1}
                className={`spec-table__row${activeIndex >= 1 ? ' is-revealed' : ''}${
                  activeIndex === 1 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(1)}
                onMouseEnter={() => handleSelectSpec(1)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row2-index" className="spec-table__index">
                    02
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row2-label" className="spec-table__label">
                    AT 7,200 RPM
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row2-value" className="spec-table__value">
                    286
                  </span>
                  <em data-editable="home-spec-row2-unit" className="spec-table__unit">
                    hp
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 2}
                className={`spec-table__row${activeIndex >= 2 ? ' is-revealed' : ''}${
                  activeIndex === 2 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(2)}
                onMouseEnter={() => handleSelectSpec(2)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row3-index" className="spec-table__index">
                    03
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row3-label" className="spec-table__label">
                    0-100 KM/H
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row3-value" className="spec-table__value">
                    6.1
                  </span>
                  <em data-editable="home-spec-row3-unit" className="spec-table__unit">
                    s
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 3}
                className={`spec-table__row${activeIndex >= 3 ? ' is-revealed' : ''}${
                  activeIndex === 3 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(3)}
                onMouseEnter={() => handleSelectSpec(3)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row4-index" className="spec-table__index">
                    04
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row4-label" className="spec-table__label">
                    TOP SPEED
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row4-value" className="spec-table__value">
                    248
                  </span>
                  <em data-editable="home-spec-row4-unit" className="spec-table__unit">
                    km/h
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 4}
                className={`spec-table__row${activeIndex >= 4 ? ' is-revealed' : ''}${
                  activeIndex === 4 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(4)}
                onMouseEnter={() => handleSelectSpec(4)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row5-index" className="spec-table__index">
                    05
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row5-label" className="spec-table__label">
                    DRY WEIGHT
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row5-value" className="spec-table__value">
                    1,180
                  </span>
                  <em data-editable="home-spec-row5-unit" className="spec-table__unit">
                    kg
                  </em>
                </span>
              </button>

              <button
                type="button"
                role="option"
                aria-selected={activeIndex === 5}
                className={`spec-table__row${activeIndex >= 5 ? ' is-revealed' : ''}${
                  activeIndex === 5 ? ' is-active' : ''
                }`}
                onClick={() => handleSelectSpec(5)}
                onMouseEnter={() => handleSelectSpec(5)}
              >
                <span className="spec-table__left">
                  <span data-editable="home-spec-row6-index" className="spec-table__index">
                    06
                  </span>
                  <span aria-hidden="true">·</span>
                  <span data-editable="home-spec-row6-label" className="spec-table__label">
                    CARS, EVER
                  </span>
                </span>
                <span className="spec-table__right">
                  <span data-editable="home-spec-row6-value" className="spec-table__value">
                    12
                  </span>
                </span>
              </button>
            </div>

            <p data-editable="home-spec-footnote" className="spec-section__footnote">
              CONCEPT FIGURES — ILLUSTRATIVE.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
