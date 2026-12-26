import { useState, useEffect } from "react";
import '../styles/style.css';
import '../styles/custom-style.css';
import "../styles/contact.css";

// ─── SVG Icons (inline, no FA dependency) ────────────────────────────────────
const Icon = {
  PaperPlane: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  ),
  User: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Mail: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  ),
  Phone: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l.9-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  Building: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" />
    </svg>
  ),
  Tag: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  ),
  MessageSquare: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  ),
  Edit: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  MapPin: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" /><circle cx="12" cy="10" r="3" />
    </svg>
  ),
  PhoneFull: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1.21h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l.9-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  MailFull: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" /><polyline points="22,6 12,13 2,6" />
    </svg>
  ),
  Clock: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  CheckCircle: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Chevron: ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
};

// ─── Alert / Toast ────────────────────────────────────────────────────────────
const Alert = ({ type, message, onClose }) => (
  <div className={`alert alert-${type}`} role="alert">
    {type === "success" ? <Icon.CheckCircle /> : <Icon.X />}
    <div>
      {type === "success" && <strong>Success! </strong>}
      {message}
    </div>
    <button className="alert-close" onClick={onClose} aria-label="Dismiss">
      <Icon.X />
    </button>
  </div>
);

// ─── INQUIRY_TYPES matches Django model choices ───────────────────────────────
const INQUIRY_TYPES = [
  { value: "", label: "Select inquiry type" },
  { value: "product", label: "Product Information" },
  { value: "demo", label: "Request a Demo" },
  { value: "support", label: "Technical Support" },
  { value: "pricing", label: "Pricing & Quotation" },
  { value: "partnership", label: "Partnership / Collaboration" },
  { value: "other", label: "Other" },
];

