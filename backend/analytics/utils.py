"""
analytics/utils.py
──────────────────
Three helper modules used by views.py:
  1. get_geo(ip)      → dict with country/region/city (cached in GeoLocation)
  2. parse_device(ua) → dict with device_type/browser/os
  3. check_bot(ip,ua) → None or (reason, confidence) tuple
"""

import re
import requests
from django.utils import timezone
from datetime import timedelta

# Lazy import to avoid circular at module load
def _models():
    from .models import GeoLocation, BotFlag, PageView
    return GeoLocation, BotFlag, PageView


# ══════════════════════════════════════════════════════════════
# 1. GEO LOOKUP
# ══════════════════════════════════════════════════════════════

# Private / local IP ranges — never send to geo API
_PRIVATE_PREFIXES = ('127.', '10.', '192.168.', '::1', 'localhost')

def get_geo(ip):
    """
    Returns dict: { country, country_code, region, city, isp, latitude, longitude }
    Uses GeoLocation table as cache — only calls ip-api.com once per new IP.
    Returns empty dict for local/private IPs.
    """
    if not ip:
        return {}

    # Skip private IPs
    if any(ip.startswith(p) for p in _PRIVATE_PREFIXES):
        return {}

    GeoLocation, _, _ = _models()

    # Check cache first
    try:
        cached = GeoLocation.objects.get(ip=ip)
        if cached.is_local:
            return {}
        return {
            'country':      cached.country,
            'country_code': cached.country_code,
            'region':       cached.region,
            'city':         cached.city,
            'isp':          cached.isp,
            'latitude':     cached.latitude,
            'longitude':    cached.longitude,
        }
    except GeoLocation.DoesNotExist:
        pass

    # Not cached — call ip-api.com (free, no key, 45 req/min)
    try:
        resp = requests.get(
            f'http://ip-api.com/json/{ip}',
            params={'fields': 'status,country,countryCode,regionName,city,isp,lat,lon'},
            timeout=3,
        )
        d = resp.json()

        if d.get('status') == 'success':
            GeoLocation.objects.create(
                ip=ip,
                country=d.get('country', ''),
                country_code=d.get('countryCode', ''),
                region=d.get('regionName', ''),
                city=d.get('city', ''),
                isp=d.get('isp', ''),
                latitude=d.get('lat'),
                longitude=d.get('lon'),
                is_local=False,
            )
            return {
                'country':      d.get('country', ''),
                'country_code': d.get('countryCode', ''),
                'region':       d.get('regionName', ''),
                'city':         d.get('city', ''),
                'isp':          d.get('isp', ''),
                'latitude':     d.get('lat'),
                'longitude':    d.get('lon'),
            }
        else:
            # API returned fail — cache as local to avoid hammering
            GeoLocation.objects.create(ip=ip, is_local=True)
            return {}

    except Exception:
        # Network error / timeout — don't crash the tracking endpoint
        return {}


# ══════════════════════════════════════════════════════════════
# 2. DEVICE / BROWSER / OS PARSER
# ══════════════════════════════════════════════════════════════

def parse_device(user_agent_string):
    """
    Parses User-Agent string using the `user-agents` library.
    Returns dict: { device_type, browser, os }
    Falls back to regex if library not installed.
    """
    if not user_agent_string:
        return {'device_type': 'unknown', 'browser': '', 'os': ''}

    try:
        import user_agents
        ua = user_agents.parse(user_agent_string)

        if ua.is_tablet:
            device_type = 'tablet'
        elif ua.is_mobile:
            device_type = 'mobile'
        elif ua.is_pc:
            device_type = 'desktop'
        else:
            device_type = 'unknown'

        browser = ua.browser.family or ''
        os      = ua.os.family or ''

        # Clean up "Other" fallbacks
        if browser == 'Other': browser = ''
        if os      == 'Other': os      = ''

        return {'device_type': device_type, 'browser': browser, 'os': os}

    except ImportError:
        # Fallback regex if user-agents not installed
        ua = user_agent_string.lower()
        if any(x in ua for x in ['ipad', 'tablet', 'kindle']):
            device_type = 'tablet'
        elif any(x in ua for x in ['mobile', 'android', 'iphone']):
            device_type = 'mobile'
        else:
            device_type = 'desktop'
        return {'device_type': device_type, 'browser': '', 'os': ''}


# ══════════════════════════════════════════════════════════════
# 3. BOT DETECTION
# ══════════════════════════════════════════════════════════════

# Search-engine / social crawlers: flagged as bots (so they don't pollute visitor
# stats) but NEVER blocked, otherwise SEO and link previews break.
_SEARCH_ENGINE_UA = [
    'googlebot', 'google-inspectiontool', 'adsbot-google', 'bingbot', 'bingpreview',
    'duckduckbot', 'baiduspider', 'yandexbot', 'slurp', 'applebot', 'facebot',
    'facebookexternalhit', 'twitterbot', 'linkedinbot', 'whatsapp', 'telegrambot',
    'ia_archiver',
]

