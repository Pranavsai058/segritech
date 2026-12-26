import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import './Home.css';
import AOS from 'aos';
import 'aos/dist/aos.css';
import Swiper from 'swiper';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/autoplay';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

const Home = () => {
    // State management
    const [featuredBlogs, setFeaturedBlogs] = useState([]);
    const [isModelLoading, setIsModelLoading] = useState(true);
    const [modelError, setModelError] = useState(null);
    const [isAutoRotating, setIsAutoRotating] = useState(true);
    
    // Refs for Three.js and video
    const canvasRef = useRef(null);
    const videoRef = useRef(null);
    const testimonialVideoRef = useRef(null);
    const demoVideoRef = useRef(null);
    const sceneRef = useRef(null);
    const cameraRef = useRef(null);
    const rendererRef = useRef(null);
    const modelRef = useRef(null);
    const controlsRef = useRef(null);
    const animationIdRef = useRef(null);
    
    // Fetch featured blogs
    useEffect(() => {
        const fetchFeaturedBlogs = async () => {
            try {
                const response = await fetch('/api/featured-blogs/');
                if (!response.ok) throw new Error('Failed to fetch blogs');
                const data = await response.json();
                setFeaturedBlogs(data.featured_blogs || []);
            } catch (error) {
                console.error('Error fetching featured blogs:', error);
            }
        };
        fetchFeaturedBlogs();
    }, []);
    
    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 1000,
            once: true,
            easing: 'ease-out-cubic'
        });
    }, []);
    
    // Initialize Swiper sliders
    useEffect(() => {
        // Logo Swiper
        const logoSwiper = new Swiper('#logoSwiper', {
            modules: [Autoplay],
            loop: true,
            loopedSlides: 9,
            autoplay: {
                delay: 0,
                disableOnInteraction: false,
                pauseOnMouseEnter: false,
            },
            speed: 2500,
            slidesPerView: 'auto',
            spaceBetween: 20,
            allowTouchMove: false,
            breakpoints: {
                320: { slidesPerView: 2, spaceBetween: 10 },
                576: { slidesPerView: 3, spaceBetween: 20 },
                768: { slidesPerView: 4, spaceBetween: 25 },
                992: { slidesPerView: 5, spaceBetween: 30 },
                1200: { slidesPerView: 8, spaceBetween: 30 },
            }
        });
        
        // Media Coverage Swiper
        const mediaSwiper = new Swiper('.mediaSwiper', {
            modules: [Autoplay],
            loop: true,
            autoplay: {
                delay: 0,
                disableOnInteraction: false,
            },
            speed: 12000,
            slidesPerView: 3,
            spaceBetween: 30,
            breakpoints: {
                320: { slidesPerView: 2, spaceBetween: 8, speed: 300 },
                768: { slidesPerView: 2, spaceBetween: 20, speed: 3000 },
                1024: { slidesPerView: 3, spaceBetween: 30, speed: 12000 },
            }
        });
        
        return () => {
            if (logoSwiper) logoSwiper.destroy();
            if (mediaSwiper) mediaSwiper.destroy();
        };
    }, []);
    
    // Initialize 3D Model
    useEffect(() => {
        if (!canvasRef.current) return;
        
        let shouldRender = true;
        
        const init3DModel = () => {
            const canvas = canvasRef.current;
            
            // Scene setup
            const scene = new THREE.Scene();
            scene.background = new THREE.Color(0x1a1a1a);
            sceneRef.current = scene;
            
            // Camera setup
            const camera = new THREE.PerspectiveCamera(
                65,
                canvas.clientWidth / canvas.clientHeight,
                0.1,
                1000
            );
            camera.position.set(15, 10, 15);
            cameraRef.current = camera;
            
            // Renderer setup
            const renderer = new THREE.WebGLRenderer({
                canvas: canvas,
                antialias: true,
                alpha: true
            });
            renderer.setSize(canvas.clientWidth, canvas.clientHeight);
            renderer.setPixelRatio(window.devicePixelRatio);
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.2;
            rendererRef.current = renderer;
            
            // Lighting
            const ambientLight = new THREE.AmbientLight(0x404040, 0.8);
            scene.add(ambientLight);
            
            const directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
            directionalLight.position.set(10, 10, 5);
            directionalLight.castShadow = true;
            scene.add(directionalLight);
            
            const pointLight1 = new THREE.PointLight(0x4CAF50, 1.0, 100);
            pointLight1.position.set(-10, 10, 10);
            scene.add(pointLight1);
            
            const pointLight2 = new THREE.PointLight(0x45a049, 0.8, 100);
            pointLight2.position.set(10, -10, -10);
            scene.add(pointLight2);
            
            // Controls
            const controls = new OrbitControls(camera, canvas);
            controls.enableDamping = true;
            controls.dampingFactor = 0.05;
            controls.maxDistance = 60;
            controls.minDistance = 5;
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.5;
            controlsRef.current = controls;
            
            // Load 3D Model
            const loader = new GLTFLoader();
            loader.load(
                '/static/models/main_assembly_5.glb',
                (gltf) => {
                    const model = gltf.scene;
                    model.scale.setScalar(6);
                    model.position.set(-3, -1, 0);
                    
                    model.traverse((child) => {
                        if (child.isMesh) {
                            child.castShadow = true;
                            child.receiveShadow = true;
                        }
                    });
                    
                    scene.add(model);
                    modelRef.current = model;
                    setIsModelLoading(false);
                    
                    // Center camera on model
                    const box = new THREE.Box3().setFromObject(model);
                    const center = box.getCenter(new THREE.Vector3());
                    const size = box.getSize(new THREE.Vector3());
                    const maxDim = Math.max(size.x, size.y, size.z);
                    const fov = camera.fov * (Math.PI / 180);
                    let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2));
                    cameraZ *= 1.2;
                    
                    camera.position.set(cameraZ, cameraZ * 0.4, cameraZ);
                    camera.lookAt(center);
                    controls.target.copy(center);
                    controls.update();
                },
                (progress) => {
                    console.log('Loading:', Math.round((progress.loaded / progress.total) * 100) + '%');
                },
                (error) => {
                    console.error('Error loading 3D model:', error);
                    setModelError('Failed to load 3D model');
                    setIsModelLoading(false);
                }
            );
            
            // Animation loop
            const animate = () => {
                if (!shouldRender) return;
                
                animationIdRef.current = requestAnimationFrame(animate);
                
                if (controls) controls.update();
                if (renderer && scene && camera) {
                    renderer.render(scene, camera);
                }
            };
            
            animate();
            
            // Handle resize
            const handleResize = () => {
                if (camera && renderer && canvas) {
                    camera.aspect = canvas.clientWidth / canvas.clientHeight;
                    camera.updateProjectionMatrix();
                    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
                }
            };
            
            window.addEventListener('resize', handleResize);
            
            return () => {
                shouldRender = false;
                window.removeEventListener('resize', handleResize);
                if (animationIdRef.current) {
                    cancelAnimationFrame(animationIdRef.current);
                }
                if (renderer) {
                    renderer.dispose();
                }
            };
        };
        
        const cleanup = init3DModel();
        
        return cleanup;
    }, []);
    
    // 3D Model Control Functions
    const resetView = () => {
        if (cameraRef.current && controlsRef.current) {
            cameraRef.current.position.set(15, 10, 15);
            controlsRef.current.target.set(0, 0, 0);
            controlsRef.current.update();
        }
    };
    
    const toggleAutoRotation = () => {
        if (controlsRef.current) {
            setIsAutoRotating(!isAutoRotating);
            controlsRef.current.autoRotate = !isAutoRotating;
        }
    };
    
    const toggleFullscreen = () => {
        const container = document.querySelector('.model-viewer-container');
        if (!document.fullscreenElement) {
            container?.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    };
    
    // Helper functions
    const getImageUrl = (imagePath) => {
        if (!imagePath) return null;
        if (imagePath.startsWith('http')) return imagePath;
        if (imagePath.startsWith('/media/')) return imagePath;
        return `/${imagePath}`;
    };
    
    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    // Media coverage data
    const mediaCoverage = [
        {
            logo: '/static/logo/leads_on_trees_logo-removebg-preview.png',
            title: 'LeadsOnTrees',
            badge: 'Recent',
            description: 'SegriTech secures $100,000 in pre-seed funding to scale AI-powered grading solutions for fruits and vegetables.',
            url: 'https://www.leadsontrees.com/',
            year: '2024'
        },
        {
            logo: '/static/logo/The-New-Indian-Express-Logo-removebg-preview.png',
            title: 'News Express',
            badge: 'Hyderabad Deep Tech',
            description: 'Hetendra Singh featured among Hyderabad\'s prominent deep-tech startup founders',
            url: 'https://www.newindianexpress.com/cities/hyderabad/2025/Jan/16/hyderabads-startup-ecosystem',
            year: 'Jan 2025'
        },
        {
            logo: '/static/logo/hindu_business_line-removebg-preview (1).png',
            title: 'PR Newswire',
            badge: 'Demo Day',
            description: 'SegriTech featured at CIE-IIIT Hyderabad\'s Demo Day, pitching to 50+ investment funds among 12 startups.',
            url: 'https://www.prnewswire.com/in/news-releases/12-startups-pitched-to-50-investment-funds',
            year: '2024'
        },
        {
            logo: '/static/logo/fate_new.png',
            title: 'Zee Business',
            badge: 'AI Innovation',
            description: 'SegriTech Among 10 Startups Selected by T-Hub to Drive AI and Semiconductor Innovation in India',
            url: 'https://www.zeebiz.com/startups/news-t-hub-selects-10-startups',
            year: '2024'
        },
        {
            logo: '/static/logo/startup_hyd_logo-removebg-preview.png',
            title: 'StartUp Hyderabad',
            badge: 'Accelerator',
            description: 'CIE-IITH onboards 9 startups including SegriTech for Avishkar cohort',
            url: 'https://startuphyderabad.com/cie-iith-onboards-9-startups',
            year: '2024'
        }
    ];

    return (
        <div className="home-page">
            {/* Hero Banner Section */}
            <section className="banner-sec">
                <div className="video-background">
                    <video 
                        ref={videoRef}
                        autoPlay 
                        muted 
                        loop 
                        playsInline 
                        preload="auto"
                    >
                        <source src="https://segritech-media.s3.ap-south-1.amazonaws.com/main_video.mp4" type="video/mp4" />
                    </video>
                    <div className="video-overlay"></div>
                </div>
                
                <div className="banner-content-wrapper">
                    <div className="text-content-section" data-aos="zoom-out-up" data-aos-duration="1200">
                        <h1>
                            <span className="welcome-text">Welcome to</span>
                            <span className="brand-name">
                                <span className="segri">Segri</span>
                                <span className="tech">Tech</span>
                            </span>
                        </h1>
                        
                        <div className="hero-description" data-aos="fade-up" data-aos-delay="400">
                            <p>
                                Revolutionizing quality assessment through intelligent automation. We provide <strong>precise and efficient</strong> grading solutions for fresh produce, reducing post-harvest losses and improving market value.
                            </p>
                        </div>
                        
                        <div className="hero-actions" data-aos="fade-up" data-aos-delay="600">
                            <div className="generic-btn secondary">
                                <a href="#3d-model-section" className="explore-btn">
                                    <i className="fas fa-compass"></i>
                                    <span>View in 3D</span>
                                </a>
                            </div>
                            <div className="generic-btn primary">
                                <Link to="/contact" className="contact-btn">
                                    <i className="fas fa-envelope"></i>
                                    <span>Contact Us</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Social Box */}
                <div className="social-box" data-aos="fade-left" data-aos-delay="1200">
                    <ul>
                        <li><Link to="/products"><i className="fas fa-lightbulb"></i></Link></li>
                        <li><Link to="/about"><i className="fas fa-info-circle"></i></Link></li>
                        <li>
                            <a href="https://wa.me/919358859955?text=Hi! I'm interested in learning more about your agricultural technology solutions." target="_blank" rel="noopener noreferrer">
                                <i className="fab fa-whatsapp"></i>
                            </a>
                        </li>
                    </ul>
                </div>
            </section>

            {/* 3D Model Section */}
            <section id="3d-model-section" className="model-showcase-sec">
                <div className="wrapper2">
                    <div className="model-container">
                        <div className="model-header" data-aos="fade-up">
                            <h3>
                                <i className="fas fa-cube"></i>
                                Experience Our Technology
                            </h3>
                            <p>Interactive 3D model of our advanced sorting and grading machine</p>
                        </div>
                        
                        <div className="banner-right-sec" data-aos="zoom-in" data-aos-delay="400">
                            <div className="model-viewer-container">
                                <canvas ref={canvasRef} id="modelCanvas"></canvas>
                                
                                {isModelLoading && (
                                    <div className="loading-indicator">
                                        <div className="loading-spinner"></div>
                                        <div>Loading 3D Model...</div>
                                    </div>
                                )}
                                
                                {modelError && (
                                    <div className="error-indicator">
                                        <i className="fas fa-exclamation-triangle"></i>
                                        <p>{modelError}</p>
                                    </div>
                                )}
                                
                                {!isModelLoading && !modelError && (
                                    <div className="model-info">
                                        <i className="fas fa-cube"></i> Advanced Sorting Machine
                                    </div>
                                )}
                                
                                <div className="model-controls" style={{ display: !isModelLoading ? 'flex' : 'none' }}>
                                    <button className="model-control-btn" onClick={resetView}>
                                        <i className="fas fa-sync-alt"></i> Reset View
                                    </button>
                                    <button className="model-control-btn" onClick={toggleAutoRotation}>
                                        <i className={`fas fa-${isAutoRotating ? 'pause' : 'play'}`}></i>
                                        {isAutoRotating ? ' Stop Rotate' : ' Auto Rotate'}
                                    </button>
                                    <button className="model-control-btn" onClick={toggleFullscreen}>
                                        <i className="fas fa-expand"></i> Fullscreen
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Latest Technology Section */}
            <section className="latest-tech-section">
                <div className="container">
                    <div className="generic-title text-center">
                        <span data-aos="flip-left">LATEST TECHNOLOGY</span>
                        <h2 data-aos="flip-right" data-aos-delay="100">Inspection Box</h2>
                    </div>
                    <div className="row align-items-center">
                        <div className="col-lg-6" data-aos="fade-right">
                            <div className="tech-image-wrapper">
                                <img src="/static/web/inspection_box.jpg" alt="Inspection Box" />
                                <div className="image-badge">AI-Powered</div>
                            </div>
                        </div>
                        <div className="col-lg-6" data-aos="fade-left" data-aos-delay="200">
                            <div className="tech-content">
                                <h3>Advanced Quality Inspection System</h3>
                                <p>
                                    Our state-of-the-art Inspection Box is designed for OEMs and exporters who demand precision in quality control. 
                                    This standalone system combines advanced imaging technology with AI-powered analysis to deliver accurate 
                                    quality assessments for various agricultural products.
                                </p>
                                <div className="generic-btn">
                                    <Link to="/products/inspection-box">
                                        Learn More
                                        <i className="fas fa-arrow-right"></i>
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
                    <h2 data-aos="flip-right" data-aos-delay="100">pioneering post harvest automation</h2>
                </div>
                <div className="wrapper2">
                    <div className="row segritech-core-services">
                        {[
                            {
                                icon: 'fa-cogs',
                                title: 'Compact & Sleek Design',
                                description: 'Smartly engineered to fit into minimal spaces without compromising functionality.',
                                delay: 200
                            },
                            {
                                icon: 'fa-bolt',
                                title: 'Faster Inspection',
                                description: 'Accelerates crop grading and defect detection using advanced automation.',
                                delay: 400
                            },
                            {
                                icon: 'fa-chart-line',
                                title: 'Data-Driven Insights',
                                description: 'Provides real-time analytics on crop quality and system performance.',
                                delay: 600
                            }
                        ].map((service, index) => (
                            <div className="col-lg-4 col-md-6 mb-5" key={index} data-aos="zoom-in-up" data-aos-delay={service.delay}>
                                <div className="collection-box">
                                    <figure>
                                        <i className={`fas ${service.icon} fa-3x`}></i>
                                    </figure>
                                    <h4>{service.title}</h4>
                                    <p>{service.description}</p>
                                    <Link to="/products" className="service-learn-more">
                                        Learn More <i className="fas fa-arrow-right"></i>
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
                    <div className="row">
                        <div className="col-lg-7">
                            <div className="about-details-box">
                                <div className="generic-title">
                                    <span data-aos="fade-left">WHO WE ARE</span>
                                    <h2 className="small-title" data-aos="fade-left" data-aos-delay="200">
                                        Agrideeptech company crafting intelligent machines for agri efficiency
                                    </h2>
                                </div>
                                <p data-aos="fade-left" data-aos-delay="400">
                                    We are pioneering the future of agriculture through innovative AI and robotics solutions.<br /><br />
                                    Our intelligent machines are designed to enhance farming operations, bringing cutting-edge technology to agricultural processes.<br /><br />
                                    We strive to revolutionize traditional farming methods with smart automation and data-driven insights for maximum efficiency and productivity.
                                </p>
                                <div className="generic-btn" data-aos="zoom-in-up" data-aos-delay="600">
                                    <Link to="/about">Learn More About Us</Link>
                                </div>
                            </div>
                        </div>
                        <div className="col-lg-5">
                            <figure data-aos="fade-right">
                                <img src="/static/images/home_page_team.jpg" alt="SegriTech team" />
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
                        <h2>Smart Detection Engine for Fast and Accurate Quality Inspection</h2>
                    </div>

                    <div className="row align-items-center">
                        <div className="col-lg-6 mb-4" data-aos="fade-right">
                            <div className="video-wrapper">
                                <div className="video-frame">
                                    <video ref={demoVideoRef} autoPlay loop muted playsInline>
                                        <source src="/static/video/1234.mp4" type="video/mp4" />
                                    </video>
                                    <div className="tech-indicator">
                                        <i className="fas fa-play"></i>LIVE DEMO
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="col-lg-6" data-aos="fade-left">
                            <div className="feature-content">
                                <div className="description-box">
                                    <p>
                                        Our intelligent vision system brings unmatched precision to fresh produce quality assessment. 
                                        Using advanced AI and real-time image processing, it detects, grades, and classifies produce.
                                    </p>
                                </div>

                                <div className="feature-list">
                                    {['Real-time Quality Assessment', 'Advanced AI Processing', 'Automated Grading System', 'Error-free Classification'].map((feature, idx) => (
                                        <div className="feature-item" key={idx}>
                                            <i className="fas fa-arrow-right"></i>
                                            <h6>{feature}</h6>
                                        </div>
                                    ))}
                                </div>

                                <Link to="/products" className="cta-button">
                                    <i className="fas fa-eye"></i>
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
                    <div className="generic-title">
                        <span data-aos="fade-up">SUPPORT</span>
                        <h2 data-aos="fade-up" data-aos-delay="100">Industry Backing</h2>
                        <p data-aos="fade-up" data-aos-delay="200">
                            Backed by respected institutions at the intersection of Agriculture and AI
                        </p>
                    </div>
                </div>
                
                <div className="swiper" id="logoSwiper">
                    <div className="swiper-wrapper">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                            <div className="swiper-slide" key={num}>
                                <figure className="logo-card">
                                    <img src={`/static/logos/client-${num}-bg-removed-Pacdora.png`} alt={`Client ${num}`} />
                                </figure>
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
                                {[
                                    { name: 'Mahesh Patil', title: 'Organic Farmer', quote: 'Segritech helped us accurately track quality grades, their detection precision is truly incredible!' },
                                    { name: 'Ahmed Hassan', title: 'Commercial Grower', quote: 'With Segritech, we reduced post-harvest losses by 30%.' },
                                    { name: 'Atul Chaudhary', title: 'Fruit Exporter', quote: 'Their system brought complete transparency to our sorting.' },
                                    { name: 'Rajesh Rao', title: 'Farm Cooperative', quote: 'Rejection rates dropped by 40%. It\'s a game-changer.' }
                                ].map((testimonial, index) => (
                                    <div className="col-md-6 mb-4" key={index} data-aos="fade-right" data-aos-delay={index * 200}>
                                        <div className="testimonial-card">
                                            <div className="testimonial-header">
                                                <figure className="avatar">
                                                    <img src="/static/images/default-avatar.svg" alt={testimonial.name} />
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
                        
                        <div className="col-lg-6 mb-4" data-aos="fade-left" data-aos-delay="300">
                            <div className="video-testimonial-container">
                                <div className="video-badge">
                                    <i className="fas fa-video"></i>
                                    On Site Feedback
                                </div>
                                
                                <div className="video-testimonial">
                                    <video ref={testimonialVideoRef} controls autoPlay muted loop playsInline>
                                        <source src="/static/video/testimonial.mp4" type="video/mp4" />
                                    </video>
                                </div>
                                
                                <div className="video-info">
                                    <div className="customer-info">
                                        <div className="customer-avatar">
                                            <img src="/static/images/default-avatar.svg" alt="Customer" />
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
                        <h2 data-aos="fade-up">Latest in Agricultural Technology</h2>
                        <p data-aos="fade-up" data-aos-delay="200">
                            <i className="fas fa-seedling"></i>
                            Cutting-edge insights and success stories from AgriTech innovation
                        </p>
                    </div>
                    
                    <div className="row">
                        {featuredBlogs.map((blog, index) => (
                            <div className="col-lg-4 col-md-6" key={blog.id} data-aos="fade-up" data-aos-delay={index * 100}>
                                <Link to={`/insights/${blog.slug}`} className="blog-card-link">
                                    <div className="blog-inner-box">
                                        <figure className="blog-image">
                                            {blog.featured_image ? (
                                                <img src={getImageUrl(blog.featured_image)} alt={blog.title} />
                                            ) : (
                                                <div className="no-image">
                                                    <i className="fas fa-newspaper"></i>
                                                </div>
                                            )}
                                        </figure>
                                        
                                        <div className="blog-text-con">
                                            <div className="author-info">
                                                <figure className="author-avatar">
                                                    <img 
                                                        src={blog.author_image ? getImageUrl(blog.author_image) : '/static/images/default-avatar.svg'} 
                                                        alt={blog.author_name} 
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
                                                    <i className="fas fa-calendar-alt"></i>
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
                        <div className="col-12 text-center" data-aos="fade-up" data-aos-delay="300">
                            <Link to="/insights" className="view-all-insights-btn">
                                <i className="fas fa-newspaper"></i>
                                <span>View All Insights</span>
                                <i className="fas fa-arrow-right"></i>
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
                            <i className="fas fa-star"></i>
                            SegriTech making headlines in agricultural innovation
                        </p>
                    </div>

                    <div className="swiper mediaSwiper">
                        <div className="swiper-wrapper">
                            {mediaCoverage.map((media, index) => (
                                <div className="swiper-slide" key={index}>
                                    <a href={media.url} target="_blank" rel="noopener noreferrer" className="media-card">
                                        <div className="media-header">
                                            <img src={media.logo} alt={media.title} />
                                            <h4>{media.title}</h4>
                                            <span className="badge">{media.badge}</span>
                                        </div>
                                        <p>{media.description}</p>
                                        <div className="media-footer">
                                            <span><i className="fas fa-clock"></i>{media.year}</span>
                                            <span className="read-more">Read More →</span>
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