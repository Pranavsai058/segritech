import React, { useState, useEffect, useRef } from 'react';
import '../styles/style.css';
import '../styles/custom-style.css';
import '../styles/responsive.css';
import '../styles/navigation.css';

const Navigation = () => {
    const [isNavbarOpen, setIsNavbarOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [isMobile, setIsMobile] = useState(
        typeof window !== 'undefined' ? window.innerWidth <= 991 : false
    );

    const navbarTogglerRef = useRef(null);
    const navbarCollapseRef = useRef(null);
    const dropdownRefs = useRef({});

    // Sync isMobile on resize
    useEffect(() => {
        let timer;
        const handleResize = () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                const mobile = window.innerWidth <= 991;
                setIsMobile(mobile);
                if (!mobile) {
                    // Reset mobile states when switching to desktop
                    setIsNavbarOpen(false);
                    setOpenDropdown(null);
                }
            }, 100);
        };
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            clearTimeout(timer);
        };
    }, []);

    // Close on outside click
    useEffect(() => {
        const handleOutsideClick = (e) => {
            const insideToggler = navbarTogglerRef.current?.contains(e.target);
            const insideCollapse = navbarCollapseRef.current?.contains(e.target);

            if (!insideToggler && !insideCollapse && isNavbarOpen) {
                setIsNavbarOpen(false);
            }

            if (isMobile) {
                const insideDropdown = Object.values(dropdownRefs.current).some(
                    (ref) => ref?.contains(e.target)
                );
                if (!insideDropdown) setOpenDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [isNavbarOpen, isMobile]);

    const handleNavbarToggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsNavbarOpen((prev) => !prev);
    };

    const handleDropdownToggle = (id, e) => {
        if (isMobile) {
            e.preventDefault();
            e.stopPropagation();
            setOpenDropdown(openDropdown === id ? null : id);
        } else {
            e.preventDefault();
        }
    };

    const handleMouseEnter = (id) => { if (!isMobile) setOpenDropdown(id); };
    const handleMouseLeave = () => { if (!isMobile) setOpenDropdown(null); };

    const handleItemClick = () => {
        window.scrollTo(0, 0);
        if (isMobile) {
            setTimeout(() => { setIsNavbarOpen(false); setOpenDropdown(null); }, 100);
        }
    };

    // On desktop: never add collapse/show — let CSS always show the menu
    // On mobile: toggle collapse/show based on state
    const collapseClass = isMobile
        ? `navbar-collapse ${isNavbarOpen ? 'show' : 'collapse'}`
        : 'navbar-collapse';

    return (
        <div className="navbar-main-sec w-100 float-left index-page-navbar">
            <div className="wrapper">
                <nav className="navbar navbar-expand-lg navbar-light p-0">

                    {/* Logo */}
                    <a className="navbar-brand" href="/" onClick={() => window.scrollTo(0, 0)}>
                        <img
                            src="/static/new_logo/IMG-5466-removebg.png"
                            alt="SegriTech-logo"
                        />
                    </a>

                    {/* Hamburger — CSS hides this above 991px */}
                    <button
                        className={`navbar-toggler${!isNavbarOpen ? ' collapsed' : ''}`}
                        type="button"
                        onClick={handleNavbarToggle}
                        aria-controls="navbarToggle"
                        aria-expanded={isNavbarOpen}
                        aria-label="Toggle navigation"
                        ref={navbarTogglerRef}
                    >
                        <span className="navbar-toggler-icon"></span>
                        <span className="navbar-toggler-icon"></span>
                        <span className="navbar-toggler-icon"></span>
                    </button>

                    {/* Nav content */}
                    <div
                        className={collapseClass}
                        id="navbarToggle"
                        ref={navbarCollapseRef}
                    >
                        <ul className="navbar-nav mr-auto my-2 my-lg-0">
                            <li className="nav-item">
                                <a className="nav-link" href="/" onClick={() => window.scrollTo(0, 0)}>Home</a>
                            </li>
                            <li className="nav-item">
                                <a className="nav-link" href="/about" onClick={() => window.scrollTo(0, 0)}>About Us</a>
                            </li>

                            {/* Products Dropdown */}
                            <li
                                className={`nav-item dropdown${openDropdown === 'products' ? ' show' : ''}`}
                                ref={(el) => (dropdownRefs.current['products'] = el)}
                                onMouseEnter={() => handleMouseEnter('products')}
                                onMouseLeave={handleMouseLeave}
                            >
                                <a
                                    className="nav-link dropdown-toggle"
                                    href="/products"
                                    id="productsDropdown"
                                    role="button"
                                    onClick={(e) => handleDropdownToggle('products', e)}
                                    aria-haspopup="true"
                                    aria-expanded={openDropdown === 'products'}
                                >
                                    Products
                                </a>
                                <div
                                    className={`dropdown-menu${openDropdown === 'products' ? ' show' : ''}`}
                                    aria-labelledby="productsDropdown"
                                >
                                    <a className="dropdown-item" href="/products/quality-graders/segritech-fastsort" onClick={handleItemClick}>
                                        <i className="fas fa-eye me-2"></i>Segritech Fastsort
                                        <span className="badge badge-success ml-2">New</span>
                                    </a>
                                    <a className="dropdown-item" href="/products/quality-graders/segritech-minisort" onClick={handleItemClick}>
                                        <i className="fas fa-eye me-2"></i>Segritech Minisort
                                    </a>
                                    <a className="dropdown-item" href="/inspection-box" onClick={handleItemClick}>
                                        <i className="fas fa-cube me-2"></i>Inspection Box
                                        <span className="badge badge-success ml-2">New</span>
                                    </a>
                                    <a className="dropdown-item" href="/products/packing-robots" onClick={handleItemClick}>
                                        Packing Robots
                                    </a>
                                    <a className="dropdown-item" href="/products/quality-graders" onClick={handleItemClick}>
                                        <i className="fas fa-camera me-2"></i>Optical AI Graders
                                    </a>
                                    <a className="dropdown-item" href="/products/size-graders" onClick={handleItemClick}>
                                        Size Graders
                                    </a>
                                    <a className="dropdown-item" href="/products/cleaning-machines" onClick={handleItemClick}>
                                        Cleaning Machines
                                    </a>
                                    <a className="dropdown-item" href="/products/weight-graders" onClick={handleItemClick}>
                                        Weight Grader
                                    </a>
                                    <div className="dropdown-divider"></div>
                                    <a className="dropdown-item" href="/products" onClick={handleItemClick}>
                                        View All Categories
                                    </a>
                                </div>
                            </li>

                            <li className="nav-item">
                                <a className="nav-link" href="/contact" onClick={() => window.scrollTo(0, 0)}>Contact Us</a>
                            </li>
                            <li className="nav-item">
                                <a className="nav-link" href="/careers" onClick={() => window.scrollTo(0, 0)}>Careers</a>
                            </li>

                            {/* Blogs — links to /insights */}
                            <li className="nav-item">
                                <a className="nav-link" href="/insights" onClick={() => window.scrollTo(0, 0)}>Blogs</a>
                            </li>
                        </ul>

                        {/* Explore Button */}
                        <div className="navbar-nav ml-auto">
                            <a href="/explore" className="explore-btn" onClick={() => window.scrollTo(0, 0)}>
                                <i className="fas fa-compass"></i>
                                <span>Explore AI</span>
                            </a>
                        </div>
                    </div>

                </nav>
            </div>
        </div>
    );
};

export default Navigation;