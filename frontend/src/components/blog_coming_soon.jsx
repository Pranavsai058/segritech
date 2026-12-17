import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AOS from "aos";
import "aos/dist/aos.css";
import "../styles/blog_coming_soon.css";

const BlogComingSoon = () => {
  const navigate = useNavigate();

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });
  }, []);

  return (
    <section className="blog-hero">
      <div className="blog-container">
        <div className="blog-content" data-aos="fade-up">
          
          <div className="blog-icon">
            <i className="fas fa-seedling"></i>
          </div>

          <span className="blog-subtitle">
            SEGRITECH INSIGHTS
          </span>

          <h1 className="blog-title">
            Coming Soon
          </h1>

          <p className="blog-description">
            We're preparing cutting-edge insights and success stories 
            from agricultural technology innovation.
          </p>

          <button
            className="blog-back-btn"
            onClick={() => { window.scrollTo(0, 0); navigate("/"); }}
          >
            <i className="fas fa-arrow-left"></i>
            Back to Home
          </button>

        </div>
      </div>

      <div className="floating floating-1"></div>
      <div className="floating floating-2"></div>
      <div className="floating floating-3"></div>
    </section>
  );
};

export default BlogComingSoon;