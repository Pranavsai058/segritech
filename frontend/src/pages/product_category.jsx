import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

import '../styles/style.css';

import '../styles/product_category.css';

import AOS from 'aos';
import 'aos/dist/aos.css';
import '../styles/custom-style.css';

const ProductCategory = () => {
    const { categorySlug } = useParams();
    const [category, setCategory] = useState(null);
    const [products, setProducts] = useState([]);
    const [otherCategories, setOtherCategories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch category, products, and other categories in one call
    useEffect(() => {
        const fetchCategoryData = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/products/${categorySlug}/`);

                if (!response.ok) {
                    throw new Error('Category not found');
                }

                const data = await response.json();

                setCategory(data.category);
                setProducts(data.products || []);
                setOtherCategories(data.other_categories || []);

                setIsLoading(false);
            } catch (err) {
                console.error('Error fetching category:', err);
                setError(err.message);
                setIsLoading(false);
            }
        };

        if (categorySlug) {
            fetchCategoryData();
        }
    }, [categorySlug]);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            easing: 'ease-out-quart',
            once: true
        });
    }, []);

    // Get category icon
    const getCategoryIcon = (categoryName) => {
        const iconMap = {
            'Size Graders': 'fa-ruler-combined',
            'Quality Graders': 'fa-camera',
            'Weight Graders': 'fa-weight',
            'Cleaning Machines': 'fa-magic',
            'Packing Robots': 'fa-robot'
        };
        return iconMap[categoryName] || 'fa-cogs';
    };

    // Get category image
    const getCategoryImage = (categoryName, categoryType) => {
        const imageMap = {
            'Size Graders': '/static/web/apple_size_grader.png',
            'Quality Graders': '/static/web/quality_grader_updated.png',
            'Weight Graders': '/static/web/weight_grader.png',
            'Cleaning Machines': '/static/web/cleaning_machine.png',
            'Packing Robots': '/static/web/final segripack.png'
        };
        return imageMap[categoryName] || '/static/web/apple_size_grader.png';
    };

    // Get product image — mirrors product_detail.jsx logic exactly
    // Handles /media/ paths, product-name overrides, and category-type fallbacks
    const getProductImage = (product) => {
        if (!product) return '/static/web/default_product.png';

        // 1. main_image from API — fix relative /media/ paths
        if (product.main_image) {
            if (product.main_image.startsWith('http://') || product.main_image.startsWith('https://')) {
                return product.main_image;
            }
            // /media/ paths need the Django dev server prefix
            return `${product.main_image}`;
        }

        // 2. Product-name specific fallbacks
        if (product.name === 'Segritech Orange Grading Machine') {
            return '/static/web/orange_grader.png';
        }
        if (product.name === 'Multifruit Optical Grader') {
            return '/static/web/quality_grader_updated.png';
        }
        if (product.name === 'Segritech Fastsort' || product.name?.toLowerCase().includes('fastsort')) {
            return '/static/web/Segritech_Fastsort.png';
        }

        // 3. Category-type fallbacks
        const categoryType = category?.category_type || '';
        if (categoryType === 'size_graders') return '/static/web/apple_size_grader.png';
        if (categoryType === 'quality_graders') return '/static/web/quality_grader_updated.png';
        if (categoryType === 'weight_graders') return '/static/web/weight_grader.png';
        if (categoryType === 'cleaning_machines') return '/static/web/cleaning_machine.png';
        if (categoryType === 'packing_robots') return '/static/web/final segripack.png';

        // 4. Default
        return '/static/web/default_product.png';
    };

    // Get category features
    const getCategoryFeatures = (categoryName) => {
        const featuresMap = {
            'Size Graders': [
                { icon: 'fa-cogs', title: 'Mechanical Design', description: 'Robust roller-based grading mechanism for reliable size sorting' },
                { icon: 'fa-box', title: 'Capacity', description: 'Process 5 to 10 tons per hour' }
            ],
            'Quality Graders': [
                { icon: 'fa-brain', title: 'AI Analysis', description: 'Machine learning algorithms for defect detection' },
                { icon: 'fa-camera', title: 'High-Speed Grading', description: 'RGB, NIR, and UV imaging for comprehensive analysis' }
            ],
            'Weight Graders': [
                { icon: 'fa-balance-scale', title: 'Precision', description: '±0.1g accuracy for consistent weight grading' },
                { icon: 'fa-globe', title: 'Export Ready', description: 'Meets international quality standards' }
            ],
            'Cleaning Machines': [
                { icon: 'fa-sync', title: 'Three-Stage Process', description: 'Sequential cleaning, drying, and waxing for thorough crop preparation' },
                { icon: 'fa-shield-alt', title: 'Food Grade', description: 'Rust-resistant stainless steel ensures hygiene and long-term safety' }
            ],
            'Packing Robots': [
                { icon: 'fa-microchip', title: 'Automation', description: 'Fully automated weighing and packaging' },
                { icon: 'fa-boxes', title: 'Versatile', description: 'Multiple packaging formats and sizes' }
            ]
        };
        return featuresMap[categoryName] || [];
    };

    // Get brochure URL — now comes straight from the API (Product.brochure
    // field, set in admin) instead of a hardcoded static file map, so admin
    // updates show up here automatically.
    const getBrochureUrl = (product) => {
        if (!product?.brochure) return null;
        // Always fetch from the page's own origin (nginx serves /media/ there). An absolute URL
        // with a different scheme/host would be blocked (mixed content / CORS) and break the download.
        let base = product.brochure;
        const mediaAt = base.indexOf('/media/');
        if (/^https?:\/\//i.test(base) && mediaAt !== -1) base = base.slice(mediaAt);
        // Cache-bust: Chrome's PDF viewer caches a render per exact URL,
        // so a replaced brochure with the same filename can still show
        // stale content/title without this.
        return `${base}${base.includes('?') ? '&' : '?'}v=${Date.now()}`;
    };

    // Downloads a brochure via blob fetch so it works reliably across
    // origins (same technique used on the product detail page).
    const handleBrochureDownload = async (e, brochureUrl, productName) => {
        e.preventDefault();
        if (!brochureUrl) return;

        const brochureFile = decodeURIComponent(brochureUrl.split('/').pop().split('?')[0]);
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
            console.error(`Error downloading brochure for ${productName}:`, err);
            if (newTab) {
                newTab.location.href = brochureUrl;
            } else {
                window.location.href = brochureUrl;
            }
        }
    };

    // Get category tag label
    const getCategoryTag = (categoryType) => {
        const tagMap = {
            'size_graders': 'Size Grader',
            'quality_graders': 'Optical AI Grader',
            'weight_graders': 'Weight Grader',
            'cleaning_machines': 'Cleaning Machine',
            'packing_robots': 'Packing Robot'
        };
        return tagMap[categoryType] || 'Product';
    };

    // Get section heading based on category type
    const getSectionHeading = (categoryType) => {
        const headingMap = {
            'size_graders': {
                title: 'Our Products',
                description: 'Discover our range of innovative grading solutions'
            },
            'quality_graders': {
                title: 'Our Flagship Products',
                description: 'Introducing Segritech Sorting Machines - Our Advanced Solution for Farm Level Grading'
            },
            'weight_graders': {
                title: 'Weight Grader',
                description: 'Introducing Segritech Weight Grading Machine - Our Advanced Solution for Precise Weight-based Sorting'
            },
            'cleaning_machines': {
                title: 'Cleaning Machine',
                description: 'Introducing Segritech Cleaning Machine - Advanced Solution for Fruit Cleaning and Waxing'
            },
            'packing_robots': {
                title: 'Packing Robot',
                description: 'Introducing Segritech Packing Robot - Advanced Solution for Automated Packaging'
            }
        };
        return headingMap[categoryType] || { title: 'Our Products', description: '' };
    };

    // Truncate text
    const truncateText = (text, wordCount) => {
        if (!text) return '';
        const words = text.split(' ');
        return words.length > wordCount ? words.slice(0, wordCount).join(' ') + '...' : text;
    };

    // Parse key features - handles string, array, or null
    const parseKeyFeatures = (keyFeatures) => {
        if (!keyFeatures) return [];

        if (Array.isArray(keyFeatures)) {
            return keyFeatures;
        }

        if (typeof keyFeatures === 'string') {
            try {
                const parsed = JSON.parse(keyFeatures);
                return Array.isArray(parsed) ? parsed : [];
            } catch (e) {
                return keyFeatures
                    .split(/[\n,]/)
                    .map(f => f.trim())
                    .filter(f => f.length > 0);
            }
        }

        return [];
    };

    if (isLoading) {
        return (
            <div className="product-category-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Loading category...</p>
                </div>
            </div>
        );
    }

    if (error || !category) {
        return (
            <div className="product-category-page">
                <div className="error-container">
                    <h2>Error</h2>
                    <p>{error || 'Category not found'}</p>
                    <Link to="/products" className="btn-learn-more" onClick={() => window.scrollTo(0, 0)}>
                        Back to Products
                    </Link>
                </div>
            </div>
        );
    }

    const categoryFeatures = getCategoryFeatures(category.name);
    // Resolve category hero image — handle /media/ paths the same way as products
    const resolveCategoryImage = (img, name, type) => {
        if (!img) return getCategoryImage(name, type);
        if (img.startsWith('http://') || img.startsWith('https://')) return img;
        return `${img}`;
    };
    const categoryImage = resolveCategoryImage(category.image, category.name, category.category_type);
    const sectionHeading = getSectionHeading(category.category_type);
    const categoryTag = getCategoryTag(category.category_type);

    // Determine card column size: size_graders and quality_graders use col-lg-5, others use col-lg-8
    const cardColClass = ['size_graders', 'quality_graders'].includes(category.category_type)
        ? 'col-lg-5 col-md-6 mb-4'
        : 'col-lg-8 col-md-10 mb-4';

    return (
        <div className="product-category-page">
            {/* Product Category Hero */}
            <section className="product-hero">
                <div className="container">
                    <div className="row align-items-center">
                        <div className="col-lg-7">
                            <div className="category-hero-content" data-aos="fade-right" data-aos-duration="800">
                                <div className="hero-title-section">
                                    <div className="category-icon-large">
                                        <i className={`fas ${getCategoryIcon(category.name)}`}></i>
                                    </div>
                                    <div className="title-wrapper">
                                        <h1 className="category-hero-title">
                                            {category.name === 'Quality Graders' ? 'Optical AI Graders' : category.name}
                                        </h1>
                                    </div>
                                </div>
                                <p className="category-hero-desc">
                                    {category.description || 'Our advanced grading solutions for agricultural processing.'}
                                </p>

                                {/* Category Features */}
                                {categoryFeatures.length > 0 && (
                                    <div className="category-features-grid">
                                        {categoryFeatures.map((feature, index) => (
                                            <div key={index} className="feature-card">
                                                <h5>
                                                    <i className={`fas ${feature.icon}`}></i> {feature.title}
                                                </h5>
                                                <p>{feature.description}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="col-lg-5">
                            <div className="category-hero-image" data-aos="fade-left" data-aos-duration="800">
                                <div className="product-image-container">
                                    <img src={categoryImage} alt={category.name} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Products Grid - Fully Dynamic for ALL category types */}
            <section className="products-section">
                <div className="container">

                    {/* Section Heading */}
                    <div className="section-heading text-center mb-4" data-aos="fade-up" data-aos-duration="800">
                        <h2 className="heading-title">{sectionHeading.title}</h2>
                        <div className="heading-divider mx-auto"></div>
                        <p className="heading-description">{sectionHeading.description}</p>
                    </div>

                    {/* Products */}
                    {products.length === 0 ? (
                        <div className="text-center py-5">
                            <p>No products found in this category.</p>
                        </div>
                    ) : (
                        <div className="row justify-content-center">
                            {products.map((product, index) => {
                                const brochureUrl = getBrochureUrl(product);

                                return (
                                    <div
                                        key={product.id}
                                        className={cardColClass}
                                        data-aos="fade-up"
                                        data-aos-duration="800"
                                        data-aos-delay={index * 100}
                                    >
                                        <div className="product-card h-100 modern-card">
                                            <div className="product-image">
                                                <div className="image-overlay"></div>
                                                <img
                                                    src={getProductImage(product)}
                                                    alt={product.name}
                                                    onError={(e) => {
                                                        e.target.src = '/static/web/default_product.png';
                                                    }}
                                                />
                                            </div>
                                            <div className="product-content compact">
                                                <div className="category-tag">{categoryTag}</div>
                                                <h3 className="product-title">{product.name}</h3>
                                                <p className="product-description">{product.short_description}</p>

                                                {/* Key Features */}
                                                {(() => {
                                                    const features = parseKeyFeatures(product.key_features);
                                                    return features.length > 0 && (
                                                        <ul className="product-features">
                                                            {features.slice(0, 4).map((feature, idx) => (
                                                                <li key={idx}>
                                                                    <i className="fas fa-check"></i> {feature}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    );
                                                })()}

                                                <div className="d-flex gap-2">
                                                    <Link
                                                        to={`/products/${category.slug}/${product.slug}`}
                                                        className="btn-learn-more"
                                                        onClick={() => window.scrollTo(0, 0)}
                                                    >
                                                        Learn More <i className="fas fa-arrow-right ml-2"></i>
                                                    </Link>
                                                    {brochureUrl && (
                                                        <a
                                                            href={brochureUrl}
                                                            className="btn-learn-more btn-brochure"
                                                            onClick={(e) => handleBrochureDownload(e, brochureUrl, product.name)}
                                                        >
                                                            <i className="fas fa-download mr-2"></i> Brochure
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                </div>
            </section>

            {/* Other Categories */}
            {otherCategories.length > 0 && (
                <section className="other-categories-section">
                    <div className="container">
                        <div className="section-title" data-aos="fade-up">
                            <h2>Explore Other Categories</h2>
                            <p>Discover our complete range of agricultural processing solutions</p>
                        </div>

                        <div className="row">
                            {otherCategories.map((otherCategory, index) => (
                                <div
                                    key={otherCategory.id}
                                    className="col-lg-3 col-md-6 mb-4"
                                    data-aos="fade-up"
                                    data-aos-delay={index * 100}
                                >
                                    <Link to={`/products/${otherCategory.slug}`} className="category-card" onClick={() => window.scrollTo(0, 0)}>
                                        <div className="category-image">
                                            <div className="product-image">
                                                <img
                                                    src={otherCategory.image || getCategoryImage(otherCategory.name, otherCategory.category_type)}
                                                    alt={otherCategory.name}
                                                />
                                            </div>
                                        </div>
                                        <div className="category-content">
                                            <h4 className="category-title">{otherCategory.name}</h4>
                                            <p className="category-desc">{truncateText(otherCategory.description, 10)}</p>
                                        </div>
                                    </Link>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
};

export default ProductCategory;