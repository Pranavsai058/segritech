from django.db import models


# ══════════════════════════════════════════════════════════════════
# EXISTING MODELS (modified — new fields added)
# ══════════════════════════════════════════════════════════════════

class PageView(models.Model):
    DEVICE_CHOICES = [('desktop','Desktop'), ('mobile','Mobile'), ('tablet','Tablet'), ('unknown','Unknown')]

    session_id       = models.CharField(max_length=64, db_index=True)
    ip               = models.GenericIPAddressField(null=True, blank=True)
    page_url         = models.CharField(max_length=500)
    page_name        = models.CharField(max_length=100, blank=True)
    user_agent       = models.TextField(blank=True)
    referrer         = models.CharField(max_length=500, blank=True)
    timestamp        = models.DateTimeField(auto_now_add=True, db_index=True)
    device_type      = models.CharField(max_length=10, choices=DEVICE_CHOICES, default='unknown')
    browser          = models.CharField(max_length=50, blank=True)
    os               = models.CharField(max_length=50, blank=True)
    country          = models.CharField(max_length=100, blank=True)
    region           = models.CharField(max_length=100, blank=True)
    city             = models.CharField(max_length=100, blank=True)
    load_time_ms     = models.PositiveIntegerField(null=True, blank=True)
    time_on_page_sec = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Page View'
        verbose_name_plural = 'Page Views'

    def __str__(self):
        return f"{self.page_name or self.page_url} — {self.ip} @ {self.timestamp:%Y-%m-%d %H:%M}"


class ClickEvent(models.Model):
    session_id    = models.CharField(max_length=64, db_index=True)
    ip            = models.GenericIPAddressField(null=True, blank=True)
    page_url      = models.CharField(max_length=500)
    element_tag   = models.CharField(max_length=50,  blank=True)
    element_text  = models.CharField(max_length=200, blank=True)
    element_id    = models.CharField(max_length=200, blank=True)
    element_class = models.CharField(max_length=300, blank=True)
    x_pct         = models.FloatField(null=True, blank=True)
    y_pct         = models.FloatField(null=True, blank=True)
    timestamp     = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Click Event'
        verbose_name_plural = 'Click Events'

    def __str__(self):
        label = self.element_text or self.element_id or self.element_tag or '?'
        return f"Click: {label} on {self.page_url} — {self.ip}"


class Session(models.Model):
    DEVICE_CHOICES = [('desktop','Desktop'), ('mobile','Mobile'), ('tablet','Tablet'), ('unknown','Unknown')]

    session_id        = models.CharField(max_length=64, unique=True, db_index=True)
    ip                = models.GenericIPAddressField(null=True, blank=True, db_index=True)
    user_agent        = models.TextField(blank=True)
    first_seen        = models.DateTimeField(auto_now_add=True)
    last_seen         = models.DateTimeField(auto_now=True)
    page_count        = models.PositiveIntegerField(default=1)
    is_returning      = models.BooleanField(default=False)
    duration_seconds  = models.PositiveIntegerField(null=True, blank=True)
    device_type       = models.CharField(max_length=10, choices=DEVICE_CHOICES, default='unknown')
    browser           = models.CharField(max_length=50, blank=True)
    os                = models.CharField(max_length=50, blank=True)
    country           = models.CharField(max_length=100, blank=True)
    region            = models.CharField(max_length=100, blank=True)
    city              = models.CharField(max_length=100, blank=True)

    # ── Cookie consent ─────────────────────────────────────────────
    consent_declined  = models.BooleanField(default=False)  # True = user clicked Decline

    class Meta:
        ordering = ['-last_seen']
        verbose_name = 'Session'
        verbose_name_plural = 'Sessions'

    def __str__(self):
        if self.consent_declined:
            return f"Session {self.session_id[:8]}… — TRACKING DECLINED"
        label = '↩ returning' if self.is_returning else 'new'
        return f"Session {self.session_id[:8]}… — {self.ip} ({label}, {self.page_count} pages)"


# ══════════════════════════════════════════════════════════════════
# NEW MODELS
# ══════════════════════════════════════════════════════════════════

