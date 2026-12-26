import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../styles/style.css';
import '../styles/blog_details.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const BlogDetail = () => {
    const { slug } = useParams();
    const [blogPost, setBlogPost] = useState(null);
    const [relatedPosts, setRelatedPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [readingProgress, setReadingProgress] = useState(0);

    // Fetch blog post details
    useEffect(() => {
        const fetchBlogPost = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await fetch(`/api/insights/${slug}/`);
                
                if (!response.ok) {
                    throw new Error('Blog post not found');
                }
                
                const data = await response.json();
                setBlogPost(data.blog_post);
                setRelatedPosts(data.related_posts || []);
                setIsLoading(false);
            } catch (err) {
                console.error('Error fetching blog post:', err);
                setError(err.message);
                setIsLoading(false);
            }
        };

        fetchBlogPost();
    }, [slug]);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            once: true,
            easing: 'ease-out-cubic'
        });
    }, []);

    // Reading progress indicator
    useEffect(() => {
        const handleScroll = () => {
            const article = document.querySelector('.article-body');
            if (article) {
                const articleTop = article.offsetTop;
                const articleHeight = article.offsetHeight;
                const windowHeight = window.innerHeight;
                const scrolled = window.pageYOffset;
                
                const progress = Math.min(100, Math.max(0, 
                    ((scrolled - articleTop + windowHeight) / articleHeight) * 100
                ));
                
                setReadingProgress(progress);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [blogPost]);

    // Calculate read time
    const calculateReadTime = (content) => {
        if (!content) return 1;
        const wordsPerMinute = 200;
        const wordCount = content.split(/\s+/).length;
        return Math.ceil(wordCount / wordsPerMinute);
    };

    // Format date
    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    // Get image URL
    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        
        if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
            return imagePath;
        }
        
        if (imagePath.startsWith('/media/')) {
            return `${imagePath}`;
        }
        
        return `/${imagePath}`;
    };

    // Process content: handles both plain text (from Django textarea) and HTML
    // If it already has HTML tags → render as-is
    // If it's plain text → convert newlines to proper <p> blocks
    const processContent = (content) => {
        if (!content) return '';
        // Check if content contains HTML tags
        if (/<[a-z][\s\S]*>/i.test(content)) {
            return content; // Already HTML — dangerouslySetInnerHTML handles it
        }
        // Plain text: split on double newlines to get paragraphs, single newlines become <br>
        return content
            .split(/\n\n+/)
            .filter(para => para.trim())
            .map(para => `<p>${para.replace(/\n/g, '<br>')}</p>`)
            .join('');
    };

    if (isLoading) {
        return (
            <div className="blog-detail-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Loading article...</p>
                </div>
            </div>
        );
    }

    if (error || !blogPost) {
        return (
            <div className="blog-detail-page">
                <div className="error-container">
                    <h2>Article Not Found</h2>
                    <p>{error || 'The article you are looking for does not exist.'}</p>
                    <Link to="/insights" className="btn-primary" onClick={() => window.scrollTo(0, 0)}>Back to Insights</Link>
                </div>
            </div>
        );
    }

    const featuredImageUrl = getImageUrl(blogPost.featured_image);
    const authorImageUrl = getImageUrl(blogPost.author_image);

    return (
        <div className="blog-detail-page">
            {/* Reading Progress Bar */}
            <div 
                className="reading-progress" 
                style={{ width: `${readingProgress}%` }}
            ></div>

            {/* Blog Header */}
            <header className="blog-header">
                <div className="container">
                    <div className="row justify-content-center">
                        <div className="col-lg-8">
                            {/* Back Navigation */}
                            <div className="back-nav" data-aos="fade-up" data-aos-duration="600">
                                <Link to="/insights" className="back-button" onClick={() => window.scrollTo(0, 0)}>
                                    <i className="fas fa-arrow-left"></i>
                                    Back to Insights
                                </Link>
                            </div>

                            {/* Category Tag */}
                            {blogPost.category && (
                                <span className="category-tag" data-aos="fade-up" data-aos-duration="600" data-aos-delay="100">
                                    {blogPost.category}
                                </span>
                            )}

                            {/* Article Title */}
                            <h1 className="blog-title" data-aos="fade-up" data-aos-duration="600" data-aos-delay="200">
                                {blogPost.title}
                            </h1>

                            {/* Article Subtitle */}
                            <p className="blog-subtitle" data-aos="fade-up" data-aos-duration="600" data-aos-delay="300">
                                {blogPost.excerpt}
                            </p>

                            {/* Author Section */}
                            <div className="author-section" data-aos="fade-up" data-aos-duration="600" data-aos-delay="400">
                                <img 
                                    src={authorImageUrl || '/static/images/default-avatar.svg'} 
                                    alt={blogPost.author_name} 
                                    className="author-avatar"
                                    onError={(e) => {
                                        e.target.src = '/static/images/default-avatar.svg';
                                    }}
                                />
                                <div className="author-info">
                                    <h6>{blogPost.author_name}</h6>
                                    <div className="author-title">{blogPost.author_title}</div>
                                    <div className="article-meta">
                                        <div className="meta-item">
                                            <i className="fas fa-calendar-alt"></i>
                                            <span>{formatDate(blogPost.published_at)}</span>
                                        </div>
                                        <div className="meta-item">
                                            <i className="fas fa-clock"></i>
                                            <span>{calculateReadTime(blogPost.content)} min read</span>
                                        </div>
                                        {blogPost.views_count !== undefined && (
                                            <div className="meta-item">
                                                <i className="fas fa-eye"></i>
                                                <span>{blogPost.views_count} views</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            {/* Featured Image */}
            {featuredImageUrl && (
                <section className="featured-image">
                    <div className="container">
                        <div data-aos="fade-up" data-aos-duration="600">
                            <img src={featuredImageUrl} alt={blogPost.title} className="img-fluid" />
                        </div>
                    </div>
                </section>
            )}

            {/* Article Content */}
            <section className="article-content">
                <div className="container-fluid">
                    {/* Article Body */}
                    <article className="article-body" data-aos="fade-up" data-aos-duration="600">
                        <div 
                            className="blog-content" 
                            dangerouslySetInnerHTML={{ __html: processContent(blogPost.content) }}
                        />
                    </article>

                    {/* External Link */}
                    {blogPost.external_url && (
                        <div className="external-link-section" data-aos="fade-up" data-aos-duration="600">
                            <h6>
                                <i className="fas fa-external-link-alt"></i>
                                Original Article
                            </h6>
                            <p>
                                This article was originally published on an external platform. 
                                You can read the original version here:
                            </p>
                            <a 
                                href={blogPost.external_url} 
                                target="_blank" 
                                rel="noopener noreferrer" 
                                className="external-link-btn"
                            >
                                <i className="fab fa-linkedin"></i>
                                Read Original Article
                                <i className="fas fa-external-link-alt"></i>
                            </a>
                        </div>
                    )}
                </div>
            </section>

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
                <section className="related-section">
                    <div className="container">
                        <h2 className="related-title" data-aos="fade-up" data-aos-duration="600">
                            Related Articles
                        </h2>
                        <div className="row">
                            {relatedPosts.map((post, index) => {
                                const relatedImageUrl = getImageUrl(post.featured_image);
                                
                                return (
                                    <div 
                                        key={post.id} 
                                        className="col-lg-4 col-md-6 mb-4"
                                        data-aos="fade-up"
                                        data-aos-duration="600"
                                        data-aos-delay={index * 100}
                                    >
                                        <Link to={`/insights/${post.slug}`} className="related-card" onClick={() => window.scrollTo(0, 0)}>
                                            {post.category && (
                                                <span className="category-tag">{post.category}</span>
                                            )}
                                            <h5>{post.title}</h5>
                                            <p>{post.excerpt}</p>
                                            <div className="related-meta">
                                                <i className="fas fa-calendar-alt"></i>
                                                <span>{formatDate(post.published_at)}</span>
                                            </div>
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>
            )}

            {/* Newsletter CTA */}
            <section className="newsletter-cta">
                <div className="container">
                    <div data-aos="fade-up" data-aos-duration="600">
                        <h4>Stay Updated with SegriTech</h4>
                        <p>
                            Get the latest insights on agricultural technology, innovation stories, 
                            and industry analysis delivered straight to your inbox.
                        </p>
                        <Link to="/insights" className="cta-button" onClick={() => window.scrollTo(0, 0)}>
                            <i className="fas fa-newspaper"></i>
                            Explore More Articles
                        </Link>
                    </div>
                </div>
            </section>

            {/* Custom CSS */}
            {blogPost.custom_css && (
                <style dangerouslySetInnerHTML={{ __html: blogPost.custom_css }} />
            )}

            {/* Custom JavaScript */}
            {blogPost.custom_js && (
                <script dangerouslySetInnerHTML={{ __html: blogPost.custom_js }} />
            )}
        </div>
    );
};

export default BlogDetail;