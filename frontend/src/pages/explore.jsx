import { useState, useEffect, useRef, useCallback } from "react";
import "../styles/explore.css";

// ─── Constants ────────────────────────────────────────────────────────────────
const SUPER_USER = "9358859955";
const MONTHLY_LIMITS = { anonymous: 5, free: 10, pro: 100, business: 500, super: 9999 };
const SESSION_KEY = "fruitAnalysisSessionData";
const USER_KEY = "segritech_user";
const ANALYSIS_KEY = "segritech_analysis_data";
const THEME_KEY = "segritech_theme";
const PRIVACY_KEY = "segritech_privacy_settings";

const SUPPORTED_FRUITS = [
  "Apple", "Lemon", "Orange", "Tomato", "Capsicum",
  "Pomegranate", "Guava", "Mango", "Banana", "Grape", "Strawberry", "Onion",
];

const ANALYSIS_PARAMS = [
  { key: "fruit_count", label: "Number of Fruits" },
  { key: "crop_scientific_name", label: "Scientific Name" },
  { key: "variety", label: "Variety" },
  { key: "skin", label: "Skin Condition" },
  { key: "brix_level", label: "Brix Level" },
  { key: "acidity_tartness", label: "Acidity/Tartness" },
  { key: "texture", label: "Texture" },
  { key: "firmness", label: "Firmness" },
  { key: "nutritional_value", label: "Nutritional Value" },
  { key: "color", label: "Color Analysis" },
  { key: "disease", label: "Disease Assessment" },
  { key: "flavor", label: "Flavor Profile" },
  { key: "pest_damage", label: "Pest Damage" },
  { key: "shelf_life", label: "Shelf Life" },
  { key: "harvest_timing", label: "Harvest Timing" },
];

// ─── Utility: get current month ───────────────────────────────────────────────
function getCurrentMonth() {
  const n = new Date();
  return `${n.getFullYear()}-${(n.getMonth() + 1).toString().padStart(2, "0")}`;
}

// ─── Hook: Toast ──────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);
  const showToast = useCallback((message, type = "info", duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((p) => [...p, { id, message, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), duration);
  }, []);
  const removeToast = useCallback((id) => setToasts((p) => p.filter((t) => t.id !== id)), []);
  return { toasts, showToast, removeToast };
}

// ─── Hook: Theme ──────────────────────────────────────────────────────────────
function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem(THEME_KEY) || "dark");
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
  }, [theme]);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  return { theme, toggleTheme };
}

// ─── Hook: Session ────────────────────────────────────────────────────────────
function useSession() {
  const [analyses, setAnalyses] = useState(() => {
    try { const d = sessionStorage.getItem(SESSION_KEY); return d ? JSON.parse(d) : []; }
    catch { return []; }
  });

  const saveToSession = useCallback((data) => {
    const item = {
      id: Date.now().toString(),
      img: data.original_image_url,
      grade: data.analysis.grade || "—",
      fruit: data.detected_fruit.charAt(0).toUpperCase() + data.detected_fruit.slice(1),
      timestamp: Date.now(),
      fullData: data,
    };
    setAnalyses((prev) => {
      const next = [item, ...prev].slice(0, 10);
      try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(next)); } catch { }
      return next;
    });
  }, []);

  const clearSession = useCallback(() => {
    setAnalyses([]);
    sessionStorage.removeItem(SESSION_KEY);
  }, []);

  return { analyses, saveToSession, clearSession };
}

// ─── Hook: Analysis Limit ─────────────────────────────────────────────────────
function useAnalysisLimit(currentUser) {
  const getLimit = useCallback(() => {
    if (!currentUser) return MONTHLY_LIMITS.anonymous;
    if (currentUser.mobile_number === SUPER_USER) return MONTHLY_LIMITS.super;
    return MONTHLY_LIMITS[currentUser.plan] ?? MONTHLY_LIMITS.free;
  }, [currentUser]);

  const getCount = useCallback(() => {
    const month = getCurrentMonth();
    const data = JSON.parse(localStorage.getItem(ANALYSIS_KEY) || "{}");
    if (!currentUser) return data.anonymous?.[month] || 0;
    return data[currentUser.mobile_number]?.[month] || 0;
  }, [currentUser]);

  const increment = useCallback(() => {
    const month = getCurrentMonth();
    const data = JSON.parse(localStorage.getItem(ANALYSIS_KEY) || "{}");
    if (!currentUser) {
      if (!data.anonymous) data.anonymous = {};
      data.anonymous[month] = (data.anonymous[month] || 0) + 1;
    } else {
      if (!data[currentUser.mobile_number]) data[currentUser.mobile_number] = {};
      data[currentUser.mobile_number][month] = (data[currentUser.mobile_number][month] || 0) + 1;
    }
    localStorage.setItem(ANALYSIS_KEY, JSON.stringify(data));
  }, [currentUser]);

  const canAnalyze = useCallback(() => {
    if (currentUser?.mobile_number === SUPER_USER) return true;
    return getCount() < getLimit();
  }, [currentUser, getCount, getLimit]);

  const remaining = useCallback(() => {
    if (currentUser?.mobile_number === SUPER_USER) return "Unlimited";
    return Math.max(0, getLimit() - getCount());
  }, [currentUser, getCount, getLimit]);

  return { canAnalyze, increment, remaining, getLimit };
}

