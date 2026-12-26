import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { hasAccepted } from '../components/SiteNotice';

const SESSION_KEY       = 'seg_session_id';
const SESSION_START_KEY = 'seg_session_start';
const API_BASE          = '/api';
const PING_INTERVAL_MS  = 30_000;
const BATCH_FLUSH_MS    = 10_000;

// ── Mode state ────────────────────────────────────────────────────────────────
let _batchMode       = false;
let _eventQueue      = [];
let _batchFlushTimer = null;

// ── Dedup / timing / visibility ───────────────────────────────────────────────
let _lastTracked      = { path: '', time: 0 };
let _pageEntryTime    = Date.now();
let _lastPageUrl      = '';
let _lastPageName     = '';
let _pageLoadMs       = null;
let _hiddenAt         = null;
let _totalHiddenMs    = 0;

// ── Init flags ────────────────────────────────────────────────────────────────
let _clicksRegistered     = false;
let _beaconRegistered     = false;
let _visibilityRegistered = false;
let _pingRegistered       = false;

// ── Session ID ────────────────────────────────────────────────────────────────
function getSessionId() {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = 'sess_' + Math.random().toString(36).slice(2, 11) + '_' + Date.now();
    localStorage.setItem(SESSION_KEY, id);
    localStorage.setItem(SESSION_START_KEY, Date.now().toString());
  }
  return id;
}

function slugToTitle(s) {
  return s ? s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : '';
}

function getPageName(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  if (pathname === '/')               return 'Home';
  if (pathname === '/about')          return 'About';
  if (pathname === '/contact')        return 'Contact';
  if (pathname === '/careers')        return 'Careers';
  if (pathname === '/faq')            return 'FAQ';
  if (pathname === '/products')       return 'Products';
  if (pathname === '/insights')       return 'Blog List';
  if (pathname === '/explore')        return 'Explore';
  if (pathname === '/team')           return 'Team';
  if (pathname === '/privacy-policy') return 'Privacy Policy';
  if (pathname.startsWith('/inspection-box')) return 'Inspection Box';
  if (pathname.startsWith('/careers/apply/') && parts[2]) return `Apply Job #${parts[2]}`;
  if (pathname.startsWith('/careers/job/')   && parts[2]) return `Job Detail #${parts[2]}`;
  if (pathname.startsWith('/insights/')  && parts.length === 2) return `Blog: ${slugToTitle(parts[1])}`;
  if (pathname.startsWith('/products/')  && parts.length === 2) return `Category: ${slugToTitle(parts[1])}`;
  if (pathname.startsWith('/products/')  && parts.length === 3) return `Product: ${slugToTitle(parts[2])} (${slugToTitle(parts[1])})`;
  return pathname;
}

function measureRenderTime(navStart) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    _pageLoadMs = Math.round(performance.now() - navStart);
  }));
}

// ── Visibility tracker ────────────────────────────────────────────────────────
function initVisibilityTracker() {
  if (_visibilityRegistered) return;
  _visibilityRegistered = true;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      _hiddenAt = Date.now();
    } else if (_hiddenAt !== null) {
      _totalHiddenMs += Date.now() - _hiddenAt;
      _hiddenAt = null;
    }
  });
}

