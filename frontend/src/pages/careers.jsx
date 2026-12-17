import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import '../styles/style.css';
import '../styles/careers.css';
import AOS from 'aos';
import 'aos/dist/aos.css';

const Careers = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [jobs, setJobs] = useState([]);
    const [departmentCounts, setDepartmentCounts] = useState([]);
    const [jobTypeCounts, setJobTypeCounts] = useState([]);
    const [totalJobs, setTotalJobs] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [filters, setFilters] = useState({
        search: searchParams.get('search') || '',
        department: searchParams.get('department') || '',
        job_type: searchParams.get('job_type') || '',
        experience_level: searchParams.get('experience_level') || '',
        remote_allowed: searchParams.get('remote_allowed') === 'true'
    });

    // Department display name mapping
    const getDepartmentDisplay = (value) => {
        const departmentMap = {
            'engineering': 'Engineering & Development',
            'ai_ml': 'AI & Machine Learning',
            'hardware': 'Hardware & Robotics',
            'product': 'Product Management',
            'sales': 'Sales & Marketing',
            'operations': 'Operations',
            'finance': 'Finance & Administration',
            'hr': 'Human Resources'
        };
        return departmentMap[value] || value;
    };

    // Job type display name mapping
    const getJobTypeDisplay = (value) => {
        const jobTypeMap = {
            'full_time': 'Full Time',
            'part_time': 'Part Time',
            'internship': 'Internship',
            'contract': 'Contract',
            'remote': 'Remote'
        };
        return jobTypeMap[value] || value;
    };

    // Fetch jobs with filters
    useEffect(() => {
        const fetchJobs = async () => {
            setIsLoading(true);
            try {
                const queryParams = new URLSearchParams();
                Object.keys(filters).forEach(key => {
                    if (filters[key]) {
                        queryParams.append(key, filters[key]);
                    }
                });

                const response = await fetch(`/api/careers/?${queryParams.toString()}`);

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
               

                setJobs(data.jobs || []);
                setTotalJobs(data.total_jobs || 0);
                
                // Also set counts if they come with jobs response
                if (data.department_counts) {
                    setDepartmentCounts(data.department_counts);
                }
                if (data.job_type_counts) {
                    setJobTypeCounts(data.job_type_counts);
                }
                
                setIsLoading(false);
            } catch (error) {
                console.error('Error fetching jobs:', error);
                setJobs([]);
                setTotalJobs(0);
                setIsLoading(false);
            }
        };

        fetchJobs();
    }, [filters]);

    // Fetch stats on initial load (since they're now included in the jobs response)
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const response = await fetch('/api/careers/');

                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                setDepartmentCounts(data.department_counts || []);
                setJobTypeCounts(data.job_type_counts || []);
            } catch (error) {
                console.error('Error fetching stats:', error);
                setDepartmentCounts([]);
                setJobTypeCounts([]);
            }
        };

        fetchStats();
    }, []);

    // Initialize AOS
    useEffect(() => {
        AOS.init({
            duration: 800,
            once: true
        });
    }, []);

    // Handle filter change
    const handleFilterChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFilters(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // Handle form submit
    const handleSubmit = (e) => {
        e.preventDefault();
        
        // Update URL with filters
        const params = new URLSearchParams();
        Object.keys(filters).forEach(key => {
            if (filters[key]) {
                params.append(key, filters[key]);
            }
        });
        setSearchParams(params);
    };

    // Clear filters
    const handleClearFilters = () => {
        setFilters({
            search: '',
            department: '',
            job_type: '',
            experience_level: '',
            remote_allowed: false
        });
        setSearchParams({});
    };

    // Truncate text
    const truncateText = (text, wordCount) => {
        if (!text) return '';
        const words = text.split(' ');
        if (words.length > wordCount) {
            return words.slice(0, wordCount).join(' ') + '...';
        }
        return text;
    };

    // Get job type badge class
    const getJobTypeBadge = (jobType) => {
        const badgeMap = {
            'full_time': 'full-time',
            'part_time': 'part-time',
            'internship': 'internship',
            'contract': 'contract',
            'remote': 'remote'
        };
        return badgeMap[jobType] || 'full-time';
    };

    return (
        <div className="careers-page">
            {/* Banner Section */}
            <section className="banner-section">
                <div className="container">
                    <div className="row ">
                        <div className="col-lg-12">
                            <div className="banner-content" data-aos="fade-up" data-aos-duration="600">
                                <h1>Join Our Team</h1>
                                <p>Be part of our mission to revolutionize agricultural technology</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Jobs Section */}
            <section className="jobs-section">
                <div className="container">
                    <div className="row">
                        {/* Filters Sidebar */}
                        <div className="col-lg-3">
                            <div className="filters-sidebar" data-aos="fade-right" data-aos-duration="600">
                                <h3><i className="fas fa-filter"></i> Find Your Perfect Role</h3>
                                <form onSubmit={handleSubmit} className="job-filter-form">
                                    <div className="form-group">
                                        <label htmlFor="id_search">Search Jobs</label>
                                        <input
                                            type="text"
                                            name="search"
                                            className="form-control"
                                            placeholder="Search jobs by title or keywords..."
                                            id="id_search"
                                            value={filters.search}
                                            onChange={handleFilterChange}
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="id_department">Department</label>
                                        <select
                                            name="department"
                                            className="form-control"
                                            id="id_department"
                                            value={filters.department}
                                            onChange={handleFilterChange}
                                        >
                                            <option value="">All Departments </option>
                                            <option value="engineering">Engineering & Development</option>
                                            <option value="ai_ml">AI & Machine Learning</option>
                                            <option value="hardware">Hardware & Robotics</option>
                                            <option value="product">Product Management</option>
                                            <option value="sales">Sales & Marketing</option>
                                            <option value="operations">Operations</option>
                                            <option value="finance">Finance & Administration</option>
                                            <option value="hr">Human Resources</option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="id_job_type">Job Type</label>
                                        <select
                                            name="job_type"
                                            className="form-control"
                                            id="id_job_type"
                                            value={filters.job_type}
                                            onChange={handleFilterChange}
                                        >
                                            <option value="">All Types</option>
                                            <option value="full_time">Full Time</option>
                                            <option value="part_time">Part Time</option>
                                            <option value="internship">Internship</option>
                                            <option value="contract">Contract</option>
                                            <option value="remote">Remote</option>
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="id_experience_level">Experience Level</label>
                                        <select
                                            name="experience_level"
                                            className="form-control"
                                            id="id_experience_level"
                                            value={filters.experience_level}
                                            onChange={handleFilterChange}
                                        >
                                            <option value="">All Levels</option>
                                            <option value="entry">Entry Level</option>
                                            <option value="junior">Junior (1-3 years)</option>
                                            <option value="mid">Mid Level (3-5 years)</option>
                                            <option value="senior">Senior (5+ years)</option>
                                            <option value="lead">Lead/Principal</option>
                                        </select>
                                    </div>

                                    <div className="remote-check">
                                        <div className="form-check">
                                            <input
                                                type="checkbox"
                                                name="remote_allowed"
                                                className="form-check-input"
                                                id="id_remote_allowed"
                                                checked={filters.remote_allowed}
                                                onChange={handleFilterChange}
                                            />
                                            <label className="form-check-label" htmlFor="id_remote_allowed">
                                                Remote Work Available
                                            </label>
                                        </div>
                                    </div>

                                    
                                    <button type="button" onClick={handleClearFilters} className="btn btn-clear">
                                        <i className="fas fa-undo"></i> Clear Filters
                                    </button>
                                </form>

                                {/* Filter Stats - FIXED */}
                                {(departmentCounts.length > 0 || jobTypeCounts.length > 0) && (
                                    <div className="filter-stats">
                                        {departmentCounts.length > 0 && (
                                            <>
                                                <h5>Departments</h5>
                                                <ul className="list-unstyled">
                                                    {departmentCounts.map((dept, index) => (
                                                        <li key={index}>
                                                            {/* ✅ FIXED: Convert raw value to display name */}
                                                            <span>{getDepartmentDisplay(dept.department)}</span>
                                                            <span className="count">{dept.count}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </>
                                        )}

                                        {jobTypeCounts.length > 0 && (
                                            <>
                                                <h5>Job Types</h5>
                                                <ul className="list-unstyled">
                                                    {jobTypeCounts.map((type, index) => (
                                                        <li key={index}>
                                                            {/* ✅ FIXED: Convert raw value to display name */}
                                                            <span>{getJobTypeDisplay(type.job_type)}</span>
                                                            <span className="count">{type.count}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Jobs List */}
                        <div className="col-lg-9">
                            <div className="jobs-header" data-aos="fade-left" data-aos-duration="600">
                                <h3>Open Positions ({totalJobs})</h3>
                            </div>

                            {isLoading ? (
                                <div className="loading-container">
                                    <div className="loading-spinner"></div>
                                    <p>Loading jobs...</p>
                                </div>
                            ) : jobs.length > 0 ? (
                                <div className="jobs-list">
                                    {jobs.map((job, index) => (
                                        <div
                                            key={job.id}
                                            className="job-card"
                                            data-aos="fade-up"
                                            data-aos-duration="600"
                                            data-aos-delay={index * 50}
                                        >
                                            <div className="job-header">
                                                <h4>
                                                    {/* ✅ FIXED: Use /careers/job/ path */}
                                                    <Link to={`/careers/job/${job.id}`} onClick={() => window.scrollTo(0, 0)}>{job.title}</Link>
                                                </h4>
                                                <span className={`job-type ${getJobTypeBadge(job.job_type)}`}>
                                                    {job.job_type_display}
                                                </span>
                                            </div>
                                            <div className="job-meta">
                                                <span className='whitee'>
                                                    <i className="fas fa-building"></i> {job.department_display}
                                                </span>
                                                <span className='whitee'>
                                                    <i className="fas fa-map-marker-alt"></i> {job.location}
                                                </span>
                                                <span className='whitee'>
                                                    <i className="fas fa-briefcase"></i> {job.experience_level_display}
                                                </span>
                                                {job.remote_allowed && (
                                                    <span>
                                                        <i className="fas fa-laptop-house"></i> Remote Available
                                                    </span>
                                                )}
                                            </div>
                                            <div className="job-description whitee">
                                                {truncateText(job.description, 50)}
                                            </div>
                                            <div className="job-footer">
                                                {/* ✅ FIXED: Use /careers/job/ path */}
                                                <Link to={`/careers/job/${job.id}`} className="btn-view-details" onClick={() => window.scrollTo(0, 0)}>
                                                    View Details
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="no-jobs">
                                    <i className="fas fa-briefcase" style={{ fontSize: '3rem', marginBottom: '20px', color: 'var(--accent-green)' }}></i>
                                    <p>No jobs found matching your criteria.</p>
                                    <button onClick={handleClearFilters} className="btn btn-filter" style={{ marginTop: '20px' }}>
                                        Clear Filters
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default Careers;