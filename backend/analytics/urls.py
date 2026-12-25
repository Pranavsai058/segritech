from django.urls import path
from . import views

urlpatterns = [
    path('entry/page/',        views.track_view,        name='analytics_track_view'),
    path('entry/action/',       views.track_click,       name='analytics_track_click'),
    path('entry/duration/',      views.track_timing,      name='analytics_track_timing'),
    path('entry/file/',    views.track_download,    name='analytics_track_download'),
    path('entry/optout/',     views.track_decline,     name='analytics_track_decline'),
    path('entry/close/', views.track_session_end, name='analytics_track_session_end'),
    path('entry/group/',       views.track_batch,       name='analytics_track_batch'),   # NEW
    path('status/',              views.ping,              name='analytics_ping'),           # NEW
    path('summary/data/',    views.dashboard_data,    name='analytics_dashboard_data'),
    path('block-ip/',          views.block_ip,          name='analytics_block_ip'),
    path('unblock-ip/',        views.unblock_ip,        name='analytics_unblock_ip'),
]