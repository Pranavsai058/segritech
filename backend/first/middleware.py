class NoStaleApiCacheMiddleware:
    """
    Make browsers (and any proxy) re-check API responses every time, so edits
    made in Django admin show up on the website immediately instead of after
    a heuristic cache expires. Media/static files are left alone.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        path = request.path
        if (
            request.method in ("GET", "HEAD")
            and not path.startswith(("/media/", "/static/"))
            and "Cache-Control" not in response
        ):
            response["Cache-Control"] = "no-cache, no-store, must-revalidate"
            response["Pragma"] = "no-cache"
        return response