class GeoLocation(models.Model):
    ip           = models.GenericIPAddressField(unique=True, db_index=True)
    country      = models.CharField(max_length=100, blank=True)
    country_code = models.CharField(max_length=4,   blank=True)
    region       = models.CharField(max_length=100, blank=True)
    city         = models.CharField(max_length=100, blank=True)
    isp          = models.CharField(max_length=200, blank=True)
    latitude     = models.FloatField(null=True, blank=True)
    longitude    = models.FloatField(null=True, blank=True)
    is_local     = models.BooleanField(default=False)
    fetched_at   = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = 'Geo Location'
        verbose_name_plural = 'Geo Locations'

    def __str__(self):
        return f"{self.ip} → {self.city}, {self.country}"


class BotFlag(models.Model):
    CONFIDENCE_CHOICES = [('low','Low'), ('medium','Medium'), ('high','High')]
    REASON_CHOICES = [
        ('known_bot_ua',   'Known Bot User-Agent'),
        ('no_user_agent',  'No User-Agent'),
        ('too_fast',       'Too Many Requests Too Fast'),
        ('even_intervals', 'Suspiciously Even Request Intervals'),
        ('scanner',        'URL Scanner / Probing Non-Existent Pages'),
        ('datacenter_ip',  'Datacenter / VPN IP'),
        ('attack_tool',    'Attack / Scanner Tool'),
        ('search_engine',  'Search Engine Crawler (allowed)'),
    ]

    ip            = models.GenericIPAddressField(unique=True, db_index=True)
    reason        = models.CharField(max_length=20, choices=REASON_CHOICES)
    confidence    = models.CharField(max_length=8, choices=CONFIDENCE_CHOICES, default='medium')
    request_count = models.PositiveIntegerField(default=1)
    first_flagged = models.DateTimeField(auto_now_add=True)
    last_seen     = models.DateTimeField(auto_now=True)
    is_blocked    = models.BooleanField(default=False)
    blocked_until = models.DateTimeField(null=True, blank=True, help_text='Empty = blocked until you unblock it. Set for automatic temporary blocks.')
    auto_blocked  = models.BooleanField(default=False, help_text='Blocked automatically by the system (not by an admin)')

    class Meta:
        ordering = ['-last_seen']
        verbose_name = 'Bot Flag'
        verbose_name_plural = 'Bot Flags'

    def __str__(self):
        return f"[{self.confidence.upper()}] {self.ip} — {self.get_reason_display()}"


class PageTiming(models.Model):
    session_id       = models.CharField(max_length=64, db_index=True)
    ip               = models.GenericIPAddressField(null=True, blank=True)
    page_url         = models.CharField(max_length=500)
    page_name        = models.CharField(max_length=100, blank=True)
    load_time_ms     = models.PositiveIntegerField(null=True, blank=True)
    time_on_page_sec = models.PositiveIntegerField(null=True, blank=True)
    timestamp        = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Page Timing'
        verbose_name_plural = 'Page Timings'

    def __str__(self):
        return f"{self.page_name or self.page_url} — {self.load_time_ms}ms load, {self.time_on_page_sec}s on page"


class BrochureDownload(models.Model):
    session_id = models.CharField(max_length=64, db_index=True)
    ip         = models.GenericIPAddressField(null=True, blank=True, db_index=True)
    file_name  = models.CharField(max_length=255)
    file_url   = models.CharField(max_length=500)
    page_url   = models.CharField(max_length=500, blank=True)
    timestamp  = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Brochure Download'
        verbose_name_plural = 'Brochure Downloads'

    def __str__(self):
        return f"{self.file_name} — {self.ip} @ {self.timestamp:%Y-%m-%d %H:%M}"


class CrashLog(models.Model):
    url             = models.CharField(max_length=500)
    method          = models.CharField(max_length=10, default='GET')
    status_code     = models.PositiveIntegerField(db_index=True)
    error_type      = models.CharField(max_length=200, blank=True)
    error_message   = models.TextField(blank=True)
    ip              = models.GenericIPAddressField(null=True, blank=True)
    user_agent      = models.TextField(blank=True)
    active_sessions = models.PositiveIntegerField(default=0)
    timestamp       = models.DateTimeField(auto_now_add=True, db_index=True)
    alert_sent      = models.BooleanField(default=False)

    class Meta:
        ordering = ['-timestamp']
        verbose_name = 'Crash Log'
        verbose_name_plural = 'Crash Logs'

    def __str__(self):
        return f"[{self.status_code}] {self.url} — {self.ip} @ {self.timestamp:%Y-%m-%d %H:%M}"