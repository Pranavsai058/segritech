import posixpath

from django.conf import settings
from django.http import Http404
from django.views.static import serve


def serve_media(request, path):
    clean = posixpath.normpath(path).lstrip('/')
    if clean.split('/')[0].lower() == 'resumes' and not request.user.is_staff:
        raise Http404
    return serve(request, clean, document_root=settings.MEDIA_ROOT)
