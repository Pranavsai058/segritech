import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";


import '../styles/custom-style.css';
import '../styles/style.css';
import "../styles/apply_job.css";


// ─── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Building: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <path d="M3 9h18M9 21V9"/>
    </svg>
  ),
  MapPin: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
      <circle cx="12" cy="10" r="3"/>
    </svg>
  ),
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  GraduationCap: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
      <path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>
  ),
  DollarSign: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="1" x2="12" y2="23"/>
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
    </svg>
  ),
  Briefcase: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
    </svg>
  ),
  Upload: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="17 8 12 3 7 8"/>
      <line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  Info: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <line x1="12" y1="16" x2="12" y2="12"/>
      <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  Users: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="12" x2="5" y2="12"/>
      <polyline points="12 19 5 12 12 5"/>
    </svg>
  ),
  Send: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/>
      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  ),
  CheckCircle: () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
  ),
  X: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/>
      <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
};

// ─── Alert Component ──────────────────────────────────────────────────────────
const Alert = ({ type, message, onClose }) => (
  <div className={`alert alert-${type}`}>
    {type === "success" ? <Icon.CheckCircle /> : <Icon.X />}
    <div>{message}</div>
    <button className="alert-close" onClick={onClose} aria-label="Close">
      <Icon.X />
    </button>
  </div>
);

// ─── Job Type Badge Mapper ────────────────────────────────────────────────────
const jobTypeMap = {
  full_time: "Full Time",
  part_time: "Part Time",
  internship: "Internship",
  contract: "Contract",
  remote: "Remote",
};

