import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import '../styles/AnalyticsDashboard.css';

const API_BASE  = '/api';
const TOKEN_KEY = 'seg_analytics_token';
const PAGE_COLORS = ['#2ea043','#388bfd','#a371f7','#d29922','#db61a2','#f78166','#56d364','#79c0ff'];

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeSince(ts) {
  const diff = Date.now() - new Date(ts);
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
function fmtTime(ts) {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
function fmtDate(ts) {
  return new Date(ts).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}
function fmtMs(ms) {
  if (!ms) return '—';
  return ms < 1000 ? `${ms}ms` : `${(ms/1000).toFixed(1)}s`;
}
function fmtSec(s) {
  if (!s) return '—';
  if (s < 60) return `${s}s`;
  return `${Math.floor(s/60)}m ${s%60}s`;
}
function deviceIcon(type) {
  if (type === 'mobile')  return '📱';
  if (type === 'tablet')  return '📟';
  if (type === 'desktop') return '💻';
  return '🖥️';
}
function confidenceBadge(conf) {
  const map = { high: '#f85149', medium: '#d29922', low: '#388bfd' };
  return <span style={{ background: map[conf]+'22', color: map[conf],
    fontSize: '.65rem', fontWeight: 700, padding: '.15rem .45rem',
    borderRadius: 99, flexShrink: 0 }}>{conf?.toUpperCase()}</span>;
}

// ── Tooltip style ─────────────────────────────────────────────────────────────
const TOOLTIP_STYLE = {
  background: '#161b22', border: '1px solid #30363d',
  borderRadius: 8, color: '#e6edf3', fontSize: '0.8rem',
  boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
};

// ── Sub-components ────────────────────────────────────────────────────────────
function StatCard({ icon, val, label, color }) {
  return (
    <div className="ad-stat" style={{ borderLeftColor: color }}>
      <div className="ad-stat-icon">{icon}</div>
      <div className="ad-stat-val">{(val ?? 0).toLocaleString()}</div>
      <div className="ad-stat-lbl">{label}</div>
    </div>
  );
}

function Empty({ text = 'No data yet.' }) {
  return <p className="ad-empty">{text}</p>;
}

function SectionTitle({ children }) {
  return <div className="ad-section-title">{children}</div>;
}

// ── Visitor accordion row ─────────────────────────────────────────────────────
function VisitorRow({ v }) {
  const [open, setOpen] = useState(false);
  const firstDate = fmtDate(v.first_seen);
  const lastDate  = fmtDate(v.last_seen);
  const dateLabel = firstDate === lastDate ? firstDate : `${firstDate} → ${lastDate}`;

  return (
    <div className={`ad-visitor${open ? ' open' : ''}${v.is_bot ? ' ad-visitor-bot' : ''}`}>
      <div className="ad-visitor-hdr" onClick={() => setOpen(o => !o)}>
        <div className="ad-v-dot" style={{ background: v.is_bot ? '#f85149' : v.is_returning ? '#2ea043' : '#388bfd' }} />
        <span className="ad-v-ip">{v.ip}</span>

        {v.is_bot && <span className="ad-v-badge" style={{ background:'rgba(248,81,73,.15)', color:'#f85149' }}>⚠️ Bot</span>}
        {!v.is_bot && <span className={`ad-v-badge ${v.is_returning ? 'ad-v-badge-ret' : 'ad-v-badge-new'}`}>
          {v.is_returning ? '↩ Returning' : '✦ New'}
        </span>}

        {/* Device + location pill */}
        {(v.device_type || v.country) && (
          <span className="ad-v-meta">
            {deviceIcon(v.device_type)}
            {v.browser && <span style={{ color:'var(--muted)', fontSize:'.72rem' }}> {v.browser}</span>}
            {v.country  && <span style={{ color:'var(--muted)', fontSize:'.72rem' }}> · {v.city || v.country}</span>}
          </span>
        )}

        <div className="ad-v-stats">
          <span className="ad-v-stat">📄 <strong>{v.total_pages}</strong> pages</span>
          <span className="ad-v-stat">🖱️ <strong>{v.total_clicks}</strong> clicks</span>
          <span className="ad-v-stat">🔁 <strong>{v.session_count}</strong> sessions</span>
          {v.duration_seconds && <span className="ad-v-stat">⏱ <strong>{fmtSec(v.duration_seconds)}</strong></span>}
          {v.downloads?.length > 0 && <span className="ad-v-stat">📥 <strong>{v.downloads.length}</strong> files</span>}
        </div>

        <span className="ad-v-time">
          <span className="ad-v-date">{dateLabel}</span>
          <span className="ad-v-ago">({timeSince(v.last_seen)})</span>
        </span>
        <span className="ad-v-arrow">▼</span>
      </div>

      {open && (
        <div className="ad-visitor-body ad-visitor-body-3">

          {/* Pages */}
          <div className="ad-visitor-col">
            <h6>📄 Pages Visited</h6>
            {v.pages.length > 0 ? v.pages.map((p, i) => (
              <div key={i} className="ad-act">
                <span className="ad-act-icon">📄</span>
                <span className="ad-act-label">{p.page_name || p.page_url}</span>
                {p.time_on_page_sec && <span className="ad-act-chip">{fmtSec(p.time_on_page_sec)}</span>}
                {p.load_time_ms    && <span className="ad-act-chip ad-chip-blue">{fmtMs(p.load_time_ms)}</span>}
                <span className="ad-act-time">{fmtTime(p.timestamp)}</span>
              </div>
            )) : <Empty text="No page views recorded." />}
          </div>

          {/* Clicks */}
          <div className="ad-visitor-col">
            <h6>🖱️ Click Activity</h6>
            {v.clicks.length > 0 ? v.clicks.map((c, i) => (
              <div key={i} className="ad-act">
                <span className="ad-act-icon">🖱️</span>
                <span className="ad-act-tag">&lt;{c.element_tag}&gt;</span>
                <span className="ad-act-label">{c.element_text || c.element_id || '—'}</span>
                <span className="ad-act-url" title={c.page_url}>{c.page_url}</span>
                <span className="ad-act-time">{fmtTime(c.timestamp)}</span>
              </div>
            )) : <Empty text="No clicks recorded." />}
          </div>

          {/* Downloads / Session Details / Device & Traffic Source */}
          <div className="ad-visitor-col">

            {/* Row 1: Downloads */}
            <h6>📥 Downloads</h6>
            {v.downloads?.length > 0 ? v.downloads.map((d, i) => (
              <div key={i} className="ad-act">
                <span className="ad-act-icon">📥</span>
                <span className="ad-act-label">{d.file_name}</span>
                <span className="ad-act-chip ad-chip-green">{d.count}×</span>
              </div>
            )) : <Empty text="No downloads." />}

            {/* Row 2: Session Details (table) */}
            <h6 style={{ marginTop: '1.25rem' }}>🗂️ Session Details</h6>
            {v.sessions?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead>
                    <tr><th>Session</th><th>Pages</th><th>Duration</th><th>Date</th></tr>
                  </thead>
                  <tbody>
                    {v.sessions.map((s, i) => (
                      <tr key={i}>
                        <td style={{ fontFamily:'monospace', fontSize:'.72rem' }}>
                          {s.session_id.slice(0, 10)}…{s.is_returning && ' ↩'}
                        </td>
                        <td style={{ textAlign:'center' }}>{s.page_count}</td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem' }}>{fmtSec(s.duration_seconds)}</td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem' }}>{fmtDate(s.first_seen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No session data." />}

            {/* Row 3: Device & Traffic Source */}
            <h6 style={{ marginTop: '1.25rem' }}>📱 Device & 🌍 Traffic Source</h6>
            <div className="ad-act">
              <span className="ad-act-icon">{deviceIcon(v.device_type)}</span>
              <span className="ad-act-label">
                {v.browser || 'Unknown browser'}{v.os ? ` · ${v.os}` : ''}
              </span>
            </div>
            <div className="ad-act">
              <span className="ad-act-icon">🌍</span>
              <span className="ad-act-label">
                {v.city ? `${v.city}, ` : ''}{v.country || 'Unknown location'}
              </span>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function AnalyticsDashboard() {
  const [token,      setToken]      = useState(() => sessionStorage.getItem(TOKEN_KEY) || '');
  const [tokenInput, setTokenInput] = useState('');
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [authError,  setAuthError]  = useState(false);
  const [netError,   setNetError]   = useState('');
  const [updated,    setUpdated]    = useState(null);
  const [search,     setSearch]     = useState('');

  const fetchData = useCallback(async (t) => {
    if (!t) return;
    setLoading(true); setNetError('');
    try {
      const res = await fetch(`/api/portal/summary/data/?token=${t}`);
      if (res.status === 401) { setAuthError(true); setToken(''); sessionStorage.removeItem(TOKEN_KEY); return; }
      setData(await res.json());
      setUpdated(new Date());
    } catch { setNetError('Cannot reach server. Is Django running?'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (token) fetchData(token); }, [token, fetchData]);
  useEffect(() => {
    if (!token) return;
    const id = setInterval(() => fetchData(token), 30_000);
    return () => clearInterval(id);
  }, [token, fetchData]);

  // ── Block / Unblock IP ──────────────────────────────────────────────────
  const [blockingIp, setBlockingIp] = useState(null);

  const toggleBlock = useCallback(async (ip, currentlyBlocked) => {
    setBlockingIp(ip);
    const endpoint = currentlyBlocked ? 'unblock-ip' : 'block-ip';
    try {
      await fetch(`/api/portal/${endpoint}/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Analytics-Token': token },
        body: JSON.stringify({ ip }),
      });
      fetchData(token);  // refresh dashboard
    } catch { }
    setBlockingIp(null);
  }, [token, fetchData]);

  const filteredVisitors = useMemo(() => {
    if (!data?.visitors) return [];
    const q = search.trim().toLowerCase();
    if (!q) return data.visitors;
    return data.visitors.filter(v =>
      v.ip.includes(q) ||
      v.country?.toLowerCase().includes(q) ||
      v.city?.toLowerCase().includes(q) ||
      v.pages.some(p => (p.page_name + p.page_url).toLowerCase().includes(q))
    );
  }, [data, search]);

  // ── Login ──────────────────────────────────────────────────────────────────
  if (!token) return (
    <div className="ad-login">
      <div className="ad-login-box">
        <div className="ad-login-icon">📊</div>
        <h2>Segritech Analytics</h2>
        <p>Enter your access token to continue</p>
        {authError && <div className="ad-error">Invalid token — please try again.</div>}
        <form onSubmit={e => {
          e.preventDefault();
          const t = tokenInput.trim(); if (!t) return;
          setAuthError(false); sessionStorage.setItem(TOKEN_KEY, t); setToken(t);
        }}>
          <input type="password" placeholder="Access token"
            value={tokenInput} onChange={e => setTokenInput(e.target.value)} autoFocus />
          <button type="submit" className="ad-login-btn">Access Dashboard →</button>
        </form>
      </div>
    </div>
  );

  if (loading && !data) return (
    <div className="ad-center"><div className="ad-spinner" /><span>Loading analytics…</span></div>
  );
  if (netError && !data) return (
    <div className="ad-center">
      <span style={{ color:'#f85149' }}>{netError}</span>
      <button className="ad-btn" onClick={() => fetchData(token)}>↻ Retry</button>
    </div>
  );
  if (!data) return null;

  const { overview, daily_trend, page_stats, device_breakdown,
          geo_breakdown, page_load_times, brochure_stats,
          crash_logs, bot_flags, declined_sessions,
          visitors, click_stats } = data;

  const maxViews = page_stats?.[0]?.views || 1;

  return (
    <div className="ad">

      {/* ══ Header ══════════════════════════════════════════════════════════ */}
      <header className="ad-header">
        <div className="ad-header-left">
          <h1>📊 Segritech Analytics</h1>
          {updated && <small>Updated {updated.toLocaleTimeString()}</small>}
        </div>
        <div className="ad-header-right">
          {loading && <div className="ad-spinner" style={{ width:20, height:20, borderWidth:2 }} />}
          <button className="ad-btn" onClick={() => fetchData(token)} disabled={loading}>↻ Refresh</button>
          <button className="ad-btn ad-btn-danger" onClick={() => {
            sessionStorage.removeItem(TOKEN_KEY); setToken(''); setData(null);
          }}>Logout</button>
        </div>
      </header>

      <div className="ad-body">

        {/* ══ 1. Overview ═════════════════════════════════════════════════════ */}
        <section>
          <SectionTitle>📈 Overview</SectionTitle>
          <div className="ad-stat-row">
            <StatCard icon="👥" val={overview.unique_visitors}  label="Unique Visitors"    color="#2ea043" />
            <StatCard icon="👁️" val={overview.total_views}      label="Total Page Views"   color="#388bfd" />
            <StatCard icon="🖱️" val={overview.total_clicks}     label="Total Clicks"       color="#a371f7" />
            <StatCard icon="📅" val={overview.views_today}      label="Views Today"        color="#d29922" />
            <StatCard icon="↩️" val={overview.returning_count}  label="Returning Visitors" color="#db61a2" />
            <StatCard icon="✨" val={overview.new_today}        label="New Today"          color="#56d364" />
            <StatCard icon="📥" val={overview.total_downloads}  label="Brochure Downloads" color="#79c0ff" />
            <StatCard icon="💥" val={overview.total_crashes}    label="Crashes"            color="#f85149" />
            <StatCard icon="🤖" val={overview.bot_count}        label="Bots Detected"      color="#d29922" />
            <StatCard icon="🚫" val={overview.declined_count}   label="Tracking Declined"  color="#6e7681" />
          </div>
        </section>

        {/* ══ 2. Two charts side by side ══════════════════════════════════════ */}
        <section>
          <SectionTitle>📆 Traffic Trends — Last 30 Days</SectionTitle>
          <div className="ad-two">

            {/* Unique Visitors chart */}
            <div className="ad-card">
              <h5>Unique Visitors / Day</h5>
              {daily_trend?.length > 1 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={daily_trend} margin={{ top:8, right:12, left:-20, bottom:0 }}>
                    <defs>
                      <linearGradient id="gBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#388bfd" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#388bfd" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#30363d" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize:10, fill:'#8b949e' }} tickFormatter={d=>d.slice(5)} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize:10, fill:'#8b949e' }} allowDecimals={false} axisLine={false} tickLine={false} width={28} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={l=>`Date: ${l}`} formatter={v=>[v,'Unique Visitors']} cursor={{ stroke:'#388bfd', strokeDasharray:'4 4' }} />
                    <Area type="monotone" dataKey="unique_visitors" stroke="#58a6ff" strokeWidth={2.5} fill="url(#gBlue)"
                      dot={{ r:3, stroke:'#58a6ff', fill:'#0d1117', strokeWidth:2 }}
                      activeDot={{ r:5, fill:'#58a6ff', stroke:'#0d1117', strokeWidth:2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="ad-chart-empty"><div className="ad-chart-empty-icon">📈</div><p>Need more days of data.</p></div>}
            </div>

            {/* Total Page Views chart */}
            <div className="ad-card">
              <h5>Total Page Views / Day</h5>
              {daily_trend?.length > 1 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={daily_trend} margin={{ top:8, right:12, left:-20, bottom:0 }}>
                    <defs>
                      <linearGradient id="gGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#2ea043" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#2ea043" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#30363d" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize:10, fill:'#8b949e' }} tickFormatter={d=>d.slice(5)} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize:10, fill:'#8b949e' }} allowDecimals={false} axisLine={false} tickLine={false} width={28} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} labelFormatter={l=>`Date: ${l}`} formatter={v=>[v,'Page Views']} cursor={{ stroke:'#2ea043', strokeDasharray:'4 4' }} />
                    <Area type="monotone" dataKey="views" stroke="#3fb950" strokeWidth={2.5} fill="url(#gGreen)"
                      dot={{ r:3, stroke:'#3fb950', fill:'#0d1117', strokeWidth:2 }}
                      activeDot={{ r:5, fill:'#3fb950', stroke:'#0d1117', strokeWidth:2 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <div className="ad-chart-empty"><div className="ad-chart-empty-icon">📊</div><p>Need more days of data.</p></div>}
            </div>

          </div>
        </section>

        {/* ══ 3. Page Views ═══════════════════════════════════════════════════ */}
        <section>
          <SectionTitle>📄 Page Views</SectionTitle>
          <div className="ad-two">
            <div className="ad-card">
              <h5>Most Visited Pages</h5>
              {page_stats?.length > 0 ? page_stats.slice(0,10).map((p,i) => (
                <div key={i} className="ad-page-item">
                  <span className="ad-page-lbl" title={p.page_name||p.page_url}>{p.page_name||p.page_url}</span>
                  <div className="ad-page-track">
                    <div className="ad-page-fill" style={{ width:`${(p.views/maxViews)*100}%`, background: PAGE_COLORS[i%PAGE_COLORS.length] }} />
                  </div>
                  <span className="ad-page-num">{p.views}</span>
                </div>
              )) : <Empty />}
            </div>
            <div className="ad-card">
              <h5>Least Visited Pages</h5>
              {page_stats?.length > 1 ? [...page_stats].reverse().slice(0,10).map((p,i) => (
                <div key={i} className="ad-page-item">
                  <span className="ad-page-lbl" title={p.page_name||p.page_url}>{p.page_name||p.page_url}</span>
                  <div className="ad-page-track">
                    <div className="ad-page-fill" style={{ width:`${(p.views/maxViews)*100}%`, background:'#30363d' }} />
                  </div>
                  <span className="ad-page-num">{p.views}</span>
                </div>
              )) : <Empty text="Need more pages to compare." />}
            </div>
          </div>
        </section>

        {/* ══ 5. Page Load Times ══════════════════════════════════════════════ */}
        <section>
          <SectionTitle>⏱️ Page Load Times</SectionTitle>
          <div className="ad-card">
            {page_load_times?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead>
                    <tr><th>Page</th><th>Avg Load Time</th><th>Avg Time on Page</th><th>Samples</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {page_load_times.map((p,i) => {
                      const slow = p.avg_load_ms > 3000;
                      const ok   = p.avg_load_ms < 1000;
                      return (
                        <tr key={i}>
                          <td>{p.page_name || p.page_url}</td>
                          <td style={{ fontWeight:700, color: slow ? '#f85149' : ok ? '#2ea043' : '#d29922' }}>
                            {fmtMs(p.avg_load_ms)}
                          </td>
                          <td>{fmtSec(p.avg_time_on_page)}</td>
                          <td style={{ color:'var(--muted)' }}>{p.count}</td>
                          <td>
                            <span className="ad-cnt" style={{ background: slow ? 'rgba(248,81,73,.1)' : ok ? 'rgba(46,160,67,.1)' : 'rgba(210,153,34,.1)',
                              color: slow ? '#f85149' : ok ? '#2ea043' : '#d29922' }}>
                              {slow ? '🐢 Slow' : ok ? '⚡ Fast' : '🟡 OK'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No timing data yet. Data appears after users navigate between pages." />}
          </div>
        </section>

        {/* ══ 6. Brochure Downloads ════════════════════════════════════════════ */}
        <section>
          <SectionTitle>📥 Brochure Downloads</SectionTitle>
          <div className="ad-card">
            {brochure_stats?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead>
                    <tr><th>File</th><th>Unique Users</th><th>Total Downloads</th><th>Last Downloaded</th></tr>
                  </thead>
                  <tbody>
                    {brochure_stats.map((b,i) => (
                      <tr key={i}>
                        <td style={{ fontFamily:'monospace', fontSize:'.78rem' }}>📄 {b.file_name}</td>
                        <td><span className="ad-cnt">{b.unique_downloads}</span></td>
                        <td style={{ color:'var(--muted)' }}>{b.total_downloads}</td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem' }}>
                          {b.last_downloaded ? fmtDate(b.last_downloaded) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No brochure downloads recorded yet." />}
          </div>
        </section>

        {/* ══ 7. Visitors accordion ════════════════════════════════════════════ */}
        <section>
          <SectionTitle>👥 Visitors — {visitors?.length ?? 0} unique IPs</SectionTitle>
          <input className="ad-search" placeholder="🔍  Search by IP, country, city, or page name…"
            value={search} onChange={e => setSearch(e.target.value)} />
          <div className="ad-visitors-list">
            {filteredVisitors.length > 0
              ? filteredVisitors.map((v,i) => <VisitorRow key={i} v={v} />)
              : <Empty text={search ? 'No visitors match your search.' : 'No visitors yet.'} />}
          </div>
        </section>

        {/* ══ 8. Click Activity ════════════════════════════════════════════════ */}
        <section>
          <SectionTitle>🖱️ Click Activity — Top Targets</SectionTitle>
          <div className="ad-card">
            {click_stats?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead><tr><th>#</th><th>Page</th><th>Element</th><th>Label / ID</th><th>Clicks</th></tr></thead>
                  <tbody>
                    {click_stats.map((c,i) => (
                      <tr key={i}>
                        <td style={{ color:'var(--muted)', width:32 }}>{i+1}</td>
                        <td><span style={{ color:'var(--muted)', fontSize:'.75rem' }}>{c.page_url}</span></td>
                        <td><span className="ad-tag">&lt;{c.element_tag}&gt;</span></td>
                        <td style={{ maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {c.element_text || c.element_id || <span style={{ color:'var(--muted)' }}>—</span>}
                        </td>
                        <td><span className="ad-cnt">{c.click_count}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty />}
          </div>
        </section>

        {/* ══ 9. Bot Flags ═════════════════════════════════════════════════════ */}
        <section>
          <SectionTitle>🤖 Suspicious IPs — Bot / Hacker Detection</SectionTitle>
          <div className="ad-card">
            {bot_flags?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead><tr><th>IP</th><th>Reason</th><th>Confidence</th><th>Requests</th><th>First Flagged</th><th>Last Seen</th><th>Action</th></tr></thead>
                  <tbody>
                    {bot_flags.map((b,i) => (
                      <tr key={i}>
                        <td><code style={{ fontSize:'.78rem' }}>{b.ip}</code></td>
                        <td style={{ fontSize:'.78rem' }}>{b.reason?.replace(/_/g,' ')}</td>
                        <td>{confidenceBadge(b.confidence)}</td>
                        <td><span className="ad-cnt">{b.request_count}</span></td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem' }}>{fmtDate(b.first_flagged)}</td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem' }}>{timeSince(b.last_seen)}</td>
                        <td>
                          {b.is_blocked ? (
                            <button
                              onClick={() => toggleBlock(b.ip, true)}
                              disabled={blockingIp === b.ip}
                              style={{
                                background: 'rgba(46,160,67,.15)', color: '#2ea043',
                                border: '1px solid rgba(46,160,67,.4)',
                                borderRadius: 6, padding: '.3rem .75rem',
                                fontSize: '.72rem', fontWeight: 700, cursor: 'pointer',
                                opacity: blockingIp === b.ip ? 0.5 : 1,
                                minWidth: 90,
                              }}
                            >
                              {blockingIp === b.ip ? '…' : '✓ Blocked — Unblock?'}
                            </button>
                          ) : (
                            <button
                              onClick={() => toggleBlock(b.ip, false)}
                              disabled={blockingIp === b.ip}
                              style={{
                                background: 'rgba(248,81,73,.12)', color: '#f85149',
                                border: '1px solid rgba(248,81,73,.4)',
                                borderRadius: 6, padding: '.3rem .75rem',
                                fontSize: '.72rem', fontWeight: 700, cursor: 'pointer',
                                opacity: blockingIp === b.ip ? 0.5 : 1,
                                minWidth: 90,
                              }}
                            >
                              {blockingIp === b.ip ? '…' : '⛔ Block'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No suspicious IPs detected." />}
          </div>
        </section>

        {/* ══ 10. Crash Logs ═══════════════════════════════════════════════════ */}
        <section>
          <SectionTitle>💥 Crash Logs</SectionTitle>
          <div className="ad-card">
            {crash_logs?.length > 0 ? (
              <div className="ad-tbl-wrap">
                <table className="ad-tbl">
                  <thead><tr><th>URL</th><th>Status</th><th>Error</th><th>Attacker IP</th><th>Active Users</th><th>Time</th></tr></thead>
                  <tbody>
                    {crash_logs.map((c,i) => (
                      <tr key={i}>
                        <td style={{ fontFamily:'monospace', fontSize:'.75rem', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{c.url}</td>
                        <td>
                          <span style={{ background: c.status_code>=500?'rgba(248,81,73,.1)':'rgba(210,153,34,.1)',
                            color: c.status_code>=500?'#f85149':'#d29922',
                            borderRadius:4, padding:'.1rem .4rem', fontSize:'.75rem', fontWeight:700 }}>
                            {c.status_code}
                          </span>
                        </td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem', maxWidth:160, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {c.error_type || '—'}
                        </td>
                        <td style={{ textAlign:'center' }}>{c.active_sessions}</td>
                        <td style={{ color:'var(--muted)', fontSize:'.75rem', whiteSpace:'nowrap' }}>{fmtDate(c.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty text="No crashes recorded. 🎉" />}
          </div>
        </section>

        {/* ══ 11. Permission Declined ══════════════════════════════════════════ */}
        <section>
          <SectionTitle>🚫 Permission Declined — Visitors Who Opted Out</SectionTitle>
          <div className="ad-card">

            {/* Summary bar */}
            <div className="ad-declined-summary">
              <div className="ad-declined-stat">
                <span className="ad-declined-num">{overview.declined_count ?? 0}</span>
                <span className="ad-declined-lbl">Total Sessions Declined</span>
              </div>
              <div className="ad-declined-note">
                <span>🔒</span>
                <span>
                  These visitors clicked <strong>"Decline"</strong> on the cookie banner.
                  No device info or page activity was collected for them. Only the session ID,
                  IP address, and the timestamp of their decline are recorded — the minimum
                  needed to not show the banner again.
                </span>
              </div>
            </div>

            {/* Table */}
            {declined_sessions?.length > 0 ? (
              <div className="ad-tbl-wrap" style={{ marginTop:'1rem' }}>
                <table className="ad-tbl">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Session ID (partial)</th>
                      <th>IP Address</th>
                      <th>Declined On</th>
                      <th>Last Seen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {declined_sessions.map((d,i) => (
                      <tr key={i}>
                        <td style={{ color:'var(--muted)', width:32 }}>{i+1}</td>
                        <td>
                          <code style={{ fontSize:'.78rem', color:'var(--muted)' }}>
                            {d.session_id}
                          </code>
                        </td>
                        <td>
                          <code style={{ fontSize:'.78rem', color:'var(--text)' }}>
                            {d.ip}
                          </code>
                        </td>
                        <td style={{ fontSize:'.75rem', color:'var(--muted)' }}>
                          {fmtDate(d.first_seen)}
                        </td>
                        <td style={{ fontSize:'.75rem', color:'var(--muted)' }}>
                          {fmtDate(d.last_seen)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="ad-declined-empty">
                <span style={{ fontSize:'2rem' }}>✅</span>
                <p>No visitors have declined tracking yet.</p>
                <small>This section will populate when someone clicks "Decline" on the cookie banner.</small>
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}