import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import '../styles/ConsentBanner.css';

const CONSENT_KEY      = 'seg_cookie_consent';
const CONSENT_TIME_KEY = 'seg_cookie_consent_time';
const DECLINE_TTL_MS   = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Returns the *effective* consent value, taking expiry into account:
 *  - 'accepted' → sticks forever, never asked again.
 *  - 'declined' → only valid for 24h; once expired, treated as unset
 *    (null) so the banner is shown again on the next visit.
 *  - null       → never decided, or a decline that has expired.
 */
function getEffectiveConsent() {
  const value = localStorage.getItem(CONSENT_KEY);
  if (value === 'accepted') return 'accepted';

  if (value === 'declined') {
    const declinedAt = parseInt(localStorage.getItem(CONSENT_TIME_KEY) || '0', 10);
    const expired = !declinedAt || (Date.now() - declinedAt) > DECLINE_TTL_MS;
    if (expired) {
      localStorage.removeItem(CONSENT_KEY);
      localStorage.removeItem(CONSENT_TIME_KEY);
      return null;
    }
    return 'declined';
  }

  return null;
}

export function getConsent() {
  return getEffectiveConsent();
}

export function hasAccepted() {
  return getEffectiveConsent() === 'accepted';
}

export default function ConsentBanner() {
  const [consent, setConsent] = useState(() => getEffectiveConsent());
  const location = useLocation();

  // Already decided (and, if declined, still within the 24h window) — don't show again
  if (consent !== null) return null;

  // On privacy policy page — show banner but NO overlay (page is readable)
  const isPrivacyPage = location.pathname === '/privacy-policy';

  function handleAccept() {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    localStorage.removeItem(CONSENT_TIME_KEY); // no expiry needed for acceptance
    setConsent('accepted');
    // Let useAnalytics know it can retroactively track the page we're on —
    // the route-change effect already ran (and bailed) before this click.
    window.dispatchEvent(new Event('seg-consent-granted'));
  }

  function handleDecline() {
    localStorage.setItem(CONSENT_KEY, 'declined');
    localStorage.setItem(CONSENT_TIME_KEY, Date.now().toString());
    setConsent('declined');

    const sessionId = localStorage.getItem('seg_session_id')
      || ('sess_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now());
    localStorage.setItem('seg_session_id', sessionId);

    fetch(`/api/portal/entry/optout/`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    }).catch(() => {});
  }

  return (
    <>
      {/* Overlay — only on non-privacy pages */}
      {!isPrivacyPage && <div className="cb-overlay" />}

      {/* Banner — always visible */}
      <div className="cb-banner">
        <div className="cb-content">
          <div className="cb-icon">🍪</div>
          <div className="cb-text">
            <strong>We use cookies</strong>
            <p>
              We collect data such as pages visited, clicks, device info, and approximate
              location to improve your experience and understand how our website is used.
              No personal data is sold or shared with third parties.{' '}
              <a href="/privacy-policy" className="cb-link">
                {isPrivacyPage ? 'You are reading it now ✓' : 'Privacy Policy'}
              </a>
            </p>
          </div>
          <div className="cb-actions">
            <button className="cb-btn cb-decline" onClick={handleDecline}>Decline</button>
            <button className="cb-btn cb-accept" onClick={handleAccept}>Accept All</button>
          </div>
        </div>
      </div>
    </>
  );
}