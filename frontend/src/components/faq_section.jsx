import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/faq-section.css";

const FaqSection = () => {
  const [faqs, setFaqs] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/faq/")
      .then((res) => res.json())
      .then((data) => {
        // If your API returns { faqs: [...] }
        if (data.faqs) {
          setFaqs(data.faqs);
        } else {
          setFaqs(data);
        }
      })
      .catch((err) => console.error("FAQ fetch error:", err));
  }, []);

  const toggleAccordion = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  return (
    <section className="faq-section">
      <div className="container">
        <div className="section-title text-center">
          <h2>Frequently Asked Questions</h2>
          <p>
            Find answers to common questions about our products and services
          </p>
        </div>

        <div className="accordion">
          {faqs.map((faq, index) => (
            <div
              key={faq.id || index}
              className={`accordion-item ${
                activeIndex === index ? "active" : ""
              }`}
            >
              <button
                className="accordion-button"
                onClick={() => toggleAccordion(index)}
              >
                {faq.question}
                <span className="arrow">
                  {activeIndex === index ? "−" : "+"}
                </span>
              </button>

              <div
                className={`accordion-content ${
                  activeIndex === index ? "show" : ""
                }`}
              >
                <p>{faq.answer}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="view-more">
          <button
            className="btn-segritech"
            onClick={() => { window.scrollTo(0, 0); navigate("/faqs"); }}
          >
            View More Questions
          </button>
        </div>
      </div>
    </section>
  );
};

export default FaqSection;