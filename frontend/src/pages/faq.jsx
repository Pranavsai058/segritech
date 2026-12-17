import { useState, useEffect } from "react";
import "../styles/custom-style.css";
import "../styles/faqs.css";

// ─── Chevron SVG Icon ─────────────────────────────────────────────────────────
const ChevronIcon = () => (
  <svg
    className="accordion-icon"
    viewBox="0 0 24 24"
    fill="none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

// ─── Single Accordion Item ─────────────────────────────────────────────────────
const AccordionItem = ({ faq, index, isOpen, onToggle }) => (
  <div
    className="accordion-item visible"
    style={{ animationDelay: `${index * 80}ms` }}
  >
    <h2 className="accordion-header">
      <button
        className={`accordion-button${isOpen ? " active" : ""}`}
        type="button"
        onClick={() => onToggle(faq.id)}
        aria-expanded={isOpen}
        aria-controls={`faq-collapse-${faq.id}`}
      >
        {faq.question}
        <ChevronIcon />
      </button>
    </h2>

    <div
      id={`faq-collapse-${faq.id}`}
      className={`accordion-collapse${isOpen ? " show" : ""}`}
      role="region"
    >
      <div className="accordion-body">
        {String(faq.answer)
          .split("\n")
          .map((line, i) =>
            line.trim() ? <p className={'linee'} key={i}>{line}</p> : <br key={i} />
          )}
      </div>
    </div>
  </div>
);

// ─── Main FAQ Page Component ───────────────────────────────────────────────────
const FAQ = () => {
  const [faqs, setFaqs]           = useState([]);
  const [openId, setOpenId]       = useState(null);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    // AbortController cancels the in-flight request on cleanup.
    // This correctly handles React StrictMode double-invoke without
    // a manual cancelled flag that fires too early.
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    fetch("/api/faq/", {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        // Safely handle { faqs: [...] } or a bare array
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.faqs)
          ? data.faqs
          : [];

        setFaqs(list);
        if (list.length > 0) setOpenId(list[0].id);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return; // StrictMode cleanup — not a real error
        setError(err.message || "Failed to load FAQs.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  const handleToggle = (id) =>
    setOpenId((prev) => (prev === id ? null : id));

  return (
    <>
      {/* ── Hero ── */}
      <section className="faq-hero">
        <div className="faq-container">
          <h1>Frequently Asked Questions</h1>
          <p>
            Find answers to common questions about our cutting-edge post-harvest
            automation solutions, powered by AI &amp; robotics.
          </p>
        </div>
      </section>

      {/* ── Content ── */}
      <section className="faq-content">
        <div className="faq-container">
          <div className="faq-inner">

            {loading && (
              <div className="faq-loading" role="status" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                Loading FAQs…
              </div>
            )}

            {!loading && error && (
              <div className="faq-error" role="alert">
                <p>⚠️ {error}</p>
                <button
                  className="btn-segritech"
                  onClick={() => setRetryCount((c) => c + 1)}
                >
                  Retry
                </button>
              </div>
            )}

            {!loading && !error && (
              <>
                {faqs.length > 0 ? (
                  <div className="accordion" role="list">
                    {faqs.map((faq, index) => (
                      <AccordionItem
                        key={faq.id}
                        faq={faq}
                        index={index}
                        isOpen={openId === faq.id}
                        onToggle={handleToggle}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="faq-empty">No FAQs available at the moment.</p>
                )}

                <div className="faq-cta">
                  <p>Still have questions? We&#39;re here to help!</p>
                  <div className="faq-cta-buttons">
                    <a href="/contact" className="btn-segritech" onClick={() => window.scrollTo(0, 0)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth={2} strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                      </svg>
                      Contact Us
                    </a>
                    <a href="tel:+919358859955" className="btn-segritech">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                        stroke="currentColor" strokeWidth={2} strokeLinecap="round"
                        strokeLinejoin="round" aria-hidden="true">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1.21h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 6 6l.9-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 21.73 16z" />
                      </svg>
                      Call Now
                    </a>
                  </div>
                </div>
              </>
            )}

          </div>
        </div>
      </section>
    </>
  );
};

export default FAQ;