"""
analytics/middleware.py
"""
import traceback
from django.utils import timezone
from datetime import timedelta
from django.core.mail import send_mail
from django.conf import settings

CAPACITY_WARN_THRESHOLD = 450   # sessions — send warning email
CAPACITY_MAX            = 500   # known max concurrent users


class BlockedIPMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        ip = self._get_ip(request)
        if ip and self._is_blocked(ip):
            from django.http import JsonResponse
            return JsonResponse({'error': 'Access denied.'}, status=403)
        return self.get_response(request)

    def _get_ip(self, request):
        xff = request.META.get('HTTP_X_FORWARDED_FOR')
        return xff.split(',')[0].strip() if xff else request.META.get('REMOTE_ADDR', '')

    def _is_blocked(self, ip):
        """Blocked-IP set is cached for 30s so we don't hit the DB on every request."""
        try:
            from django.core.cache import cache
            blocked = cache.get('blocked_ips_v1')
            if blocked is None:
                from .models import BotFlag
                now = timezone.now()
                # lift automatic temporary blocks that have expired
                BotFlag.objects.filter(is_blocked=True, blocked_until__lte=now).update(
                    is_blocked=False, blocked_until=None, auto_blocked=False)
                blocked = set(BotFlag.objects.filter(is_blocked=True).values_list('ip', flat=True))
                cache.set('blocked_ips_v1', blocked, 30)
            return ip in blocked
        except Exception:
            return False


class CrashMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
        self._capacity_warned = False   # in-memory flag, resets on server restart

    def __call__(self, request):
        error_type    = ''
        error_message = ''
        try:
            response = self.get_response(request)
        except Exception as exc:
            error_type    = type(exc).__name__
            error_message = traceback.format_exc()
            response      = self._make_500(request)

        status = getattr(response, 'status_code', 500)
        error_type, error_message = getattr(request, '_crash', (error_type, error_message))
        if status >= 500:
            if not self._is_static_url(request.path):
                self._log_crash(request, status, error_type, error_message)

        # ── Capacity check on every request (lightweight) ──────────────────
        self._check_capacity(request)

        return response

    def process_exception(self, request, exception):
        # Django turns view errors into a 500 before __call__ can catch them,
        # so keep the details here for the crash log and alert email.
        request._crash = (type(exception).__name__, traceback.format_exc())
        return None

    def _is_static_url(self, path):
        """Returns True for media/static files — these are not real page crashes."""
        SKIP_PREFIXES = ('/media/', '/static/', '/favicon')
        SKIP_EXTS     = ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg',
                         '.ico', '.css', '.js', '.woff', '.woff2', '.ttf',
                         '.eot', '.map', '.glb', '.gltf', '.mp4', '.mp3',
                         '.pdf', '.bin')
        if any(path.startswith(p) for p in SKIP_PREFIXES):
            return True
        if any(path.endswith(e) for e in SKIP_EXTS):
            return True
        return False

    def _get_ip(self, request):
        xff = request.META.get('HTTP_X_FORWARDED_FOR')
        return xff.split(',')[0].strip() if xff else request.META.get('REMOTE_ADDR', '')

    def _make_500(self, request):
        from django.http import JsonResponse
        return JsonResponse({'error': 'Internal server error'}, status=500)

    def _check_capacity(self, request):
        """
        Sends a capacity warning email when active sessions >= 450.
        Only fires once per server session to avoid spam —
        resets when active sessions drop back below 400.
        """
        try:
            from .models import Session
            five_min_ago    = timezone.now() - timedelta(minutes=5)
            active_sessions = Session.objects.filter(
                last_seen__gte=five_min_ago,
                consent_declined=False,
            ).count()

            if active_sessions >= CAPACITY_WARN_THRESHOLD and not self._capacity_warned:
                self._capacity_warned = True
                self._send_capacity_email(active_sessions)

            # Reset flag when load drops below 400 (80% capacity)
            elif active_sessions < 400:
                self._capacity_warned = False

        except Exception:
            pass

    def _send_capacity_email(self, active_sessions):
        try:
            admin_email = getattr(settings, 'ADMIN_EMAIL', None)
            if not admin_email:
                return

            pct = round((active_sessions / CAPACITY_MAX) * 100)

            send_mail(
                subject  = f"⚠️ Segritech Capacity Warning — {active_sessions} active users ({pct}% capacity)",
                message  = f"""
Segritech Website — Capacity Warning
══════════════════════════════════════

Active Users : {active_sessions} / {CAPACITY_MAX} ({pct}% of capacity)
Threshold    : {CAPACITY_WARN_THRESHOLD} users
Time         : {timezone.now().strftime('%Y-%m-%d %H:%M:%S UTC')}
Status       : ⚠️  Approaching maximum load

What this means:
  - Your website is handling near-maximum concurrent traffic
  - If load continues growing, some users may experience slowdowns
  - At {CAPACITY_MAX}+ users, crashes may begin occurring

Recommended actions:
  1. Monitor the dashboard: https://segritech.com/analytics
  2. Check server CPU/RAM usage
  3. Consider restarting Gunicorn workers if response times spike

Note: The analytics tracker has automatically switched to
batch mode (events sent every 10s instead of per-click)
to reduce server load during high traffic.

────────────────────────────────
This alert was sent automatically by Segritech Analytics.
You will not receive another email until traffic drops below 400 and rises again.
                """.strip(),
                from_email     = settings.DEFAULT_FROM_EMAIL,
                recipient_list = [admin_email],
                fail_silently  = True,
            )
        except Exception:
            pass

    def _log_crash(self, request, status_code, error_type, error_message):
        try:
            from .models import CrashLog, Session
            ip              = self._get_ip(request)
            five_min_ago    = timezone.now() - timedelta(minutes=5)
            active_sessions = Session.objects.filter(
                last_seen__gte=five_min_ago, consent_declined=False,
            ).count()

            CrashLog.objects.create(
                url=request.path[:500], method=request.method,
                status_code=status_code, error_type=error_type[:200],
                error_message=error_message[:5000], ip=ip or None,
                user_agent=request.META.get('HTTP_USER_AGENT', ''),
                active_sessions=active_sessions,
            )

            ten_min_ago    = timezone.now() - timedelta(minutes=10)
            recent_crashes = CrashLog.objects.filter(
                url=request.path, status_code=status_code,
                timestamp__gte=ten_min_ago,
            )
            if recent_crashes.count() >= 3 and not recent_crashes.filter(alert_sent=True).exists():
                attacking_ips = list(
                    recent_crashes.exclude(ip=None)
                    .values_list('ip', flat=True).distinct()
                )
                self._send_crash_email(
                    request.path, status_code, error_type,
                    error_message, recent_crashes.count(),
                    active_sessions, attacking_ips,
                )
                recent_crashes.update(alert_sent=True)
        except Exception:
            pass

    def _send_crash_email(self, url, status_code, error_type, error_message,
                          crash_count, active_sessions, attacking_ips):
        try:
            admin_email = getattr(settings, 'ADMIN_EMAIL', None)
            if not admin_email:
                return

            ip_lines   = '\n'.join(f'  · {ip}' for ip in attacking_ips) if attacking_ips else '  Unknown'
            ip_section = f"Suspicious IPs ({len(attacking_ips)} unique):\n{ip_lines}"

            send_mail(
                subject  = f"🚨 Segritech Crash Alert — [{status_code}] {url}",
                message  = f"""
Segritech Website — Crash Alert
════════════════════════════════

URL         : {url}
Status Code : {status_code}
Error Type  : {error_type or 'Unknown'}
Crash Count : {crash_count} times in the last 10 minutes
Active Users: {active_sessions} session(s) were live at the time
Time        : {timezone.now().strftime('%Y-%m-%d %H:%M:%S UTC')}

{ip_section}

⚡ Block a suspicious IP instantly:
   https://segritech.com/analytics
   Open "🤖 Suspicious IPs" → click BLOCK next to the IP

Error Details:
──────────────
{error_message[:2000] if error_message else 'No traceback available'}

────────────────────────────────
This alert was sent automatically by Segritech Analytics.
                """.strip(),
                from_email     = settings.DEFAULT_FROM_EMAIL,
                recipient_list = [admin_email],
                fail_silently  = True,
            )
        except Exception:
            pass