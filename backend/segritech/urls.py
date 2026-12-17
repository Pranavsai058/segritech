"""
URL configuration for segritech project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import RedirectView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('favicon.ico', RedirectView.as_view(
        url=f'{settings.STATIC_URL}images/small_lo.png', permanent=True
    )),
    path('', include('first.urls')),
    path('', include('brochure.urls')),
    path('analytics/', include('analytics.urls')),   # ← NEW: monitoring dashboard API
    
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)