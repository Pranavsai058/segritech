import hmac
import json
import logging
from functools import wraps
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Count, F, Min, Max, Avg
from django.db.models.functions import TruncDate
from django.utils import timezone
from datetime import timedelta
from decouple import config

logger = logging.getLogger(__name__)

from .models import (
    PageView, ClickEvent, Session,
    GeoLocation, BotFlag, PageTiming, BrochureDownload, CrashLog,
)
from .utils import get_geo, parse_device, check_bot, flag_bot


def load_object(request):
    """JSON body that must be an object; anything else is treated as bad JSON."""
    data = json.loads(request.body)
    if not isinstance(data, dict):
        raise ValueError('JSON body must be an object')
    return data


def reject_bad_input(view):
    """Wrong field types from clients give a 400 instead of a 500."""
    @wraps(view)
    def wrapper(request, *args, **kwargs):
        try:
            return view(request, *args, **kwargs)
        except (AttributeError, TypeError, ValueError, KeyError):
            logger.warning('Bad input to %s', view.__name__, exc_info=True)
            return JsonResponse({'error': 'Invalid data'}, status=400)
    return wrapper


# ──────────────────────────────────────────────────────────────────
# HELPERS
# ──────────────────────────────────────────────────────────────────

def get_client_ip(request):
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        return x_forwarded_for.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def is_authorised(request):
    token = (
        request.headers.get('X-Analytics-Token')
        or request.GET.get('token', '')
    )
    expected = config('ANALYTICS_TOKEN', default='')
    return bool(expected) and hmac.compare_digest(str(token), str(expected))


# ──────────────────────────────────────────────────────────────────
# TRACKING ENDPOINTS
# ──────────────────────────────────────────────────────────────────

