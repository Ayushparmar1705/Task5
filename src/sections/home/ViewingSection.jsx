import { useRef, useState } from 'react';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

export default function ViewingSection() {
  const sectionRef = useRef(null);
  const activeCurve = useDomeCurve(sectionRef, 0.68);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [interest, setInterest] = useState('coupe');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'error-name' | 'error-email' | 'submitted'

  const archDip = (109 - activeCurve * 101).toFixed(1);
  const domeFillPath = `M0,110 C380,${archDip} 1060,${archDip} 1440,110 L1440,110 L0,110 Z`;
  // Light while dome is rounded; animates briskly to full dark contrast as it straightens
  const revealOpacity = 1 - activeCurve * 0.7;

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setStatus('error-name');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setStatus('error-email');
      return;
    }

    setStatus('submitted');
  };

  const labelClass =
    'p-0 font-mono text-[0.62rem] font-medium tracking-[0.22em] text-[var(--color-muted-on-light)]';
  const inputBaseClass =
    'w-full rounded-none border-0 border-b border-[var(--color-border-on-light)] bg-transparent py-[0.55rem] text-[0.92rem] text-[var(--color-text-on-light)] transition-[border-color] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] focus:border-b-[var(--color-accent)] focus:outline-none';
  const pillBaseClass =
    'cursor-pointer rounded-[var(--radius-pill)] border px-[1.18rem] py-[0.54rem] text-[0.8rem] transition-[background-color,color,border-color] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)]';

  return (
    <section
      id="private-viewing"
      ref={sectionRef}
      data-page-id="home"
      data-section-id="home-viewing"
      className="relative bg-[var(--color-surface-alt)] py-[clamp(3.5rem,6vw,5.5rem)] text-[var(--color-text-on-light)]"
    >
      {/* Parchment dome arch that morphs immediately into a straight line on arrival */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[8] h-[clamp(3.2rem,6.2vw,5.8rem)] -translate-y-[99%] overflow-hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none" className="block h-full w-full">
          <path d={domeFillPath} className="fill-[var(--color-surface-alt)]" />
        </svg>
      </div>

      <div
        className="mx-auto grid w-[min(100%-3rem,80rem)] grid-cols-1 items-start gap-[2.5rem] will-change-[opacity,transform] min-[1025px]:grid-cols-[minmax(18rem,0.92fr)_minmax(0,1.08fr)] min-[1025px]:gap-[clamp(2.5rem,6vw,6.5rem)]"
        style={{
          opacity: revealOpacity,
        }}
      >
        <div>
          <span
            data-editable="home-viewing-eyebrow"
            className="mb-4 block font-mono text-[0.6875rem] font-medium tracking-[0.24em] text-[var(--color-accent)] uppercase"
          >
            PRIVATE VIEWING
          </span>
          <h2 className="m-0 mb-[1.45rem] [font-family:'Montserrat',var(--font-display)] text-[clamp(2.25rem,4.2vw,3.65rem)] leading-[0.98] font-light tracking-[0.02em] text-[var(--color-text-on-light)]">
            <span data-editable="home-viewing-title-line1">THE SHEET</span>
            <br />
            <span data-editable="home-viewing-title-line2">COMES OFF</span>
            <br />
            <em
              data-editable="home-viewing-title-accent"
              className="font-serif text-[clamp(2.45rem,4.6vw,3.95rem)] leading-[1.02] font-normal italic"
            >
              once a month.
            </em>
          </h2>
          <p
            data-editable="home-viewing-description"
            className="m-0 max-w-[22.5rem] text-[0.88rem] leading-[1.6] text-[var(--color-muted-on-light)]"
          >
            Viewings are held in the vaulted showroom in Turin, by appointment. Tell us who you are
            and we’ll send an invitation.
          </p>
        </div>

        <form
          className="flex flex-col gap-[1.85rem] pt-0 min-[1025px]:pt-[1.6rem]"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="grid grid-cols-1 gap-[1.75rem] min-[769px]:grid-cols-2">
            <div className="flex flex-col gap-[0.45rem]">
              <label htmlFor="viewing-name" data-editable="home-viewing-name-label" className={labelClass}>
                NAME
              </label>
              <div className="relative">
                <input
                  id="viewing-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (status !== 'idle') setStatus('idle');
                  }}
                  className={inputBaseClass}
                />
                <span
                  data-editable="home-viewing-name-hint"
                  className={`pointer-events-none absolute top-[0.55rem] left-0 text-[0.9rem] text-[var(--color-muted-on-light)] transition-opacity duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] ${
                    name ? 'opacity-0' : 'opacity-[0.56]'
                  }`}
                >
                  Your name
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-[0.45rem]">
              <label htmlFor="viewing-email" data-editable="home-viewing-email-label" className={labelClass}>
                EMAIL
              </label>
              <div className="relative">
                <input
                  id="viewing-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status !== 'idle') setStatus('idle');
                  }}
                  className={inputBaseClass}
                />
                <span
                  data-editable="home-viewing-email-hint"
                  className={`pointer-events-none absolute top-[0.55rem] left-0 text-[0.9rem] text-[var(--color-muted-on-light)] transition-opacity duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] ${
                    email ? 'opacity-0' : 'opacity-[0.56]'
                  }`}
                >
                  you@domain.com
                </span>
              </div>
            </div>
          </div>

          <fieldset className="m-0 border-0 p-0">
            <legend data-editable="home-viewing-interest-label" className={labelClass}>
              INTEREST
            </legend>
            <div className="mt-3 flex flex-wrap gap-[0.65rem]">
              <button
                type="button"
                aria-pressed={interest === 'coupe'}
                className={`${pillBaseClass} ${
                  interest === 'coupe'
                    ? 'border-[var(--color-pill-active-bg)] bg-[var(--color-pill-active-bg)] text-[var(--color-pill-active-text)]'
                    : 'border-[var(--color-border-on-light)] bg-transparent text-[var(--color-text-on-light)] hover:border-[var(--color-text-on-light)]'
                }`}
                onClick={() => setInterest('coupe')}
              >
                <span data-editable="home-viewing-interest-option1">Solare GT — Coupé</span>
              </button>
              <button
                type="button"
                aria-pressed={interest === 'spider'}
                className={`${pillBaseClass} ${
                  interest === 'spider'
                    ? 'border-[var(--color-pill-active-bg)] bg-[var(--color-pill-active-bg)] text-[var(--color-pill-active-text)]'
                    : 'border-[var(--color-border-on-light)] bg-transparent text-[var(--color-text-on-light)] hover:border-[var(--color-text-on-light)]'
                }`}
                onClick={() => setInterest('spider')}
              >
                <span data-editable="home-viewing-interest-option2">Solare GT — Spider (2027)</span>
              </button>
              <button
                type="button"
                aria-pressed={interest === 'viewing'}
                className={`${pillBaseClass} ${
                  interest === 'viewing'
                    ? 'border-[var(--color-pill-active-bg)] bg-[var(--color-pill-active-bg)] text-[var(--color-pill-active-text)]'
                    : 'border-[var(--color-border-on-light)] bg-transparent text-[var(--color-text-on-light)] hover:border-[var(--color-text-on-light)]'
                }`}
                onClick={() => setInterest('viewing')}
              >
                <span data-editable="home-viewing-interest-option3">Just a viewing</span>
              </button>
            </div>
          </fieldset>

          <div className="flex flex-col gap-[0.45rem]">
            <label htmlFor="viewing-notes" data-editable="home-viewing-notes-label" className={labelClass}>
              ANYTHING WE SHOULD KNOW
            </label>
            <div className="relative">
              <textarea
                id="viewing-notes"
                name="requirement"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`${inputBaseClass} min-h-[3.1rem] resize-y`}
              />
              <span
                data-editable="home-viewing-notes-hint"
                className={`pointer-events-none absolute top-[0.55rem] left-0 text-[0.9rem] text-[var(--color-muted-on-light)] transition-opacity duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] ${
                  notes ? 'opacity-0' : 'opacity-[0.56]'
                }`}
              >
                A date that suits, a car you’ve loved…
              </span>
            </div>
          </div>

          <div className="mt-[0.4rem] flex flex-wrap items-center gap-6">
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-[0.8rem] rounded-[var(--radius-pill)] border-0 bg-[var(--color-accent)] px-[1.9rem] py-[0.95rem] font-mono text-[0.72rem] tracking-[0.2em] text-[var(--color-on-accent)] transition-[background-color,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] hover:-translate-y-px hover:bg-[var(--color-accent-hover)]"
            >
              <span data-editable="home-viewing-submit-label">REQUEST AN INVITATION</span>
              <span aria-hidden="true">→</span>
            </button>

            <a
              href="mailto:atelier@marengo.it"
              className="font-mono text-[0.72rem] tracking-[0.16em] text-[var(--color-muted-on-light)] no-underline hover:text-[var(--color-accent)]"
            >
              <span data-editable="home-viewing-direct-email">ATELIER@MARENGO.IT</span>
            </a>
          </div>

          <div className="min-h-[1.4rem]" aria-live="polite">
            {status === 'error-name' && (
              <p
                role="alert"
                data-editable="home-viewing-error-name"
                className="m-0 text-[0.88rem] font-medium text-[var(--color-error)]"
              >
                Please enter your name before requesting an invitation.
              </p>
            )}
            {status === 'error-email' && (
              <p
                role="alert"
                data-editable="home-viewing-error-email"
                className="m-0 text-[0.88rem] font-medium text-[var(--color-error)]"
              >
                Please enter a valid email address so we can reply.
              </p>
            )}
            {status === 'submitted' && (
              <p
                role="status"
                data-editable="home-viewing-success-message"
                className="m-0 text-[0.88rem] font-medium text-[var(--color-success)]"
              >
                Your private viewing request has been noted for our next Turin showing.
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
