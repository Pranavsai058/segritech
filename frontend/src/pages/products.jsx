import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import '../styles/custom-style.css';
import '../styles/style.css';
import '../styles/products.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const Products = () => {
    // Fetch products data from API (optional - for future use)
    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const response = await fetch('/api/products/');
                if (response.ok) {
                    const data = await response.json();
                    
                    // Can use this data in the future to enhance categories
                }
            } catch (err) {
                console.log('Products API not available, using static data');
            }
        };

        fetchProducts();
    }, []);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            once: true
        });
    }, []);

    // Product category configuration (hardcoded as fallback)
    const categoryConfig = [
        {
            slug: 'size-graders',
            icon: 'fas fa-ruler-combined',
            title: 'Size Graders',
            description: 'Advanced optical scanning technology for precise size-based sorting of grains, seeds, and nuts. Achieve 99.5% accuracy with our cutting-edge vision systems designed for high-volume processing.',
            image: '/static/web/apple_size_grader.png',
            delay: 100
        },
        {
            slug: 'quality-graders',
            icon: 'fas fa-camera',
            title: 'Optical AI Graders',
            description: 'Multi-spectrum imaging with AI analysis to detect defects, discoloration, and quality issues. Ensure only premium grade crops reach the market with our intelligent quality assessment systems.',
            image: '/static/web/quality_grader_updated.png',
            delay: 200
        },
        {
            slug: 'weight-graders',
            icon: 'fas fa-balance-scale',
            title: 'Weight Graders',
            description: 'Precision weight-based sorting for density grading and uniformity. Essential for premium export markets requiring consistent product specifications and quality standards.',
            image: '/static/web/weight_grader.png',
            delay: 300
        },
        {
            slug: 'cleaning-machines',
            icon: 'fas fa-star',
            title: 'Cleaning Machines',
            description: 'Complete post-harvest cleaning systems designed to remove impurities and enhance produce appearance. Our three-stage setup- cleaning, drying, and waxing ensures crops are hygienic, visually appealing, and market-ready.',
            image: '/static/web/cleaning_machine.png',
            delay: 400
        },
        {
            slug: 'packing-robots',
            icon: 'fas fa-robot',
            title: 'Packing Robots',
            description: 'Fully automated packaging solutions with robotic arms and smart weighing systems. Deliver consistent retail-ready packaging with minimal human intervention.',
            image: '/static/web/final segripack.png',
            delay: 500
        },
        {
            slug: 'inspection-box',
            customRoute: true,
            icon: 'fas fa-box',
            title: 'Inspection Box',
            description: 'Advanced quality inspection system combining cutting-edge technology with ease of use. Perfect for OEMs and exporters requiring rapid quality assessment capabilities.',
            image: '/static/web/inspection_box.jpg',
            delay: 600
        }
    ];

    return (
        <div className="products-page">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="container">
                    <div className="hero-content">
                        <span className="hero-badge">Our Products</span>
                        <h1 className="hero-title">Innovative Agricultural Solutions</h1>
                        <p className="hero-subtitle">
                            Discover our range of cutting-edge agricultural technology solutions designed to revolutionize farming practices
                        </p>

                        {/* Product Features */}
                        <div className="product-features">
                            <div className="feature-item">
                                <div className="feature-icon">
                                    <i className="fas fa-search"></i>
                                </div>
                                <span className="feature-text">Precise Detection</span>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon">
                                    <i className="fas fa-bolt"></i>
                                </div>
                                <span className="feature-text">Real-time Processing</span>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon">
                                    <i className="fas fa-chart-line"></i>
                                </div>
                                <span className="feature-text">Higher Efficiency</span>
                            </div>
                            <div className="feature-item">
                                <div className="feature-icon">
                                    <i className="fas fa-clock"></i>
                                </div>
                                <span className="feature-text">Time Saving</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Products Link */}
            <Link to="/products" className="products-link" onClick={() => window.scrollTo(0, 0)}>
                <i className="fas fa-cog"></i>
            </Link>

            {/* Products Section */}
            <section className="products-section">
                <div className="container">
                    <div className="section-header" data-aos="fade-up" data-aos-duration="800">
                        <div className="section-badge">
                            <i className="fas fa-cogs" style={{ marginRight: '6px' }}></i>
                            OUR SOLUTIONS
                        </div>
                        <h2 className="section-title">Choose Your Product</h2>
                        <p className="section-description">
                            Select from our advanced range of precision agricultural technology solutions designed for modern farming operations
                        </p>
                    </div>

                    <div className="categories-grid">
                        {/* Render categories */}
                        {categoryConfig.map((config) => (
                            <Link
                                key={config.slug}
                                to={
                                    config.customRoute
                                        ? `/${config.slug}`
                                        : `/products/${config.slug}`
                                }
                                className="category-card"
                                data-aos="fade-up"
                                data-aos-duration="800"
                                data-aos-delay={config.delay}
                                style={{ textDecoration: 'none', color: 'inherit' }}
                                onClick={() => window.scrollTo(0, 0)}
                            >
                                <div className="category-image">
                                    <img
                                        src={config.image}
                                        alt={config.title}
                                        style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'contain',
                                            position: 'absolute',
                                            top: '50%',
                                            left: '50%',
                                            transform: 'translate(-50%, -50%)'
                                        }}
                                        onError={(e) => { e.target.style.display = 'none'; }}
                                    />
                                </div>
                                <div className="category-content">
                                    <div className="category-icon">
                                        <i className={config.icon}></i>
                                    </div>
                                    <h3 className="category-title">{config.title}</h3>
                                    <p className="category-description">{config.description}</p>
                                    <div className="category-button">View Details</div>
                                </div>
                            </Link>
                        ))}

                        {/* Coming Soon Card */}
                        <div
                            className="category-card coming-soon-card"
                            data-aos="fade-up"
                            data-aos-duration="800"
                            data-aos-delay="700"
                        >
                            <div className="coming-soon-content">
                                <div className="coming-soon-icon">
                                    <i className="fas fa-plus"></i>
                                </div>
                                <h3 className="coming-soon-title">More Solutions Coming</h3>
                                <p className="coming-soon-text">
                                    We're continuously developing new agricultural technology solutions. Have specific requirements? Let's discuss custom solutions for your needs.
                                </p>
                                <Link to="/contact" className="contact-button" onClick={() => window.scrollTo(0, 0)}>
                                    Contact Our Team
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Products;