// ─── Component: FruitBackground ──────────────────────────────────────────────
const FRUIT_ICONS_FA = [
  "fa-apple-alt", "fa-lemon", "fa-circle", "fa-pepper-hot",
  "fa-seedling", "fa-leaf", "fa-tree", "fa-carrot",
];
function FruitBackground() {
  const items = useRef(
    Array.from({ length: 40 }, (_, i) => ({
      id: i,
      icon: FRUIT_ICONS_FA[Math.floor(Math.random() * FRUIT_ICONS_FA.length)],
      left: Math.random() * 100,
      top: Math.random() * 100,
      delay: Math.random() * 20,
      duration: 15 + Math.random() * 15,
    }))
  ).current;
  return (
    <div className="sgx-fruit-bg" aria-hidden="true">
      {items.map((p) => (
        <i
          key={p.id}
          className={`fruit fas ${p.icon}`}
          style={{
            left: `${p.left}vw`,
            top: `${p.top}vh`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Component: ToastContainer ────────────────────────────────────────────────
function ToastContainer({ toasts, onRemove }) {
  const iconClass = { success: "fa-check-circle text-success", error: "fa-exclamation-circle text-danger", info: "fa-info-circle text-info" };
  return (
    <div className="sgx-toast-wrap" id="toastContainer">
      {toasts.map((t) => (
        <div key={t.id} className={`sgx-toast toast-${t.type}`}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div style={{ marginRight: 12 }}>
              <i className={`fas ${iconClass[t.type] || iconClass.info} me-2`} />
              {t.message}
            </div>
            <button className="sgx-btn-close sgx-btn-close-white" onClick={() => onRemove(t.id)} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Component: LoginModal ────────────────────────────────────────────────────
// Drop-in replacement for the stubbed LoginModal in explore.jsx
// All three steps now call the Django backend properly.

function LoginModal({ show, onClose, onLogin, showToast }) {
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState("");
  const [sessionId, setSessionId] = useState(""); // ← stores session_id from backend
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const otpRefs = useRef([]);

  // Reset on close
  useEffect(() => {
    if (!show) {
      setStep(1); setMobile(""); setSessionId("");
      setOtp(["", "", "", "", "", ""]); setEmail(""); setName("");
    }
  }, [show]);

  const handleOtpChange = (i, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp]; next[i] = val; setOtp(next);
    if (val && i < 5) otpRefs.current[i + 1]?.focus();
  };
  const handleOtpKey = (i, e) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) otpRefs.current[i - 1]?.focus();
  };
  const otpComplete = otp.join("").length === 6;

  // ── Step 1: Send OTP ────────────────────────────────────────────────────────
  const sendOtp = async () => {
    if (mobile.length !== 10 || !/^\d+$/.test(mobile)) {
      showToast("Please enter a valid 10-digit mobile number", "error"); return;
    }

    // Super-user shortcut (no OTP needed)
    if (mobile === SUPER_USER) {
      onLogin({
        mobile_number: SUPER_USER,
        email: "iamaditcp@gmail.com",
        full_name: "AdiT",
        plan: "super",
        created_at: new Date().toISOString(),
      });
      onClose(); return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-otp/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile }),
      });
      const data = await res.json();

      if (!data.success) {
        showToast(data.message || "Failed to send OTP. Please try again.", "error"); return;
      }

      setSessionId(data.session_id); // ← save for verify step
      setStep(2);
      showToast("OTP sent successfully!", "success");
    } catch (err) {
      showToast("Network error. Please check your connection and try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Verify OTP ──────────────────────────────────────────────────────
  const verifyOtp = async () => {
    if (!otpComplete) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile_number: mobile,
          otp_code: otp.join(""),
          session_id: sessionId,
        }),
      });
      const data = await res.json();

      if (!data.success) {
        showToast(data.message || "Invalid OTP. Please try again.", "error"); return;
      }

      // If existing user, log them in directly — no need for step 3
      if (data.user_exists) {
        onLogin({
          mobile_number: mobile,
          email: "",
          full_name: "",
          plan: "free",
          created_at: new Date().toISOString(),
        });
        showToast("Welcome back!", "success");
        onClose(); return;
      }

      setStep(3);
      showToast("OTP verified successfully!", "success");
    } catch (err) {
      showToast("Network error. Please check your connection and try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: Resend OTP ──────────────────────────────────────────────────────
  const resendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-otp/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile }),
      });
      const data = await res.json();

      if (!data.success) {
        showToast(data.message || "Failed to resend OTP.", "error"); return;
      }

      setSessionId(data.session_id); // ← update session_id with new one
      setOtp(["", "", "", "", "", ""]);
      showToast("OTP resent successfully!", "success");
    } catch (err) {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 3: Complete Signup ─────────────────────────────────────────────────
  const completeSignup = async () => {
    if (!email || !name) { showToast("Please fill in all fields", "error"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showToast("Please enter a valid email address", "error"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/complete-signup/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mobile_number: mobile,
          session_id: sessionId,
          email,
          full_name: name,
        }),
      });
      const data = await res.json();

      if (!data.success) {
        showToast(data.message || "Failed to complete signup. Please try again.", "error"); return;
      }

      onLogin({
        mobile_number: data.user_profile.mobile_number,
        email: data.user_profile.email,
        full_name: data.user_profile.full_name,
        plan: "free",
        created_at: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      showToast("Network error. Please check your connection and try again.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">Login / Sign Up</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div className="sgx-otp-steps">
            {[1, 2, 3].map((s) => (
              <div key={s} className={`sgx-otp-step ${step === s ? "active" : step > s ? "completed" : ""}`}>{s}</div>
            ))}
          </div>

          {/* Step 1 — Enter mobile */}
          {step === 1 && (
            <div className="sgx-otp-content">
              <h6 className="text-center mb-3">Enter Your Mobile Number</h6>
              <p className="text-center text-muted small mb-4">We'll send a verification code to this number</p>
              <div className="mb-3">
                <label className="sgx-form-lbl">Mobile Number</label>
                <div className="sgx-input-grp">
                  <span className="sgx-input-pfx">+91</span>
                  <input
                    type="tel"
                    className="sgx-form-ctrl"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="Enter your mobile number"
                    maxLength={10}
                    onKeyDown={(e) => e.key === "Enter" && sendOtp()}
                  />
                </div>
              </div>
              <button className="btn btn-success w-100" onClick={sendOtp} disabled={loading || mobile.length !== 10}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Sending...</> : "Send OTP"}
              </button>
            </div>
          )}

          {/* Step 2 — Verify OTP */}
          {step === 2 && (
            <div className="sgx-otp-content">
              <h6 className="text-center mb-3">Verify Your Mobile</h6>
              <p className="text-center text-muted small mb-4">Enter the 6-digit code sent to +91 {mobile}</p>
              <div className="sgx-otp-inputs">
                {otp.map((v, i) => (
                  <input
                    key={i}
                    ref={(el) => (otpRefs.current[i] = el)}
                    type="text"
                    inputMode="numeric"
                    className="sgx-otp-cell"
                    maxLength={1}
                    value={v}
                    onChange={(e) => handleOtpChange(i, e.target.value)}
                    onKeyDown={(e) => handleOtpKey(i, e)}
                  />
                ))}
              </div>
              <div className="text-center mb-3">
                <small className="text-muted">
                  Didn't receive code?{" "}
                  <a href="#" onClick={resendOtp}>Resend</a>
                </small>
              </div>
              <button className="btn btn-success w-100" onClick={verifyOtp} disabled={loading || !otpComplete}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Verifying...</> : "Verify OTP"}
              </button>
            </div>
          )}

          {/* Step 3 — Complete profile */}
          {step === 3 && (
            <div className="sgx-otp-content">
              <h6 className="text-center mb-3">Complete Your Profile</h6>
              <p className="text-center text-muted small mb-4">Please provide your details to continue</p>
              <div className="mb-3">
                <label className="sgx-form-lbl">Email Address</label>
                <input type="email" className="sgx-form-ctrl" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" />
              </div>
              <div className="mb-3">
                <label className="sgx-form-lbl">Full Name</label>
                <input type="text" className="sgx-form-ctrl" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" />
              </div>
              <button className="btn btn-success w-100" onClick={completeSignup} disabled={loading || !email || !name}>
                {loading ? <><span className="spinner-border spinner-border-sm me-2" />Completing...</> : "Complete Sign Up"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Component: ProfileModal ──────────────────────────────────────────────────
function ProfileModal({ show, onClose, user, onLogout, getLimit }) {
  if (!show || !user) return null;
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">My Profile</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div className="sgx-prof-hdr">
            <div className="sgx-prof-avatar"><i className="fas fa-user" /></div>
            <h4 className="mb-1">{user.full_name}</h4>
            <p className="mb-0" style={{ opacity: 0.75 }}>{user.email}</p>
          </div>
          <div className="sgx-prof-details">
            {[
              ["Mobile Number", `+91 ${user.mobile_number}`],
              ["Email", user.email],
              ["Account Status", "Verified"],
              ["Analysis Limit", `${getLimit()} analyses per month`],
            ].map(([label, value]) => (
              <div key={label} className="sgx-prof-row">
                <span className="sgx-prof-lbl">{label}</span>
                <span className="sgx-prof-val" style={label === "Account Status" ? { color: "#4CAF50" } : {}}>{value}</span>
              </div>
            ))}
          </div>
          <button className="sgx-logout-btn" onClick={() => { onLogout(); onClose(); }}>
            <i className="fas fa-sign-out-alt me-2" />Logout
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Component: HelpModal ─────────────────────────────────────────────────────
function HelpModal({ show, onClose }) {
  if (!show) return null;
  const contacts = [
    { icon: "fa-phone", title: "Call Us", detail: "+91 98765 43210" },
    { icon: "fa-envelope", title: "Email Us", detail: "support@segritech.com" },
    { icon: "fa-file-alt", title: "Documentation", detail: "User guides and tutorials" },
    { icon: "fa-question-circle", title: "FAQs", detail: "Frequently asked questions" },
  ];
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">Help & Support</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          {contacts.map(({ icon, title, detail }) => (
            <div key={title} className="sgx-help-row">
              <div className="sgx-help-icon"><i className={`fas ${icon}`} /></div>
              <div className="sgx-help-details"><h6>{title}</h6><p>{detail}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Component: SettingsModal ─────────────────────────────────────────────────
function SettingsModal({ show, onClose, theme, onToggleTheme, showToast, currentUser, onUpgradePlan }) {
  const [activeTab, setActiveTab] = useState("general");
  const [privacy, setPrivacy] = useState(() => {
    const s = JSON.parse(localStorage.getItem(PRIVACY_KEY) || "{}");
    return { dataCollection: s.dataCollection !== false, personalizedAds: s.personalizedAds !== false, emailNotifications: s.emailNotifications !== false, twoFactorAuth: s.twoFactorAuth === true, dataExport: s.dataExport !== false };
  });

  const savePrivacy = () => {
    localStorage.setItem(PRIVACY_KEY, JSON.stringify(privacy));
    showToast("Privacy settings saved successfully!", "success");
  };

  if (!show) return null;

  const tabs = ["general", "subscription", "support", "account"];

  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal sgx-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">Settings</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div className="sgx-stg-tabs">
            {tabs.map((t) => (
              <div key={t} className={`sgx-stg-tab ${activeTab === t ? "active" : ""}`} onClick={() => setActiveTab(t)}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </div>
            ))}
          </div>

          {activeTab === "general" && (
            <div>
              {[
                { icon: "fa-user-edit", title: "Edit Profile", desc: "Update your personal information", target: "editProfile" },
                { icon: "fa-history", title: "Report History", desc: "View your past analysis reports", target: "reportHistory" },
                { icon: "fa-code", title: "API Settings", desc: "Configure API keys and endpoints", target: "apiSettings" },
                { icon: "fa-bell", title: "Notifications", desc: "Manage your notification preferences", target: "notifications" },
              ].map(({ icon, title, desc, target }) => (
                <div key={target} className="sgx-stg-opt" onClick={() => showToast(`${title} feature coming soon!`, "info")}>
                  <div className="sgx-stg-icon"><i className={`fas ${icon}`} /></div>
                  <div className="sgx-stg-content"><div className="sgx-stg-title">{title}</div><div className="sgx-stg-desc">{desc}</div></div>
                  <div className="sgx-stg-arrow"><i className="fas fa-chevron-right" /></div>
                </div>
              ))}
              <div className="sgx-theme-wrap">
                <div style={{ display: "flex", alignItems: "center" }}>
                  <div className="sgx-theme-icon"><i className="fas fa-palette" /></div>
                  <div>
                    <div className="sgx-theme-lbl">Appearance</div>
                    <div className="sgx-theme-desc">Switch between light and dark mode</div>
                  </div>
                </div>
                <label className="sgx-theme-toggle">
                  <input type="checkbox" checked={theme === "light"} onChange={onToggleTheme} />
                  <span className="sgx-theme-slider" />
                </label>
              </div>
            </div>
          )}

          {activeTab === "subscription" && (
            <div>
              <h6 className="mb-3">Current Plan</h6>
              <div className="sgx-plan-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div><h5 className="mb-1">Free Plan</h5><p className="mb-0 text-muted">Basic features with limited usage</p></div>
                  <span className="badge bg-secondary">Active</span>
                </div>
                <div className="sgx-plan-price">₹0<span className="text-muted" style={{ fontSize: "1rem" }}>/month</span></div>
                <ul className="sgx-plan-feats">
                  {["10 analyses per month", "Basic fruit detection", "Standard quality metrics"].map(f => <li key={f}><i className="fas fa-check" /> {f}</li>)}
                  {["Advanced analytics", "Batch processing", "Download reports"].map(f => <li key={f}><i className="fas fa-times text-muted" /> {f}</li>)}
                </ul>
                <button className="btn btn-success w-100" onClick={() => { showToast("Redirecting to payment gateway...", "info"); }}>Upgrade Plan</button>
              </div>
              {[{ name: "Pro Plan", price: "₹499", plan: "pro", features: ["100 images per month", "Advanced fruit detection", "Detailed quality metrics", "Batch processing (up to 10)", "Export reports", "Priority support"] },
              { name: "Business Plan", price: "₹999", plan: "business", featured: true, features: ["500 images per month", "Premium fruit detection", "Comprehensive quality metrics", "Batch processing (unlimited)", "Advanced analytics & insights", "Priority support"] }
              ].map(({ name, price, plan, featured, features }) => (
                <div key={plan} className={`sgx-plan-card ${featured ? "featured" : ""}`} style={{ marginTop: 16 }}>
                  {featured && <div className="sgx-plan-badge">Most Popular</div>}
                  <h5 className="mb-1">{name}</h5>
                  <div className="sgx-plan-price">{price}<span className="text-muted" style={{ fontSize: "1rem" }}>/month</span></div>
                  <ul className="sgx-plan-feats">{features.map(f => <li key={f}><i className="fas fa-check" /> {f}</li>)}</ul>
                  <button className={`btn ${featured ? "btn-success" : "btn-outline-success"} w-100 sgx-plan-btn`} onClick={() => showToast(`We will soon implement the ${name} premium feature!`, "info", 4000)}>Select Plan</button>
                </div>
              ))}
            </div>
          )}

          {activeTab === "support" && (
            <div>
              {[
                { icon: "fa-bug", title: "Report a Bug", desc: "Found an issue? Let us know" },
                { icon: "fa-comment-alt", title: "Send Feedback", desc: "Share your thoughts and suggestions" },
                { icon: "fa-info-circle", title: "About Version", desc: "App version and release notes" },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="sgx-stg-opt" onClick={() => showToast(`${title} feature coming soon!`, "info")}>
                  <div className="sgx-stg-icon"><i className={`fas ${icon}`} /></div>
                  <div className="sgx-stg-content"><div className="sgx-stg-title">{title}</div><div className="sgx-stg-desc">{desc}</div></div>
                  <div className="sgx-stg-arrow"><i className="fas fa-chevron-right" /></div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "account" && (
            <div>
              <h6 className="mb-3">Privacy & Security</h6>
              {[
                { key: "dataCollection", label: "Data Collection", desc: "Allow anonymous data collection to improve our services" },
                { key: "personalizedAds", label: "Personalized Ads", desc: "Show personalized advertisements based on your usage" },
                { key: "emailNotifications", label: "Email Notifications", desc: "Receive email updates about new features and promotions" },
                { key: "twoFactorAuth", label: "Two-Factor Authentication", desc: "Add an extra layer of security to your account" },
                { key: "dataExport", label: "Data Export", desc: "Allow exporting your analysis data in various formats" },
              ].map(({ key, label, desc }) => (
                <div key={key} className="sgx-priv-opt">
                  <input type="checkbox" className="sgx-form-chk sgx-priv-chk" checked={privacy[key]} onChange={(e) => setPrivacy({ ...privacy, [key]: e.target.checked })} />
                  <div className="sgx-priv-content"><div className="sgx-priv-title">{label}</div><div className="sgx-priv-desc">{desc}</div></div>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, marginBottom: 16 }}>
                <button className="btn btn-outline-success" onClick={savePrivacy}>Save Preferences</button>
                <button className="btn btn-outline-info" onClick={() => { showToast("Opening privacy policy...", "info"); setTimeout(() => window.open("/privacy-policy/", "_blank"), 1000); }}>View Privacy Policy</button>
              </div>
              <hr />
              {[
                { title: "Deactivate Account", desc: "Temporarily disable your account", icon: "fa-user-slash" },
                { title: "Delete Account", desc: "Permanently remove your account and data", icon: "fa-trash-alt" },
              ].map(({ title, desc, icon }) => (
                <div key={title} className="sgx-stg-opt" onClick={() => { if (window.confirm(`Are you sure? ${desc}`)) showToast(`${title} request submitted!`, "info"); }}>
                  <div className="sgx-stg-icon"><i className={`fas ${icon}`} /></div>
                  <div className="sgx-stg-content"><div className="sgx-stg-title">{title}</div><div className="sgx-stg-desc">{desc}</div></div>
                  <div className="sgx-stg-arrow"><i className="fas fa-chevron-right" /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Component: GalleryModal ──────────────────────────────────────────────────
function GalleryModal({ item, onClose, onReanalyse }) {
  if (!item) return null;
  const a = item.fullData?.analysis || {};
  const hasExtra = ANALYSIS_PARAMS.some((p) => a[p.key]);
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal sgx-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">{item.fruit} Analysis</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div className="text-center mb-3">
            <img src={item.img} alt={item.fruit} className="img-fluid rounded" style={{ maxHeight: 400 }} />
          </div>
          <div className="text-start">
            <div className="sgx-a-summary mb-3">
              <div className="sgx-grade-badge text-center mb-2">
                <span className="badge bg-success fs-6">{a.grade || "Grade Pending"}</span>
              </div>
              {[["Detected Fruit", item.fruit], ["Confidence", item.fullData?.detection_confidence], ["Overall Quality", a.overall_quality], ["Market Value", a.market_value], ["Ripeness", a.ripeness]].map(([k, v]) => v && (
                <div key={k} className="sgx-param-row"><strong>{k}:</strong><span className="ms-2">{v}</span></div>
              ))}
            </div>
            {hasExtra && <h6 className="mt-3 mb-2 sgx-accent-green">Additional Details:</h6>}
            {ANALYSIS_PARAMS.filter((p) => a[p.key]).map(({ key, label }) => (
              <div key={key} className="sgx-param-row"><strong>{label}:</strong><span className="ms-2">{a[key]}</span></div>
            ))}
            <div className="mt-3 small text-muted"><strong>Analysis Time:</strong> {new Date(item.timestamp).toLocaleString()}</div>
          </div>
        </div>
        <div className="sgx-modal-ftr justify-content-center">
          <button className="btn btn-outline-success" onClick={() => { onReanalyse(item); onClose(); }}>Re-Analyse</button>
        </div>
      </div>
    </div>
  );
}

// ─── Component: DownloadModal ─────────────────────────────────────────────────
function DownloadModal({ show, onClose, analyses, showToast }) {
  const [selected, setSelected] = useState({});

  useEffect(() => {
    if (show) {
      const init = {};
      analyses.forEach((a) => { init[a.id] = true; });
      setSelected(init);
    }
  }, [show, analyses]);

  const toggleAll = () => {
    const allOn = analyses.every((a) => selected[a.id]);
    const next = {};
    analyses.forEach((a) => { next[a.id] = !allOn; });
    setSelected(next);
  };

  const getSelected = () => analyses.filter((a) => selected[a.id]);

  const downloadJSON = () => {
    const sel = getSelected();
    if (!sel.length) { showToast("Please select at least one fruit", "error"); return; }
    const blob = new Blob([JSON.stringify({ generated_at: new Date().toISOString(), total_analyses: sel.length, analyses: sel.map((a) => ({ id: a.id, fruit: a.fruit, grade: a.grade, timestamp: a.timestamp, image_url: a.img, analysis_data: a.fullData })) }, null, 2)], { type: "application/json" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `fruit_analysis_data_${new Date().toISOString().slice(0, 10)}.json`; link.click();
    showToast("JSON data downloaded successfully!", "success"); onClose();
  };

  const downloadCSV = () => {
    const sel = getSelected();
    if (!sel.length) { showToast("Please select at least one fruit", "error"); return; }
    let csv = "Fruit,Grade,Image URL,Overall Quality,Market Value,Ripeness,Confidence,Timestamp\n";
    sel.forEach((a) => {
      const d = a.fullData?.analysis || {};
      csv += [`"${a.fruit}"`, `"${a.grade}"`, `"${a.img}"`, `"${d.overall_quality || "N/A"}"`, `"${d.market_value || "N/A"}"`, `"${d.ripeness || "N/A"}"`, `"${a.fullData?.detection_confidence || "N/A"}"`, `"${new Date(a.timestamp).toLocaleString()}"`].join(",") + "\n";
    });
    const blob = new Blob([csv], { type: "text/csv" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `fruit_analysis_data_${new Date().toISOString().slice(0, 10)}.csv`; link.click();
    showToast("CSV data downloaded successfully!", "success"); onClose();
  };

  const downloadPDF = () => {
    showToast("PDF download requires jsPDF library. Use JSON or CSV for now.", "info");
  };

  if (!show) return null;
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal sgx-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">Download Analysis Report</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <h6 className="mb-0">Select fruits to include in report:</h6>
            <button className="sgx-sel-all-btn" onClick={toggleAll}>{analyses.every((a) => selected[a.id]) ? "Deselect All" : "Select All"}</button>
          </div>
          <div className="sgx-fruit-list">
            {analyses.length === 0 ? (
              <p className="text-center text-muted py-3">No analyses available for download</p>
            ) : analyses.map((item) => (
              <div key={item.id} className="sgx-flist-item">
                <input type="checkbox" className="sgx-form-chk me-3" checked={!!selected[item.id]} onChange={(e) => setSelected({ ...selected, [item.id]: e.target.checked })} />
                <img src={item.img} alt={item.fruit} />
                <div className="sgx-flist-info">
                  <div className="sgx-flist-name">{item.fruit}</div>
                  <div className="sgx-flist-grade">Grade: {item.grade}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="sgx-dl-opts">
            <button className="sgx-dl-opt-btn pdf" onClick={downloadPDF}><i className="fas fa-file-pdf" /> PDF Report</button>
            <button className="sgx-dl-opt-btn json" onClick={downloadJSON}><i className="fas fa-file-code" /> JSON Data</button>
            <button className="sgx-dl-opt-btn csv" onClick={downloadCSV}><i className="fas fa-file-csv" /> CSV Data</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Component: SubscriptionModal ─────────────────────────────────────────────
function SubscriptionModal({ show, onClose, showToast }) {
  if (!show) return null;
  return (
    <div className="sgx-modal-bg" onClick={onClose}>
      <div className="sgx-modal sgx-modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="sgx-modal-hdr">
          <h5 className="sgx-modal-ttl">Upgrade Your Plan</h5>
          <button className="sgx-btn-close" onClick={onClose} />
        </div>
        <div className="sgx-modal-bdy">
          <div className="text-center mb-4">
            <h4 className="sgx-accent-green">Get More Analyses</h4>
            <p className="text-muted">Upgrade your plan to analyze more fruits and unlock premium features</p>
          </div>
          <div className="sgx-plan-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div><h5 className="mb-1">Free Plan</h5><p className="mb-0 text-muted">Basic features with limited usage</p></div>
              <span className="badge bg-secondary">Active</span>
            </div>
            <div className="sgx-plan-price">₹0<span className="text-muted" style={{ fontSize: "1rem" }}>/month</span></div>
            <ul className="sgx-plan-feats">
              {["5 images without login", "10 images after login", "Basic fruit detection", "Standard quality metrics"].map(f => <li key={f}><i className="fas fa-check" /> {f}</li>)}
              {["Advanced analytics", "Batch processing", "Download reports"].map(f => <li key={f}><i className="fas fa-times text-muted" /> {f}</li>)}
            </ul>
          </div>
          <h6 className="mb-3 mt-4">Available Plans</h6>
          {[{ name: "Pro Plan", price: "₹499", plan: "pro", features: ["100 images per month", "Advanced fruit detection", "Detailed quality metrics", "Batch processing (up to 10)", "Export reports", "Priority support"] },
          { name: "Business Plan", price: "₹999", plan: "business", featured: true, badge: "Most Popular", features: ["500 images per month", "Premium fruit detection", "Comprehensive quality metrics", "Batch processing (unlimited)", "Advanced analytics & insights", "Priority support"] }
          ].map(({ name, price, plan, featured, badge, features }) => (
            <div key={plan} className={`sgx-plan-card ${featured ? "featured" : ""}`}>
              {badge && <div className="sgx-plan-badge">{badge}</div>}
              <h5 className="mb-1">{name}</h5>
              <div className="sgx-plan-price">{price}<span className="text-muted" style={{ fontSize: "1rem" }}>/month</span></div>
              <ul className="sgx-plan-feats">{features.map(f => <li key={f}><i className="fas fa-check" /> {f}</li>)}</ul>
              <button className={`btn ${featured ? "btn-success" : "btn-outline-success"} w-100`} onClick={() => showToast(`We will soon implement the ${name} premium feature!`, "info", 4000)}>Select Plan</button>
            </div>
          ))}
          <div className="text-center mt-4">
            <p className="text-muted small">Already have an account? <a href="#" onClick={(e) => { e.preventDefault(); onClose(); }}>Login</a> to access your subscription</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Component: ResultDisplay ─────────────────────────────────────────────────
function ResultDisplay({ data }) {
  const { analysis, detected_fruit, detection_confidence, original_image_url, timestamp } = data;
  const extraParams = ANALYSIS_PARAMS.filter((p) => analysis[p.key]);
  return (
    <div className="sgx-result-wrap" style={{ display: "block" }}>
      <h4 className="sgx-result-title">Analysis Result</h4>
      <div className="sgx-result-body">
        <div className="row">
          <div className="col-md-12 text-center mb-4">
            <h4 className="sgx-accent-green">{detected_fruit.charAt(0).toUpperCase() + detected_fruit.slice(1)} Analysis Complete</h4>
            <p className="text-muted">Automatically detected as <strong>{detected_fruit}</strong> ({detection_confidence} confidence)</p>
            <small className="text-info">Powered By Segritech</small>
          </div>
        </div>
        <div className="row">
          <div className="col-md-6">
            <h6>Uploaded Image</h6>
            {original_image_url && <img src={original_image_url} alt="Original" className="img-fluid rounded mb-3" style={{ maxHeight: 200 }} onError={(e) => { e.target.style.display = "none"; }} />}
          </div>
          <div className="col-md-6">
            <h6>Quality Summary</h6>
            <div className="sgx-a-summary">
              <div className="sgx-grade-badge mb-3 text-center">
                <span className="badge bg-success fs-5">{analysis.grade || "Grade Pending"}</span>
              </div>
              {[["Detected Fruit", detected_fruit.charAt(0).toUpperCase() + detected_fruit.slice(1)], ["Overall Quality", analysis.overall_quality], ["Market Value", analysis.market_value], ["Ripeness", analysis.ripeness]].map(([k, v]) => v && (
                <div key={k} className="sgx-param-row"><strong>{k}:</strong><span className="ms-2">{v}</span></div>
              ))}
            </div>
          </div>
        </div>
        <div className="row mt-4">
          <div className="col-12">
            <div className="sgx-grade-spec">
              <h6 className="sgx-grade-spec-title">Grade Specification</h6>
              {[["Grade 1:", "Premium Quality - Excellent appearance, perfect ripeness, no defects"], ["Grade 2:", "Good Quality - Minor imperfections, good ripeness, small acceptable defects"], ["Grade 3:", "Average Quality - Visible imperfections, average ripeness, moderate defects"]].map(([label, desc]) => (
                <div key={label} className="sgx-grade-item"><span className="sgx-grade-label">{label}</span><span>{desc}</span></div>
              ))}
            </div>
          </div>
        </div>
        {extraParams.length > 0 && (
          <div className="row mt-4">
            <div className="col-12">
              <h5 className="sgx-accent-green mb-3">Detailed Analysis</h5>
              <div className="sgx-a-details">
                {extraParams.map(({ key, label }) => (
                  <div key={key} className="sgx-param-row mb-2"><strong>{label}:</strong><span className="ms-2">{analysis[key]}</span></div>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="row mt-4">
          <div className="col-12">
            <div className="alert alert-info">
              <small>
                <strong>AI Detection:</strong> {detected_fruit} | <strong>Confidence:</strong> {detection_confidence} | <strong>Analysis Time:</strong> {new Date(timestamp).toLocaleString()}
              </small>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Explore Component ───────────────────────────────────────────────────
export default function Explore() {
  const { theme, toggleTheme } = useTheme();
  const { toasts, showToast, removeToast } = useToast();
  const { analyses, saveToSession, clearSession } = useSession();

  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  });
  const { canAnalyze, increment, remaining, getLimit } = useAnalysisLimit(currentUser);

  // Modal state
  const [showLogin, setShowLogin] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const [showDownload, setShowDownload] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [galleryItem, setGalleryItem] = useState(null);

  // Upload / analysis state
  const [previewSrc, setPreviewSrc] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [loadingText, setLoadingText] = useState("Processing image...");
  const [result, setResult] = useState(null);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  // Persist user
  useEffect(() => {
    if (currentUser) localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
    else localStorage.removeItem(USER_KEY);
  }, [currentUser]);

  // Escape closes modals
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") {
        setShowLogin(false); setShowProfile(false); setShowSettings(false);
        setShowHelp(false); setShowSubscription(false); setShowDownload(false);
        setMenuOpen(false); setGalleryItem(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const handleLogin = useCallback((userData) => {
    setCurrentUser(userData);
    const msg = userData.mobile_number === SUPER_USER ? `Welcome back, ${userData.full_name}! (VIP User)` : `Welcome to SegriTech, ${userData.full_name}!`;
    showToast(msg, "success");
  }, [showToast]);

  const handleLogout = useCallback(() => {
    setCurrentUser(null);
    showToast("Logged out successfully!", "success");
  }, [showToast]);

  const checkLimit = useCallback(() => {
    if (!canAnalyze()) {
      showToast(`You've reached your monthly analysis limit. ${currentUser ? "Upgrade your plan to analyze more images." : "Create an account or login to get more analyses."}`, "error");
      return false;
    }
    return true;
  }, [canAnalyze, currentUser, showToast]);

  const handleFileSelect = useCallback((files) => {
    if (!files?.[0]) return;
    const file = files[0];
    if (file.size > 10 * 1024 * 1024) { showToast("File size too large. Please select an image under 10MB.", "error"); return; }
    if (!file.type.startsWith("image/")) { showToast("Please select an image file (JPEG, PNG, etc.)", "error"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => { setPreviewSrc(ev.target.result); setSelectedFile(file); setResult(null); };
    reader.readAsDataURL(file);
  }, [showToast]);

  const handleAnalyze = useCallback(async () => {
    if (!selectedFile) { showToast("Please select an image first", "error"); return; }
    if (!checkLimit()) return;
    setAnalyzing(true);
    setLoadingText("Detecting fruit type...");
    const form = new FormData();
    form.append("image", selectedFile);
    try {
      const res = await fetch("/api/analyze/fruit/", { method: "POST", body: form });
      if (!res.ok) { const err = await res.json(); throw new Error(err.error || "Analysis failed"); }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Analysis failed");
      setResult(data);
      saveToSession(data);
      increment();
      setPreviewSrc(null); setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      showToast("Analysis completed successfully!", "success");
    } catch (err) {
      showToast("Analysis Error: " + (err.message || "Unknown error"), "error");
    } finally { setAnalyzing(false); }
  }, [selectedFile, checkLimit, saveToSession, increment, showToast]);

  const handleReanalyse = useCallback((item) => {
    fetch(item.img).then(r => r.blob()).then(blob => {
      const file = new File([blob], `${item.fruit}_reanalyse.jpg`, { type: "image/jpeg" });
      handleFileSelect([file]); setResult(null);
    });
  }, [handleFileSelect]);

  const rem = remaining();
  const lim = getLimit();
  const showWarning = rem !== "Unlimited" && rem <= 2;

  return (
    <div className="sgx-root">
      <FruitBackground />
      <div className="sgx-particles" aria-hidden="true" />

      {/* ── Header ── */}
      <div className="sgx-header">
        <div className="sgx-logo" id="backgroundLogo" onClick={() => { window.scrollTo(0, 0); window.location.href = "/"; }} title="Back to Home" />
        <div className="sgx-theme-btn" onClick={() => { toggleTheme(); showToast(`Switched to ${theme === "dark" ? "light" : "dark"} mode`, "success"); }} title="Toggle theme">
          <i className={`fas ${theme === "dark" ? "fa-moon" : "fa-sun"}`} />
        </div>
        <div className="sgx-topbar">
          {!currentUser ? (
            <div className="sgx-login-btn" onClick={() => setShowLogin(true)}>
              <i className="fas fa-sign-in-alt" /> Login
            </div>
          ) : (
            <>
              {!menuOpen ? (
                <div className="sgx-hamburger" onClick={() => setMenuOpen(true)}>
                  <span /><span /><span />
                </div>
              ) : (
                <div className="sgx-close-btn" style={{ display: "flex" }} onClick={() => setMenuOpen(false)}>
                  <i className="fas fa-times" />
                </div>
              )}
              {menuOpen && (
                <>
                  <div className="sgx-float-overlay active" onClick={() => setMenuOpen(false)} />
                  <div className="sgx-float-panel active">
                    <a className="sgx-float-item" onClick={() => { setShowProfile(true); setMenuOpen(false); }}>
                      <div className="sgx-float-icon"><i className="fas fa-user" /></div>
                    </a>
                    <a className="sgx-float-item" onClick={() => { setShowSettings(true); setMenuOpen(false); }}>
                      <div className="sgx-float-icon"><i className="fas fa-cog" /></div>
                    </a>
                    <a className="sgx-float-item" onClick={() => { setShowHelp(true); setMenuOpen(false); }}>
                      <div className="sgx-float-icon"><i className="fas fa-question-circle" /></div>
                    </a>
                    <a className="sgx-float-item" onClick={() => { showToast(currentUser ? "No new notifications" : "Please login to view notifications", "info"); setMenuOpen(false); }}>
                      <div className="sgx-float-icon"><i className="fas fa-bell" /></div>
                    </a>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* ── Main ── */}
      <div className="sgx-main">
        <div className="sgx-content-box">
          <h1 className="sgx-page-title">AI Fruits & Vegetables Quality Analyzer</h1>
          <p className="sgx-subtitle">Upload fruits & vegetables image and analyze the quality</p>

          {/* Limit warning */}
          {showWarning && (
            <div className="sgx-limit-warn" id="limitWarning">
              <div className="sgx-limit-icon"><i className="fas fa-exclamation-triangle" /></div>
              <h5 className="sgx-limit-text">
                {rem === 0 ? `You've reached your monthly limit of ${lim} analyses. ${currentUser ? "Upgrade your plan to analyze more images." : "Create an account or login to get more analyses."}` : `You have only ${rem} analysis${rem === 1 ? "" : "es"} remaining this month.`}
              </h5>
              <button className="btn btn-warning" onClick={() => setShowSubscription(true)}>
                <i className="fas fa-crown me-2" />Upgrade Plan
              </button>
            </div>
          )}

          {/* Tips / Instructions */}
          <div className="sgx-tips-box">
            <h6 className="sgx-tips-title">Tips for Best Results</h6>
            <ul className="sgx-tips-list">
              <li><strong>Clear Image:</strong> Take photos in good lighting with the fruit clearly visible</li>
              <li><strong>Single Fruit:</strong> Focus on one fruit at a time for accurate analysis</li>
              <li><strong>Natural Colors:</strong> Avoid filters or artificial lighting that changes fruit colors</li>
              <li><strong>Multiple Angles:</strong> Show different sides of the fruit for comprehensive analysis</li>
            </ul>
          </div>

          {/* Upload section */}
          <div className="sgx-upload-sec">
            <h3 className="sgx-accent-green text-center mb-4">Upload Images</h3>
            <p className="text-center text-muted mb-4">Simply upload images of fruits & vegetables, Our AI will automatically identify it and provide detailed quality analysis.</p>

            {/* Supported fruits */}
            <div className="sgx-supported mb-4">
              <h6 className="text-center mb-3" style={{ color: "var(--accent-green)" }}>Supported Fruits</h6>
              <div className="sgx-fruits-grid">
                {SUPPORTED_FRUITS.map((f) => (
                  <div key={f} className="sgx-fruit-item"><div className="sgx-fruit-name">{f}</div></div>
                ))}
              </div>
            </div>

            {/* Upload options */}
            <div className="sgx-upload-opts">
              <div className="sgx-upload-opt" onClick={() => { if (!checkLimit()) return; fileInputRef.current?.click(); }}>
                <div className="sgx-uopt-icon"><i className="fas fa-file-upload" /></div>
                <div className="sgx-uopt-title">Upload from Files</div>
                <div className="sgx-uopt-desc">Select an image from your device</div>
              </div>
              <div className="sgx-upload-opt" onClick={() => { if (!checkLimit()) return; cameraInputRef.current?.click(); }}>
                <div className="sgx-uopt-icon"><i className="fas fa-camera" /></div>
                <div className="sgx-uopt-title">Use Camera</div>
                <div className="sgx-uopt-desc">Take a photo using your camera</div>
              </div>
            </div>

            <input ref={fileInputRef} type="file" accept=".jpg,.jpeg,.png" style={{ display: "none" }} onChange={(e) => handleFileSelect(e.target.files)} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="camera" style={{ display: "none" }} onChange={(e) => handleFileSelect(e.target.files)} />

            {previewSrc && <img id="imagePreview" className="sgx-img-preview mx-auto" src={previewSrc} alt="Preview" style={{ display: "block" }} />}

            <div className="text-center">
              <button className="sgx-analyze-btn" disabled={!previewSrc || analyzing} onClick={handleAnalyze}>
                {analyzing ? <><span className="spinner-border spinner-border-sm me-2" />{loadingText}</> : "Analyze Quality"}
              </button>
            </div>
          </div>

          {/* Results */}
          {result && <ResultDisplay data={result} />}

          {/* Gallery strip */}
          <div className="mt-5">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="sgx-accent-green mb-0">
                Current Analysis
                <span className="sgx-limit-ind">
                  {rem === "Unlimited" ? "(Unlimited analyses)" : `(${rem}/${lim} remaining this month)`}
                </span>
              </h5>
              <div>
                <button className="sgx-clear-btn" onClick={() => { if (window.confirm("Are you sure you want to clear all analyses from this session?")) { clearSession(); showToast("Session cleared successfully!", "success"); } }}>
                  <i className="fas fa-trash-alt me-1" /> Clear All
                </button>
                <button className="sgx-dl-btn" onClick={() => { if (!currentUser) { showToast("Please login or create an account to download reports", "error"); return; } setShowDownload(true); }}>
                  <i className="fas fa-download me-1" /> Download Report
                </button>
              </div>
            </div>
            <div className="sgx-gallery" id="galleryStrip">
              <div className="sgx-plus-item" onClick={() => { if (!checkLimit()) return; fileInputRef.current?.click(); }}>
                <div className="sgx-plus-btn"><i className="fas fa-plus" /></div>
                <div className="sgx-plus-label">Add New</div>
              </div>
              {analyses.map((item) => (
                <div key={item.id} className="sgx-gal-item" onClick={() => setGalleryItem(item)}>
                  <img src={item.img} className="sgx-gal-thumb" alt={item.fruit} />
                  <div className="sgx-gal-meta">
                    <span className="sgx-gal-grade">{item.grade}</span>
                    <small>{item.fruit}</small>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Disclaimer */}
          <div className="sgx-disclaimer">
            <p className="sgx-disclaimer-txt">
              <strong>AI Analysis:</strong> This provides an AI-based preliminary assessment. Results are for informational purposes and may vary based on image quality and lighting conditions.
            </p>
          </div>

          {/* Footer buttons */}
          <div className="sgx-btn-row">
            <a href="/" className="sgx-back-btn" onClick={() => window.scrollTo(0, 0)}><i className="fas fa-home me-2" />Back to Home</a>
            <button className="sgx-pricing-btn" onClick={() => setShowSubscription(true)}>
              <i className="fas fa-crown me-2" />Pricing
            </button>
          </div>
        </div>
      </div>

      {/* ── Modals ── */}
      <LoginModal show={showLogin} onClose={() => setShowLogin(false)} onLogin={handleLogin} showToast={showToast} />
      <ProfileModal show={showProfile} onClose={() => setShowProfile(false)} user={currentUser} onLogout={handleLogout} getLimit={getLimit} />
      <SettingsModal show={showSettings} onClose={() => setShowSettings(false)} theme={theme} onToggleTheme={() => { toggleTheme(); showToast(`Switched to ${theme === "dark" ? "light" : "dark"} mode`, "success"); }} showToast={showToast} currentUser={currentUser} />
      <HelpModal show={showHelp} onClose={() => setShowHelp(false)} />
      <SubscriptionModal show={showSubscription} onClose={() => setShowSubscription(false)} showToast={showToast} />
      <DownloadModal show={showDownload} onClose={() => setShowDownload(false)} analyses={analyses} showToast={showToast} />
      <GalleryModal item={galleryItem} onClose={() => setGalleryItem(null)} onReanalyse={handleReanalyse} />
    </div>
  );
}