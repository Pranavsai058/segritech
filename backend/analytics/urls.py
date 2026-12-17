from django.urls import path
from . import views

urlpatterns = [
    path('track/view/',        views.track_view,        name='analytics_track_view'),
    path('track/click/',       views.track_click,       name='analytics_track_click'),
    path('track/timing/',      views.track_timing,      name='analytics_track_timing'),
    path('track/download/',    views.track_download,    name='analytics_track_download'),
    path('track/decline/',     views.track_decline,     name='analytics_track_decline'),
    path('track/session-end/', views.track_session_end, name='analytics_track_session_end'),
    path('track/batch/',       views.track_batch,       name='analytics_track_batch'),   # NEW
    path('ping/',              views.ping,              name='analytics_ping'),           # NEW
    path('dashboard/data/',    views.dashboard_data,    name='analytics_dashboard_data'),
    path('block-ip/',          views.block_ip,          name='analytics_block_ip'),
    path('unblock-ip/',        views.unblock_ip,        name='analytics_unblock_ip'),
]