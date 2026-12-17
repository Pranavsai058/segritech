from django.contrib import admin
from .models import PageView, ClickEvent, Session


@admin.register(PageView)
class PageViewAdmin(admin.ModelAdmin):
    list_display  = ('page_name', 'page_url', 'ip', 'session_id_short', 'timestamp')
    list_filter   = ('page_name', 'timestamp')
    search_fields = ('ip', 'page_url', 'session_id', 'user_agent')
    readonly_fields = ('session_id', 'ip', 'page_url', 'page_name',
                       'user_agent', 'referrer', 'timestamp')
    ordering      = ('-timestamp',)
    date_hierarchy = 'timestamp'

    def session_id_short(self, obj):
        return obj.session_id[:10] + '…' if obj.session_id else '—'
    session_id_short.short_description = 'Session'


@admin.register(ClickEvent)
class ClickEventAdmin(admin.ModelAdmin):
    list_display  = ('element_tag', 'element_text_short', 'element_id',
                     'page_url', 'ip', 'timestamp')
    list_filter   = ('element_tag', 'timestamp')
    search_fields = ('ip', 'page_url', 'element_id', 'element_text', 'session_id')
    readonly_fields = ('session_id', 'ip', 'page_url', 'element_tag', 'element_text',
                       'element_id', 'element_class', 'x_pct', 'y_pct', 'timestamp')
    ordering      = ('-timestamp',)
    date_hierarchy = 'timestamp'

    def element_text_short(self, obj):
        return obj.element_text[:40] + '…' if len(obj.element_text) > 40 else obj.element_text
    element_text_short.short_description = 'Text'


@admin.register(Session)
class SessionAdmin(admin.ModelAdmin):
    list_display  = ('session_id_short', 'ip', 'page_count',
                     'is_returning', 'first_seen', 'last_seen')
    list_filter   = ('is_returning', 'first_seen')
    search_fields = ('ip', 'session_id', 'user_agent')
    readonly_fields = ('session_id', 'ip', 'user_agent', 'first_seen',
                       'last_seen', 'page_count', 'is_returning')
    ordering      = ('-last_seen',)
    date_hierarchy = 'first_seen'

    def session_id_short(self, obj):
        return obj.session_id[:12] + '…' if obj.session_id else '—'
    session_id_short.short_description = 'Session ID'