# Hacking / scanning tools: blocked automatically on first sight.
_ATTACK_TOOL_UA = [
    'sqlmap', 'nmap', 'masscan', 'zgrab', 'nuclei', 'nikto', 'acunetix', 'wpscan',
    'dirbuster', 'gobuster', 'ffuf', 'hydra', 'havij', 'netsparker', 'w3af',
    'openvas', 'nessus', 'burpcollaborator', 'jaeles', 'dirsearch',
]

# Generic scripts / libraries: flagged only (could be a developer or a monitoring tool).
_GENERIC_BOT_UA = [
    'python-requests', 'python-urllib', 'curl/', 'wget/', 'scrapy', 'httpclient',
    'java/', 'go-http-client', 'libwww-perl', 'lwp-trivial', 'okhttp',
    'apache-httpclient', 'aiohttp', 'httpx', 'node-fetch', 'axios/', 'headlesschrome',
    'phantomjs', 'bot', 'spider', 'crawler',
]

BOT_RATE_WINDOW   = 60    # seconds
BOT_RATE_LIMIT    = 30    # page views in window -> flag as bot (flag only)
BOT_RATE_EXTREME  = 120   # page views in window -> temporary automatic block
AUTO_BLOCK_MINUTES = 60   # length of an automatic rate block

# IPs that must never be auto-blocked (this server, local networks)
_SAFE_PREFIXES = ('127.', '10.', '192.168.', '172.16.', '172.17.', '172.18.', '172.19.',
                  '172.2', '172.30.', '172.31.', '::1', 'fe80', 'fc', 'fd')


def _own_ips():
    from django.conf import settings
    return {h for h in getattr(settings, 'ALLOWED_HOSTS', []) if h and h[0].isdigit()}


def is_safe_ip(ip):
    """True for local/private IPs and this server's own IPs - never auto-block these."""
    return (not ip) or ip.startswith(_SAFE_PREFIXES) or ip in _own_ips()


def check_bot(ip, user_agent_string, extra_views=0):
    """
    Returns (reason, confidence) if the visitor looks automated, else None.
      attack tool UA      -> ('attack_tool', 'high')        auto-blocked
      search engine UA    -> ('search_engine', 'low')       flagged, never blocked
      no / generic bot UA -> ('no_user_agent' / 'known_bot_ua', 'high')   flagged
      30+ page views/min  -> ('too_fast', 'high')           flagged
    The rate is counted from the database, so it is correct across several
    gunicorn workers, survives restarts and needs no in-memory state.
    `extra_views` = number of page views about to be saved in the same request.
    """
    if not ip:
        return None

    ua_lower = (user_agent_string or '').lower().strip()

    if not ua_lower:
        return ('no_user_agent', 'high')
    if any(p in ua_lower for p in _ATTACK_TOOL_UA):
        return ('attack_tool', 'high')
    if any(p in ua_lower for p in _SEARCH_ENGINE_UA):
        return ('search_engine', 'low')
    if any(p in ua_lower for p in _GENERIC_BOT_UA):
        return ('known_bot_ua', 'high')

    try:
        _, _, PageView = _models()
        since = timezone.now() - timedelta(seconds=BOT_RATE_WINDOW)
        recent = PageView.objects.filter(ip=ip, timestamp__gte=since).count() + max(extra_views, 1)
        if recent >= BOT_RATE_EXTREME:
            return ('too_fast_extreme', 'high')
        if recent >= BOT_RATE_LIMIT:
            return ('too_fast', 'high')
    except Exception:
        pass
    return None


def flag_bot(ip, reason, confidence):
    """
    Creates/updates the BotFlag row for this IP and applies the automatic blocking policy:
      - attack tools            -> blocked until an admin unblocks
      - extreme request rate    -> blocked for AUTO_BLOCK_MINUTES, then lifted automatically
      - everything else         -> flagged only
    Safe IPs (this server / private networks) and search engines are never blocked.
    """
    _, BotFlag, _ = _models()
    block_until = None
    do_block = False
    if reason == 'attack_tool':
        do_block = True
    elif reason == 'too_fast_extreme':
        do_block = True
        block_until = timezone.now() + timedelta(minutes=AUTO_BLOCK_MINUTES)
        reason = 'too_fast'
    if reason == 'search_engine' or is_safe_ip(ip):
        do_block = False

    try:
        flag, created = BotFlag.objects.get_or_create(
            ip=ip,
            defaults={'reason': reason, 'confidence': confidence, 'request_count': 1},
        )
        conf_rank = {'low': 0, 'medium': 1, 'high': 2}
        fields = ['request_count', 'last_seen']
        if not created:
            flag.request_count += 1
            if conf_rank.get(confidence, 0) >= conf_rank.get(flag.confidence, 0):
                flag.confidence, flag.reason = confidence, reason
                fields += ['confidence', 'reason']
        if do_block and not flag.is_blocked:
            flag.is_blocked, flag.blocked_until, flag.auto_blocked = True, block_until, True
            fields += ['is_blocked', 'blocked_until', 'auto_blocked']
            from django.core.cache import cache
            cache.delete('blocked_ips_v1')
        if created:
            if do_block:
                flag.save()
        else:
            flag.save(update_fields=list(dict.fromkeys(fields)))
    except Exception:
        pass  # never crash tracking for bot flagging
