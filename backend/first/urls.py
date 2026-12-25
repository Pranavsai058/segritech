from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='home'),
    path('about/', views.about, name='about'),
    path('contact/', views.contact, name='contact'),
    path('team/', views.team, name='team'),
    # path('testimonials/', views.testimonials_list, name='testimonials_list'),
    path('solutions/', views.solutions, name='solutions'),
    path('careers/', views.careers, name='careers'),
    path('careers/job/<int:job_id>/', views.job_detail, name='job_detail'),
    path('careers/apply/<int:job_id>/', views.apply_job, name='apply_job'),
    path('privacy-policy/', views.privacy_policy, name='privacy_policy'),
    path('faq/', views.faq_page, name='faq_page'),
    path('faq-section/', views.faq_section, name='faq_section'),
    

     # Legacy category URLs (keep for backward compatibility)
    
    # Products URLs
    path('products/', views.products, name='products'),
    path('products/<slug:category_slug>/', views.category_products, name='category_products'),
    path('products/<slug:category_slug>/<slug:product_slug>/', views.product_detail, name='product_detail'),
    path('product-inquiry/', views.product_inquiry, name='product_inquiry'),
    
   
    
    # Latest Technology URLs
    path('inspection-box/', views.inspection_box, name='inspection_box'),
    path('send-inquiry/', views.send_inquiry, name='send_inquiry'),
    path('newsletter/signup/', views.newsletter_signup, name='newsletter_signup'),
    
    # Blog URLs - Now Active!
    path('insights/', views.blog_list, name='blog_list'),
    path('insights/<slug:slug>/', views.blog_detail, name='blog_detail'),
    
     # Explore Page
    path('explore/', views.explore, name='explore'),
    path('explore_coming_soon/', views.explore_coming_soon, name='explore_coming'),
    

    # NEW: Crop Analysis URLs
    path('analyze/fruit/', views.analyze_fruit_auto, name='analyze_fruit_auto'),



    path('auth/send-otp/', views.send_otp, name='send_otp'),
    path('auth/verify-otp/', views.verify_otp, name='verify_otp'),
    path('auth/complete-signup/', views.complete_signup, name='complete_signup'),
    path('auth/resend-otp/', views.resend_otp, name='resend_otp'),
    path('auth/check-user/', views.check_user_exists, name='check_user_exists'),

    path('feedback/submit/', views.submit_feedback, name='submit_feedback'),
    path('notifications/get/', views.get_user_notifications, name='get_notifications'),
    path('notifications/mark-read/', views.mark_notification_read, name='mark_notification_read'),
    path('version/current/', views.get_current_version, name='get_current_version'),
    path('feedback/user/', views.get_user_feedback, name='get_user_feedback'),

    path('save-report/', views.save_report, name='save_report'),
    path('report-history/', views.report_history, name='report_history'),
]


