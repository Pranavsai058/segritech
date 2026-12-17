from django.contrib import admin
from .models import BrochureLead


@admin.register(BrochureLead)
class BrochureLeadAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'product_name', 'verified', 'otp_sent_at', 'verified_at')
    list_filter = ('verified', 'product_name', 'otp_sent_at')
    search_fields = ('name', 'phone', 'product_name', 'product_slug')
    readonly_fields = ('otp_sent_at', 'verified_at')
    ordering = ('-otp_sent_at',)