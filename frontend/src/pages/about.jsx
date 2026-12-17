import React, { useEffect } from 'react';


import '../styles/About.css';

import AOS from 'aos';
import 'aos/dist/aos.css';

const About = () => {
    // Initialize AOS on component mount
    useEffect(() => {
        AOS.init({
            duration: 800,
            easing: 'ease-in-out',
            once: true,
            mirror: false
        });
    }, []);

    // Scroll effect for navigation
    useEffect(() => {
        const handleScroll = () => {
            const navbar = document.querySelector('.navbar-main-sec');
            if (navbar) {
                if (window.scrollY > 50) {
                    navbar.classList.add('scrolled');
                } else {
                    navbar.classList.remove('scrolled');
                }
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Smooth scrolling for anchor links
    useEffect(() => {
        const handleAnchorClick = (e) => {
            const href = e.currentTarget.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) {
                    const offsetTop = target.offsetTop - 80;
                    window.scrollTo({
                        top: offsetTop,
                        behavior: 'smooth'
                    });
                }
            }
        };

        const anchorLinks = document.querySelectorAll('a[href^="#"]');
        anchorLinks.forEach(link => {
            link.addEventListener('click', handleAnchorClick);
        });

        return () => {
            anchorLinks.forEach(link => {
                link.removeEventListener('click', handleAnchorClick);
            });
        };
    }, []);

    return (
        <div className="about-page">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="container">
                    <div className="rowtwoo align-items-center">
                        <div className="col-lg-7">
                            <div className="hero-content" data-aos="fade-right" data-aos-duration="800">
                                <span className="hero-badge">WHO WE ARE</span>
                                <h1 className="hero-title">Revolutionizing Agriculture with AI & Robotics.</h1>
                                <p className="hero-subtitle">Automating what's still done manually in agricultural processing</p>
                                <p className="hero-description">
                                    We are a team of AI & Robotics engineers solving untouched problems in agriculture to improve 
                                    the lives of farmers and traders worldwide. Our innovative solutions address major inefficiencies 
                                    in operational processes, reducing revenue losses and improving productivity.
                                </p>
                            </div>
                        </div>
                        <div className="col-lg-5">
                            <div className="hero-image" data-aos="fade-left" data-aos-duration="800">
                                <div className="hero-image-container">
                                    <img 
                                        src="/static/images/about_us_team.jpg" 
                                        alt="SegriTech Innovation Team" 
                                        className="img-fluid"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Timeline Section */}
            <section className="timeline-section">
                <div className="container">
                    <div className="section-header" data-aos="fade-up" data-aos-duration="600">
                        <span className="section-badge">OUR JOURNEY</span>
                        <h2 className="section-title">Our Growth Timeline</h2>
                        <p className="section-description">
                            Tracking our progress from prototype to success
                        </p>
                    </div>
                    
                    <div className="timeline">
                        {/* Timeline Line */}
                        <div className="timeline-line"></div>
                        
                        {/* Timeline Start Blob */}
                        <div className="timeline-start-blob"></div>
                        
                        {/* Timeline End Blob */}
                        <div className="timeline-end-blob"></div>
                        
                        {/* 2022 */}
                        <div className="timeline-item" data-aos="fade-right" data-aos-duration="800">
                            <div className="timeline-content">
                                <div className="timeline-date">2022</div>
                                <h3>Development Started</h3>
                                <p>Did a small prototype of AI grading machine</p>
                            </div>
                        </div>
                        
                        {/* 2023 */}
                        <div className="timeline-item right" data-aos="fade-left" data-aos-duration="800">
                            <div className="timeline-content">
                                <div className="timeline-date">2023</div>
                                <h3>MVP Completed</h3>
                                <p>Successfully completed the Minimum Viable Product</p>
                            </div>
                        </div>
                        
                        {/* 2024 Q1 */}
                        <div className="timeline-item" data-aos="fade-right" data-aos-duration="800">
                            <div className="timeline-content">
                                <div className="timeline-date">2024</div>
                                <h3>PreSeed Funding</h3>
                                <p>Raised $100K preseed funding for Segritech</p>
                            </div>
                        </div>
                        
                        {/* 2024 Q2 */}
                        <div className="timeline-item right" data-aos="fade-left" data-aos-duration="800">
                            <div className="timeline-content">
                                <div className="timeline-date">2024</div>
                                <h3>Product Launch</h3>
                                <p>Successfully launched our product to market</p>
                            </div>
                        </div>
                        
                        {/* 2025 */}
                        <div className="timeline-item" data-aos="fade-right" data-aos-duration="800">
                            <div className="timeline-content">
                                <div className="timeline-date">2025</div>
                                <h3>First Revenue</h3>
                                <p>Successfully completed our first order</p>
                            </div>
                        </div>

                        {/* Coming Soon */}
                        <div className="timeline-item right" data-aos="fade-left" data-aos-duration="800">
                            <div className="timeline-content coming-soon">
                                <div className="timeline-date coming-soon-date">Coming Soon</div>
                                <h3>Something Special</h3>
                                <p>Stay tuned for an exciting announcement...</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Decorative elements */}
                <div className="timeline-decoration"></div>
            </section>

            {/* Benefits Section */}
            <section className="benefits-section">
                <div className="container">
                    <div className="section-header" data-aos="fade-up" data-aos-duration="600">
                        <span className="section-badge">OUR BENEFITS</span>
                        <h2 className="section-title">Why Choose Our Technology</h2>
                        <p className="section-description">
                            Experience the advantages of our cutting-edge AI-powered agricultural solutions
                        </p>
                    </div>
                    
                    <div className="benefits-grid">
                        {/* Benefit 1 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">
                            <div className="benefit-icon">
                                <i className="fas fa-apple-alt"></i>
                            </div>
                            <h3>Multi-Fruit Support</h3>
                            <p>
                                Versatile system capable of grading multiple fruit varieties with customizable parameters
                            </p>
                        </div>
                        
                        {/* Benefit 2 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="200">
                            <div className="benefit-icon">
                                <i className="fas fa-shield-alt"></i>
                            </div>
                            <h3>Rugged and Long Lasting</h3>
                            <p>
                                Built to withstand harsh conditions with durable, long-lasting components designed 
                                for years of reliable operation
                            </p>
                        </div>
                        
                        {/* Benefit 3 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="300">
                            <div className="benefit-icon">
                                <i className="fas fa-link"></i>
                            </div>
                            <h3>Traceability</h3>
                            <p>
                                Complete tracking and traceability throughout the supply chain for quality assurance
                            </p>
                        </div>
                        
                        {/* Benefit 4 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="400">
                            <div className="benefit-icon">
                                <i className="fas fa-tachometer-alt"></i>
                            </div>
                            <h3>Fast Speed Processing</h3>
                            <p>
                                High-speed sorting and grading with rapid processing capabilities for maximum throughput
                            </p>
                        </div>
                        
                        {/* Benefit 5 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="500">
                            <div className="benefit-icon">
                                <i className="fas fa-compress-arrows-alt"></i>
                            </div>
                            <h3>Compact Design</h3>
                            <p>
                                Space-efficient design that fits into existing workflows without requiring large installations
                            </p>
                        </div>
                        
                        {/* Benefit 6 */}
                        <div className="benefit-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="600">
                            <div className="benefit-icon">
                                <i className="fas fa-dolly"></i>
                            </div>
                            <h3>Portable & Movable</h3>
                            <p>
                                Easily movable system that can be relocated between different sites and operations as needed
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Team Section */}
            <section className="team-section">
                <div className="container">
                    <div className="section-header" data-aos="fade-up" data-aos-duration="600">
                        <span className="section-badge">OUR TEAM</span>
                        <h2 className="section-title">Meet Our Innovators</h2>
                        <p className="section-description">
                            The brilliant minds behind SegriTech's revolutionary agricultural solutions
                        </p>
                    </div>
                    
                    <div className="team-grid">
                        {/* Team Member 1 - CTO */}
                        <div className="team-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">
                            <img 
                                src="/static/web/image_3.png" 
                                alt="Sri Kusulu Devalla" 
                                className="team-image"
                            />
                            <div className="team-info">
                                <h3 className="team-name">Sri Kusulu Devalla</h3>
                                <p className="team-role">Chief Technical Officer</p>
                                <div className="team-social">
                                    <a 
                                        href="https://www.linkedin.com/in/sri-kusulu/" 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                    >
                                        <i className="fab fa-linkedin-in"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        {/* Team Member 2 - CEO */}
                        <div className="team-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="200">
                            <img 
                                src="/static/web/image_2.png" 
                                alt="Hetendra Singh" 
                                className="team-image"
                            />
                            <div className="team-info">
                                <h3 className="team-name">Hetendra Singh</h3>
                                <p className="team-role">Chief Executive Officer</p>
                                <div className="team-social">
                                    <a 
                                        href="https://www.linkedin.com/in/hetendra-singh-rathore/" 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                    >
                                        <i className="fab fa-linkedin-in"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                        
                        {/* Team Member 3 - COO */}
                        <div className="team-card" data-aos="fade-up" data-aos-duration="600" data-aos-delay="300">
                            <img 
                                src="/static/web/image_1.png" 
                                alt="Vijay Pratap Singh" 
                                className="team-image"
                            />
                            <div className="team-info">
                                <h3 className="team-name">Vijay Pratap Singh</h3>
                                <p className="team-role">Chief Operating Officer</p>
                                <div className="team-social">
                                    <a 
                                        href="https://www.linkedin.com/in/vijay-pratap-singh-agri/" 
                                        target="_blank" 
                                        rel="noopener noreferrer"
                                    >
                                        <i className="fab fa-linkedin-in"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="cta-section">
                <div className="container">
                    <div className="row">
                        <div className="col-lg-8 mx-auto text-center" data-aos="fade-up" data-aos-duration="600">
                            <h2 className="cta-title">Ready to Transform Your Agricultural Operations?</h2>
                            <p className="cta-description">
                                Join hundreds of farmers and traders who have already revolutionized their processes 
                                with SegriTech's AI solutions.
                            </p>
                            <div className="cta-buttons">
                                <a href="/contact" className="btn-primary-custom" onClick={() => window.scrollTo(0, 0)}>Get Started Today</a>
                                <a href="/products" className="btn-secondary-custom" onClick={() => window.scrollTo(0, 0)}>Explore Products</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default About;