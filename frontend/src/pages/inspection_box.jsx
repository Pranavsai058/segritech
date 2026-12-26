import { useState } from "react";
import '../styles/custom-style.css';
import '../styles/style.css';
import "../styles/inspection_box.css";

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Eye: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
    </svg>
  ),
  Mail: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  ),
  Download: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
  Camera: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
    </svg>
  ),
  Zap: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  BarChart: () => (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>
    </svg>
  ),
  PaperPlane: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  CheckCircle: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
};

// ─── Alert Component ──────────────────────────────────────────────────────────
const Alert = ({ message, onClose }) => (
  <div className="alert">
    <Icon.CheckCircle />
    <div>
      <strong>Success!</strong><br />
      {message}
    </div>
    <button className="alert-close" onClick={onClose} aria-label="Close">
      <Icon.X />
    </button>
  </div>
);

// Backend origin — static files (like this brochure) are served by Django,
// which may be a different origin than the React app depending on deploy
// setup. Update this if your backend domain changes.
const BACKEND_URL = 'https://segritech.com';

// ─── Hero Section ─────────────────────────────────────────────────────────────
const Hero = () => {
  const handleDownload = async () => {
    // Cache-bust: Chrome's PDF viewer caches a render per exact URL, so a
    // replaced brochure with the same filename can still show stale
    // content/title without this.
    const brochureUrl = `${BACKEND_URL}/media/brochures/Inspection-Box.pdf?v=${Date.now()}`;
    const brochureFile = 'Inspection_Box_Brochure.pdf';

    // Open the tab synchronously, before any await, so it isn't blocked
    // as a non-user-triggered popup.
    const newTab = window.open('', '_blank');

    try {
      const response = await fetch(brochureUrl);
      if (!response.ok) throw new Error(`Failed to fetch brochure (${response.status})`);
      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = brochureFile;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      if (newTab) newTab.close();
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Error downloading Inspection Box brochure:', err);
      if (newTab) {
        newTab.location.href = brochureUrl;
      } else {
        window.location.href = brochureUrl;
      }
    }
  };

  return (
    <section className="product-hero">
      <div className="ib-container">
        <div className="hero-grid">
          <div className="hero-content">
            <h1>
              Inspection Box
              <span className="hero-subtitle">Advanced Quality Control System</span>
            </h1>
            <p>
              Transform your quality control process with our state-of-the-art Inspection Box.
              Powered by advanced AI and computer vision technology, it delivers precise,
              consistent, and rapid quality assessments for agricultural products.
            </p>
            <div className="hero-buttons">
              <a href="#features" className="btn btn-primary">
                <Icon.Eye /> Explore Features
              </a>
              <a href="#contact" className="btn btn-secondary">
                <Icon.Mail /> Contact Us
              </a>
              <button onClick={handleDownload} className="btn btn-secondary">
                <Icon.Download /> Download Brochure
              </button>
            </div>
          </div>
          <div className="hero-image">
            <img src="/static/web/inspection_box.jpg" alt="Inspection Box" />
          </div>
        </div>
      </div>
    </section>
  );
};


// ─── Features Section ─────────────────────────────────────────────────────────
const features = [
  {
    icon: <Icon.Camera />,
    title: "AI-Powered Imaging",
    desc: "High-resolution cameras combined with advanced AI algorithms for precise quality assessment and defect detection.",
  },
  {
    icon: <Icon.Zap />,
    title: "Real-time Processing",
    desc: "Instant analysis and results with our powerful processing unit, enabling quick decision-making.",
  },
  {
    icon: <Icon.BarChart />,
    title: "Data Analytics",
    desc: "Comprehensive reporting and analytics dashboard for tracking quality metrics and trends.",
  },
];

