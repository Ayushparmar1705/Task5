import { useRef, useState } from 'react';
import { useDomeCurve } from '../../utils/useDomeCurve.js';

export default function ViewingSection() {
  const sectionRef = useRef(null);
  const activeCurve = useDomeCurve(sectionRef, 0.78, 0.92);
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
    'p-0 font-mono text-sm leading-[1.5] font-normal tracking-[0.2em] text-[var(--color-text-on-light)] opacity-65';
  const fieldClass = 'flex min-w-0 flex-col gap-4';
  const inputBaseClass =
    'block w-full min-w-0 rounded-none border-0 border-b border-[var(--color-border-on-light)] bg-transparent px-0 pt-2 pb-3.5 font-body text-xl leading-[1.5] font-normal text-[var(--color-text-on-light)] transition-[border-color] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] focus:border-b-[var(--color-accent)] focus:outline-none';
  const hintBaseClass =
    'pointer-events-none absolute top-2 right-0 left-0 truncate font-body text-xl leading-[1.5] font-normal text-[var(--color-text-on-light)] transition-opacity duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)]';
  const pillBaseClass =
    'min-h-[52px] cursor-pointer whitespace-nowrap rounded-full border px-[30px] py-3 font-body text-[17.5px] leading-[26px] font-normal aria-pressed:font-medium transition-[background-color,color,border-color] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)]';

  return (
    <section
      id="private-viewing"
      ref={sectionRef}
      data-page-id="home"
      data-section-id="home-viewing"
      className="relative bg-[var(--color-surface-alt)] pt-[clamp(4rem,5.05vw,6rem)] pb-[clamp(4rem,5.42vw,6.4375rem)] text-[var(--color-text-on-light)] [--color-surface-alt:#ebe5d5] [--color-accent:#8e1c28]"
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
        className="mx-auto grid w-[calc(100%-2.5rem)] grid-cols-1 items-start gap-12 will-change-[opacity] min-[769px]:w-[calc(100%-3.75rem)] min-[1025px]:grid-cols-2 min-[1025px]:gap-16"
        style={{
          opacity: revealOpacity,
        }}
      >
        <div>
          <span
            data-editable="home-viewing-eyebrow"
            className="mb-[22px] block font-mono text-sm leading-[1.5] font-normal tracking-[0.24em] text-[var(--color-accent)] uppercase"
          >
            PRIVATE VIEWING
          </span>
          <h2 className="m-0 mb-11 flex flex-col items-start font-display text-[clamp(2.25rem,4.42vw,5.25rem)] leading-[1.067] font-normal tracking-[0.05em] text-[var(--color-text-on-light)]">
            <span data-editable="home-viewing-title-line1">THE SHEET</span>
            <span data-editable="home-viewing-title-line2">COMES OFF</span>
            <em
              data-editable="home-viewing-title-accent"
              className="block font-serif text-[clamp(2.75rem,4.74vw,5.625rem)] leading-[1.0222] font-normal tracking-[-0.02em] italic"
            >
              once a month.
            </em>
          </h2>
          <p
            data-editable="home-viewing-description"
            className="m-0 max-w-[30rem] font-body text-xl leading-[1.65] font-normal text-[var(--color-text-on-light)] opacity-82"
          >
            Viewings are held in the museum hall in Modena, by appointment. Tell us who you are
            and we&rsquo;ll send an invitation.
          </p>
        </div>

        <form
          className="relative flex min-w-0 flex-col gap-8 pt-0 min-[1025px]:pt-3"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="grid grid-cols-1 gap-x-9 gap-y-8 min-[769px]:grid-cols-2">
            <div className={fieldClass}>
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
                  className={`${hintBaseClass} ${
                    name ? 'opacity-0' : 'opacity-50'
                  }`}
                >
                  Your name
                </span>
              </div>
            </div>

            <div className={fieldClass}>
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
                  className={`${hintBaseClass} ${
                    email ? 'opacity-0' : 'opacity-50'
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
            <div className="mt-4 flex flex-wrap gap-[13px]">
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
                <span data-editable="home-viewing-interest-option1">Alba GT — Coupé</span>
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
                <span data-editable="home-viewing-interest-option2">Alba GT — Spider (2027)</span>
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

          <div className={fieldClass}>
            <label htmlFor="viewing-notes" data-editable="home-viewing-notes-label" className={labelClass}>
              ANYTHING WE SHOULD KNOW
            </label>
            <div className="relative">
              <textarea
                id="viewing-notes"
                name="requirement"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={`${inputBaseClass} min-h-32 resize-none`}
              />
              <span
                data-editable="home-viewing-notes-hint"
                className={`${hintBaseClass} ${
                  notes ? 'opacity-0' : 'opacity-50'
                }`}
              >
                A date that suits, a car you&rsquo;ve loved…
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-[30px]">
            <button
              type="submit"
              className="inline-flex min-h-[61px] max-w-full cursor-pointer items-center justify-center gap-4 rounded-full border-0 bg-[var(--color-accent)] px-6 py-[19px] font-mono text-xs leading-[23px] font-normal tracking-[0.2em] text-[var(--color-on-accent)] min-[400px]:px-11 min-[400px]:text-sm transition-[background-color,transform] duration-[var(--duration-fast)] [transition-timing-function:var(--ease-luxury)] hover:-translate-y-px hover:bg-[var(--color-accent-hover)]"
            >
              <span data-editable="home-viewing-submit-label">REQUEST AN INVITATION</span>
              <span aria-hidden="true">→</span>
            </button>

            <a
              href="mailto:atelier@marengo.it"
              className="font-mono text-sm font-normal tracking-[0.16em] text-[var(--color-text-on-light)] opacity-65 no-underline hover:text-[var(--color-accent)] hover:opacity-100"
            >
              <span data-editable="home-viewing-direct-email">ATELIER@MARENGO.IT</span>
            </a>
          </div>

          <div className="absolute top-full left-0 mt-4 w-full" aria-live="polite">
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
                Your private viewing request has been noted for our next Modena showing.
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