@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_view(request):
    """
    POST /analytics/track/view/
    Now also: parses device info, looks up geo, checks for bots.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)

    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id = data.get('session_id', '').strip()
    page_url   = data.get('page_url', '').strip()
    if not session_id or not page_url:
        return JsonResponse({'error': 'session_id and page_url are required'}, status=400)

    ip         = get_client_ip(request)
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    page_name  = data.get('page_name', '').strip()
    referrer   = data.get('referrer', '').strip()[:500]

    # ── Device parsing ────────────────────────────────────────────
    device_info = parse_device(user_agent)

    # ── Bot detection (before geo, so bots don't cost an external lookup) ──
    bot_result = check_bot(ip, user_agent)
    if bot_result:
        flag_bot(ip, *bot_result)
        # Still record the view but mark it — bots are real traffic data

    # ── Geo lookup (uses cache) ───────────────────────────────────
    geo = get_geo(ip)

    # ── Save page view ────────────────────────────────────────────
    PageView.objects.create(
        session_id  = session_id,
        ip          = ip,
        page_url    = page_url,
        page_name   = page_name,
        user_agent  = user_agent,
        referrer    = referrer,
        device_type = device_info.get('device_type', 'unknown'),
        browser     = device_info.get('browser', ''),
        os          = device_info.get('os', ''),
        country     = geo.get('country', ''),
        region      = geo.get('region', ''),
        city        = geo.get('city', ''),
    )

    # ── Create or update session ──────────────────────────────────
    session, created = Session.objects.get_or_create(
        session_id=session_id,
        defaults={
            'ip':          ip,
            'user_agent':  user_agent,
            'page_count':  1,
            'is_returning': False,
            'device_type': device_info.get('device_type', 'unknown'),
            'browser':     device_info.get('browser', ''),
            'os':          device_info.get('os', ''),
            'country':     geo.get('country', ''),
            'region':      geo.get('region', ''),
            'city':        geo.get('city', ''),
        },
    )
    if not created:
        Session.objects.filter(session_id=session_id).update(
            page_count=F('page_count') + 1,
            last_seen=timezone.now(),
        )
    else:
        has_prior = Session.objects.filter(ip=ip).exclude(session_id=session_id).exists()
        if has_prior:
            Session.objects.filter(session_id=session_id).update(is_returning=True)

    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_click(request):
    """POST /analytics/track/click/"""
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)

    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id = data.get('session_id', '').strip()
    if not session_id:
        return JsonResponse({'error': 'session_id is required'}, status=400)

    ip = get_client_ip(request)
    ClickEvent.objects.create(
        session_id    = session_id,
        ip            = ip,
        page_url      = data.get('page_url', '').strip()[:500],
        element_tag   = data.get('element_tag', '').strip()[:50],
        element_text  = data.get('element_text', '').strip()[:200],
        element_id    = data.get('element_id', '').strip()[:200],
        element_class = data.get('element_class', '').strip()[:300],
        x_pct         = data.get('x_pct'),
        y_pct         = data.get('y_pct'),
    )
    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_timing(request):
    """
    POST /analytics/track/timing/
    Body: { session_id, page_url, page_name, load_time_ms, time_on_page_sec }
    Sent by frontend on every route change (records timing of previous page).
    Also updates PageView row with timing data.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)

    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id = data.get('session_id', '').strip()
    if not session_id:
        return JsonResponse({'error': 'session_id is required'}, status=400)

    ip               = get_client_ip(request)
    page_url         = data.get('page_url', '').strip()[:500]
    page_name        = data.get('page_name', '').strip()
    load_time_ms     = data.get('load_time_ms')
    time_on_page_sec = data.get('time_on_page_sec')

    # Sanity check — reject absurd values
    if load_time_ms     and (load_time_ms     < 0 or load_time_ms     > 120_000): load_time_ms = None
    if time_on_page_sec and (time_on_page_sec < 0 or time_on_page_sec > 86_400):  time_on_page_sec = None

    # Save to PageTiming
    PageTiming.objects.create(
        session_id       = session_id,
        ip               = ip,
        page_url         = page_url,
        page_name        = page_name,
        load_time_ms     = load_time_ms,
        time_on_page_sec = time_on_page_sec,
    )

    # Also back-fill the most recent PageView for this session+url
    PageView.objects.filter(
        session_id=session_id,
        page_url=page_url,
    ).order_by('-timestamp').first() and PageView.objects.filter(
        session_id=session_id,
        page_url=page_url,
    ).order_by('-timestamp').update(
        load_time_ms=load_time_ms,
        time_on_page_sec=time_on_page_sec,
    )

    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_download(request):
    """
    POST /analytics/track/download/
    Body: { session_id, file_url, file_name, page_url }
    Fired when a .pdf link is clicked on the frontend.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)

    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id = data.get('session_id', '').strip()
    if not session_id:
        return JsonResponse({'error': 'session_id is required'}, status=400)

    ip        = get_client_ip(request)
    file_url  = data.get('file_url',  '').strip()[:500]
    file_name = data.get('file_name', '').strip()[:255]
    page_url  = data.get('page_url',  '').strip()[:500]

    if not file_name and file_url:
        file_name = file_url.split('/')[-1]

    BrochureDownload.objects.create(
        session_id = session_id,
        ip         = ip,
        file_name  = file_name,
        file_url   = file_url,
        page_url   = page_url,
    )
    return JsonResponse({'success': True})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_decline(request):
    """
    POST /analytics/track/decline/
    Called when user clicks 'Decline' on cookie banner.
    Records a minimal Session marked consent_declined=True.
    IP is stored (needed to show who declined); no user_agent,
    page views, or click activity are ever recorded for them.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)

    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id = data.get('session_id', '').strip()
    if not session_id:
        return JsonResponse({'error': 'session_id required'}, status=400)

    ip = get_client_ip(request)

    Session.objects.get_or_create(
        session_id=session_id,
        defaults={
            'ip':               ip,
            'user_agent':       '',
            'page_count':       0,
            'is_returning':     False,
            'consent_declined': True,
        }
    )
    return JsonResponse({'success': True})


# ──────────────────────────────────────────────────────────────────
# DASHBOARD DATA — complete V2 response
# ──────────────────────────────────────────────────────────────────

