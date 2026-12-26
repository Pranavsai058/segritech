import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import '../styles/Home.css';

// CSS imports remain static (they are relatively small)
import 'swiper/css';
import 'swiper/css/autoplay';
import 'aos/dist/aos.css';

// Lazy load the 3D model viewer (heavy)
const ModelViewer = lazy(() => import('../components/ModelViewer'));

// Error boundary
import ModelErrorBoundary from '../components/ModelErrorBoundary';

// Global flag to ensure AOS is initialized only once
let aosInitialized = false;

// Custom hook to detect WebGL support
const useWebGLSupport = () => {
    const [supported, setSupported] = useState(null);

    useEffect(() => {
        let isMounted = true;
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (isMounted) {
                setSupported(!!gl);
            }
        } catch (e) {
            if (isMounted) setSupported(false);
        }
        return () => { isMounted = false; };
    }, []);

    return supported;
};

// Custom hook to detect element visibility
const useVisibilityObserver = (ref, options = { threshold: 0.1 }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const element = ref.current;
        if (!element) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
            }
        }, options);

        observer.observe(element);
        return () => observer.disconnect();
    }, [ref, options]);

    return isVisible;
};

const Home = () => {
    const [featuredBlogs, setFeaturedBlogs] = useState([]);
    const [swiperReady, setSwiperReady] = useState(false);

    // Refs for videos
    const heroVideoRef = useRef(null);
    const demoVideoRef = useRef(null);
    const testimonialVideoRef = useRef(null);

    // Refs for Swiper instances and their container elements
    const mediaSwiperRef = useRef(null);
    const mediaSwiperContainerRef = useRef(null);

    // Ref + state for the standalone logo marquee (pure CSS, no Swiper)
    const logoTrackRef = useRef(null);
    const [logoPaused, setLogoPaused] = useState(false);

    // Ref for 3D model section to lazy load
    const modelSectionRef = useRef(null);
    const modelSectionVisible = useVisibilityObserver(modelSectionRef);
    const webglSupported = useWebGLSupport();

    // Refs for pending async tasks (to cancel on unmount)
    const aosAnimationFrameRef = useRef(null);
    const aosIdleCallbackId = useRef(null);
    const swiperAnimationFrameRef = useRef(null);
    const swiperIdleCallbackId = useRef(null);
    const abortControllerRef = useRef(null);

    // Flag to prevent state updates after unmount
    const isMountedRef = useRef(true);

    // Static data (memoized)
    const mediaCoverage = useMemo(
        () => [
            {
                logo: '/static/logo/leads_on_trees_logo-removebg-preview.png',
                title: 'LeadsOnTrees',
                badge: 'Recent',
                description: 'SegriTech secures $100,000 in pre-seed funding to scale AI-powered grading solutions for fruits and vegetables.',
                url: 'https://www.leadsontrees.com/',
                year: '2024',
            },
            {
                logo: '/static/logo/The-New-Indian-Express-Logo-removebg-preview.png',
                title: 'News Express',
                badge: 'Hyderabad Deep Tech',
                description: 'Hetendra Singh featured among Hyderabad\'s prominent deep-tech startup founders',
                url: 'https://www.newindianexpress.com/cities/hyderabad/2025/Jan/16/hyderabads-startup-ecosystem',
                year: 'Jan 2025',
            },
            {
                logo: '/static/logo/hindu_business_line-removebg-preview (1).png',
                title: 'PR Newswire',
                badge: 'Demo Day',
                description: 'SegriTech featured at CIE-IIIT Hyderabad\'s Demo Day, pitching to 50+ investment funds among 12 startups.',
                url: 'https://www.prnewswire.com/in/news-releases/12-startups-pitched-to-50-investment-funds',
                year: '2024',
            },
            {
                logo: '/static/logo/fate_new.png',
                title: 'Zee Business',
                badge: 'AI Innovation',
                description: 'SegriTech Among 10 Startups Selected by T-Hub to Drive AI and Semiconductor Innovation in India',
                url: 'https://www.zeebiz.com/startups/news-t-hub-selects-10-startups',
                year: '2024',
            },
            {
                logo: '/static/logo/startup_hyd_logo-removebg-preview.png',
                title: 'StartUp Hyderabad',
                badge: 'Accelerator',
                description: 'CIE-IITH onboards 9 startups including SegriTech for Avishkar cohort',
                url: 'https://startuphyderabad.com/cie-iith-onboards-9-startups',
                year: '2024',
            },
        ],
        []
    );

    const coreServices = useMemo(
        () => [
            {
                icon: 'fa-cogs',
                title: 'Compact & Sleek Design',
                description: 'Smartly engineered to fit into minimal spaces without compromising functionality.',
                delay: 200,
            },
            {
                icon: 'fa-bolt',
                title: 'Faster Inspection',
                description: 'Accelerates crop grading and defect detection using advanced automation.',
                delay: 400,
            },
            {
                icon: 'fa-chart-line',
                title: 'Data-Driven Insights',
                description: 'Provides real-time analytics on crop quality and system performance.',
                delay: 600,
            },
        ],
        []
    );

    const staticTestimonials = useMemo(
        () => [
            {
                name: 'Mahesh Patil',
                title: 'Organic Farmer',
                quote: 'Segritech helped us accurately track quality grades, their detection precision is truly incredible!',
            },
            {
                name: 'Ahmed Hassan',
                title: 'Commercial Grower',
                quote: 'With Segritech, we reduced post-harvest losses by 30%.',
            },
            {
                name: 'Atul Chaudhary',
                title: 'Fruit Exporter',
                quote: 'Their system brought complete transparency to our sorting.',
            },
            {
                name: 'Rajesh Rao',
                title: 'Farm Cooperative',
                quote: 'Rejection rates dropped by 40%. It\'s a game-changer.',
            },
        ],
        []
    );

    // Testimonials managed in Django admin; falls back to the built-in ones if none are published
    const [apiTestimonials, setApiTestimonials] = useState([]);
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/testimonials/', { signal: controller.signal, headers: { Accept: 'application/json' } })
            .then((res) => (res.ok ? res.json() : []))
            .then((list) => {
                if (Array.isArray(list) && list.length) setApiTestimonials(list);
            })
            .catch(() => {});
        return () => controller.abort();
    }, []);
    const testimonials = apiTestimonials.length ? apiTestimonials : staticTestimonials;

    // Fetch featured blogs with abort controller
    useEffect(() => {
        abortControllerRef.current = new AbortController();
        const isMounted = true;

        const fetchFeaturedBlogs = async () => {
            try {
                const response = await fetch('/api/insights/?page=1', {
                    signal: abortControllerRef.current.signal,
                });
                if (!response.ok) {
                    console.warn('Featured blogs API not available yet');
                    if (isMounted) setFeaturedBlogs([]);
                    return;
                }
                const data = await response.json();
                const posts = data.results || data.blog_posts || [];
                if (isMountedRef.current) setFeaturedBlogs(posts.slice(0, 3));
            } catch (error) {
                if (error.name !== 'AbortError') {
                    console.warn('Featured blogs API error:', error);
                }
                if (isMountedRef.current) setFeaturedBlogs([]);
            }
        };

        fetchFeaturedBlogs();

        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // AOS initialization with dynamic import
    useEffect(() => {
        if (aosAnimationFrameRef.current) cancelAnimationFrame(aosAnimationFrameRef.current);
        if (aosIdleCallbackId.current) {
            if ('cancelIdleCallback' in window) cancelIdleCallback(aosIdleCallbackId.current);
            else clearTimeout(aosIdleCallbackId.current);
            aosIdleCallbackId.current = null;
        }

        const initAOS = async () => {
            if (!isMountedRef.current) return;
            try {
                const AOSModule = await import('aos');
                const AOS = AOSModule.default;
                if (!aosInitialized) {
                    AOS.init({
                        duration: 1000,
                        once: true,
                        easing: 'ease-out-cubic',
                        useClassNames: false,
                        initClassName: false,
                        animatedClassName: 'aos-animate',
                    });
                    aosInitialized = true;
                } else {
                    AOS.refresh();
                }
            } catch (error) {
                console.warn('Failed to load AOS:', error);
            }
        };

        aosAnimationFrameRef.current = requestAnimationFrame(() => {
            if (!isMountedRef.current) return;
            if ('requestIdleCallback' in window) {
                aosIdleCallbackId.current = requestIdleCallback(initAOS);
            } else {
                aosIdleCallbackId.current = setTimeout(initAOS, 500);
            }
        });

        return () => {
            if (aosAnimationFrameRef.current) cancelAnimationFrame(aosAnimationFrameRef.current);
            if (aosIdleCallbackId.current) {
                if ('cancelIdleCallback' in window) cancelIdleCallback(aosIdleCallbackId.current);
                else clearTimeout(aosIdleCallbackId.current);
                aosIdleCallbackId.current = null;
            }
        };
    }, []);

    // Swiper initialization with dynamic import
    useEffect(() => {
        if (swiperAnimationFrameRef.current) cancelAnimationFrame(swiperAnimationFrameRef.current);
        if (swiperIdleCallbackId.current) {
            if ('cancelIdleCallback' in window) cancelIdleCallback(swiperIdleCallbackId.current);
            else clearTimeout(swiperIdleCallbackId.current);
            swiperIdleCallbackId.current = null;
        }

        const resetContainer = (container) => {
            if (container) {
                container.classList.remove('swiper-container-initialized', 'swiper-container-horizontal', 'swiper-initialized');
                container.style.removeProperty('overflow');
                container.style.removeProperty('width');
                container.style.removeProperty('height');
                const wrapper = container.querySelector('.swiper-wrapper');
                if (wrapper) {
                    wrapper.style.removeProperty('transform');
                    wrapper.style.removeProperty('transition-duration');
                }
            }
        };

        const initSwipers = async () => {
            if (!isMountedRef.current) return;

            try {
                // Dynamically import Swiper and modules
                const SwiperModule = await import('swiper');
                const Swiper = SwiperModule.default;
                const { Autoplay } = await import('swiper/modules');

                // Media Swiper
                if (mediaSwiperContainerRef.current && !mediaSwiperRef.current) {
                    resetContainer(mediaSwiperContainerRef.current);
                    mediaSwiperRef.current = new Swiper(mediaSwiperContainerRef.current, {
                        modules: [Autoplay],
                        loop: true,
                        loopedSlides: 5,
                        centeredSlides: false,
                        slidesPerView: 3,
                        spaceBetween: 30,
                        speed: 1000,
                        autoplay: {
                            delay: 3000,
                            disableOnInteraction: false,
                            pauseOnMouseEnter: true,
                        },
                        breakpoints: {
                            320: { slidesPerView: 1, spaceBetween: 20 },
                            768: { slidesPerView: 2, spaceBetween: 25 },
                            1024: { slidesPerView: 3, spaceBetween: 30 },
                        },
                    });
                }

                if (isMountedRef.current) {
                    setSwiperReady(true);
                }
            } catch (error) {
                console.warn('Failed to load Swiper:', error);
            }
        };

        swiperAnimationFrameRef.current = requestAnimationFrame(() => {
            if (!isMountedRef.current) return;
            if ('requestIdleCallback' in window) {
                swiperIdleCallbackId.current = requestIdleCallback(initSwipers);
            } else {
                swiperIdleCallbackId.current = setTimeout(initSwipers, 200);
            }
        });

        return () => {
            if (swiperAnimationFrameRef.current) cancelAnimationFrame(swiperAnimationFrameRef.current);
            if (swiperIdleCallbackId.current) {
                if ('cancelIdleCallback' in window) cancelIdleCallback(swiperIdleCallbackId.current);
                else clearTimeout(swiperIdleCallbackId.current);
                swiperIdleCallbackId.current = null;
            }
            if (mediaSwiperRef.current) {
                mediaSwiperRef.current.destroy(true, true);
                mediaSwiperRef.current = null;
            }
        };
    }, []);

    // Intersection Observer for videos and swiper autoplay
    useEffect(() => {
        if (!swiperReady) return;

        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    const target = entry.target;

                    // Handle videos
                    if (target.tagName === 'VIDEO') {
                        const video = target;
                        if (entry.isIntersecting) {
                            video.play().catch(() => {});
                        } else {
                            video.pause();
                        }
                    }

                    // Handle media swiper container
                    if (target.classList && target.classList.contains('swiper')) {
                        const swiperInstance = mediaSwiperRef.current;
                        if (swiperInstance && swiperInstance.autoplay) {
                            if (entry.isIntersecting) {
                                swiperInstance.autoplay.start();
                            } else {
                                swiperInstance.autoplay.stop();
                            }
                        }
                    }

                    // Handle logo marquee (pure CSS animation, just pause/resume it)
                    if (target.classList && target.classList.contains('sg-logo-track')) {
                        setLogoPaused(!entry.isIntersecting);
                    }
                });
            },
            { threshold: 0.2 }
        );

        const videos = [heroVideoRef.current, demoVideoRef.current, testimonialVideoRef.current].filter(Boolean);
        videos.forEach(video => observer.observe(video));

        if (logoTrackRef.current) observer.observe(logoTrackRef.current);
        if (mediaSwiperContainerRef.current) observer.observe(mediaSwiperContainerRef.current);

        return () => observer.disconnect();
    }, [swiperReady]);

    // Helper functions
    const getImageUrl = useCallback((imagePath) => {
        if (!imagePath) return '/static/images/placeholder.png';
        if (imagePath.startsWith('http')) return imagePath;
        if (imagePath.startsWith('/media/')) {
            return `${imagePath}`;
        }
        return imagePath;
    }, []);

    const formatDate = useCallback((dateString) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    }, []);

    // Cleanup mounted flag on unmount
    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    return (
        <div className="home-page">
            {/* Hero Banner Section */}
            <section
                className="banner-sec"
                style={{
                    position: 'relative',
                    overflow: 'hidden',
                    height: '100vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingTop: 0,
                }}
            >
                <div
                    className="video-background"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        zIndex: 1,
                        overflow: 'hidden',
                    }}
                >
                    <video
                        ref={heroVideoRef}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                    >
                        <source
                            src="/static/video/main_video.mp4"
                            type="video/mp4"
                        />
                    </video>
                    <div
                        className="video-overlay"
                        style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            background:
                                'linear-gradient(135deg, rgba(0,0,0,0.4) 0%, rgba(0,50,0,0.3) 50%, rgba(0,0,0,0.5) 100%)',
                            zIndex: 2,
                        }}
                    />
                </div>

                <div
                    className="banner-content-wrapper"
                    style={{
                        position: 'relative',
                        zIndex: 3,
                        width: '100%',
                        height: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <div
                        className="text-content-section"
                        data-aos="zoom-out-up"
                        data-aos-duration="1200"
                        style={{
                            textAlign: 'center',
                            padding: '0 40px',
                            maxWidth: '900px',
                            margin: '0 auto',
                        }}
                    >
                        <h1
                            style={{
                                fontFamily: "'Montserrat', sans-serif",
                                fontWeight: 'bold',
                                lineHeight: 1.2,
                                marginBottom: '30px',
                            }}
                        >
                            <span
                                style={{
                                    display: 'block',
                                    fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
                                    color: '#FFFFFF',
                                    textShadow: '2px 2px 8px rgba(0,0,0,0.9)',
                                    marginBottom: '10px',
                                    letterSpacing: '0.02em',
                                    fontWeight: 300,
                                }}
                            >
                                Welcome to
                            </span>
                            <span
                                style={{
                                    fontSize: 'clamp(2.8rem, 6.5vw, 4.5rem)',
                                    color: '#FFFFFF',
                                    textShadow: '3px 3px 10px rgba(0,0,0,0.9)',
                                    letterSpacing: '-0.02em',
                                    fontWeight: 700,
                                }}
                            >
                                Segri
                            </span>
                            <span
                                style={{
                                    fontSize: 'clamp(2.8rem, 6.5vw, 4.5rem)',
                                    color: 'var(--primary-green)',
                                    fontWeight: 900,
                                    textShadow:
                                        '2px 2px 0px var(--dark-green), 3px 3px 10px rgba(0,0,0,0.9)',
                                    letterSpacing: '-0.02em',
                                }}
                            >
                                Tech
                            </span>
                        </h1>

                        <div
                            className="hero-description"
                            data-aos="fade-up"
                            data-aos-delay="400"
                            style={{
                                maxWidth: '650px',
                                margin: '0 auto 35px auto',
                            }}
                        >
                            <p
                                style={{
                                    color: 'rgba(255, 255, 255, 0.98)',
                                    lineHeight: 1.6,
                                    fontSize: 'clamp(0.95rem, 2vw, 1.1rem)',
                                    textShadow: '2px 2px 6px rgba(0,0,0,0.9)',
                                    marginBottom: 0,
                                    fontWeight: 400,
                                    letterSpacing: '0.2px',
                                }}
                            >
                                Revolutionizing quality assessment through intelligent automation.
                                We provide{' '}
                                <strong style={{ color: 'var(--primary-green)' }}>
                                    precise and efficient
                                </strong>{' '}
                                grading solutions for fresh produce, reducing post-harvest losses
                                and improving market value.
                            </p>
                        </div>

                        <div
                            className="hero-actions"
                            data-aos="fade-up"
                            data-aos-delay="600"
                            style={{
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                gap: '15px',
                                flexWrap: 'wrap',
                            }}
                        >
                            <div className="generic-btn secondary">
                                <a
                                    href="#3d-model-section"
                                    className="explore-btn"
                                    style={{
                                        fontSize: '0.9rem',
                                        padding: '12px 24px',
                                        letterSpacing: '0.5px',
                                        background: 'var(--primary-green)',
                                        color: 'white',
                                        borderRadius: '25px',
                                        textDecoration: 'none',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                >
                                    <i className="fas fa-compass" style={{ fontSize: '0.9rem' }} />
                                    <span>View in 3D</span>
                                </a>
                            </div>
                            <div className="generic-btn primary">
                                <Link
                                    to="/contact"
                                    className="contact-btn"
                                    style={{
                                        fontSize: '0.9rem',
                                        padding: '12px 24px',
                                        letterSpacing: '0.5px',
                                        background: 'transparent',
                                        border: '2px solid var(--accent-green)',
                                        color: 'var(--accent-green)',
                                        borderRadius: '25px',
                                        textDecoration: 'none',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                    }}
                                    onClick={() => window.scrollTo(0, 0)}
                                >
                                    <i
                                        className="fas fa-envelope"
                                        style={{ fontSize: '0.9rem', marginRight: '6px' }}
                                    />
                                    <span>Contact Us</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Social Box */}
                <div
                    className="social-box"
                    data-aos="fade-left"
                    data-aos-delay="1200"
                    style={{
                        position: 'absolute',
                        right: '25px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        zIndex: 4,
                    }}
                >
                    <ul style={{ marginBottom: 0, listStyle: 'none', padding: 0 }}>
                        <li>
                            <Link
                                to="/products"
                                style={{
                                    background: 'rgba(255,255,255,0.15)',
                                    backdropFilter: 'blur(15px)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    padding: '8px',
                                    marginBottom: '8px',
                                    borderRadius: '50%',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                }}
                                onClick={() => window.scrollTo(0, 0)}
                            >
                                <i className="fas fa-lightbulb" style={{ fontSize: '0.9rem' }} />
                            </Link>
                        </li>
                        <li>
                            <Link
                                to="/about"
                                style={{
                                    background: 'rgba(255,255,255,0.15)',
                                    backdropFilter: 'blur(15px)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    padding: '8px',
                                    marginBottom: '8px',
                                    borderRadius: '50%',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                }}
                                onClick={() => window.scrollTo(0, 0)}
                            >
                                <i className="fas fa-info-circle" style={{ fontSize: '0.9rem' }} />
                            </Link>
                        </li>
                        <li>
                            <a
                                href="https://wa.me/919358859955?text=Hi! I'm interested in learning more about your agricultural technology solutions."
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                    background: 'rgba(255,255,255,0.15)',
                                    backdropFilter: 'blur(15px)',
                                    border: '1px solid rgba(255,255,255,0.3)',
                                    padding: '8px',
                                    marginBottom: 0,
                                    borderRadius: '50%',
                                    width: '40px',
                                    height: '40px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'white',
                                }}
                            >
                                <i className="fab fa-whatsapp" style={{ fontSize: '0.9rem' }} />
                            </a>
                        </li>
                    </ul>
                </div>
            </section>

            {/* 3D Model Section with lazy loading and WebGL detection */}
            <section 
                id="3d-model-section" 
                className="model-showcase-sec" 
                key="3d-section"
                ref={modelSectionRef}
            >
                <div className="wrapper2">
                    <div className="model-container">
                        <div className="model-header" data-aos="fade-up">
                            <h3>
                                <i className="fas fa-cube" />
                                Experience Our Technology
                            </h3>
                            <p>
                                Interactive 3D model of our advanced sorting and grading machine
                            </p>
                        </div>

                        <div
                            className="banner-right-sec"
                            data-aos="zoom-in"
                            data-aos-delay="400"
                        >
                            {modelSectionVisible && webglSupported !== null ? (
                                webglSupported ? (
                                    <ModelErrorBoundary>
                                        <Suspense
                                            fallback={
                                                <div className="loading-indicator">
                                                    <div className="loading-spinner" />
                                                    <div>Loading 3D Viewer...</div>
                                                </div>
                                            }
                                        >
                                            <div style={{ isolation: 'isolate' }}>
                                                <ModelViewer />
                                            </div>
                                        </Suspense>
                                    </ModelErrorBoundary>
                                ) : (
                                    <div className="webgl-fallback" style={{ textAlign: 'center', padding: '40px' }}>
                                        <i className="fas fa-cube" style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.5 }} />
                                        <p>Your browser does not support WebGL. The 3D model viewer is not available.</p>
                                        <p>You can still explore our technology through the video demos below.</p>
                                    </div>
                                )
                            ) : (
                                <div className="loading-indicator" style={{ minHeight: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <div className="loading-spinner" />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Latest Technology Section */}
            <section className="latest-tech-section">
                <div className="container">
                    <div className="generic-title text-center">
                        <span data-aos="flip-left">
                            LATEST TECHNOLOGY
                        </span>
                        <h2 data-aos="flip-right" data-aos-delay="100">
                            Inspection Box
                        </h2>
                    </div>
                    <div className="row align-items-center">
                        <div className="col-lg-6" data-aos="fade-right">
                            <div className="tech-image-wrapper">
                                <img
                                    src="/static/web/inspection_box.jpg"
                                    alt="Inspection Box"
                                    loading="lazy"
                                    decoding="async"
                                />
                                <div className="image-badge">AI-Powered</div>
                            </div>
                        </div>
                        <div
                            className="col-lg-6"
                            data-aos="fade-left"
                            data-aos-delay="200"
                        >
                            <div className="tech-content">
                                <h3>Advanced Quality Inspection System</h3>
                                <p>
                                    Our state-of-the-art Inspection Box is designed for OEMs and
                                    exporters who demand precision in quality control. This
                                    standalone system combines advanced imaging technology with
                                    AI-powered analysis to deliver accurate quality assessments for
                                    various agricultural products.
                                </p>
                                <div className="generic-btn">
                                    <Link to="/inspection-box" onClick={() => window.scrollTo(0, 0)}>
                                        Learn More
                                        <i className="fas fa-arrow-right" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Core Technologies Section */}
            <section className="service-slider-sec">
                <div className="generic-title text-center">
                    <span data-aos="flip-left">CORE TECHNOLOGIES</span>
                    <h2 data-aos="flip-right" data-aos-delay="100">
                        pioneering post harvest automation
                    </h2>
                </div>
                <div className="wrapper2">
                    <div className="row segritech-core-services">
                        {coreServices.map((service, index) => (
                            <div
                                className="col-lg-4 col-md-6 mb-5"
                                key={index}
                                data-aos="zoom-in-up"
                                data-aos-delay={service.delay}
                            >
                                <div className="collection-box">
                                    <figure>
                                        <i className={`fas ${service.icon} fa-3x`} />
                                    </figure>
                                    <h4>{service.title}</h4>
                                    <p>{service.description}</p>
                                    <Link to="/products" className="service-learn-more" onClick={() => window.scrollTo(0, 0)}>
                                        Learn More <i className="fas fa-arrow-right" />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Who We Are Section */}
            <section className="about-main-sec">
                <div className="wrapper2">
                    <div className="rowtwo">
                        <div className="col-lg-7">
                            <div className="about-details-box">
                                <div className="generic-title">
                                    <span data-aos="fade-left">WHO WE ARE</span>
                                    <h2
                                        className="small-title"
                                        data-aos="fade-left"
                                        data-aos-delay="200"
                                    >
                                        Agrideeptech company crafting intelligent machines for agri
                                        efficiency
                                    </h2>
                                </div>
                                <p
                                    data-aos="fade-left"
                                    data-aos-delay="400"
                                >
                                    We are pioneering the future of agriculture through innovative AI
                                    and robotics solutions.
                                    <br />
                                    <br />
                                    Our intelligent machines are designed to enhance farming
                                    operations, bringing cutting-edge technology to agricultural
                                    processes.
                                    <br />
                                    <br />
                                    We strive to revolutionize traditional farming methods with smart
                                    automation and data-driven insights for maximum efficiency and
                                    productivity.
                                </p>
                                <div
                                    className="generic-btn"
                                    data-aos="zoom-in-up"
                                    data-aos-delay="600"
                                >
                                    <Link to="/about" onClick={() => window.scrollTo(0, 0)}>Learn More About Us</Link>
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-5">
                            <figure data-aos="fade-right">
                                <img
                                    src="/static/images/home_page_team.jpg"
                                    alt="SegriTech team"
                                    loading="lazy"
                                    decoding="async"
                                />
                            </figure>
                        </div>
                    </div>
                </div>
            </section>

            {/* Smart Detection Video Section */}
            <section className="video-feature-section">
                <div className="wrapper2">
                    <div className="text-center mb-5" data-aos="fade-up">
                        <span className="section-label">SMART DETECTION</span>
                        <h2>
                            Smart Detection Engine for Fast and Accurate Quality Inspection
                        </h2>
                    </div>

                    <div className="row align-items-center">
                        <div className="col-lg-6 mb-4" data-aos="fade-right">
                            <div className="video-wrapper">
                                <div className="video-frame">
                                    <video
                                        ref={demoVideoRef}
                                        autoPlay
                                        loop
                                        muted
                                        playsInline
                                        preload="metadata"
                                    >
                                        <source src="/static/video/1234.mp4" type="video/mp4" />
                                    </video>
                                    <div className="tech-indicator">
                                        <i className="fas fa-play" />
                                        LIVE DEMO
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-6" data-aos="fade-left">
                            <div className="feature-content">
                                <div className="description-box">
                                    <p>
                                        Our intelligent vision system brings unmatched precision to
                                        fresh produce quality assessment. Using advanced AI and
                                        real-time image processing, it detects, grades, and classifies
                                        produce.
                                    </p>
                                </div>

                                <div className="feature-list">
                                    {[
                                        'Real-time Quality Assessment',
                                        'Advanced AI Processing',
                                        'Automated Grading System',
                                        'Error-free Classification',
                                    ].map((feature, idx) => (
                                        <div className="feature-item" key={idx}>
                                            <i className="fas fa-arrow-right" />
                                            <h6>{feature}</h6>
                                        </div>
                                    ))}
                                </div>

                                <Link to="/products" className="cta-button" onClick={() => window.scrollTo(0, 0)}>
                                    <i className="fas fa-eye" />
                                    View Our Products
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Support and Logos Section */}
            <div className="logo-slider-section">
                <div className="wrapper2 text-center">
                    <div className="generic-title dmzero">
                        <span data-aos="fade-up">SUPPORT</span>
                        <h2 data-aos="fade-up" data-aos-delay="100">
                            Industry Backing
                        </h2>
                        <p data-aos="fade-up" data-aos-delay="200">
                            We are proudly backed by some of the most respected institutions and experts at 
                            the intersection of Agriculture and Artificial Intelligence. From leading agri-tech 
                            incubators to top AI research ecosystems, our journey is supported by organizations committed to transforming 
                             agriculture through innovation.
                        </p>
                    </div>
                </div>

                <div className="sg-logo-marquee">
                    <div
                        className={`sg-logo-track${logoPaused ? ' sg-logo-track--paused' : ''}`}
                        ref={logoTrackRef}
                    >
                        {/* Slides are rendered twice back-to-back so the CSS
                           animation can loop seamlessly from set B into set A
                           with no empty gap at the wrap point. */}
                        {[0, 1].map((setIndex) => (
                            <div className="sg-logo-set" key={setIndex} aria-hidden={setIndex === 1}>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                                    <div className="sg-logo-slide" key={`${setIndex}-${num}`}>
                                        <figure className="sg-logo-card">
                                            <img
                                                src={`/static/logos/client-${num}-bg-removed-Pacdora.png`}
                                                alt={`Client ${num}`}
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </figure>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Testimonials Section */}
            <section className="reviews-section" data-aos="fade-up">
                <div className="wrapper2">
                    <div className="generic-title text-center">
                        <span>What Our Users Say</span>
                        <h2>Real Impact, Real Stories</h2>
                    </div>

                    <div className="row align-items-center">
                        <div className="col-lg-6 mb-4">
                            <div className="row">
                                {testimonials.map((testimonial, index) => (
                                    <div
                                        className="col-md-6 mb-4"
                                        key={index}
                                        data-aos="fade-right"
                                        data-aos-delay={index * 200}
                                    >
                                        <div className="testimonial-card">
                                            <div className="testimonial-header">
                                                <figure className="avatar">
                                                    <img
                                                        src="/static/images/default-avatar.svg"
                                                        alt={testimonial.name}
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                </figure>
                                                <h6>{testimonial.name}</h6>
                                                <span>{testimonial.title}</span>
                                            </div>
                                            <p>{testimonial.quote}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div
                            className="col-lg-6 mb-4"
                            data-aos="fade-left"
                            data-aos-delay="300"
                        >
                            <div className="video-testimonial-container">
                                <div className="video-badge">
                                    <i className="fas fa-video" />
                                    On Site Feedback
                                </div>

                                <div className="video-testimonial">
                                    <video
                                        ref={testimonialVideoRef}
                                        controls
                                        autoPlay
                                        muted
                                        loop
                                        playsInline
                                        preload="metadata"
                                    >
                                        <source src="/static/video/testimonial.mp4" type="video/mp4" />
                                    </video>
                                </div>

                                <div className="video-info">
                                    <div className="customer-info">
                                        <div className="customer-avatar">
                                            <img src="/static/images/default-avatar.svg" alt="Customer" loading="lazy" decoding="async" />
                                        </div>
                                        <h6>Orange Trader, Hyderabad</h6>
                                    </div>
                                    <div className="stat">+95% Sorting Accuracy</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Blog Section */}
            <section className="blogs-section">
                <div className="wrapper2">
                    <div className="generic-title text-center">
                        <span data-aos="fade-up">SEGRITECH INSIGHTS</span>
                        <h2 data-aos="fade-up">
                            Latest in Agricultural Technology
                        </h2>
                        <p data-aos="fade-up" data-aos-delay="200">
                            <i className="fas fa-seedling" />
                            Cutting-edge insights and success stories from AgriTech innovation
                        </p>
                    </div>

                    <div className="row rownew">
                        {featuredBlogs.map((blog, index) => (
                            <div
                                className="col-lg-4 col-md-6"
                                key={blog.id}
                                data-aos="fade-up"
                                data-aos-delay={index * 100}
                            >
                                <Link to={`/insights/${blog.slug}`} className="blog-card-link" onClick={() => window.scrollTo(0, 0)}>
                                    <div className="blog-inner-box">
                                        <figure className="blog-image">
                                            {blog.featured_image ? (
                                                <img
                                                    src={getImageUrl(blog.featured_image)}
                                                    alt={blog.title}
                                                    loading="lazy"
                                                    decoding="async"
                                                />
                                            ) : (
                                                <div className="no-image">
                                                    <i className="fas fa-newspaper" />
                                                </div>
                                            )}
                                        </figure>

                                        <div className="blog-text-con">
                                            <div className="author-info">
                                                <figure className="author-avatar">
                                                    <img
                                                        src={
                                                            blog.author_image
                                                                ? getImageUrl(blog.author_image)
                                                                : '/static/images/default-avatar.svg'
                                                        }
                                                        alt={blog.author_name}
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                </figure>
                                                <div>
                                                    <span className="author-name">{blog.author_name}</span>
                                                    <div className="author-title">{blog.author_title}</div>
                                                </div>
                                            </div>

                                            <h4>{blog.title}</h4>
                                            <p>{blog.excerpt}</p>

                                            <div className="posted-details">
                                                <span>
                                                    <i className="fas fa-calendar-alt" />
                                                    {formatDate(blog.published_at)}
                                                </span>
                                                <span className="read-more">Read More →</span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </div>
                        ))}
                    </div>

                    <div className="row mt-5">
                        <div
                            className="col-12 text-center"
                            data-aos="fade-up"
                            data-aos-delay="300"
                        >
                            <Link to="/insights" className="view-all-insights-btn" onClick={() => window.scrollTo(0, 0)}>
                                <i className="fas fa-newspaper" />
                                <span>View All Insights</span>
                                <i className="fas fa-arrow-right" />
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Media Coverage Section */}
            <section className="media-coverage-section">
                <div className="wrapper2">
                    <div className="generic-title text-center">
                        <span data-aos="fade-up">MEDIA COVERAGE</span>
                        <h2 data-aos="fade-up">In the Spotlight</h2>
                        <p data-aos="fade-up" data-aos-delay="200">
                            <i className="fas fa-star" />
                            SegriTech making headlines in agricultural innovation
                        </p>
                    </div>

                    <div
                        className="swiper media-swiper"
                        ref={mediaSwiperContainerRef}
                    >
                        <div className="swiper-wrapper">
                            {mediaCoverage.map((item, idx) => (
                                <div className="swiper-slide" key={idx}>
                                    <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="media-card"
                                    >
                                        <div className="media-logo-wrapper">
                                            <img src={item.logo} alt={item.title} loading="lazy" decoding="async" />
                                        </div>
                                        <div className="media-info">
                                            <div className="media-header-row">
                                                <h4>{item.title}</h4>
                                                <span className="media-badge">{item.badge}</span>
                                            </div>
                                            <p>{item.description}</p>
                                            <div className="media-footer-row">
                                                <span>
                                                    <i className="fas fa-clock" /> {item.year}
                                                </span>
                                                <span className="read-more-link">Read More →</span>
                                            </div>
                                        </div>
                                    </a>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Home;