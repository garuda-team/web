import { useEffect, useRef, useState } from "react";
import { GhostWord, SplitWords } from "./Reveal.jsx";
import { ghosts, site, ui } from "../content.js";

const c = ui.contact;

const LIMITS = { name: 60, email: 80, message: 800 };
const MAX_MAILTO = 2000;

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Lone surrogates make encodeURIComponent throw; swap them for U+FFFD.
const wellFormed = (v) =>
  v.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g, (m) => (m.length === 2 ? m : "\uFFFD"));

const buildHref = ({ name, email, message }) =>
  `mailto:${site.contactEmail}?subject=${encodeURIComponent(c.subject)}&body=${encodeURIComponent(
    wellFormed(`${message}\n\n${c.signaturePrefix}${name.trim()} <${email.trim()}>`)
  )}`;

const FIELD_ORDER = ["name", "email", "message"];

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  const warnTimer = useRef(null);
  const formRef = useRef(null);
  const focusPending = useRef(false);

  // The encoded mailto can outgrow the limit before the character counter does.
  const over = buildHref(form).length > MAX_MAILTO;
  const shown = status ?? (over ? { text: c.tooLong, warn: true } : null);

  const clearWarnTimer = () => {
    if (warnTimer.current !== null) {
      clearTimeout(warnTimer.current);
      warnTimer.current = null;
    }
  };

  useEffect(() => clearWarnTimer, []);

  // Focus after commit so the error text and aria-describedby are in place.
  useEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    const first = FIELD_ORDER.find((k) => errors[k]);
    if (first) formRef.current?.elements.namedItem(first)?.focus();
  }, [errors]);

  const set = (k) => (e) => {
    clearWarnTimer();
    setForm({ ...form, [k]: e.target.value });
    setStatus(null);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    clearWarnTimer();
    const errs = {};
    if (!form.name.trim()) errs.name = c.required;
    if (!form.email.trim()) errs.email = c.required;
    else if (!isEmail(form.email.trim())) errs.email = c.invalidEmail;
    if (!form.message.trim()) errs.message = c.required;
    setErrors(errs);
    if (Object.keys(errs).length) {
      focusPending.current = true;
      return;
    }

    if (over) {
      // Empty first, then set on a later tick, so the live region re-announces.
      setStatus({ text: "", warn: true });
      warnTimer.current = setTimeout(() => {
        warnTimer.current = null;
        setStatus({ text: c.tooLong, warn: true });
      }, 50);
      return;
    }
    setStatus({ text: c.sending, warn: false });
    window.location.href = buildHref(form);
  };

  return (
    <section id="contact" className="section contact surface-paper" data-surface="paper" data-wave aria-labelledby="contact-title">
      <GhostWord text={ghosts.contact} />
      <div className="wrap">
        <div className="section-head">
          <SplitWords as="h2" id="contact-title" className="h2" text={c.title} />
          <p className="contact__lead">{c.lead}</p>
        </div>

        <form ref={formRef} className="contact__form" onSubmit={onSubmit} noValidate>
          <div className="contact__row">
            <label className="contact__field">
              <span className="contact__label">{c.name}</span>
              <input
                type="text"
                name="name"
                maxLength={LIMITS.name}
                autoComplete="name"
                placeholder={c.namePlaceholder}
                value={form.name}
                onChange={set("name")}
                aria-invalid={errors.name ? "true" : undefined}
              />
              {errors.name ? <span className="contact__error">{errors.name}</span> : null}
            </label>

            <label className="contact__field">
              <span className="contact__label">{c.email}</span>
              <input
                type="email"
                name="email"
                maxLength={LIMITS.email}
                autoComplete="email"
                placeholder={c.emailPlaceholder}
                value={form.email}
                onChange={set("email")}
                aria-invalid={errors.email ? "true" : undefined}
              />
              {errors.email ? <span className="contact__error">{errors.email}</span> : null}
            </label>
          </div>

          <div className="contact__field">
            <label htmlFor="contact-message">
              <span className="contact__label">{c.message}</span>
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={5}
              maxLength={LIMITS.message}
              aria-describedby={["contact-counter", errors.message && "contact-message-error", over && "contact-status"].filter(Boolean).join(" ")}
              placeholder={c.messagePlaceholder}
              value={form.message}
              onChange={set("message")}
              aria-invalid={errors.message || over ? "true" : undefined}
            />
            <span id="contact-counter" className="contact__counter">
              {c.counter.replace("{used}", form.message.length).replace("{max}", LIMITS.message)}
            </span>
            {errors.message ? <span id="contact-message-error" className="contact__error">{errors.message}</span> : null}
          </div>

          <div className="contact__actions">
            <button type="submit" className="contact__send">{c.send}</button>
            <span className={`contact__status${shown?.warn ? " contact__status--warn" : ""}`} id="contact-status" role="status">
              {shown ? shown.text : ""}
            </span>
          </div>

          <p className="contact__fallback">
            {c.orWriteTo}{" "}
            <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>
          </p>
        </form>
      </div>
    </section>
  );
}
