"""
URL configuration for segritech project.
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.urls import re_path
from django.views.generic import RedirectView
from .media import serve_media

urlpatterns = [
    path('admin/', admin.site.urls),
    path('favicon.ico', RedirectView.as_view(
        url=f'{settings.STATIC_URL}images/small_lo.png', permanent=True
    )),
    path('', include('first.urls')),
    path('portal/', include('analytics.urls')),   # ← NEW: monitoring dashboard API
    
]

if (settings.BASE_DIR / 'brochure').is_dir():
    urlpatterns.append(path('', include('brochure.urls')))

# Uploaded images/files, served with DEBUG on or off (resumes: staff only)
urlpatterns.append(
    re_path(r'^%s(?P<path>.*)$' % settings.MEDIA_URL.lstrip('/'), serve_media)
)