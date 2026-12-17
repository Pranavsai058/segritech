from django.urls import path
from . import views

urlpatterns = [
    path('brochure/log-lead/', views.log_brochure_lead, name='log_brochure_lead'),
    path('brochure/mark-verified/', views.mark_brochure_verified, name='mark_brochure_verified'),
]