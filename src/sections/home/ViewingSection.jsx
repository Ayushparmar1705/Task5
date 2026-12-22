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

  return (
    <section
      id="private-viewing"
      ref={sectionRef}
      data-page-id="home"
      data-section-id="home-viewing"
      className="viewing-section"
    >
      {/* Parchment dome arch that morphs immediately into a straight line on arrival */}
      <div className="viewing-section__dome-top" aria-hidden="true">
        <svg viewBox="0 0 1440 110" preserveAspectRatio="none">
          <path d={domeFillPath} className="viewing-section__dome-fill" />
        </svg>
      </div>

      <div
        className="viewing-section__inner"
        style={{
          opacity: revealOpacity,
        }}
      >
        <div className="viewing-section__intro">
          <span
            data-editable="home-viewing-eyebrow"
            className="section-eyebrow section-eyebrow--on-light"
          >
            PRIVATE VIEWING
          </span>
          <h2 className="viewing-section__title">
            <span data-editable="home-viewing-title-line1">THE SHEET</span>
            <br />
            <span data-editable="home-viewing-title-line2">COMES OFF</span>
            <br />
            <em data-editable="home-viewing-title-accent" className="viewing-section__title-serif">
              once a month.
            </em>
          </h2>
          <p data-editable="home-viewing-description" className="viewing-section__description">
            Viewings are held in the vaulted showroom in Turin, by appointment. Tell us who you are
            and we’ll send an invitation.
          </p>
        </div>

        <form className="viewing-form" onSubmit={handleSubmit} noValidate>
          <div className="viewing-form__row">
            <div className="viewing-form__field">
              <label
                htmlFor="viewing-name"
                data-editable="home-viewing-name-label"
                className="viewing-form__label"
              >
                NAME
              </label>
              <div className="viewing-form__input-wrap">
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
                  className="viewing-form__input"
                />
                <span
                  data-editable="home-viewing-name-hint"
                  className={`viewing-form__hint${name ? ' is-filled' : ''}`}
                >
                  Your name
                </span>
              </div>
            </div>

            <div className="viewing-form__field">
              <label
                htmlFor="viewing-email"
                data-editable="home-viewing-email-label"
                className="viewing-form__label"
              >
                EMAIL
              </label>
              <div className="viewing-form__input-wrap">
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
                  className="viewing-form__input"
                />
                <span
                  data-editable="home-viewing-email-hint"
                  className={`viewing-form__hint${email ? ' is-filled' : ''}`}
                >
                  you@domain.com
                </span>
              </div>
            </div>
          </div>

          <fieldset className="viewing-form__fieldset">
            <legend data-editable="home-viewing-interest-label" className="viewing-form__label">
              INTEREST
            </legend>
            <div className="viewing-form__pills">
              <button
                type="button"
                aria-pressed={interest === 'coupe'}
                className={`viewing-form__pill${interest === 'coupe' ? ' is-selected' : ''}`}
                onClick={() => setInterest('coupe')}
              >
                <span data-editable="home-viewing-interest-option1">Solare GT — Coupé</span>
              </button>
              <button
                type="button"
                aria-pressed={interest === 'spider'}
                className={`viewing-form__pill${interest === 'spider' ? ' is-selected' : ''}`}
                onClick={() => setInterest('spider')}
              >
                <span data-editable="home-viewing-interest-option2">Solare GT — Spider (2027)</span>
              </button>
              <button
                type="button"
                aria-pressed={interest === 'viewing'}
                className={`viewing-form__pill${interest === 'viewing' ? ' is-selected' : ''}`}
                onClick={() => setInterest('viewing')}
              >
                <span data-editable="home-viewing-interest-option3">Just a viewing</span>
              </button>
            </div>
          </fieldset>

          <div className="viewing-form__field viewing-form__field--full">
            <label
              htmlFor="viewing-notes"
              data-editable="home-viewing-notes-label"
              className="viewing-form__label"
            >
              ANYTHING WE SHOULD KNOW
            </label>
            <div className="viewing-form__input-wrap">
              <textarea
                id="viewing-notes"
                name="requirement"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="viewing-form__input viewing-form__textarea"
              />
              <span
                data-editable="home-viewing-notes-hint"
                className={`viewing-form__hint${notes ? ' is-filled' : ''}`}
              >
                A date that suits, a car you’ve loved…
              </span>
            </div>
          </div>

          <div className="viewing-form__actions">
            <button type="submit" className="viewing-form__submit">
              <span data-editable="home-viewing-submit-label">REQUEST AN INVITATION</span>
              <span aria-hidden="true">→</span>
            </button>

            <a href="mailto:atelier@marengo.it" className="viewing-form__direct-email">
              <span data-editable="home-viewing-direct-email">ATELIER@MARENGO.IT</span>
            </a>
          </div>

          <div className="viewing-form__feedback" aria-live="polite">
            {status === 'error-name' && (
              <p
                role="alert"
                data-editable="home-viewing-error-name"
                className="viewing-form__status viewing-form__status--error"
              >
                Please enter your name before requesting an invitation.
              </p>
            )}
            {status === 'error-email' && (
              <p
                role="alert"
                data-editable="home-viewing-error-email"
                className="viewing-form__status viewing-form__status--error"
              >
                Please enter a valid email address so we can reply.
              </p>
            )}
            {status === 'submitted' && (
              <p
                role="status"
                data-editable="home-viewing-success-message"
                className="viewing-form__status viewing-form__status--success"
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
