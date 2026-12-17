import { useState, useEffect } from "react";
import "../styles/team.css";

// ─── SVG Icons ────────────────────────────────────────────────────────────────
const Icon = {
  Image: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  ),
  Message: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
};

// ─── Team Member Card ─────────────────────────────────────────────────────────
const MemberCard = ({ member }) => (
  <div className="member-box fade-up">
    <figure>
      <img
        src={member.image || "/static/images/member-img1.png"}
        alt={member.name}
        loading="lazy"
      />
    </figure>
    <h4>{member.name}</h4>
    <span>{member.role}</span>
  </div>
);

// ─── Social Sidebar ───────────────────────────────────────────────────────────
const SocialBox = () => (
  <div className="social-box">
    <ul>
      <li>
        <a href="#" aria-label="Gallery">
          <Icon.Image />
        </a>
      </li>
      <li>
        <a href="#" aria-label="Messages">
          <Icon.Message />
        </a>
      </li>
    </ul>
  </div>
);

// ─── Main Team Page ───────────────────────────────────────────────────────────
const Team = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch team members from API
  useEffect(() => {
    const controller = new AbortController();

    setLoading(true);
    setError(null);

    fetch("/api/team/", {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        // Handle both direct array and { members: [...] } response
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data.members)
          ? data.members
          : [];
        setMembers(list);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Failed to load team members.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [retryCount]);

  return (
    <>
      <section className="team-banner">
        <div className="team-container">
          <div className="generic-title">
            <span>WHO ARE WE</span>
            <h2>Creative Team</h2>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="team-loading" role="status">
              <div className="team-spinner" aria-hidden="true" />
              Loading team members…
            </div>
          )}

          {/* Error State */}
          {!loading && error && (
            <div className="team-error" role="alert">
              <p>⚠️ {error}</p>
              <button
                className="retry-btn"
                onClick={() => setRetryCount((c) => c + 1)}
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && members.length === 0 && (
            <p className="team-empty">No team members available at the moment.</p>
          )}

          {/* Team Grid */}
          {!loading && !error && members.length > 0 && (
            <div className="team-grid">
              {members.map((member) => (
                <MemberCard key={member.id} member={member} />
              ))}
            </div>
          )}
        </div>

        {/* Social Sidebar */}
        <SocialBox />
      </section>
    </>
  );
};

export default Team;