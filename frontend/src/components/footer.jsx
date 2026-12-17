import React, { useState, useEffect } from 'react';

import '../styles/custom-style.css';
import '../styles/footer.css';
const Footer = () => {
    const [showScrollTop, setShowScrollTop] = useState(false);
    const [email, setEmail] = useState('');
    const [policyAccepted, setPolicyAccepted] = useState(false);
    const [message, setMessage] = useState({ text: '', isSuccess: false, show: false });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Handle scroll to top button visibility
    useEffect(() => {
        const handleScroll = () => {
            if (window.pageYOffset > 300) {
                setShowScrollTop(true);
            } else {
                setShowScrollTop(false);
            }
        };

        window.addEventListener('scroll', handleScroll);

        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    // Scroll to top function
    const scrollToTop = () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    };

    // Show message function
    const showMessage = (text, isSuccess) => {
        setMessage({ text, isSuccess, show: true });
    };

    // Handle newsletter form submission
 const handleNewsletterSubmit = async (e) => {
  e.preventDefault();

  const trimmedEmail = email.trim();
  setMessage({ text: '', isSuccess: false, show: false });

  if (!trimmedEmail) {
    showMessage('Please enter your email address.', false);
    return;
  }

  if (!policyAccepted) {
    showMessage('Please accept the Privacy Policy to continue.', false);
    return;
  }

  setIsSubmitting(true);

  try {
    const response = await fetch(
      '/api/newsletter/signup/',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: trimmedEmail,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Something went wrong', false);
      return;
    }

    showMessage(data.message, true);
    setEmail('');
    setPolicyAccepted(false);

  } catch (error) {
    console.error(error);
    showMessage('Server error. Please try again later.', false);
  } finally {
    setIsSubmitting(false);
  }
};
    return (
        <>
            <section className="footer-main-sec w-100 float-left bg-dark-black">
                <div className="wrapper2">
                    <div className="footer-inner-section">
                        <div className="footer-logo footer-box">
                            {/* Logo aligned with other headers - top aligned */}
                            <div>
                                <a href="/" onClick={() => window.scrollTo(0, 0)}>
                                    <figure>
                                        <img 
                                            src="/static/new_logo/IMG-5466-removebg.png" 
                                            alt="SegriTech-logo"
                                        />
                                    </figure>
                                </a>
                            </div>
                            
                            {/* Follow Us Section */}
                            <div>
                                <span className="d-block">Follow Us</span>
                                <div>
                                    <a href="https://www.facebook.com/Segritech1/" target="_blank" rel="noopener noreferrer" className="social-icon-circle">
                                        <i className="fab fa-facebook-f"></i>
                                    </a>
                                    <a href="https://x.com/segri_tech" target="_blank" rel="noopener noreferrer" className="social-icon-circle">
                                        <i className="fab fa-twitter"></i>
                                    </a>
                                    <a href="https://www.instagram.com/segritech/" target="_blank" rel="noopener noreferrer" className="social-icon-circle">
                                        <i className="fab fa-instagram"></i>
                                    </a>
                                    <a href="https://www.linkedin.com/company/segritech/" target="_blank" rel="noopener noreferrer" className="social-icon-circle">
                                        <i className="fab fa-linkedin-in"></i>
                                    </a>
                                </div>
                            </div>
                        </div>

                        <div className="footer-box">
                            <h4>About</h4>
                            <ul className="list-unstyled">
                                <li>
                                    <a href="/about" onClick={() => window.scrollTo(0, 0)}>
                                        <i className="fas fa-chevron-right"></i>About Company
                                    </a>
                                </li>
                                <li>
                                    <a href="/products" onClick={() => window.scrollTo(0, 0)}>
                                        <i className="fas fa-chevron-right"></i>Our Products
                                    </a>
                                </li>
                                <li>
                                    <a href="/contact" onClick={() => window.scrollTo(0, 0)}>
                                        <i className="fas fa-chevron-right"></i>Our Services
                                    </a>
                                </li>
                                <li className="mb-0">
                                    <a href="/careers" onClick={() => window.scrollTo(0, 0)}>
                                        <i className="fas fa-chevron-right"></i>Career Opportunities
                                    </a>
                                </li>
                            </ul>
                        </div>

                        <div className="footer-box address-box">
                            <h4>Contact Info</h4>
                            <ul className="list-unstyled">
                                <li>
                                    <div>
                                        <i className="fas fa-map-marker-alt"></i>
                                        <div>
                                            CIE, Vindhya C4, IIIT Hyderabad,<br/>
                                            Prof. CR Rao Road, Gachibowli,<br/>
                                            Hyderabad, Telangana - 500032
                                        </div>
                                    </div>
                                </li>
                                <li>
                                    <i className="fas fa-phone-volume"></i>
                                    <a href="tel:+919358859955">+91 9358859955</a>
                                </li>
                                <li className="mb-0">
                                    <i className="fas fa-envelope"></i>
                                    <a href="mailto:namaste@segritech.com">namaste@segritech.com</a>
                                </li>
                            </ul>
                        </div>

                        <div className="footer-box footer-form-box">
                            <h4>Newsletter</h4>
                            <form id="newsletterForm" className="newsletter-form" onSubmit={handleNewsletterSubmit}>
                                <div className="form-group position-relative mb-0">
                                    <input 
                                        type="email" 
                                        className="bg-light-black" 
                                        id="newsletterEmail" 
                                        name="email" 
                                        placeholder="Enter Your Email Address" 
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        disabled={isSubmitting}
                                    />
                                    <button 
                                        type="submit" 
                                        id="newsletterSubmit"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Subscribing...' : 'Subscribe'}
                                    </button>
                                    {message.show && (
                                        <div 
                                            id="newsletterMessage" 
                                            className={`mt-2 ${message.isSuccess ? 'success' : 'error'}`}
                                        >
                                            {message.text}
                                        </div>
                                    )}
                                </div>
                                <div className="mt-3">
                                    <input 
                                        type="checkbox" 
                                        id="policy" 
                                        name="policy" 
                                        required
                                        checked={policyAccepted}
                                        onChange={(e) => setPolicyAccepted(e.target.checked)}
                                        disabled={isSubmitting}
                                    />
                                    <span>
                                        I agree to the <a href="#">Privacy Policy</a>.
                                    </span>
                                </div>
                            </form>
                        </div>
                    </div>
                    
                    {/* Copyright Section */}
                    <div className="copyright-section">
                        <div className="copyright-content">
                            <div>
                                <p className="copyright-text">
                                    © 2025 SegriTech. All Rights Reserved.
                                </p>
                                <p className="copyright-tagline">
                                    Innovating Agriculture Through Technology
                                </p>
                            </div>
                            <div className="footer-links">
                                <a href="/privacy-policy" onClick={() => window.scrollTo(0, 0)}>Privacy Policy</a>
                                <a href="/contact" onClick={() => window.scrollTo(0, 0)} className="contact-link">Contact Us</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
            
            {/* Scroll to Top Button */}
            <button 
                id="scrollToTop" 
                className={`scroll-to-top-btn ${showScrollTop ? 'show' : ''}`}
                onClick={scrollToTop}
            >
                <i className="fas fa-chevron-up"></i>
            </button>
        </>
    );
};

export default Footer;