import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import '../styles/style.css';
import '../styles/blog_list.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const BlogList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [blogPosts, setBlogPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [pagination, setPagination] = useState({
        currentPage: parseInt(searchParams.get('page')) || 1,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
        totalPosts: 0
    });

    // Fetch blog posts
    useEffect(() => {
        const fetchBlogPosts = async () => {
            setIsLoading(true);
            try {
                const page = searchParams.get('page') || 1;
                const response = await fetch(`/api/insights/?page=${page}`);
                
                if (!response.ok) {
                    throw new Error('Failed to fetch blog posts');
                }
                
                const data = await response.json();
                
                setBlogPosts(data.results || data.blog_posts || []);
                setPagination({
                    currentPage: data.current_page || parseInt(page),
                    totalPages: data.total_pages || 1,
                    hasNext: data.has_next || false,
                    hasPrevious: data.has_previous || false,
                    totalPosts: data.total_posts || data.count || 0
                });
                
                setIsLoading(false);
            } catch (err) {
                console.error('Error fetching blog posts:', err);
                setError(err.message);
                setIsLoading(false);
            }
        };

        fetchBlogPosts();
    }, [searchParams]);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 1000,
            once: true
        });
    }, []);

    // Get image URL
    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        
        if (imagePath.startsWith('/media/')) {
            return `http://127.0.0.1:8000${imagePath}`;
        }
        
        return `http://127.0.0.1:8000/${imagePath}`;
    };

    // Format date
    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // Handle pagination
    const handlePageChange = (pageNumber) => {
        setSearchParams({ page: pageNumber });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Generate page range for pagination
    const getPageRange = () => {
        const range = [];
        const { currentPage, totalPages } = pagination;
        
        for (let i = 1; i <= totalPages; i++) {
            if (
                i === 1 || 
                i === totalPages || 
                (i >= currentPage - 2 && i <= currentPage + 2)
            ) {
                range.push(i);
            }
        }
        
        return range;
    };

    if (isLoading) {
        return (
            <div className="blog-list-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Loading articles...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="blog-list-page">
                <div className="error-container">
                    <i className="fas fa-exclamation-triangle"></i>
                    <h2>Error Loading Articles</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="blog-list-page">
            {/* Hero Section */}
            <section className="hero-section">
                <div className="container">
                    <div className="row justify-content-center text-center">
                        <div className="col-lg-8   pdt">
                            <div data-aos="fade-up" data-aos-duration="600">
                                <span className="hero-label">
                                    SEGRITECH INSIGHTS
                                </span>
                                <h1 className="hero-title">
                                    Latest in Agricultural Technology
                                </h1>
                                <p className="hero-description">
                                    <i className="fas fa-seedling"></i>
                                    Discover cutting-edge insights, success stories, and innovations shaping the future of agriculture
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Blog Posts Section */}
            <section className="blog-posts-section">
                <div className="container">
                    {/* Blog Posts Grid */}
                    <div className="row">
                        {blogPosts.length > 0 ? (
                            blogPosts.map((post, index) => {
                                const featuredImageUrl = getImageUrl(post.featured_image);
                                const authorImageUrl = getImageUrl(post.author_image);
                                
                                return (
                                    <div 
                                        key={post.id} 
                                        className="col-lg-4 col-md-6 mb-4"
                                        data-aos="fade-up"
                                        data-aos-duration="600"
                                        data-aos-delay={index * 100}
                                    >
                                        <Link to={`/insights/${post.slug}`} className="blog-card-link" onClick={() => window.scrollTo(0, 0)}>
                                            <div className="blog-card">
                                                {/* Featured Image */}
                                                <div className="blog-image-container">
                                                    {featuredImageUrl ? (
                                                        <img 
                                                            src={featuredImageUrl} 
                                                            alt={post.title}
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                e.target.nextSibling.style.display = 'flex';
                                                            }}
                                                        />
                                                    ) : (
                                                        <div className="no-image">
                                                            <i className="fas fa-newspaper"></i>
                                                        </div>
                                                    )}
                                                    {featuredImageUrl && (
                                                        <div className="no-image" style={{ display: 'none' }}>
                                                            <i className="fas fa-newspaper"></i>
                                                        </div>
                                                    )}
                                                    <div className="gradient-overlay"></div>
                                                </div>

                                                {/* Content */}
                                                <div className="blog-content">
                                                    {/* Author Info */}
                                                    <div className="author-section">
                                                        <div className="author-image">
                                                            <img 
                                                                src={authorImageUrl || '/static/images/default-avatar.svg'} 
                                                                alt={post.author_name}
                                                                onError={(e) => {
                                                                    e.target.src = '/static/images/default-avatar.svg';
                                                                }}
                                                            />
                                                        </div>
                                                        <div className="author-info">
                                                            <span className="author-name">{post.author_name}</span>
                                                            <div className="author-title">{post.author_title}</div>
                                                        </div>
                                                    </div>

                                                    {/* Title & Excerpt */}
                                                    <div className="blog-text">
                                                        <h4 className="blog-title">{post.title}</h4>
                                                        <p className="blog-excerpt">{post.excerpt}</p>
                                                    </div>

                                                    {/* Footer */}
                                                    <div className="blog-footer">
                                                        <div className="blog-meta">
                                                            <i className="fas fa-calendar-alt"></i>
                                                            <span>{formatDate(post.published_at)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-12 text-center">
                                <div className="no-posts">
                                    <i className="fas fa-newspaper"></i>
                                    <p>No articles published yet. Check back soon for the latest insights!</p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Pagination */}
                    {pagination.totalPages > 1 && (
                        <div className="row mt-5">
                            <div className="col-12">
                                <nav aria-label="Blog pagination" data-aos="fade-up" data-aos-duration="600">
                                    <ul className="pagination justify-content-center">
                                        {/* First & Previous */}
                                        {pagination.hasPrevious && (
                                            <>
                                                <li className="page-item">
                                                    <button 
                                                        className="page-link"
                                                        onClick={() => handlePageChange(1)}
                                                    >
                                                        <i className="fas fa-angle-double-left"></i> First
                                                    </button>
                                                </li>
                                                <li className="page-item">
                                                    <button 
                                                        className="page-link"
                                                        onClick={() => handlePageChange(pagination.currentPage - 1)}
                                                    >
                                                        <i className="fas fa-angle-left"></i> Previous
                                                    </button>
                                                </li>
                                            </>
                                        )}

                                        {/* Page Numbers */}
                                        {getPageRange().map((pageNum, index, array) => {
                                            // Add ellipsis if there's a gap
                                            const showEllipsis = index > 0 && pageNum - array[index - 1] > 1;
                                            
                                            return (
                                                <React.Fragment key={pageNum}>
                                                    {showEllipsis && (
                                                        <li className="page-item disabled">
                                                            <span className="page-link">...</span>
                                                        </li>
                                                    )}
                                                    <li className={`page-item ${pagination.currentPage === pageNum ? 'active' : ''}`}>
                                                        <button 
                                                            className="page-link"
                                                            onClick={() => handlePageChange(pageNum)}
                                                            disabled={pagination.currentPage === pageNum}
                                                        >
                                                            {pageNum}
                                                        </button>
                                                    </li>
                                                </React.Fragment>
                                            );
                                        })}

                                        {/* Next & Last */}
                                        {pagination.hasNext && (
                                            <>
                                                <li className="page-item">
                                                    <button 
                                                        className="page-link"
                                                        onClick={() => handlePageChange(pagination.currentPage + 1)}
                                                    >
                                                        Next <i className="fas fa-angle-right"></i>
                                                    </button>
                                                </li>
                                                <li className="page-item">
                                                    <button 
                                                        className="page-link"
                                                        onClick={() => handlePageChange(pagination.totalPages)}
                                                    >
                                                        Last <i className="fas fa-angle-double-right"></i>
                                                    </button>
                                                </li>
                                            </>
                                        )}
                                    </ul>
                                </nav>
                            </div>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
};

export default BlogList;