const Features = () => (
  <section id="features" className="features-section">
    <div className="ib-container">
      <div className="section-title">
        <span className="section-label">Features</span>
        <h2>Advanced Capabilities</h2>
      </div>
      <div className="features-grid">
        {features.map((f, i) => (
          <div key={i} className="feature-card">
            <div className="feature-icon">{f.icon}</div>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Technical Specs Section ──────────────────────────────────────────────────
const specs = [
  { param: "Inspection Speed", value: "10 fruits/sec", note: "(real-time)" },
  { param: "Frame Rate", value: "200–300+ fps", note: null },
  { param: "Accuracy (Visual Defects)", value: ">95%", note: "(depending on crop type)" },
  { param: "Crop Compatibility", value: "15+ Fruits & Vegetables", note: null },
  { param: "Connectivity", value: "USB, LAN", note: "(Optional 4G/Wi-Fi)" },
  { param: "Power Supply", value: "230V AC", note: "(UPS Compatible)" },
];

const Specs = () => (
  <section className="specs-section">
    <div className="ib-container">
      <div className="section-title">
        <span className="section-label">Technical Specifications</span>
        <h2>Performance Parameters</h2>
        <p>Advanced technical capabilities for precision quality control and inspection</p>
      </div>
      <div className="specs-container">
        <div className="specs-table-wrapper">
          <table className="specs-table">
            <thead>
              <tr>
                <th>Parameter</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {specs.map((s, i) => (
                <tr key={i}>
                  <td>{s.param}</td>
                  <td>
                    {s.value}{" "}
                    {s.note && <span className="spec-note">{s.note}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>
);

// ─── Contact/Inquiry Form ─────────────────────────────────────────────────────
const ContactForm = () => {
  const [form, setForm] = useState({
    name: "", email: "", phone: "", company: "", message: "",
  });
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.name.trim())    errs.name    = "Name is required.";
    if (!form.email.trim())   errs.email   = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = "Enter a valid email.";
    if (!form.phone.trim())   errs.phone   = "Phone number is required.";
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
      const res = await fetch("/api/send-inquiry/", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ ...form, product: "Inspection Box" }),
      });

      if (res.ok) {
        setAlert("Your inquiry has been submitted! We'll get back to you shortly.");
        setForm({ name: "", email: "", phone: "", company: "", message: "" });
      } else {
        const data = await res.json().catch(() => ({}));
        setAlert(data.error || data.message || "Something went wrong. Please try again.");
      }
    } catch {
      setAlert("Network error. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="contact-section">
      <div className="ib-container">
        <div className="section-title">
          <h2 style={{ color: "var(--accent-green)" }}>Reach Out to Us</h2>
          <p>
            Interested in seeing the Inspection Box in action? Fill out the form below and our team
            will get back to you shortly.
          </p>
        </div>

        <div className="contact-form-wrapper">
          {alert && <Alert message={alert} onClose={() => setAlert(null)} />}

          <form className="contact-form" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="ib-name">Your Name *</label>
                <input id="ib-name" name="name" type="text" className="form-control"
                  placeholder="John Doe" value={form.name} onChange={handleChange} />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="ib-email">Your Email *</label>
                <input id="ib-email" name="email" type="email" className="form-control"
                  placeholder="you@example.com" value={form.email} onChange={handleChange} />
                {errors.email && <span className="field-error">{errors.email}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="ib-phone">Phone Number *</label>
                <input id="ib-phone" name="phone" type="tel" className="form-control"
                  placeholder="+91 90000 00000" value={form.phone} onChange={handleChange} />
                {errors.phone && <span className="field-error">{errors.phone}</span>}
              </div>

              <div className="form-field">
                <label htmlFor="ib-company">Company Name</label>
                <input id="ib-company" name="company" type="text" className="form-control"
                  placeholder="Your company" value={form.company} onChange={handleChange} />
              </div>

              <div className="form-field full-width">
                <label htmlFor="ib-message">Your Message *</label>
                <textarea id="ib-message" name="message" className="form-control"
                  placeholder="Tell us about your needs..." value={form.message} onChange={handleChange} />
                {errors.message && <span className="field-error">{errors.message}</span>}
              </div>
            </div>

            <div className="form-submit">
              <button type="submit" className="btn-submit" disabled={submitting}>
                {submitting
                  ? <><div className="btn-spinner" /> Sending…</>
                  : <><Icon.PaperPlane /> Submit Inquiry</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

// ─── Root InspectionBox Component ─────────────────────────────────────────────
const InspectionBox = () => (
  <>
    <Hero />
    <Features />
    <Specs />
    <ContactForm />
  </>
);

export default InspectionBox;