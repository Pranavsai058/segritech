import { useEffect } from "react";
import AOS from "aos";
import "aos/dist/aos.css";

import "../styles/privacy.css";

const PrivacyPolicy = () => {
  useEffect(() => {
    AOS.init({
      duration: 800,
      easing: "ease-in-out",
      once: true,
    });
  }, []);

  return (
    <section className="privacy-policy-section">
      <div className="wrapper2">

        <div className="generic-title text-center">
          <h1 data-aos="fade-up">
            Privacy Policy
          </h1>
        </div>

        <div className="privacy-content">

          {/* Main Policy */}
          <div className="policy-section" data-aos="fade-up">
            <p>
              We are committed to protecting your privacy and ensuring the security
              of your personal information. This Privacy Policy outlines how we
              collect, use, disclose, and safeguard your data when you visit our
              website or use our services.
            </p>

            <p>
              We use this information to personalize your experience, improve
              our website and customer service, process transactions, and send
              periodic emails. We do not sell or transfer your personal
              information except where required by law.
            </p>

            <p>
              To exercise your data rights, contact us at{" "}
              <a href="mailto:namaste@segritech.com">
                namaste@segritech.com
              </a>.
            </p>
          </div>

          {/* Data Deletion */}
          <div className="policy-section" data-aos="fade-up" data-aos-delay="100">
            <h2>Data Deletion</h2>

            <p>
              To request data deletion, email{" "}
              <a href="mailto:namaste@segritech.com">
                namaste@segritech.com
              </a>{" "}
              with subject line "Data Deletion Request".
            </p>

            <ul>
              <li>Acknowledge receipt within 7 working days</li>
              <li>Verify your identity</li>
              <li>Delete personal data unless legally required to retain it</li>
              <li>Notify you after completion</li>
            </ul>

            <p>
              Some requests may not be fulfilled due to legal obligations.
            </p>
          </div>

          {/* Contact Info */}
          <div className="contact-info" data-aos="fade-up" data-aos-delay="200">
            <h3>Contact Us</h3>
            <p>
              Email:{" "}
              <a href="mailto:namaste@segritech.com">
                namaste@segritech.com
              </a>
            </p>
            <p>
              Phone:{" "}
              <a href="tel:+919358859955">
                +91 93588 59955
              </a>
            </p>
          </div>

          {/* Copyright */}
          <div className="copyright" data-aos="fade-up" data-aos-delay="300">
            <p>© Copyright SegriTech. All Rights Reserved</p>
            <p>Designed by SegriTech</p>
          </div>

        </div>
      </div>
    </section>
  );
};

export default PrivacyPolicy;