@require_http_methods(["GET"])
def dashboard_data(request):
    if not is_authorised(request):
        return JsonResponse({'error': 'Unauthorised'}, status=401)

    now             = timezone.now()
    today_start     = now.replace(hour=0, minute=0, second=0, microsecond=0)
    thirty_days_ago = now - timedelta(days=30)

    # ── Overview ──────────────────────────────────────────────────
    unique_visitors   = PageView.objects.exclude(ip=None).values('ip').distinct().count()
    total_views       = PageView.objects.count()
    total_clicks      = ClickEvent.objects.count()
    views_today       = PageView.objects.filter(timestamp__gte=today_start).count()
    returning_count   = Session.objects.filter(is_returning=True).count()
    new_today         = Session.objects.filter(first_seen__gte=today_start).count()
    declined_count    = Session.objects.filter(consent_declined=True).count()
    bot_count         = BotFlag.objects.count()
    total_crashes     = CrashLog.objects.count()

    # Unique brochure downloads = distinct (ip, file_name) pairs
    total_downloads = (
        BrochureDownload.objects
        .exclude(ip=None)
        .values('ip', 'file_name')
        .distinct()
        .count()
    )

    # ── Daily trend — views + unique visitors per day ──────────────
    daily_views = {
        row['date']: row['views']
        for row in PageView.objects
        .filter(timestamp__gte=thirty_days_ago)
        .annotate(date=TruncDate('timestamp'))
        .values('date')
        .annotate(views=Count('id'))
        .values('date', 'views')
    }
    daily_unique = {
        row['date']: row['unique']
        for row in PageView.objects
        .filter(timestamp__gte=thirty_days_ago)
        .exclude(ip=None)
        .annotate(date=TruncDate('timestamp'))
        .values('date')
        .annotate(unique=Count('ip', distinct=True))
        .values('date', 'unique')
    }
    all_dates = sorted(set(list(daily_views.keys()) + list(daily_unique.keys())))
    daily_trend = [
        {
            'date':            str(d),
            'views':           daily_views.get(d, 0),
            'unique_visitors': daily_unique.get(d, 0),
        }
        for d in all_dates
    ]

    # ── Page popularity ───────────────────────────────────────────
    page_stats = list(
        PageView.objects
        .values('page_url', 'page_name')
        .annotate(views=Count('id'))
        .order_by('-views')[:20]
    )

    # ── Device breakdown ──────────────────────────────────────────
    device_breakdown = list(
        PageView.objects
        .exclude(device_type='unknown')
        .values('device_type')
        .annotate(count=Count('id'))
        .order_by('-count')
    )

    # ── Geo breakdown ─────────────────────────────────────────────
    geo_breakdown = list(
        PageView.objects
        .exclude(country='')
        .values('country', 'region', 'city')
        .annotate(count=Count('id'))
        .order_by('-count')[:30]
    )

    # ── Page load times (avg per page) ────────────────────────────
    page_load_times = list(
        PageTiming.objects
        .exclude(load_time_ms=None)
        .values('page_url', 'page_name')
        .annotate(
            avg_load_ms=Avg('load_time_ms'),
            avg_time_on_page=Avg('time_on_page_sec'),
            count=Count('id'),
        )
        .order_by('-avg_load_ms')[:20]
    )
    for row in page_load_times:
        row['avg_load_ms']      = round(row['avg_load_ms'] or 0)
        row['avg_time_on_page'] = round(row['avg_time_on_page'] or 0)

    # ── Brochure stats (unique downloads per file) ────────────────
    brochure_stats = list(
        BrochureDownload.objects
        .values('file_name')
        .annotate(
            unique_downloads=Count('ip', distinct=True),
            total_downloads=Count('id'),
            last_downloaded=Max('timestamp'),
        )
        .order_by('-unique_downloads')
    )
    for row in brochure_stats:
        row['last_downloaded'] = row['last_downloaded'].isoformat() if row['last_downloaded'] else None

    # ── Crash logs ────────────────────────────────────────────────
    crash_logs = list(
        CrashLog.objects
        .values('url', 'status_code', 'error_type', 'ip', 'active_sessions', 'timestamp')
        .order_by('-timestamp')[:50]
    )
    for row in crash_logs:
        row['timestamp'] = row['timestamp'].isoformat()

    # ── Bot flags ─────────────────────────────────────────────────
    bot_flags = list(
        BotFlag.objects
        .values('ip', 'reason', 'confidence', 'request_count', 'first_flagged', 'last_seen', 'is_blocked')
        .order_by('-request_count')[:30]
    )
    for row in bot_flags:
        row['first_flagged'] = row['first_flagged'].isoformat()
        row['last_seen']     = row['last_seen'].isoformat()

    # ── Declined visitors (session id, ip, timestamps only) ────────
    declined_sessions = list(
        Session.objects
        .filter(consent_declined=True)
        .values('session_id', 'ip', 'first_seen', 'last_seen')
        .order_by('-first_seen')[:20]
    )
    for row in declined_sessions:
        row['session_id'] = row['session_id'][:12] + '…'
        row['ip']          = row['ip'] or '—'
        row['first_seen'] = row['first_seen'].isoformat()
        row['last_seen']  = row['last_seen'].isoformat()

    # ── Visitors grouped by IP (accordion) ────────────────────────
    ip_aggregates = list(
        PageView.objects
        .exclude(ip=None)
        .values('ip')
        .annotate(
            total_pages=Count('id'),
            first_seen=Min('timestamp'),
            last_seen=Max('timestamp'),
        )
        .order_by('-last_seen')[:60]
    )

    visitors = []
    if ip_aggregates:
        ip_list = [r['ip'] for r in ip_aggregates]

        click_counts   = dict(ClickEvent.objects.filter(ip__in=ip_list).values('ip').annotate(cnt=Count('id')).values_list('ip','cnt'))
        session_counts = dict(Session.objects.filter(ip__in=ip_list).values('ip').annotate(cnt=Count('session_id')).values_list('ip','cnt'))
        returning_ips  = set(Session.objects.filter(ip__in=ip_list, is_returning=True).values_list('ip', flat=True).distinct())
        bot_ips        = set(BotFlag.objects.filter(ip__in=ip_list).values_list('ip', flat=True))

        # Session info per IP (device, browser, os, country, city, duration)
        # Also build a full per-session list for the Session Details table.
        session_info = {}
        sessions_by_ip = {}
        for s in Session.objects.filter(ip__in=ip_list).order_by('-last_seen'):
            if s.ip not in session_info:
                session_info[s.ip] = {
                    'device_type':      s.device_type,
                    'browser':          s.browser,
                    'os':               s.os,
                    'country':          s.country,
                    'region':           s.region,
                    'city':             s.city,
                    'duration_seconds': s.duration_seconds,
                }
            # Duration fallback: if sendBeacon didn't fire, estimate from timestamps
            duration = s.duration_seconds
            if not duration and s.page_count > 1:
                delta = (s.last_seen - s.first_seen).total_seconds()
                if 1 < delta < 86400:
                    duration = int(delta)

            sessions_by_ip.setdefault(s.ip, []).append({
                'session_id':       s.session_id,
                'first_seen':       s.first_seen.isoformat(),
                'last_seen':        s.last_seen.isoformat(),
                'duration_seconds': duration,
                'page_count':       s.page_count,
                'is_returning':     s.is_returning,
            })

        # Pages per IP
        pages_by_ip = {}
        for p in PageView.objects.filter(ip__in=ip_list).order_by('-timestamp').values(
            'ip','page_name','page_url','timestamp','load_time_ms','time_on_page_sec'
        ):
            pages_by_ip.setdefault(p['ip'], []).append(p)

        # Clicks per IP
        clicks_by_ip = {}
        for c in ClickEvent.objects.filter(ip__in=ip_list).order_by('-timestamp').values(
            'ip','element_tag','element_text','element_id','page_url','timestamp'
        ):
            clicks_by_ip.setdefault(c['ip'], []).append(c)

        # Downloads per IP (grouped: file_name → count + timestamps)
        downloads_by_ip = {}
        for d in BrochureDownload.objects.filter(ip__in=ip_list).order_by('-timestamp').values(
            'ip','file_name','file_url','timestamp'
        ):
            ip_dl = downloads_by_ip.setdefault(d['ip'], {})
            fn    = d['file_name']
            if fn not in ip_dl:
                ip_dl[fn] = {'file_name': fn, 'file_url': d['file_url'], 'count': 0, 'timestamps': []}
            ip_dl[fn]['count'] += 1
            ip_dl[fn]['timestamps'].append(d['timestamp'].isoformat())

        for row in ip_aggregates:
            ip = row['ip']
            si = session_info.get(ip, {})
            pages  = pages_by_ip.get(ip, [])[:25]
            clicks = clicks_by_ip.get(ip, [])[:25]
            dl_map = downloads_by_ip.get(ip, {})

            visitors.append({
                'ip':              ip,
                'total_pages':     row['total_pages'],
                'total_clicks':    click_counts.get(ip, 0),
                'session_count':   session_counts.get(ip, 1),
                'is_returning':    ip in returning_ips,
                'is_bot':          ip in bot_ips,
                'first_seen':      row['first_seen'].isoformat(),
                'last_seen':       row['last_seen'].isoformat(),
                'device_type':     si.get('device_type', 'unknown'),
                'browser':         si.get('browser', ''),
                'os':              si.get('os', ''),
                'country':         si.get('country', ''),
                'region':          si.get('region', ''),
                'city':            si.get('city', ''),
                'duration_seconds':si.get('duration_seconds'),
                'pages': [
                    {
                        'page_name':       p['page_name'],
                        'page_url':        p['page_url'],
                        'timestamp':       p['timestamp'].isoformat(),
                        'load_time_ms':    p['load_time_ms'],
                        'time_on_page_sec':p['time_on_page_sec'],
                    }
                    for p in pages
                ],
                'clicks': [
                    {
                        'element_tag':  c['element_tag'],
                        'element_text': c['element_text'],
                        'element_id':   c['element_id'],
                        'page_url':     c['page_url'],
                        'timestamp':    c['timestamp'].isoformat(),
                    }
                    for c in clicks
                ],
                'downloads': list(dl_map.values()),
                'sessions':  sessions_by_ip.get(ip, [])[:10],
            })

    # ── Top click targets ─────────────────────────────────────────
    click_stats = list(
        ClickEvent.objects
        .values('page_url', 'element_tag', 'element_text', 'element_id')
        .annotate(click_count=Count('id'))
        .order_by('-click_count')[:30]
    )

    return JsonResponse({
        'overview': {
            'unique_visitors':  unique_visitors,
            'total_views':      total_views,
            'total_clicks':     total_clicks,
            'views_today':      views_today,
            'returning_count':  returning_count,
            'new_today':        new_today,
            'total_downloads':  total_downloads,
            'total_crashes':    total_crashes,
            'bot_count':        bot_count,
            'declined_count':   declined_count,
        },
        'daily_trend':      daily_trend,
        'page_stats':       page_stats,
        'device_breakdown': device_breakdown,
        'geo_breakdown':    geo_breakdown,
        'page_load_times':  page_load_times,
        'brochure_stats':   brochure_stats,
        'crash_logs':       crash_logs,
        'bot_flags':        bot_flags,
        'declined_sessions':declined_sessions,
        'visitors':         visitors,
        'click_stats':      click_stats,
    })


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_session_end(request):
    """
    POST /analytics/track/session-end/
    Called via sendBeacon on tab close.
    Updates Session.duration_seconds for this session.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)
    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    session_id       = data.get('session_id', '').strip()
    duration_seconds = data.get('duration_seconds')

    if session_id and duration_seconds and 0 < int(duration_seconds) < 86400:
        Session.objects.filter(session_id=session_id).update(
            duration_seconds=int(duration_seconds)
        )
    return JsonResponse({'success': True})

# ── Load threshold — frontend switches to batch mode above this ───────────────
BATCH_MODE_THRESHOLD = 230   # concurrent sessions

# ── ADD THESE TWO FUNCTIONS AT THE BOTTOM OF analytics/views.py ──────────────

@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def block_ip(request):
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)
    if not is_authorised(request):
        return JsonResponse({"error": "Unauthorised"}, status=401)
    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    ip = data.get("ip", "").strip()
    if not ip:
        return JsonResponse({"error": "ip required"}, status=400)

    from .utils import is_safe_ip
    if ip == get_client_ip(request) or is_safe_ip(ip):
        return JsonResponse({"error": "You can't block your own IP, this server, or a private network address."}, status=400)

    flag, _ = BotFlag.objects.get_or_create(
        ip=ip,
        defaults={"reason": "scanner", "confidence": "high", "request_count": 1},
    )
    flag.is_blocked = True
    flag.blocked_until = None      # manual block = until you unblock
    flag.auto_blocked = False
    flag.save(update_fields=["is_blocked", "blocked_until", "auto_blocked"])
    from django.core.cache import cache
    cache.delete("blocked_ips_v1")
    return JsonResponse({"success": True, "ip": ip, "blocked": True})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def unblock_ip(request):
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)
    if not is_authorised(request):
        return JsonResponse({"error": "Unauthorised"}, status=401)
    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    ip = data.get("ip", "").strip()
    if not ip:
        return JsonResponse({"error": "ip required"}, status=400)

    updated = BotFlag.objects.filter(ip=ip).update(is_blocked=False, blocked_until=None, auto_blocked=False)
    from django.core.cache import cache
    cache.delete("blocked_ips_v1")
    return JsonResponse({"success": True, "ip": ip, "blocked": False, "updated": updated})


@csrf_exempt
@require_http_methods(["POST", "OPTIONS"])
@reject_bad_input
def track_batch(request):
    """
    POST /analytics/track/batch/
    Body: { events: [ { type, ...data }, ... ] }
    Called by frontend every 10s when batch_mode is active (load >= 230 users).
    Processes up to 50 events per call to prevent abuse.
    """
    if request.method == "OPTIONS":
        return JsonResponse({}, status=200)
    try:
        data = load_object(request)
    except (json.JSONDecodeError, ValueError):
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    events     = data.get('events', [])[:50]
    ip         = get_client_ip(request)
    user_agent = request.META.get('HTTP_USER_AGENT', '')
    device_info = parse_device(user_agent)

    # Bot detection also applies in batch mode (previously skipped entirely)
    n_views = sum(1 for e in events if isinstance(e, dict) and e.get('type') == 'view')
    bot_result = check_bot(ip, user_agent, extra_views=n_views)
    if bot_result:
        flag_bot(ip, *bot_result)

    geo         = get_geo(ip)

    views_to_create   = []
    clicks_to_create  = []
    timings_to_create = []

    for event in events:
        session_id = event.get('session_id', '').strip()
        if not session_id:
            continue
        etype = event.get('type', '')

        if etype == 'view' and event.get('page_url'):
            views_to_create.append(PageView(
                session_id=session_id, ip=ip,
                page_url=event.get('page_url', '')[:500],
                page_name=event.get('page_name', '')[:100],
                user_agent=user_agent,
                referrer=event.get('referrer', '')[:500],
                device_type=device_info.get('device_type', 'unknown'),
                browser=device_info.get('browser', ''),
                os=device_info.get('os', ''),
                country=geo.get('country', ''),
                region=geo.get('region', ''),
                city=geo.get('city', ''),
            ))
        elif etype == 'click':
            clicks_to_create.append(ClickEvent(
                session_id=session_id, ip=ip,
                page_url=event.get('page_url', '')[:500],
                element_tag=event.get('element_tag', '')[:50],
                element_text=event.get('element_text', '')[:200],
                element_id=event.get('element_id', '')[:200],
                element_class=event.get('element_class', '')[:300],
                x_pct=event.get('x_pct'), y_pct=event.get('y_pct'),
            ))
        elif etype == 'timing':
            load_ms  = event.get('load_time_ms')
            time_sec = event.get('time_on_page_sec')
            if load_ms  and not (0 < load_ms  < 120000): load_ms  = None
            if time_sec and not (0 < time_sec < 3600):   time_sec = None
            timings_to_create.append(PageTiming(
                session_id=session_id, ip=ip,
                page_url=event.get('page_url', '')[:500],
                page_name=event.get('page_name', '')[:100],
                load_time_ms=load_ms, time_on_page_sec=time_sec,
            ))

    if views_to_create:   PageView.objects.bulk_create(views_to_create,   ignore_conflicts=True)
    if clicks_to_create:  ClickEvent.objects.bulk_create(clicks_to_create, ignore_conflicts=True)
    if timings_to_create: PageTiming.objects.bulk_create(timings_to_create, ignore_conflicts=True)

    # ── Update Session rows ─────────────────────────────────────────
    # Bug fix: this used to only bump `last_seen` for every session_id in the
    # batch, but never touched `page_count` — so any view tracked while the
    # site was in batch mode (high traffic) was saved as a PageView row but
    # never counted on the Session, making Session.page_count (and anything
    # reading it, e.g. the Session Details table) undercount.
    view_counts_by_session = {}
    for v in views_to_create:
        view_counts_by_session[v.session_id] = view_counts_by_session.get(v.session_id, 0) + 1

    session_ids = list({e.get('session_id') for e in events if e.get('session_id')})
    if session_ids:
        existing_ids = set(
            Session.objects.filter(session_id__in=session_ids).values_list('session_id', flat=True)
        )

        # Sessions already present: bump page_count by however many views arrived in this batch
        for sid in existing_ids:
            inc = view_counts_by_session.get(sid, 0)
            if inc:
                Session.objects.filter(session_id=sid).update(
                    page_count=F('page_count') + inc,
                    last_seen=timezone.now(),
                )
            else:
                Session.objects.filter(session_id=sid).update(last_seen=timezone.now())

        # Sessions that don't exist yet (e.g. very first page arrived while
        # already in batch mode) — create them with the correct starting count
        for sid in (set(session_ids) - existing_ids):
            inc = view_counts_by_session.get(sid, 1) or 1
            has_prior = Session.objects.filter(ip=ip).exists()
            Session.objects.get_or_create(
                session_id=sid,
                defaults={
                    'ip':           ip,
                    'user_agent':   user_agent,
                    'page_count':   inc,
                    'is_returning': has_prior,
                    'device_type':  device_info.get('device_type', 'unknown'),
                    'browser':      device_info.get('browser', ''),
                    'os':           device_info.get('os', ''),
                    'country':      geo.get('country', ''),
                    'region':       geo.get('region', ''),
                    'city':         geo.get('city', ''),
                },
            )

    return JsonResponse({'success': True, 'processed': len(views_to_create) + len(clicks_to_create) + len(timings_to_create)})


@require_http_methods(["GET"])
def ping(request):
    """
    GET /analytics/ping/
    Lightweight endpoint — no joins, responds in <5ms even under heavy load.
    Returns active session count + whether frontend should use batch mode.
    """
    try:
        five_min_ago    = timezone.now() - timedelta(minutes=5)
        active_sessions = Session.objects.filter(
            last_seen__gte=five_min_ago, consent_declined=False,
        ).count()
    except Exception:
        active_sessions = 0
    return JsonResponse({
        'status':          'ok',
        'active_sessions': active_sessions,
        'batch_mode':      active_sessions >= 230,
        'capacity_pct':    round((active_sessions / 500) * 100, 1),
    })