// ── Flush batch queue ─────────────────────────────────────────────────────────
function flushQueue() {
  if (_eventQueue.length === 0) return;
  const events = _eventQueue.splice(0);
  fetch(`${API_BASE}/portal/entry/group/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({ events }),
  }).catch(() => _eventQueue.unshift(...events));
}

// ── Ping loop — decides mode every 30s ───────────────────────────────────────
function initPingLoop() {
  if (_pingRegistered) return;
  _pingRegistered = true;

  async function doPing() {
    try {
      const res  = await fetch(`${API_BASE}/portal/status/`, { cache: 'no-store' });
      const json = await res.json();

      if (json.batch_mode && !_batchMode) {
        // Switch TO batch mode
        _batchMode = true;
        if (!_batchFlushTimer) _batchFlushTimer = setInterval(flushQueue, BATCH_FLUSH_MS);
        console.info(`[Analytics] ${json.active_sessions} users — batch mode ON`);

      } else if (!json.batch_mode && _batchMode) {
        // Switch BACK to per-event
        flushQueue();
        _batchMode = false;
        clearInterval(_batchFlushTimer);
        _batchFlushTimer = null;
        console.info(`[Analytics] ${json.active_sessions} users — per-event mode ON`);
      }
    } catch { /* silent */ }
  }

  doPing();
  setInterval(doPing, PING_INTERVAL_MS);
}

// ── Send or queue event ───────────────────────────────────────────────────────
function sendEvent(type, payload) {
  if (!hasAccepted()) return;
  const event = { type, session_id: getSessionId(), ...payload };

  if (_batchMode) {
    _eventQueue.push(event);
    if (_eventQueue.length > 200) _eventQueue.splice(0, 50); // cap memory
    return;
  }

  const url = type === 'view'   ? `${API_BASE}/portal/entry/page/`
            : type === 'click'  ? `${API_BASE}/portal/entry/action/`
            : type === 'timing' ? `${API_BASE}/portal/entry/duration/`
            : null;
  if (!url) return;
  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify(event),
  }).catch(() => {});
}

// ── Timing helper ─────────────────────────────────────────────────────────────
function sendTiming(pageUrl, pageName, entryTime, loadMs) {
  if (!pageUrl || !hasAccepted()) return;
  const hiddenMs   = _totalHiddenMs + (_hiddenAt !== null ? Date.now() - _hiddenAt : 0);
  const timeOnPage = Math.round(((Date.now() - entryTime) - hiddenMs) / 1000);
  if (timeOnPage < 1 || timeOnPage > 3600) return;
  sendEvent('timing', {
    page_url:         pageUrl,
    page_name:        pageName,
    load_time_ms:     loadMs || null,
    time_on_page_sec: timeOnPage,
  });
  if (_batchMode) flushQueue(); // flush timing immediately even in batch mode
}

// ── Session beacon ────────────────────────────────────────────────────────────
function initSessionBeacon() {
  if (_beaconRegistered) return;
  _beaconRegistered = true;
  window.addEventListener('beforeunload', () => {
    if (!hasAccepted()) return;
    if (_batchMode && _eventQueue.length > 0) flushQueue();
    if (_lastPageUrl) sendTiming(_lastPageUrl, _lastPageName, _pageEntryTime, _pageLoadMs);
    const startTime   = parseInt(localStorage.getItem(SESSION_START_KEY) || '0', 10);
    const durationSec = startTime ? Math.round((Date.now() - startTime) / 1000) : null;
    if (!durationSec || durationSec > 86400) return;
    navigator.sendBeacon?.(
      `${API_BASE}/portal/entry/close/`,
      new Blob([JSON.stringify({ session_id: getSessionId(), duration_seconds: durationSec })],
               { type: 'application/json' })
    );
  });
}

// ── Page-view hook ────────────────────────────────────────────────────────────
function trackPage(pathname) {
    if (pathname.startsWith('/analytics')) return;
    if (!hasAccepted()) return;
    const now = Date.now();
    if (_lastTracked.path === pathname && now - _lastTracked.time < 2000) return;
    if (_lastPageUrl) sendTiming(_lastPageUrl, _lastPageName, _pageEntryTime, _pageLoadMs);
    const navStart  = performance.now();
    _pageLoadMs     = null;
    _totalHiddenMs  = 0;
    _hiddenAt       = document.hidden ? Date.now() : null;
    measureRenderTime(navStart);
    _lastTracked   = { path: pathname, time: now };
    _pageEntryTime = now;
    _lastPageUrl   = pathname;
    _lastPageName  = getPageName(pathname);
    sendEvent('view', {
      page_url:  pathname,
      page_name: _lastPageName,
      referrer:  document.referrer || '',
    });
}

export function useAnalytics() {
  const location = useLocation();
  useEffect(() => {
    trackPage(location.pathname);
  }, [location.pathname]);

  // Visitor just clicked "Accept" — the route effect above already bailed, so track this page now
  useEffect(() => {
    const onGranted = () => trackPage(window.location.pathname);
    window.addEventListener('seg-consent-granted', onGranted);
    return () => window.removeEventListener('seg-consent-granted', onGranted);
  }, []);
}

// ── Click tracker ─────────────────────────────────────────────────────────────
export function initClickTracker() {
  if (_clicksRegistered) return;
  _clicksRegistered = true;
  initSessionBeacon();
  initVisibilityTracker();
  initPingLoop();

  document.addEventListener('click', (e) => {
    if (!hasAccepted()) return;
    if (window.location.pathname.startsWith('/analytics')) return;
    const target = e.target.closest('a, button, [data-track], input[type="submit"]') || e.target;
    const href   = target.getAttribute?.('href') || '';

    // PDF — always direct, never batched
    if (target.tagName?.toLowerCase() === 'a' && href.toLowerCase().endsWith('.pdf')) {
      fetch(`${API_BASE}/portal/entry/file/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: getSessionId(), file_url: href,
          file_name: href.split('/').pop(), page_url: window.location.pathname }),
      }).catch(() => {});
      return;
    }

    sendEvent('click', {
      page_url:      window.location.pathname,
      element_tag:   target.tagName?.toLowerCase() || '',
      element_text:  (target.innerText || target.textContent || target.value || '').trim().slice(0, 200),
      element_id:    target.id || '',
      element_class: (typeof target.className === 'string'
                       ? target.className.trim().split(/\s+/)[0] : '') || '',
      x_pct: parseFloat(((e.clientX / window.innerWidth) * 100).toFixed(1)),
      y_pct: parseFloat(((e.clientY / window.innerHeight) * 100).toFixed(1)),
    });
  }, { passive: true });
}