import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import '../styles/style.css';
import '../styles/product_detail.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const ProductDetail = () => {
    const { categorySlug, productSlug } = useParams();
    const navigate = useNavigate();

    const [product, setProduct] = useState(null);
    const [relatedProducts, setRelatedProducts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [submitting, setSubmitting] = useState(false);


    // Form state
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        company: '',
        inquiry_type: '',
        message: ''
    });

    // Get product image with fallback logic (EXACTLY matching Django template)
    const getProductImage = (product) => {
        if (!product) return '/static/web/default_product.png';

        // 1. Check if main_image exists from API
        if (product.main_image) {
            // Handle full URLs
            if (product.main_image.startsWith('http://') || product.main_image.startsWith('https://')) {
                return product.main_image;
            }
            // Handle /media/ paths
            if (product.main_image.startsWith('/media/')) {
                return `${product.main_image}`;
            }
            // Handle relative paths
            return `${product.main_image}`;
        }

        // 2. Check specific product names (EXACT match from Django)
        if (product.name === "Segritech Orange Grading Machine") {
            return '/static/web/orange_grader.png';
        }
        if (product.name === "Multifruit Optical Grader") {
            return '/static/web/quality_grader_updated.png';
        }
        if (product.name === "Segritech Fastsort" || product.name?.toLowerCase().includes('fastsort')) {
            return '/static/web/Segritech_Fastsort.png';
        }
        // 3. Check category type (using both category_type and slug)
        const categoryType = product.category?.category_type || '';

        if (categoryType === 'size_graders' || categorySlug === 'size-graders') {
            return '/static/web/apple_size_grader.png';
        }
        if (categoryType === 'quality_graders' || categorySlug === 'quality-graders') {
            return '/static/web/quality_grader_updated.png';
        }
        if (categoryType === 'weight_graders' || categorySlug === 'weight-graders') {
            return '/static/web/weight_grader.png';
        }
        if (categoryType === 'cleaning_machines' || categorySlug === 'cleaning-machines') {
            return '/static/web/cleaning_machine.png';
        }
        if (categoryType === 'packing_robots' || categorySlug === 'packing-robots') {
            return '/static/web/final segripack.png';
        }

        // 4. Default fallback
        return '/static/web/default_product.png';
    };

    // Helper to get gallery images as array (handles both string and array from API)
    const getGalleryImages = (galleryImages) => {
        if (!galleryImages) return [];

        // If already an array, return it
        if (Array.isArray(galleryImages)) {
            return galleryImages.filter(img => img);
        }

        // If it's a string, split it
        if (typeof galleryImages === 'string') {
            return galleryImages.split(' ').filter(img => img);
        }

        return [];
    };

    // Fetch product details
    useEffect(() => {
        const fetchProductDetail = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await fetch(
                    `/api/products/${categorySlug}/${productSlug}/`
                );

                if (!response.ok) {
                    if (response.status === 301) {
                        const data = await response.json();
                        if (data.redirect) {
                            navigate(data.to);
                            return;
                        }
                    }
                    throw new Error('Product not found');
                }

                const data = await response.json();
                setProduct(data.product);
                setRelatedProducts(data.related_products || []);
                setIsLoading(false);
            } catch (err) {
                console.error('Error fetching product:', err);
                setError(err.message);
                setIsLoading(false);
            }
        };

        fetchProductDetail();
    }, [categorySlug, productSlug, navigate]);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            easing: 'ease-out-quart',
            once: true
        });
    }, []);

    // Handle form input changes
    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Show toast notification
    const showToast = (message) => {
        alert(message);
    };

    // Handle inquiry form submission
    const handleSubmitInquiry = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.email || !formData.phone ||
            !formData.inquiry_type || !formData.message) {
            showToast('Please fill in all required fields.');
            return;
        }

        setSubmitting(true);

        try {
            const response = await fetch('/api/product-inquiry/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    product: product.id
                })
            });

            const result = await response.json();

            if (result.success) {
                showToast('Inquiry submitted successfully!');
                setShowModal(false);
                setFormData({
                    name: '',
                    email: '',
                    phone: '',
                    company: '',
                    inquiry_type: '',
                    message: ''
                });
            } else {
                const firstErr = result.errors && Object.values(result.errors).find((v) => Array.isArray(v) && v.length)?.[0];
                showToast(result.message || firstErr || 'Error submitting inquiry');
            }
        } catch (error) {
            console.error('Error:', error);
            showToast('An error occurred. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    // Get brochure URL — comes straight from the API (Product.brochure field,
    // set in admin) instead of a hardcoded static file map, so admin updates
    // show up here automatically. Mirrors product_category.jsx logic.
    const getBrochureUrl = (product) => {
        if (!product?.brochure) return null;
        // Always fetch from the page's own origin (nginx serves /media/ there). An absolute URL
        // with a different scheme/host would be blocked (mixed content / CORS) and break the download.
        let base = product.brochure;
        const mediaAt = base.indexOf('/media/');
        if (/^https?:\/\//i.test(base) && mediaAt !== -1) base = base.slice(mediaAt);
        // Cache-bust: browsers can cache a stale PDF at the same URL after
        // a brochure is replaced in admin without renaming the file.
        return `${base}${base.includes('?') ? '&' : '?'}v=${Date.now()}`;
    };

    // Handle brochure download — fetches as a blob so it works reliably
    // across origins, same technique used on the category page.
    const handleDownloadBrochure = async () => {
        const brochureUrl = getBrochureUrl(product);

        if (!brochureUrl) {
            showToast('Brochure not available for this product yet.');
            return;
        }

        const brochureFile = decodeURIComponent(brochureUrl.split('/').pop().split('?')[0]);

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
            window.URL.revokeObjectURL(blobUrl);

            showToast(`${product?.name || 'Product'} brochure download started!`);
        } catch (err) {
            console.error('Error downloading brochure:', err);
            window.location.href = brochureUrl;
        }
    };

    // Get specifications based on product
    const getSpecifications = () => {
        if (!product) return [];

        const productName = product.name.toLowerCase();
        const slug = productSlug.toLowerCase();
        if (productName.includes('fastsort') || slug.includes('fastsort')) {
            return [
                { label: 'Model', value: 'SFGM-3000' },
                { label: 'Capacity', value: '2 to 3 Tons/hour' },
                { label: 'Grading Parameters', value: 'Size, Weight, Color, Skin Defects (Surface Defects)' },
                { label: 'Grading Technology', value: 'AI + Camera + Vision-Based + High Frequency Weighing' },
                { label: 'Grading Output', value: 'Grades (Customizable)' },
                { label: 'Material of Body', value: 'Stainless Steel (SS), Mild Steel (MS), Aluminium, EPDM Sheets & Food-Grade Plastic' },
                { label: 'Machine Dimensions', value: '20 ft (L) x 5 ft (W) x 6 ft (H)' },
                { label: 'Functionality', value: '1. AI-based Grading\n2. Actuator based Sorting\n3. High Frequency Weighing\n4. Reporting/Documentation' },
                { label: 'Power Requirement', value: '5 KW 440V, 50Hz (3-Phase) Or 220V (Single Phase)' }
            ];
        }
        if (productName.includes('minisort') || slug.includes('minisort')) {
            return [
                { label: 'Capacity', value: '2 Tons/Hour (2000 Kg/hour)' },
                { label: 'Grading Parameters', value: 'Size, Shape, Color, Skin Defects (External Quality)' },
                { label: 'Grading Technology', value: 'AI + Camera + Vision-Based + Roller Assist' },
                { label: 'Grading Output', value: '5–6 Grades (Customizable)' },
                { label: 'Material of Construction', value: 'Stainless Steel (SS), Mild Steel (MS), Aluminium, Food-Grade Plastic' },
                { label: 'Machine Dimensions', value: '10 ft (L) x 5 ft (W) x 5 ft (H)' },
                { label: 'Functionality', value: '1. AI-based Grading\n2. Sorting\n3. Reporting/Documentation' }
            ];
        } else if (productName.includes('cleaning') || productName.includes('wax')) {
            return [
                { label: 'Machine Name', value: 'Segriwax™ – Compact Waxing Line' },
                { label: 'Functionality', value: 'Cleaning, Waxing, or Combined' },
                { label: 'Capacity', value: 'Up to 10 tons per hour' },
                { label: 'Transportability', value: 'Portable – Fits in 12 ft. loading space' },
                { label: 'Power Requirement', value: 'Single/three Phase, 230V AC, <2 kW' },
                { label: 'Size (Approx.)', value: '10 ft L × 4 ft W × 4.5 ft H (stackable)' },
                { label: 'Structure Material', value: 'Stainless Steel (Food Grade) + Mild Steel' },
                { label: 'Brush System', value: 'Soft nylon/sisal brush rollers' }
            ];
        } else if (productName.includes('weight')) {
            return [
                { label: 'Capacity', value: '2 tons/hour' },
                { label: 'Conveyor', value: 'Cup-Based Conveyor' },
                { label: 'Grading Output', value: '6-10 Grades' },
                { label: 'Material of Construction', value: 'Stainless Steel (SS), Mild Steel (MS), PU, etc.' },
                { label: 'Machine Dimensions', value: '12 ft (L) x 3 ft (W) x 4 ft (H)' },
                { label: 'Functionality', value: '1. Weight-Based Grading' },
                { label: 'Power Requirement', value: '1.5 kW/HP, Single Phase/3 Phase' }
            ];
        } else if (productName.includes('packing') || productName.includes('robot')) {
            return [
                { label: 'Operation Type', value: 'Robotic Pick & Place with AI Vision' },
                { label: 'Throughput', value: '3–5 tons/hour' },
                { label: 'Packing Formats', value: 'Crate, Box, Tray, Punnet' },
                { label: 'Fruit Compatibility', value: 'Apple, Pomegranate, Orange, Mango, Kiwi, Avocado, Guava, Sapota, etc.' },
                { label: 'Power Requirement', value: '230V AC / 3-Phase' },
                { label: 'Control System', value: 'PLC + Edge AI (Jetson/NVIDIA module)' }
            ];
        } else if (productName.includes('apple')) {
            return [
                { label: 'Capacity', value: '200-250 box per day' },
                { label: 'Grading Method', value: 'Roller-Based Size Grading' },
                { label: 'Grading Output', value: '6 Grades' },
                { label: 'Material of Construction', value: 'Stainless Steel (SS), Mild Steel (MS), Nylon' },
                { label: 'Machine Dimensions', value: '10 ft (L) x 4 ft (W) x 4 ft (H)' },
                { label: 'Functionality', value: '1. Cleaning & Drying\n2. Size-Based Grading' },
                { label: 'Power Requirement', value: '1.5 kW/HP, Single Phase/3 Phase' }
            ];
        } else if (productName.includes('orange')) {
            return [
                { label: 'Capacity', value: '5-8 tons/hr' },
                { label: 'Grading Method', value: 'Roller-Based Size Grading' },
                { label: 'Grading Output', value: '6 Grades' },
                { label: 'Material of Construction', value: 'Stainless Steel (SS), Mild Steel (MS), Nylon' },
                { label: 'Machine Dimensions', value: '12 ft (L) x 4 ft (W) x 4 ft (H)' },
                { label: 'Functionality', value: '1. Cleaning & Drying\n2. Size-Based Grading' },
                { label: 'Power Requirement', value: '1.5 kW/HP, Single Phase/3 Phase' }
            ];
        }

        return [
            { label: 'Capacity', value: 'To be specified based on model' },
            { label: 'Grading Method', value: 'Advanced AI-Based Sorting' },
            { label: 'Grading Output', value: 'Multiple Grades Available' },
            { label: 'Material of Construction', value: 'Stainless Steel (SS), Mild Steel (MS)' },
            { label: 'Machine Dimensions', value: 'Customizable based on requirements' },
            { label: 'Functionality', value: 'Advanced Processing & Quality Control' },
            { label: 'Power Requirement', value: 'As per machine specifications' }
        ];
    };

    if (isLoading) {
        return (
            <div className="loading-container">
                <div className="loading-spinner"></div>
                <p>Loading product details...</p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="error-container">
                <h2>Product Not Found</h2>
                <p>{error || 'The product you are looking for does not exist.'}</p>
                <Link to="/products" className="btn-primary" onClick={() => window.scrollTo(0, 0)}>Back to Products</Link>
            </div>
        );
    }

    const specifications = getSpecifications();
    const productImage = getProductImage(product);

    return (
        <div className="product-detail-page">
            {/* Product Hero */}
            <section className="product-hero">
                <div className="container">
                    <div className="row align-items-center">
                        {/* Product Info */}
                        <div className="col-lg-6" data-aos="fade-right" data-aos-duration="800">
                            <div className="product-info">
                                <div className="product-category">{product.category?.name}</div>
                                <h1 className="product-title">{product.name}</h1>

                                {product.is_available ? (
                                    <span className="availability-badge available">
                                        <i className="fas fa-check-circle"></i> Available
                                    </span>
                                ) : (
                                    <span className="availability-badge unavailable">
                                        <i className="fas fa-clock"></i> Coming Soon
                                    </span>
                                )}

                                <p className="product-description">
                                    {product.detailed_description || product.short_description}
                                </p>

                                <div className="product-actions">
                                    <button
                                        type="button"
                                        className="btn btn-success"
                                        onClick={() => setShowModal(true)}
                                    >
                                        <i className="fas fa-envelope"></i> Send Inquiry
                                    </button>

                                    <a
                                        href={`https://wa.me/919358859955?text=Hi! I'm interested in ${product.name}. Could you please provide more information?`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn-whatsapp"
                                    >
                                        <i className="fab fa-whatsapp"></i> Book via WhatsApp
                                    </a>

                                    {getBrochureUrl(product) && (
                                        <button
                                            type="button"
                                            className="btn btn-success"
                                            onClick={handleDownloadBrochure}
                                        >
                                            <i className="fas fa-download"></i> Download Brochure
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Product Image */}
                        <div className="col-lg-6" data-aos="fade-left" data-aos-duration="800">
                            <div
                                className="product-gallery"
                                style={{
                                    background: 'linear-gradient(135deg, rgba(76, 175, 80, 0.1), rgba(102, 187, 106, 0.05))',
                                    borderRadius: '20px',
                                    overflow: 'hidden',
                                    position: 'relative',
                                    height: '450px',
                                    border: '2px solid rgba(76, 175, 80, 0.2)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '20px'
                                }}
                            >
                                <img
                                    src={productImage}
                                    alt={product.name}
                                    className="main-image"
                                    style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'contain',
                                        objectPosition: 'center',
                                        position: 'static',
                                        transform: 'none',
                                        maxHeight: '410px',
                                        padding: '10px'
                                    }}
                                    onError={(e) => {
                                        console.error('Image failed to load:', productImage);
                                        e.target.src = '/static/web/default_product.png';
                                    }}
                                />
                            </div>

                            {/* Gallery Thumbnails */}
                            {getGalleryImages(product.gallery_images).length > 0 && (
                                <div className="product-gallery-thumbs mt-4">
                                    <div className="row">
                                        {getGalleryImages(product.gallery_images).map((img, index) => (
                                            <div key={index} className="col-md-3 mb-3">
                                                <div className="gallery-thumb">
                                                    <img
                                                        src={img}
                                                        alt={`${product.name} - Gallery Image`}
                                                        className="img-fluid"
                                                        onError={(e) => e.target.style.display = 'none'}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Specifications */}
            <section className="py-5 specifications-section">
                <div className="container">
                    <div className="row justify-content-center">
                        <div className="col-lg-10" data-aos="fade-up" data-aos-duration="800">
                            <div className="specification-box">
                                <h3>
                                    <i className="fas fa-clipboard-list"></i>
                                    Specification Details
                                </h3>

                                <div className="table-responsive">
                                    <table className="specification-table">
                                        <thead>
                                            <tr>
                                                <th>Specification</th>
                                                <th>Details</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {specifications.map((spec, index) => (
                                                <tr key={index}>
                                                    <td className="spec-label">{spec.label}</td>
                                                    <td className="spec-value">
                                                        {spec.value.split('\n').map((line, i) => (
                                                            <React.Fragment key={i}>
                                                                {line}
                                                                {i < spec.value.split('\n').length - 1 && <br />}
                                                            </React.Fragment>
                                                        ))}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Related Products */}
            {relatedProducts.length > 0 && (
                <section className="related-products">
                    <div className="container">
                        <div className="section-title" data-aos="fade-up" data-aos-duration="800">
                            <h2>Related Products</h2>
                            <p>Explore more products in the {product.category?.name} category</p>
                        </div>

                        <div className="row">
                            {relatedProducts.map((relatedProduct, index) => {
                                const relatedImage = getProductImage(relatedProduct);

                                return (
                                    <div
                                        key={relatedProduct.id}
                                        className="col-lg-4 col-md-6 mb-4"
                                        data-aos="fade-up"
                                        data-aos-duration="600"
                                        data-aos-delay={index * 100}
                                    >
                                        <div className="product-card">
                                            <div className="product-card-image">
                                                <img
                                                    src={relatedImage}
                                                    alt={relatedProduct.name}
                                                    onError={(e) => {
                                                        e.target.src = '/static/web/default_product.png';
                                                    }}
                                                />
                                            </div>
                                            <div className="product-card-content">
                                                <h4 className="product-card-title">{relatedProduct.name}</h4>
                                                <p className="product-card-desc">
                                                    {relatedProduct.short_description}
                                                </p>
                                                <Link
                                                    to={`/products/${categorySlug}/${relatedProduct.slug}`}
                                                    className="btn-sm-primary"
                                                    onClick={() => window.scrollTo(0, 0)}
                                                >
                                                    View Details
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Inquiry Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="fas fa-envelope"></i>
                                    Product Inquiry - {product.name}
                                </h5>
                                <button
                                    type="button"
                                    className="close"
                                    onClick={() => setShowModal(false)}
                                >
                                    <span>&times;</span>
                                </button>
                            </div>
                            <div className="modal-body">
                                <form onSubmit={handleSubmitInquiry}>
                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Full Name *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Email Address *</label>
                                            <input
                                                type="email"
                                                className="form-control"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Phone Number *</label>
                                            <input
                                                type="tel"
                                                className="form-control"
                                                name="phone"
                                                value={formData.phone}
                                                onChange={handleInputChange}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6 mb-3">
                                            <label className="form-label">Company Name</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                name="company"
                                                value={formData.company}
                                                onChange={handleInputChange}
                                            />
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Inquiry Type *</label>
                                        <select
                                            className="form-control"
                                            name="inquiry_type"
                                            value={formData.inquiry_type}
                                            onChange={handleInputChange}
                                            required
                                        >
                                            <option value="">Select Inquiry Type</option>
                                            <option value="pricing">Pricing Information</option>
                                            <option value="demo">Request Demo</option>
                                            <option value="specs">Technical Specifications</option>
                                            <option value="customization">Customization Options</option>
                                            <option value="bulk_order">Bulk Order Inquiry</option>
                                            <option value="partnership">Partnership Opportunity</option>
                                        </select>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Message *</label>
                                        <textarea
                                            className="form-control"
                                            name="message"
                                            rows="4"
                                            value={formData.message}
                                            onChange={handleInputChange}
                                            placeholder="Please describe your requirements and any specific questions..."
                                            required
                                        ></textarea>
                                    </div>
                                </form>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => setShowModal(false)}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={handleSubmitInquiry}
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <>
                                            <i className="fas fa-spinner fa-spin"></i> Sending...
                                        </>
                                    ) : (
                                        <>
                                            <i className="fas fa-paper-plane"></i> Send Inquiry
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
};

export default ProductDetail;