// ─── Get CSRF Token ───────────────────────────────────────────────────────────
const getCookie = (name) => {
  let cookieValue = null;
  if (document.cookie && document.cookie !== '') {
    const cookies = document.cookie.split(';');
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim();
      if (cookie.substring(0, name.length + 1) === (name + '=')) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
};

// ─── Apply Job Page ───────────────────────────────────────────────────────────
const ApplyJob = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [job, setJob] = useState(null);
  const [isLoadingJob, setIsLoadingJob] = useState(true);

  const [form, setForm] = useState({
    first_name: "", last_name: "", email: "", phone: "",
    current_location: "", willing_to_relocate: false,
    current_company: "", current_role: "",
    years_experience: "", expected_salary: "", earliest_start_date: "",
    resume: null, cover_letter: "",
    portfolio_url: "", visa_sponsorship_required: false,
    reference1_name: "", reference1_email: "",
    reference1_phone: "", reference1_relation: "",
  });

  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // ✅ FETCH JOB DATA
  useEffect(() => {
    const fetchJob = async () => {
      try {
        const response = await fetch(`/api/careers/job/${id}/`);
        if (!response.ok) throw new Error('Job not found');
        const data = await response.json();
        
        setJob(data.job);
        setIsLoadingJob(false);
      } catch (err) {
        console.error('Error fetching job:', err);
        setAlert({ type: "error", message: "Job not found. Redirecting..." });
        setIsLoadingJob(false);
        setTimeout(() => navigate('/careers'), 2000);
      }
    };
    fetchJob();
  }, [id, navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked, files } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : type === "file" ? files[0] : value,
    }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (!form.first_name.trim()) errs.first_name = "First name is required.";
    if (!form.last_name.trim())  errs.last_name  = "Last name is required.";
    if (!form.email.trim())      errs.email      = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = "Enter a valid email.";
    if (!form.phone.trim())      errs.phone      = "Phone number is required.";
    if (!form.current_location.trim()) errs.current_location = "Location is required.";
    if (!form.years_experience)  errs.years_experience = "Experience is required.";
    if (!form.earliest_start_date) errs.earliest_start_date = "Start date is required.";
    if (!form.resume)            errs.resume = "Resume is required.";
    if (!form.cover_letter.trim()) errs.cover_letter = "Cover letter is required.";
    
    // File validation
    if (form.resume) {
      const fileSize = form.resume.size / 1024 / 1024; // MB
      const allowed = ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
      if (fileSize > 5) errs.resume = "File size must not exceed 5MB.";
      else if (!allowed.includes(form.resume.type)) errs.resume = "Only PDF, DOC, or DOCX allowed.";
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSubmitting(true);
    setAlert(null);

    try {
      const formData = new FormData();
      
      // Append all form fields
      Object.keys(form).forEach((key) => {
        if (form[key] !== null && form[key] !== "") {
          if (typeof form[key] === 'boolean') {
            formData.append(key, form[key] ? 'true' : 'false');
          } else {
            formData.append(key, form[key]);
          }
        }
      });
     

      // ✅ FIXED: Correct endpoint URL
      const res = await fetch(`/api/careers/apply/${id}/`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setAlert({ 
          type: "success", 
          message: data.message || "Your application has been submitted successfully! We'll be in touch soon." 
        });
        
        setTimeout(() => {
          navigate(`/careers/job/${id}?message=Application submitted successfully&type=success`);
        }, 3000);
      } else {
        if (data.message) {
          setAlert({ type: "error", message: data.message });
        } else if (data.error) {
          setAlert({ type: "error", message: data.error });
        } else {
          const fieldErrors = {};
          let hasFieldErrors = false;
          
          Object.keys(data).forEach(key => {
            if (Array.isArray(data[key])) {
              fieldErrors[key] = data[key][0];
              hasFieldErrors = true;
            }
          });
          
          if (hasFieldErrors) {
            setErrors(fieldErrors);
            setAlert({ type: "error", message: "Please correct the errors below." });
          } else {
            setAlert({ type: "error", message: "Something went wrong. Please try again." });
          }
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      console.error('Submission error:', err);
      setAlert({ type: "error", message: "Network error. Please check your connection." });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoadingJob) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', minHeight: '60vh' }}>
        <div className="loading-spinner"></div>
        <p>Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ padding: '100px 20px', textAlign: 'center', minHeight: '60vh' }}>
        <h2>Job Not Found</h2>
        <p>The job you're looking for doesn't exist or has been removed.</p>
        <button onClick={() => { window.scrollTo(0, 0); navigate('/careers'); }} className="btn-submit" style={{ marginTop: '20px' }}>
          <Icon.ArrowLeft /> Back to Careers
        </button>
      </div>
    );
  }

  return (
    <>
      <section className="apply-hero">
        <div className="apply-container">
          <h1>Apply for {job.title}</h1>
          
          <div className="job-info">
            <span className={`job-badge badge-${job.job_type}`}>
              {job.job_type_display || jobTypeMap[job.job_type] || job.job_type}
            </span>
            
            <div className="job-meta">
              <div className="job-meta-item">
                <Icon.Building />
                <span className="wit">{job.department_display || job.department}</span>
              </div>
              <div className="job-meta-item">
                <Icon.MapPin />
                <span className="wit">{job.location}</span>
              </div>
              <div className="job-meta-item">
                <Icon.GraduationCap />
                <span className="wit">{job.experience_level_display || job.experience_level}</span>
              </div>
              {job.salary_range && (
                <div className="job-meta-item">
                  <Icon.DollarSign />
                  <span className="wit">{job.salary_range}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="application-form-section">
        <div className="apply-container">
          <div className="form-container">

            {alert && <Alert type={alert.type} message={alert.message} onClose={() => setAlert(null)} />}

            <form onSubmit={handleSubmit} encType="multipart/form-data">

              <div className="form-section">
                <div className="section-title">
                  <Icon.User />
                  <h3>Personal Information</h3>
                </div>
                
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">First Name <span className="required">*</span></label>
                    <input name="first_name" type="text" className="form-control" placeholder="John"
                      value={form.first_name} onChange={handleChange} />
                    {errors.first_name && <span className="field-error">{errors.first_name}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Last Name <span className="required">*</span></label>
                    <input name="last_name" type="text" className="form-control" placeholder="Doe"
                      value={form.last_name} onChange={handleChange} />
                    {errors.last_name && <span className="field-error">{errors.last_name}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Email Address <span className="required">*</span></label>
                    <input name="email" type="email" className="form-control" placeholder="you@example.com"
                      value={form.email} onChange={handleChange} />
                    {errors.email && <span className="field-error">{errors.email}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Phone Number <span className="required">*</span></label>
                    <input name="phone" type="tel" className="form-control" placeholder="+91 90000 00000"
                      value={form.phone} onChange={handleChange} />
                    {errors.phone && <span className="field-error">{errors.phone}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Current Location <span className="required">*</span></label>
                    <input name="current_location" type="text" className="form-control" placeholder="Hyderabad, India"
                      value={form.current_location} onChange={handleChange} />
                    {errors.current_location && <span className="field-error">{errors.current_location}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label" style={{ opacity: 0, pointerEvents: "none" }}>Spacer</label>
                    <div className="form-check">
                      <input name="willing_to_relocate" type="checkbox" className="form-check-input"
                        checked={form.willing_to_relocate} onChange={handleChange} id="willing_to_relocate" />
                      <label className="form-check-label" htmlFor="willing_to_relocate">Willing to relocate</label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="form-section">
                <div className="section-title">
                  <Icon.Briefcase />
                  <h3>Professional Information</h3>
                </div>

                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Current Company</label>
                    <input name="current_company" type="text" className="form-control" placeholder="Company name"
                      value={form.current_company} onChange={handleChange} />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Current Role</label>
                    <input name="current_role" type="text" className="form-control" placeholder="Your role"
                      value={form.current_role} onChange={handleChange} />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Years of Experience <span className="required">*</span></label>
                    <input name="years_experience" type="number" className="form-control" placeholder="3"
                      value={form.years_experience} onChange={handleChange} min="0" step="0.1" />
                    {errors.years_experience && <span className="field-error">{errors.years_experience}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Expected Salary (INR per annum)</label>
                    <input name="expected_salary" type="text" className="form-control" placeholder="10,00,000"
                      value={form.expected_salary} onChange={handleChange} />
                  </div>

                  <div className="form-field full-width">
                    <label className="form-label">Earliest Start Date <span className="required">*</span></label>
                    <input name="earliest_start_date" type="date" className="form-control"
                      value={form.earliest_start_date} onChange={handleChange} />
                    {errors.earliest_start_date && <span className="field-error">{errors.earliest_start_date}</span>}
                  </div>
                </div>
              </div>

              <div className="form-section">
                <div className="section-title">
                  <Icon.Upload />
                  <h3>Application Materials</h3>
                </div>

                <div className="form-grid full-width">
                  <div className="form-field">
                    <label className="form-label">Resume <span className="required">*</span></label>
                    <input name="resume" type="file" className="form-control"
                      accept=".pdf,.doc,.docx" onChange={handleChange} />
                    <span className="form-text">Upload your resume in PDF, DOC, or DOCX format (max 5MB)</span>
                    {errors.resume && <span className="field-error">{errors.resume}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Cover Letter <span className="required">*</span></label>
                    <textarea name="cover_letter" className="form-control" rows="6"
                      placeholder="Tell us why you want to join SegriTech..."
                      value={form.cover_letter} onChange={handleChange} />
                    <span className="form-text">Tell us why you want to join SegriTech and how you can contribute</span>
                    {errors.cover_letter && <span className="field-error">{errors.cover_letter}</span>}
                  </div>

                  <div className="form-field">
                    <label className="form-label">Portfolio/LinkedIn URL</label>
                    <input name="portfolio_url" type="url" className="form-control"
                      placeholder="https://linkedin.com/in/yourprofile"
                      value={form.portfolio_url} onChange={handleChange} />
                    <span className="form-text">Link to your portfolio, GitHub, or LinkedIn profile</span>
                  </div>
                </div>
              </div>

              <div className="form-section">
                <div className="section-title">
                  <Icon.Info />
                  <h3>Additional Information</h3>
                </div>

                <div className="form-check">
                  <input name="visa_sponsorship_required" type="checkbox" className="form-check-input"
                    checked={form.visa_sponsorship_required} onChange={handleChange} id="visa_sponsorship" />
                  <label className="form-check-label" htmlFor="visa_sponsorship">
                    I require visa sponsorship to work in India
                  </label>
                </div>
              </div>

              <div className="form-section">
                <div className="section-title">
                  <Icon.Users />
                  <h3>Reference (Optional)</h3>
                </div>

                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">Reference Name</label>
                    <input name="reference1_name" type="text" className="form-control" placeholder="Jane Smith"
                      value={form.reference1_name} onChange={handleChange} />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Reference Email</label>
                    <input name="reference1_email" type="email" className="form-control" placeholder="jane@example.com"
                      value={form.reference1_email} onChange={handleChange} />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Reference Phone</label>
                    <input name="reference1_phone" type="tel" className="form-control" placeholder="+91 90000 00000"
                      value={form.reference1_phone} onChange={handleChange} />
                  </div>

                  <div className="form-field">
                    <label className="form-label">Relationship</label>
                    <input name="reference1_relation" type="text" className="form-control" placeholder="Former Manager"
                      value={form.reference1_relation} onChange={handleChange} />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <div className="form-submit-row">
                  <button 
                    type="button" 
                    onClick={() => { window.scrollTo(0, 0); navigate(`/careers/job/${id}`); }} 
                    className="btn-back"
                  >
                    <Icon.ArrowLeft /> Back to Job Details
                  </button>
                  <button type="submit" className="btn-submit" disabled={submitting}>
                    {submitting
                      ? <><div className="btn-spinner" /> Submitting…</>
                      : <><Icon.Send /> Submit Application</>}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      </section>
    </>
  );
};

export default ApplyJob;