// ─── Contact Form ─────────────────────────────────────────────────────────────
const ContactForm = () => {
  const [form, setForm] = useState({
    name: "", email: "", phone: "", company: "",
    inquiry_type: "", subject: "", message: "",
  });
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null); // { type: 'success'|'error', message }
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = "Full name is required.";
    if (!form.email.trim()) errs.email = "Email address is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = "Enter a valid email.";
    if (!form.subject.trim()) errs.subject = "Subject is required.";
    if (!form.message.trim()) errs.message = "Message is required.";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    setAlert(null);

    try {
      // POST to Django contact endpoint with CSRF token from cookie
      const csrfToken = document.cookie
        .split("; ")
        .find((row) => row.startsWith("csrftoken="))
        ?.split("=")[1] ?? "";

      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken,
          Accept: "application/json",
        },
        body: JSON.stringify(form),
      });

      if (res.ok) {
        setAlert({ type: "success", message: "Your message has been sent! We'll get back to you shortly." });
        setForm({ name: "", email: "", phone: "", company: "", inquiry_type: "", subject: "", message: "" });
      } else {
        const data = await res.json().catch(() => ({}));
        const firstFieldError = Object.values(data).find((v) => Array.isArray(v) && v.length)?.[0];
        setAlert({
          type: "error",
          message: data.error || data.message || firstFieldError || "Something went wrong. Please try again.",
        });
      }
    } catch {
      setAlert({ type: "error", message: "Network error. Please check your connection and retry." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="contact-form-section">
      <div className="ct-container">
        <div className="contact-form-card">
          <h3><Icon.PaperPlane /> Send Us a Message</h3>

          {alert && (
            <Alert
              type={alert.type}
              message={alert.message}
              onClose={() => setAlert(null)}
            />
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Row 1: Name + Email */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="ct-name"><Icon.User /> Full Name *</label>
                <input id="ct-name" name="name" type="text" className="form-control"
                  placeholder="John Doe" value={form.name} onChange={handleChange} />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="ct-email"><Icon.Mail /> Email Address *</label>
                <input id="ct-email" name="email" type="email" className="form-control"
                  placeholder="you@example.com" value={form.email} onChange={handleChange} />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>
            </div>

            {/* Row 2: Phone + Company */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="ct-phone"><Icon.Phone /> Phone Number</label>
                <input id="ct-phone" name="phone" type="tel" className="form-control"
                  placeholder="+91 90000 00000" value={form.phone} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="ct-company"><Icon.Building /> Company Name</label>
                <input id="ct-company" name="company" type="text" className="form-control"
                  placeholder="Your company" value={form.company} onChange={handleChange} />
              </div>
            </div>

            {/* Row 3: Inquiry Type + Subject */}
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="ct-inquiry"><Icon.Tag /> Inquiry Type *</label>
                <select id="ct-inquiry" name="inquiry_type" className="form-control"
                  value={form.inquiry_type} onChange={handleChange}>
                  {INQUIRY_TYPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ct-subject"><Icon.MessageSquare /> Subject *</label>
                <input id="ct-subject" name="subject" type="text" className="form-control"
                  placeholder="How can we help?" value={form.subject} onChange={handleChange} />
                {errors.subject && <span className="field-error">{errors.subject}</span>}
              </div>
            </div>

            {/* Message */}
            <div className="form-group">
              <label htmlFor="ct-message"><Icon.Edit /> Message *</label>
              <textarea id="ct-message" name="message" className="form-control"
                placeholder="Tell us about your needs..." value={form.message} onChange={handleChange} />
              {errors.message && <span className="field-error">{errors.message}</span>}
            </div>

            <div className="form-submit-center">
              <button type="submit" className="btn-segritech" disabled={submitting}>
                {submitting
                  ? <><div className="btn-spinner" /> Sending…</>
                  : <><Icon.PaperPlane /> Send Message</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

// ─── Contact Info Section ─────────────────────────────────────────────────────
const ContactInfo = () => (
  <section className="contact-info-section">
    <div className="ct-container">
      <div className="section-title">
        <h2>Contact Information</h2>
        <p>Multiple ways to reach our team of agricultural technology experts</p>
      </div>

      <div className="info-cards-grid">
        <div className="contact-info-card">
          <div className="icon-wrap"><Icon.MapPin /></div>
          <h4>Visit Our Office</h4>
          <p>
            CIE, Vindhya C4, IIIT Hyderabad,<br />
            Prof. CR Rao Road, Gachibowli,<br />
            Hyderabad, Telangana – 500032
          </p>
        </div>

        <div className="contact-info-card">
          <div className="icon-wrap"><Icon.PhoneFull /></div>
          <h4>Call Us</h4>
          <p>
            <strong>Segritech</strong><br />
            Phone: <a href="tel:+919358859955">+91 93588 59955</a>
          </p>
        </div>

        <div className="contact-info-card">
          <div className="icon-wrap"><Icon.MailFull /></div>
          <h4>Email Us</h4>
          <p>
            General: <a href="mailto:namaste@segritech.com">namaste@segritech.com</a>
          </p>
        </div>
      </div>

      {/* Office Hours */}
      <div className="office-hours" style={{ maxWidth: "520px" }}>
        <h4><Icon.Clock /> Office Hours</h4>
        <ul className="hours-list">
          {[
            ["Monday – Friday", "9:00 AM – 6:00 PM"],
            ["Saturday", "10:00 AM – 4:00 PM"],
            ["Sunday", "Closed"],
            ["Support Hotline", "24/7 Available"],
          ].map(([day, time]) => (
            <li key={day}><span>{day}</span><span>{time}</span></li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

// ─── Map Section (OpenStreetMap iframe — no JS lib needed) ────────────────────
const MapSection = () => (
  <section className="map-section">
    <div className="ct-container">
      <div className="section-title">
        <h2>Find Us on Map</h2>
        <p>Located at IIIT Hyderabad, Gachibowli – The tech hub of Hyderabad</p>
      </div>
      <div className="map-wrapper">
        {/* OpenStreetMap embed centred on IIIT Hyderabad */}
        <iframe
          title="Segritech Location"
          src="https://www.openstreetmap.org/export/embed.html?bbox=78.3442%2C17.4407%2C78.3542%2C17.4487&layer=mapnik&marker=17.4447%2C78.3492"
          loading="lazy"
          allowFullScreen
        />
      </div>
    </div>
  </section>
);

// ─── FAQ Item ─────────────────────────────────────────────────────────────────
const FaqItem = ({ faq, index, isOpen, onToggle }) => (
  <div
    className="faq-item"
    style={{ animationDelay: `${index * 60}ms` }}
  >
    <button
      className="faq-header"
      onClick={() => onToggle(faq.id)}
      aria-expanded={isOpen}
      type="button"
    >
      <h5>{faq.question}</h5>
      <Icon.Chevron className={`faq-chevron${isOpen ? " open" : ""}`} />
    </button>
    <div className={`faq-body${isOpen ? " open" : ""}`}>
      <div className="faq-body-inner">
        {String(faq.answer).split("\n").map((line, i) =>
          line.trim() ? <p className={'whitee'} key={i}>{line}</p> : <br key={i} />
        )}
      </div>
    </div>
  </div>
);

// ─── FAQ Section ──────────────────────────────────────────────────────────────
const FaqSection = () => {
  const [faqs, setFaqs] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetch("/api/faq-section/", { signal: controller.signal, headers: { Accept: "application/json" } })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : Array.isArray(data.faqs) ? data.faqs : [];
        setFaqs(list);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load FAQs.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [retry]);

  const handleToggle = (id) => setOpenId((prev) => (prev === id ? null : id));

  return (
    <section className="faq-section">
      <div className="ct-container">
        <div className="section-title">
          <h2>Frequently Asked Questions</h2>
          <p>Quick answers to common questions about our agricultural technology solutions</p>
        </div>

        <div className="faq-list">
          {loading && (
            <div className="faq-loading" role="status">
              <div className="faq-spinner" aria-hidden="true" />
              Loading FAQs…
            </div>
          )}

          {!loading && error && (
            <div className="faq-error" role="alert">
              <p>⚠️ {error}</p>
              <button className="btn-segritech" style={{ marginTop: 16 }}
                onClick={() => setRetry((c) => c + 1)}>Retry</button>
            </div>
          )}

          {!loading && !error && faqs.length === 0 && (
            <p className="faq-empty">No FAQs available at the moment.</p>
          )}

          {!loading && !error && faqs.length > 0 &&
            faqs.slice(0, 5).map((faq, index) => (
              <FaqItem key={faq.id} faq={faq} index={index}
                isOpen={openId === faq.id} onToggle={handleToggle} />
            ))
          }

          <div className="faq-cta">
            <a href="/faq/" className="btn-segritech" onClick={() => window.scrollTo(0, 0)}>View More Questions</a>
          </div>
        </div>
      </div>
    </section>
  );
};
import { FaFacebookF, FaLinkedinIn, FaInstagram } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
// ─── Social Section ───────────────────────────────────────────────────────────
const socials = [
  { href: "https://www.facebook.com/Segritech1/", label: "Facebook", icon: FaFacebookF },
  { href: "https://x.com/segri_tech", label: "Twitter/X", icon: FaXTwitter },
  { href: "https://www.linkedin.com/company/segritech/", label: "LinkedIn", icon: FaLinkedinIn },
  { href: "https://www.instagram.com/segritech/", label: "Instagram", icon: FaInstagram },
];

const SocialSection = () => (
  <section className="social-connect">
    <div className="ct-container">
      <h3>Connect With Us</h3>
      <p>Follow us on social media for the latest updates on agricultural technology</p>
      <div className="social-icons">
        {socials.map((s) => {
          const Icon = s.icon;
          return (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="social-icon"
              aria-label={s.label}
            >
              <Icon />
            </a>
          );
        })}
      </div>
    </div>
  </section>
);

// ─── Root Contact Page ────────────────────────────────────────────────────────
const Contact = () => (
  <>
    {/* Hero */}
    <section className="contact-hero">
      <div className="ct-container">
        <h1>Get In Touch</h1>
        <p>
          Ready to revolutionize your agricultural operations? We're here to help you implement
          cutting-edge seed sorting and grading technology that will transform your business.
        </p>
      </div>
    </section>

    <ContactForm />
    <ContactInfo />
    <MapSection />
    <FaqSection />
    <SocialSection />
  </>
);

export default Contact;