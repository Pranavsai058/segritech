// JobDetail.js (updated)
import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import '../styles/style.css';
import '../styles/job_details.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const JobDetail = () => {
    const { id } = useParams();
    const [job, setJob] = useState(null);
    const [relatedJobs, setRelatedJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [message, setMessage] = useState(null);
    const [messageType, setMessageType] = useState('');
    const sidebarRef = useRef(null); // Ref for parallax sidebar

    // Fetch job details
    useEffect(() => {
        const fetchJobDetail = async () => {
            try {
                const response = await fetch(`/api/careers/job/${id}/`);
                if (!response.ok) {
                    throw new Error('Job not found');
                }
                const data = await response.json();
                setJob(data.job);
                setRelatedJobs(data.related_jobs || []);
                setIsLoading(false);
            } catch (err) {
                setError(err.message);
                setIsLoading(false);
            }
        };

        fetchJobDetail();
    }, [id]);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            once: true
        });
    }, []);

    // Handle messages from URL params
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const msg = params.get('message');
        const type = params.get('type');
        
        if (msg) {
            setMessage(decodeURIComponent(msg));
            setMessageType(type || 'success');
            
            setTimeout(() => {
                setMessage(null);
            }, 5000);
        }
    }, []);

    // Sticky apply button visibility
    useEffect(() => {
        const handleScroll = () => {
            const stickyApply = document.querySelector('.sticky-apply');
            if (stickyApply) {
                if (window.scrollY > 500) {
                    stickyApply.classList.add('show');
                } else {
                    stickyApply.classList.remove('show');
                }
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // Parallax effect for sidebar
    useEffect(() => {
        const sidebar = sidebarRef.current;
        if (!sidebar) return;

        const handleParallax = () => {
            const scrollY = window.scrollY;
            // Limit the translation to a reasonable range (e.g., -50px to 50px)
            const translateY = Math.min(Math.max(scrollY * 0.1, -50), 50);
            sidebar.style.transform = `translateY(${translateY}px)`;
        };

        window.addEventListener('scroll', handleParallax);
        return () => window.removeEventListener('scroll', handleParallax);
    }, []);

    // Helper function to get badge class
    const getBadgeClass = (jobType) => {
        const badgeMap = {
            'full_time': 'badge-full-time',
            'part_time': 'badge-part-time',
            'internship': 'badge-internship',
            'contract': 'badge-contract',
            'remote': 'badge-remote'
        };
        return badgeMap[jobType] || 'badge-full-time';
    };

    // Format date
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    // Truncate text
    const truncateText = (text, wordCount) => {
        const words = text.split(' ');
        if (words.length > wordCount) {
            return words.slice(0, wordCount).join(' ') + '...';
        }
        return text;
    };

    if (isLoading) {
        return (
            <div className="job-detail-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                    <p>Loading job details...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="job-detail-page">
                <div className="error-container">
                    <h2>Error</h2>
                    <p>{error}</p>
                    <Link to="/careers" className="btn-apply-hero" onClick={() => window.scrollTo(0, 0)}>
                        Back to Careers
                    </Link>
                </div>
            </div>
        );
    }

    if (!job) {
        return null;
    }

    return (
        <div className="job-detail-page">
            {/* Message Alerts */}
            {message && (
                <div className="container message-container">
                    <div className={`alert ${messageType === 'success' ? 'alert-success' : 'alert-error'}`} role="alert">
                        {message}
                    </div>
                </div>
            )}

            {/* Job Hero Section */}
            <section className="job-hero">
                <div className="container">
                    <div className="row">
                        <div className="col-lg-8">
                            {job.company_logo && (
                                <div className="company-logo mb-4" data-aos="fade-up" data-aos-duration="500">
                                    <img src={job.company_logo} alt="Company Logo" />
                                </div>
                            )}
                            <span className={`job-badge ${getBadgeClass(job.job_type)}`}>
                                {job.job_type_display}
                            </span>
                            <h1 data-aos="fade-up" data-aos-duration="600">{job.title}</h1>
                            
                            <div className="job-meta-hero" data-aos="fade-up" data-aos-duration="700">
                                <div className="meta-item">
                                    <i className="fas fa-building"></i>
                                    <span className='txtw'>{job.department_display}</span>
                                </div>
                                <div className="meta-item">
                                    <i className="fas fa-map-marker-alt"></i>
                                    <span className='txtw'>{job.location}</span>
                                </div>
                                <div className="meta-item">
                                    <i className="fas fa-user-graduate"></i>
                                    <span className='txtw'>{job.experience_level_display}</span>
                                </div>
                            </div>
                            
                            <div className="salary-range" data-aos="fade-up" data-aos-duration="800">
                                <i className="fas fa-money-bill-wave"></i> {job.salary_range}
                                {job.equity_offered && (
                                    <span className="equity-badge ml-3">+ Equity</span>
                                )}
                            </div>
                            
                            <Link 
                                to={`/careers/apply/${job.id}`} 
                                className="btn-apply-hero" 
                                data-aos="fade-up" 
                                data-aos-duration="900"
                                onClick={() => window.scrollTo(0, 0)}
                            >
                                <i className="fas fa-paper-plane"></i> Apply Now
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Job Content */}
            <section className="job-content">
                <div className="container">
                    <div className="row">
                        <div className="col-lg-8">
                            <div className="job-main-content" data-aos="fade-up" data-aos-duration="600">
                                {/* Job Description */}
                                <div className="content-section">
                                    <div className="section-headerr">
                                        <i className="fas fa-file-alt  coll"></i>
                                        <h3>Job Description</h3>
                                    </div>
                                    <div className="content-text">{job.description}</div>
                                </div>

                                {/* Responsibilities */}
                                <div className="content-section">
                                    <div className="section-headerr">
                                        <i className="fas coll fa-tasks"></i>
                                        <h3>Key Responsibilities</h3>
                                    </div>
                                    <div className="content-text">{job.responsibilities}</div>
                                </div>

                                {/* Requirements */}
                                <div className="content-section">
                                    <div className="section-headerr">
                                        <i className="fas coll fa-check-circle"></i>
                                        <h3>Requirements</h3>
                                    </div>
                                    <div className="content-text">{job.requirements}</div>
                                </div>

                                {job.nice_to_have && (
                                    <div className="content-section">
                                        <div className="section-headerr">
                                            <i className="fas coll fa-plus-circle"></i>
                                            <h3>Nice to Have</h3>
                                        </div>
                                        <div className="content-text">{job.nice_to_have}</div>
                                    </div>
                                )}

                                {job.benefits && (
                                    <div className="content-section">
                                        <div className="section-headerr">
                                            <i className="fas coll fa-gift"></i>
                                            <h3>Benefits & Perks</h3>
                                        </div>
                                        <div className="content-text">{job.benefits}</div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-lg-4">
                            {/* Added ref and new class for parallax effect */}
                            <div className="job-details-card parallax-sticky" ref={sidebarRef} data-aos="fade-up" data-aos-duration="700">
                                <h4>
                                    <i className="fas fa-info-circle"></i>
                                    Job Details
                                </h4>
                                
                                <div className="detail-item">
                                    <span className="detail-label">Department</span>
                                    <span className="detail-value">{job.department_display}</span>
                                </div>
                                
                                <div className="detail-item">
                                    <span className="detail-label">Job Type</span>
                                    <span className="detail-value">{job.job_type_display}</span>
                                </div>
                                
                                <div className="detail-item">
                                    <span className="detail-label">Experience Level</span>
                                    <span className="detail-value">{job.experience_level_display}</span>
                                </div>
                                
                                <div className="detail-item">
                                    <span className="detail-label">Location</span>
                                    <span className="detail-value">{job.location}</span>
                                </div>
                                
                                <div className="detail-item">
                                    <span className="detail-label">Salary Range</span>
                                    <span className="detail-value">{job.salary_range}</span>
                                </div>
                                
                                {job.equity_offered && (
                                    <div className="detail-item">
                                        <span className="detail-label">Equity</span>
                                        <span className="detail-value">
                                            <span className="equity-badge">Offered</span>
                                        </span>
                                    </div>
                                )}
                                
                                <div className="detail-item">
                                    <span className="detail-label">Posted Date</span>
                                    <span className="detail-value">{formatDate(job.created_at)}</span>
                                </div>
                                
                                {job.deadline && (
                                    <div className="detail-item">
                                        <span className="detail-label">Application Deadline</span>
                                        <span className="detail-value">{formatDate(job.deadline)}</span>
                                    </div>
                                )}
                                
                                <div className="apply-button-container">
                                    <Link to={`/careers/apply/${job.id}`} className="btn-apply-hero w-100 text-center" onClick={() => window.scrollTo(0, 0)}>
                                        <i className="fas fa-paper-plane"></i> Apply for this Position
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Related Jobs */}
            {relatedJobs.length > 0 && (
                <section className="related-jobs">
                    <div className="container">
                        <div className="section-title">
                            <h2>Related Opportunities</h2>
                            <p>Other positions you might be interested in</p>
                        </div>
                        
                        <div className="row">
                            {relatedJobs.map((relatedJob, index) => (
                                <div 
                                    key={relatedJob.id} 
                                    className="col-md-4 mb-4" 
                                    data-aos="fade-up" 
                                    data-aos-duration="600"
                                    data-aos-delay={index * 100}
                                >
                                    <div className="related-job-card">
                                        <Link to={`/careers/${relatedJob.id}`} className="related-job-title" onClick={() => window.scrollTo(0, 0)}>
                                            {relatedJob.title}
                                        </Link>
                                        <div className="related-job-meta">
                                            <i className="fas coll fa-map-marker-alt"></i> {relatedJob.location} •
                                            <i className="fas coll fa-clock"></i> {relatedJob.job_type_display}
                                        </div>
                                        <div className="related-job-description">
                                            {truncateText(relatedJob.description, 15)}
                                        </div>
                                        <Link to={`/careers/job/${relatedJob.id}`} className="btn-view-job" onClick={() => window.scrollTo(0, 0)}>
                                            View Details <i className="fas fa-arrow-right"></i>
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Sticky Apply Button */}
            <div className="sticky-apply d-md-none">
                <div className="container">
                    <div className="sticky-apply-content">
                        <div className="sticky-job-info">
                            {job.company_logo && (
                                <img src={job.company_logo} alt="Company Logo" />
                            )}
                            <h5>{job.title}</h5>
                            <p>{job.salary_range}</p>
                        </div>
                        <Link to={`/careers/apply/${job.id}`} className="btn-apply-hero" onClick={() => window.scrollTo(0, 0)}>
                            Apply Now
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default JobDetail;