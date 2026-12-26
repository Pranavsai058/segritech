from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework import status

from .serializers import (
    ProductInquirySerializer,
    ProductCategorySerializer,
    ProductListSerializer,
    JobPostingSerializer,
    ProductMiniSerializer,
    BlogMiniSerializer,
    TestimonialSerializer,
    FAQSerializer,
    JobDetailSerializer,
    JobApplicationSerializer,
    ContactSerializer,
    ProductSerializer,
)
from .models import Contact
from django.shortcuts import get_object_or_404
from django.db.models import Q, Count, F
from django.core.paginator import Paginator
from django.core.mail import send_mail, EmailMessage
from django.conf import settings
from django.utils import timezone
from .models import (
    JobPosting,
    JobApplication,
    ProductCategory,
    Product,
    ProductInquiry,
    BlogPost,
    Testimonial,
    NewsletterSubscriber,
    FAQ,
)
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.core.files.storage import FileSystemStorage
from django.core.files.base import ContentFile

import base64
import json
import logging
import os
import random
import re
import secrets
import shutil
import uuid
from datetime import timedelta

import requests

from .models import (
    AppVersion,
    Feedback,
    FruitReport,
    OTPVerification,
    UserNotification,
    UserProfile,
)

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Qwen configuration — read from settings, never hardcode credentials
# In settings.py add:
#   QWEN_API_KEY  = "sk-..."
#   QWEN_BASE_URL = "https://dashscope-intl.aliyuncs.com/compatible-mode/v1"
# ---------------------------------------------------------------------------
QWEN_API_KEY  = getattr(settings, "QWEN_API_KEY", "")
QWEN_BASE_URL = getattr(settings, "QWEN_BASE_URL", "https://dashscope-intl.aliyuncs.com/compatible-mode/v1")
QWEN_CHAT_URL = f"{QWEN_BASE_URL}/chat/completions"

# Slug that should always be excluded from blog related-posts
_EXCLUDED_BLOG_SLUG = "list-countries-importing-fruit-vegetables-india"


def _data(request):
    """request.data as a mapping; a JSON list or string becomes empty (-> 400)."""
    return request.data if hasattr(request.data, "get") else {}


# =============================================================================
# GENERAL VIEWS
# =============================================================================

@api_view(["GET"])
def index(request):
    featured_products = Product.objects.filter(is_featured=True)[:6]
    featured_blogs    = BlogPost.objects.filter(is_featured=True)[:3]
    testimonials      = Testimonial.objects.all()[:3]
    featured_faqs     = FAQ.objects.filter(is_featured=True).order_by("order")[:6]

    return Response({
        "featured_products": ProductMiniSerializer(featured_products, many=True).data,
        "featured_blogs":    BlogMiniSerializer(featured_blogs, many=True).data,
        "testimonials":      TestimonialSerializer(testimonials, many=True).data,
        "faqs":              FAQSerializer(featured_faqs, many=True).data,
    })


@api_view(["GET"])
def about(request):
    return Response({"page": "about", "status": "ok"})


@api_view(["GET", "POST"])
def contact(request):
    if request.method == "GET":
        featured_faqs = FAQ.objects.filter(is_featured=True).order_by("order")[:6]
        return Response({"faqs": FAQSerializer(featured_faqs, many=True).data})

    serializer = ContactSerializer(data=request.data)
    if serializer.is_valid():
        contact_obj = serializer.save()

        # Build email body using whichever fields are actually present
        # ContactSerializer may expose extra fields (phone, company, etc.) or not —
        # getattr() with a default ensures nothing blows up either way.
        body_lines = [
            f"Name: {contact_obj.name}",
            f"Email: {contact_obj.email}",
        ]
        for field, label in [
            ("phone",        "Phone"),
            ("company",      "Company"),
            ("inquiry_type", "Inquiry Type"),
            ("subject",      "Subject"),
        ]:
            value = getattr(contact_obj, field, None)
            if value:
                body_lines.append(f"{label}: {value}")
        body_lines += ["", "Message:", contact_obj.message]

        try:
            send_mail(
                subject=f"New Contact Us Inquiry from {contact_obj.name}",
                message="\n".join(body_lines),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[settings.ADMIN_EMAIL],
                fail_silently=False,
            )
        except Exception as e:
            logger.error(f"Failed to send contact email: {e}")
            # Still return success — message was saved

        return Response(
            {"success": True, "message": "Thank you for contacting us"},
            status=status.HTTP_201_CREATED,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET"])
def team(request):
    """Team members managed in Django admin (Team members)."""
    from .models import TeamMember
    members = TeamMember.objects.filter(is_active=True).order_by("display_order", "id")
    return Response([
        {
            "id": m.id,
            "name": m.name,
            "role": m.role,
            "image": m.image.url if m.image else None,
        }
        for m in members
    ])


@api_view(["GET"])
def testimonials_list(request):
    """Active testimonials managed in Django admin, shaped for the home page cards."""
    from .models import Testimonial
    items = Testimonial.objects.filter(is_active=True).order_by("display_order", "-created_at")
    return Response([
        {
            "id": t.id,
            "name": t.name,
            "title": ", ".join(x for x in (t.get_role_display(), t.company_or_location) if x),
            "quote": t.quote,
        }
        for t in items
    ])


@api_view(["GET"])
def solutions(request):
    return Response({"page": "solutions", "status": "ok"})


@api_view(["GET"])
def privacy_policy(request):
    return Response({"page": "privacy_policy", "status": "ok"})


# =============================================================================
# PRODUCT VIEWS
# =============================================================================

@api_view(["GET"])
def products(request):
    categories        = ProductCategory.objects.filter(is_active=True)
    featured_products = Product.objects.filter(is_featured=True, is_active=True).select_related("category")[:6]

    categories_data = [
        {
            "id":                c.id,
            "name":              c.name,
            "slug":              c.slug,
            "short_description": c.short_description,
            "image":             c.image.url if c.image else None,
        }
        for c in categories
    ]

    featured_products_data = [
        {
            "id":                p.id,
            "name":              p.name,
            "slug":              p.slug,
            "category":          {"id": p.category.id, "name": p.category.name, "slug": p.category.slug},
            "short_description": p.short_description,
            "price_range":       p.price_range,
            "main_image":        p.main_image.url if p.main_image else None,
        }
        for p in featured_products
    ]

    return Response({"categories": categories_data, "featured_products": featured_products_data})


def _category_response(category, request):
    """Shared helper for all category-based product views."""
    products         = Product.objects.filter(category=category, is_active=True)
    other_categories = ProductCategory.objects.filter(is_active=True).exclude(id=category.id)
    return Response({
        "category":         ProductCategorySerializer(category, context={'request': request}).data,
        "products":         ProductListSerializer(products, many=True, context={'request': request}).data,
        "other_categories": ProductCategorySerializer(other_categories, many=True, context={'request': request}).data,
    })


@api_view(["GET"])
def size_graders(request):
    category = get_object_or_404(ProductCategory, category_type="size_graders", is_active=True)
    return _category_response(category, request)


@api_view(["GET"])
def quality_graders(request):
    category = get_object_or_404(ProductCategory, category_type="quality_graders", is_active=True)
    return _category_response(category, request)


@api_view(["GET"])
def weight_graders(request):
    category = get_object_or_404(ProductCategory, category_type="weight_graders", is_active=True)
    return _category_response(category, request)


@api_view(["GET"])
def cleaning_machines(request):
    category = get_object_or_404(ProductCategory, category_type="cleaning_machines", is_active=True)
    return _category_response(category, request)


@api_view(["GET"])
def packing_robots(request):
    category = get_object_or_404(ProductCategory, category_type="packing_robots", is_active=True)
    return _category_response(category, request)


@api_view(["GET"])
def category_products(request, category_slug):
    category         = get_object_or_404(ProductCategory, slug=category_slug, is_active=True)
    products         = Product.objects.filter(category=category, is_active=True)
    other_categories = ProductCategory.objects.filter(is_active=True).exclude(id=category.id)
    return Response({
        "category":         ProductCategorySerializer(category, context={'request': request}).data,
        "products":         ProductSerializer(products, many=True, context={'request': request}).data,
        "other_categories": ProductCategorySerializer(other_categories, many=True, context={'request': request}).data,
    })


@api_view(["GET"])
def product_detail(request, category_slug, product_slug):
    # Permanent redirect for legacy slug
    if category_slug == "quality-graders" and product_slug == "multifruit-optical-grader":
        return Response(
            {"redirect": True, "to": "/products/quality-graders/segritech-minisort/"},
            status=status.HTTP_301_MOVED_PERMANENTLY,
        )

    category         = get_object_or_404(ProductCategory, slug=category_slug, is_active=True)
    product          = get_object_or_404(Product, slug=product_slug, category=category, is_active=True)
    related_products = Product.objects.filter(category=category, is_active=True).exclude(id=product.id)[:3]

    product_data = {
        "id":                   product.id,
        "name":                 product.name,
        "slug":                 product.slug,
        "category":             {"id": category.id, "name": category.name, "slug": category.slug},
        "short_description":    product.short_description,
        "detailed_description": product.detailed_description,
        "specifications":       product.specifications,
        "dimensions":           product.dimensions,
        "weight":               product.weight,
        "power_requirements":   product.power_requirements,
        "capacity":             product.capacity,
        "price_range":          product.price_range,
        "lead_time":            product.lead_time,
        "key_features":         product.key_features,
        "applications":         product.applications,
        "benefits":             product.benefits,
        "video_url":            product.video_url,
        "main_image":           product.main_image.url if product.main_image else None,
        "gallery_images":       product.gallery_images.split(",") if product.gallery_images else [],
        "brochure":             product.brochure.url if product.brochure else None,
        "meta":                 {"title": product.meta_title, "description": product.meta_description},
        "is_available":         product.is_available,
        "created_at":           product.created_at,
        "updated_at":           product.updated_at,
    }

    related_products_data = [
        {
            "id":                rp.id,
            "name":              rp.name,
            "slug":              rp.slug,
            "short_description": rp.short_description,
            "main_image":        rp.main_image.url if rp.main_image else None,
        }
        for rp in related_products
    ]

    return Response({"product": product_data, "related_products": related_products_data})


# FIX 1: product_inquiry now sends admin email notification (was missing in old DRF version)
@api_view(["POST"])
def product_inquiry(request):
    serializer = ProductInquirySerializer(data=request.data)
    if not serializer.is_valid():
        return Response(
            {"success": False, "errors": serializer.errors},
            status=status.HTTP_400_BAD_REQUEST,
        )

    inquiry = serializer.save()

    # Send admin notification email — mirrors Django HTML view behaviour
    try:
        subject = f"New Product Inquiry: {inquiry.product.name}"
        message = (
            f"New product inquiry received:\n\n"
            f"Product: {inquiry.product.name}\n"
            f"Category: {inquiry.product.category.name}\n\n"
            f"Customer Details:\n"
            f"Name: {inquiry.name}\n"
            f"Email: {inquiry.email}\n"
            f"Phone: {inquiry.phone}\n"
            f"Company: {inquiry.company or 'Not provided'}\n"
            f"Inquiry Type: {inquiry.get_inquiry_type_display()}\n\n"
            f"Message:\n{inquiry.message}"
        )
        send_mail(
            subject,
            message,
            settings.DEFAULT_FROM_EMAIL,
            [settings.ADMIN_EMAIL],
            fail_silently=False,
        )
    except Exception as e:
        logger.error(f"Failed to send product inquiry email: {e}")
        # Inquiry already saved — return success with a warning rather than 500
        return Response(
            {
                "success": True,
                "message": "Inquiry saved, but we could not send the notification email.",
                "id": inquiry.id,
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {"success": True, "message": "Inquiry submitted successfully.", "id": inquiry.id},
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def inspection_box(request):
    return Response({"page": "inspection_box", "message": "Inspection Box API placeholder"})


@api_view(["POST"])
def send_inquiry(request):
    name    = _data(request).get("name")
    email   = _data(request).get("email")
    phone   = _data(request).get("phone")
    message = _data(request).get("message")
    product = _data(request).get("product")
    company = _data(request).get("company", "")

    if not all([name, email, phone, message, product]):
        return Response(
            {"success": False, "message": "All fields are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        send_mail(
            f"New Inquiry: {product}",
            (
                f"New inquiry received from Inspection Box page:\n\n"
                f"Product: {product}\n\n"
                f"Customer Details:\n"
                f"Name: {name}\nEmail: {email}\nPhone: {phone}\n"
                f"Company: {company or 'Not provided'}\n\n"
                f"Message:\n{message}\n\n"
                f"Submitted at: {timezone.now()}"
            ),
            settings.DEFAULT_FROM_EMAIL,
            [settings.ADMIN_EMAIL],
            fail_silently=False,
        )
        return Response(
            {"success": True, "message": "Inquiry submitted successfully."},
            status=status.HTTP_201_CREATED,
        )
    except Exception as e:
        logger.error(f"Failed to send send_inquiry email: {e}")
        # Graceful degradation: mirror Django HTML view behaviour — still tell the
        # user we received their message even if the email transport failed.
        return Response(
            {
                "success": True,
                "message": (
                    f"Thank you, {name}! Your inquiry about the {product} has been received. "
                    "We will contact you soon."
                ),
            },
            status=status.HTTP_201_CREATED,
        )


# =============================================================================
# CAREERS
# =============================================================================

@api_view(["GET"])
def careers(request):
    jobs = JobPosting.objects.filter(is_active=True)

    search           = request.GET.get("search")
    department       = request.GET.get("department")
    job_type         = request.GET.get("job_type")
    experience_level = request.GET.get("experience_level")
    remote_allowed   = request.GET.get("remote_allowed")

    if search:
        jobs = jobs.filter(
            Q(title__icontains=search) |
            Q(description__icontains=search) |
            Q(requirements__icontains=search)
        )
    if department:
        jobs = jobs.filter(department=department)
    if job_type:
        jobs = jobs.filter(job_type=job_type)
    if experience_level:
        jobs = jobs.filter(experience_level=experience_level)
    if remote_allowed == "true":
        jobs = jobs.filter(remote_allowed=True)

    department_counts = JobPosting.objects.filter(is_active=True).values("department").annotate(count=Count("id"))
    job_type_counts   = JobPosting.objects.filter(is_active=True).values("job_type").annotate(count=Count("id"))

    return Response({
        "jobs":              JobPostingSerializer(jobs, many=True).data,
        "total_jobs":        jobs.count(),
        "department_counts": list(department_counts),
        "job_type_counts":   list(job_type_counts),
    })


@api_view(["GET"])
def job_detail(request, job_id):
    job          = get_object_or_404(JobPosting, id=job_id, is_active=True)
    related_jobs = JobPosting.objects.filter(department=job.department, is_active=True).exclude(id=job.id)[:3]
    return Response({
        "job":          JobDetailSerializer(job).data,
        "related_jobs": JobPostingSerializer(related_jobs, many=True).data,
    })


# FIX 2: apply_job admin email now includes the full applicant details that were
#         missing in the old DRF version (salary, company, role, references, etc.)
@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def apply_job(request, job_id):
    job        = get_object_or_404(JobPosting, id=job_id, is_active=True)
    serializer = JobApplicationSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # Duplicate check
    if JobApplication.objects.filter(
        job_posting=job,
        email__iexact=serializer.validated_data["email"],
    ).exists():
        return Response(
            {"success": False, "message": "You have already applied for this position."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    application = serializer.save(job_posting=job)
    JobPosting.objects.filter(pk=job.pk).update(applications_count=F('applications_count') + 1)

    try:
        # --- Full admin email (matches Django HTML view) ---
        admin_subject = f"New Job Application: {job.title} - {application.first_name} {application.last_name}"
        admin_message = (
            f"New job application received for: {job.title}\n\n"
            f"Applicant Details:\n"
            f"Name: {application.first_name} {application.last_name}\n"
            f"Email: {application.email}\n"
            f"Phone: {application.phone}\n"
            f"Current Location: {application.current_location}\n"
            f"Willing to Relocate: {'Yes' if application.willing_to_relocate else 'No'}\n\n"
            f"Professional Information:\n"
            f"Current Company: {getattr(application, 'current_company', None) or 'Not provided'}\n"
            f"Current Role: {getattr(application, 'current_role', None) or 'Not provided'}\n"
            f"Years of Experience: {application.get_years_experience_display()}\n"
        )

        expected_salary = getattr(application, "expected_salary", None)
        if expected_salary:
            admin_message += f"Expected Salary: ₹{expected_salary:,} per annum\n"
        else:
            admin_message += "Expected Salary: Not specified\n"

        admin_message += (
            f"Earliest Start Date: {getattr(application, 'earliest_start_date', 'Not specified')}\n\n"
            f"Cover Letter:\n{application.cover_letter}\n\n"
            f"Portfolio/LinkedIn: {getattr(application, 'portfolio_url', None) or 'Not provided'}\n\n"
        )

        ref_name = getattr(application, "reference1_name", None)
        if ref_name:
            admin_message += (
                f"Reference:\n"
                f"{ref_name} ({getattr(application, 'reference1_relation', '')}) "
                f"- {getattr(application, 'reference1_email', '')}\n\n"
            )
        else:
            admin_message += "Reference:\nNo reference provided\n\n"

        visa_required = getattr(application, "visa_sponsorship_required", False)
        admin_message += (
            f"Visa Sponsorship Required: {'Yes' if visa_required else 'No'}\n"
            f"Applied at: {application.applied_at}\n\n"
            "Please review the attached resume and contact the candidate if suitable."
        )

        email_msg = EmailMessage(
            admin_subject,
            admin_message,
            settings.DEFAULT_FROM_EMAIL,
            [settings.ADMIN_EMAIL],
        )
        if application.resume:
            # read() is safe here; the file is freshly saved and cursor is at 0
            application.resume.seek(0)
            email_msg.attach(
                os.path.basename(application.resume.name),
                application.resume.read(),
                getattr(application.resume.file, "content_type", "application/octet-stream"),
            )
        email_msg.send(fail_silently=False)

        # --- Applicant confirmation email ---
        applicant_subject = f"Application Received: {job.title} at SegriTech"
        applicant_message = (
            f"Dear {application.first_name},\n\n"
            f"Thank you for your interest in the {job.title} position at SegriTech!\n\n"
            f"We have successfully received your application and our HR team will review it shortly. "
            f"Here's a summary of your application:\n\n"
            f"Position Applied For: {job.title}\n"
            f"Department: {job.get_department_display()}\n"
            f"Application Date: {application.applied_at.strftime('%B %d, %Y at %I:%M %p')}\n\n"
            f"What's Next?\n"
            f"- Our team typically reviews applications within 3-5 business days\n"
            f"- If your profile matches our requirements, we'll contact you to schedule an interview\n"
            f"- You can expect to hear from us within a week\n\n"
            f"About SegriTech:\n"
            f"SegriTech is a deep-tech agritech startup focused on transforming the way fruits and "
            f"vegetables are graded and sorted at the farm level.\n\n"
            f"If you have any questions about your application or the position, feel free to reply to this email.\n\n"
            f"Best regards,\nSegriTech HR Team\n"
            f"Email: {settings.ADMIN_EMAIL}\n"
            f"Website: https://segritech.com\n\n"
            f"---\nThis is an automated confirmation. Please do not reply directly to this email."
        )
        send_mail(
            applicant_subject,
            applicant_message,
            settings.DEFAULT_FROM_EMAIL,
            [application.email],
            fail_silently=False,
        )

    except Exception as e:
        logger.error(f"Email error in apply_job: {e}")
        # Application is already saved; warn but don't fail the request
        return Response(
            {
                "success": True,
                "message": (
                    f"Thank you for applying to {job.title}! "
                    "However, we could not send a confirmation email right now."
                ),
            },
            status=status.HTTP_201_CREATED,
        )

    return Response(
        {
            "success": True,
            "message": (
                f"Thank you for applying to {job.title}! "
                f"A confirmation email has been sent to {application.email}."
            ),
        },
        status=status.HTTP_201_CREATED,
    )


# =============================================================================
# NEWSLETTER
# =============================================================================

@api_view(["POST"])
def newsletter_signup(request):
    email = str(_data(request).get("email") or "").strip()
    if not email:
        return Response(
            {"success": False, "message": "Email is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"success": False, "message": "Invalid email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if NewsletterSubscriber.objects.filter(email__iexact=email).exists():
        return Response(
            {"success": False, "message": "You are already subscribed to our newsletter!"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    NewsletterSubscriber.objects.create(email=email.lower())
    return Response(
        {"success": True, "message": "Thank you for subscribing to our newsletter!"},
        status=status.HTTP_201_CREATED,
    )


# =============================================================================
# BLOG
# =============================================================================

@api_view(["GET"])
def blog_list(request):
    blog_posts  = BlogPost.objects.filter(is_published=True).order_by("-published_at", "-created_at")
    paginator   = Paginator(blog_posts, 6)
    page_number = request.GET.get("page", 1)
    page_obj    = paginator.get_page(page_number)

    return Response({
        "count":        paginator.count,
        "total_pages":  paginator.num_pages,
        "current_page": page_obj.number,
        "has_next":     page_obj.has_next(),
        "has_previous": page_obj.has_previous(),
        "results": [
            {
                "id":                  blog.id,
                "title":               blog.title,
                "slug":                blog.slug,
                "excerpt":             blog.excerpt,
                "author_name":         blog.author_name,
                "author_title":        blog.author_title,
                "author_image":        blog.author_image.url if blog.author_image else None,
                "featured_image":      blog.featured_image.url if blog.featured_image else None,
                "category":            blog.get_category_display(),
                "published_at":        blog.published_at,
                "estimated_read_time": blog.estimated_read_time,
                "views_count":         blog.views_count,
            }
            for blog in page_obj
        ],
    })


# FIX 3: blog_detail now excludes the specific slug from related posts
#         (was missing in old DRF version)
@api_view(["GET"])
def blog_detail(request, slug):
    blog_post = get_object_or_404(BlogPost, slug=slug, is_published=True)
    BlogPost.objects.filter(pk=blog_post.pk).update(views_count=F('views_count') + 1)
    blog_post.refresh_from_db(fields=["views_count"])

    related_posts = (
        BlogPost.objects
        .filter(category=blog_post.category, is_published=True)
        .exclude(id=blog_post.id)
        .exclude(slug=_EXCLUDED_BLOG_SLUG)  # mirrors Django HTML view
        [:3]
    )

    return Response({
        "blog_post": {
            "id":                  blog_post.id,
            "title":               blog_post.title,
            "slug":                blog_post.slug,
            "excerpt":             blog_post.excerpt,
            "content":             blog_post.content,
            "author_name":         blog_post.author_name,
            "author_title":        blog_post.author_title,
            "author_image":        blog_post.author_image.url if blog_post.author_image else None,
            "featured_image":      blog_post.featured_image.url if blog_post.featured_image else None,
            "category":            blog_post.get_category_display(),
            "tags":                blog_post.tags,
            "published_at":        blog_post.published_at,
            "estimated_read_time": blog_post.estimated_read_time,
            "views_count":         blog_post.views_count,
            "external_url":        blog_post.external_url,
            "custom_css":          blog_post.custom_css,
            "custom_js":           blog_post.custom_js,
        },
        "related_posts": [
            {
                "id":             post.id,
                "title":          post.title,
                "slug":           post.slug,
                "excerpt":        post.excerpt,
                "category":       post.get_category_display(),
                "featured_image": post.featured_image.url if post.featured_image else None,
                "published_at":   post.published_at,
            }
            for post in related_posts
        ],
    })


# =============================================================================
# EXPLORE
# =============================================================================

@api_view(["GET"])
def explore_coming_soon(request):
    return Response({"page": "explore", "status": "coming_soon"})


@api_view(["GET"])
def explore(request):
    return Response({"message": "Explore endpoint", "status": "success"})


# =============================================================================
# FAQ
# =============================================================================

@api_view(["GET"])
def faq_section(request):
    featured_faqs = FAQ.objects.filter(is_featured=True)
    return Response({"faqs": FAQSerializer(featured_faqs, many=True).data})


@api_view(["GET"])
def faq_page(request):
    all_faqs = FAQ.objects.all()
    return Response({"faqs": FAQSerializer(all_faqs, many=True).data})


# =============================================================================
# QWEN HELPERS  (private, not exposed as views)
# =============================================================================

def _qwen_post(payload: dict, timeout: int = 60) -> dict:
    """POST to Qwen API and return parsed JSON. Raises on non-2xx."""
    headers = {
        "Authorization": f"Bearer {QWEN_API_KEY}",
        "Content-Type": "application/json",
    }
    response = requests.post(QWEN_CHAT_URL, headers=headers, json=payload, timeout=timeout)
    response.raise_for_status()
    return response.json()


def _encode_image(image_path: str) -> str:
    with open(image_path, "rb") as f:
        return base64.b64encode(f.read()).decode("utf-8")


def _extract_json(text: str) -> dict:
    """Strip markdown fences and parse JSON; falls back to regex extraction."""
    text = text.replace("```json", "").replace("```", "").strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[^{}]*\{[^{}]*\}[^{}]*\}|\{[^{}]*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise ValueError("Response does not contain valid JSON")


def detect_fruit_type(image_path: str) -> tuple:
    """Return (fruit_type_str, confidence_str) for the image."""
    image_data = _encode_image(image_path)
    prompt = (
        "Identify the type of fruit in this image. Return ONLY a JSON object:\n\n"
        '{\n    "fruit_type": "apple/pomegranate/orange/onion/capsicum/potato/tomato/'
        'lemon/mango/banana/grape/guava/strawberry",\n'
        '    "confidence": "high/medium/low"\n}\n\n'
        "If you cannot identify the fruit, set fruit_type to \"unknown\"."
    )
    payload = {
        "model": "qwen-vl-plus",
        "messages": [{
            "role": "user",
            "content": [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_data}"}},
                {"type": "text", "text": prompt},
            ],
        }],
        "max_tokens": 500,
        "temperature": 0.1,
    }
    try:
        result     = _qwen_post(payload)
        detection  = _extract_json(result["choices"][0]["message"]["content"])
        fruit_type = str(detection.get("fruit_type", "unknown")).strip().lower()
        if fruit_type not in _ALLOWED_CROPS:
            fruit_type = "unknown"
        confidence = detection.get("confidence", "low")
        logger.info(f"Detected fruit: {fruit_type} (confidence: {confidence})")
        return fruit_type, confidence
    except Exception as e:
        logger.error(f"Fruit detection failed: {e}")
        return "unknown", "low"


def analyze_fruit_with_qwen(image_path: str, crop_type: str) -> dict:
    """Return structured quality-assessment dict for the given crop image."""
    image_data = _encode_image(image_path)
    prompt = (
        f"You are an expert agricultural scientist and fruit quality grader.\n"
        f"Analyse this {crop_type} image thoroughly and provide a detailed professional assessment.\n\n"
        f"First, count the number of distinct {crop_type} fruits visible in the image. "
        f"If multiple fruits are present, provide an overall assessment for the group, "
        f"including average quality and any notable variations.\n\n"
        f"Return ONLY valid JSON with these exact keys:\n\n"
        f"{{\n"
        f'    "fruit_count": "number of {crop_type} fruits visible (integer)",\n'
        f'    "crop_scientific_name": "scientific/Latin name",\n'
        f'    "variety": "specific variety if identifiable",\n'
        f'    "grade": "Grade 1/Grade 2/Grade 3",\n'
        f'    "skin": "skin condition, texture, blemishes",\n'
        f'    "brix_level": "low/medium/high or numerical range",\n'
        f'    "acidity_tartness": "low/medium/high",\n'
        f'    "texture": "internal texture assessment",\n'
        f'    "firmness": "soft/medium/firm",\n'
        f'    "nutritional_value": "general nutritional assessment",\n'
        f'    "color": "color analysis and ripeness indication",\n'
        f'    "disease": "none or specific disease/pathogen",\n'
        f'    "ripeness": "under-ripe/ripe/over-ripe with stage details",\n'
        f'    "flavor": "expected flavor profile",\n'
        f'    "pest_damage": "none or specific pest damage",\n'
        f'    "overall_quality": "excellent/good/average/poor",\n'
        f'    "market_value": "premium/standard/economy",\n'
        f'    "shelf_life": "estimated remaining shelf life",\n'
        f'    "harvest_timing": "optimal/early/late"\n'
        f"}}\n\n"
        f'If a parameter cannot be determined, use "Not determinable from image".\n'
        f"IMPORTANT: Return ONLY the JSON object, no extra text."
    )
    payload = {
        "model": "qwen-vl-plus",
        "messages": [{
            "role": "user",
            "content": [
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_data}"}},
                {"type": "text", "text": prompt},
            ],
        }],
        "max_tokens": 2000,
        "temperature": 0.1,
    }
    result = _qwen_post(payload)
    if not result.get("choices"):
        raise ValueError("No choices in Qwen API response")
    return _extract_json(result["choices"][0]["message"]["content"])


_ALLOWED_CROPS = {
    "apple", "pomegranate", "orange", "onion", "capsicum", "potato", "tomato",
    "lemon", "mango", "banana", "grape", "guava", "strawberry",
}
_MAX_IMAGE_BYTES = 8 * 1024 * 1024


def _validate_upload(uploaded_file):
    """Return an error string if the upload is not an acceptable image, else None."""
    if uploaded_file.size > _MAX_IMAGE_BYTES:
        return "Image too large (max 8MB)."
    ext = os.path.splitext(uploaded_file.name)[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        return "Only JPG, PNG or WEBP images are allowed."
    return None


def _save_original_and_analyse(file_path: str, crop_type: str) -> dict:
    """Copy image to original_images/, run Qwen analysis, return response dict."""
    crop_type = re.sub(r"[^a-z]", "", (crop_type or "").lower())
    original_images_dir = os.path.join(settings.MEDIA_ROOT, "original_images")
    os.makedirs(original_images_dir, exist_ok=True)
    original_filename = f"original_{crop_type}_{uuid.uuid4().hex[:8]}.jpg"
    shutil.copy2(file_path, os.path.join(original_images_dir, original_filename))

    result = analyze_fruit_with_qwen(file_path, crop_type)
    return {
        "success":            True,
        "analysis":           result,
        "original_image_url": f"{settings.MEDIA_URL}original_images/{original_filename}",
        "detected_fruit":     crop_type,
        "timestamp":          timezone.now().isoformat(),
        "model_used":         "Qwen-VL",
    }


def _analyze_crop(request, crop_type: str):
    """Shared upload → analyse → cleanup pipeline for all per-crop endpoints."""
    uploaded_file = request.FILES.get("image")
    if not uploaded_file:
        return Response(
            {"success": False, "error": "No image provided."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    fs        = FileSystemStorage(location=os.path.join(settings.MEDIA_ROOT, "temp"))
    filename  = fs.save(uploaded_file.name, uploaded_file)
    file_path = fs.path(filename)

    try:
        data = _save_original_and_analyse(file_path, crop_type)
        return Response(data, status=status.HTTP_200_OK)
    except Exception as e:
        logger.error(f"Analysis error ({crop_type}): {e}")
        return Response(
            {"success": False, "error": str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


# =============================================================================
# FRUIT ANALYSIS VIEWS
# =============================================================================

@api_view(["GET"])
def test_qwen_connection(request):
    payload = {
        "model": "qwen-plus",
        "messages": [{"role": "user", "content": "What is 2+2? Answer in one word."}],
        "max_tokens": 10,
    }
    try:
        result = _qwen_post(payload, timeout=30)
        answer = result["choices"][0]["message"]["content"]
        return Response({
            "status":  "success",
            "response": answer,
            "api_url": QWEN_CHAT_URL,
            "message": "Qwen API is working correctly!",
        })
    except Exception as e:
        return Response(
            {"status": "error", "error": str(e), "api_url": QWEN_CHAT_URL, "message": "Qwen API connection failed."},
            status=status.HTTP_502_BAD_GATEWAY,
        )


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_fruit_auto(request):
    uploaded_file = request.FILES.get("image")
    if not uploaded_file:
        return Response(
            {"success": False, "error": "No image provided."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    upload_err = _validate_upload(uploaded_file)
    if upload_err:
        return Response({"success": False, "error": upload_err}, status=status.HTTP_400_BAD_REQUEST)

    if not _otp_cooldown_ok(f"ip_{request.META.get('REMOTE_ADDR', '')}", seconds=3):
        return Response(
            {"success": False, "error": "Too many requests. Please wait a few seconds."},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )

    fs        = FileSystemStorage(location=os.path.join(settings.MEDIA_ROOT, "temp"))
    filename  = fs.save(uploaded_file.name, uploaded_file)
    file_path = fs.path(filename)

    try:
        detected_fruit, confidence = detect_fruit_type(file_path)
        if detected_fruit == "unknown":
            return Response(
                {
                    "success":        False,
                    "error":          (
                        "Could not identify the fruit in the image. "
                        "Please ensure the image clearly shows a fruit and try again."
                    ),
                    "detected_fruit": "unknown",
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        data = _save_original_and_analyse(file_path, detected_fruit)
        data["detection_confidence"] = confidence
        return Response(data, status=status.HTTP_200_OK)
    except Exception as e:
        logger.error(f"Auto-analyse error: {e}")
        return Response(
            {"success": False, "error": str(e), "detected_fruit": "error"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_potato(request):
    return _analyze_crop(request, "potato")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_apple(request):
    return _analyze_crop(request, "apple")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_pomegranate(request):
    return _analyze_crop(request, "pomegranate")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_orange(request):
    return _analyze_crop(request, "orange")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_onion(request):
    return _analyze_crop(request, "onion")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_capsicum(request):
    return _analyze_crop(request, "capsicum")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_tomato(request):
    return _analyze_crop(request, "tomato")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_lemon(request):
    return _analyze_crop(request, "lemon")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_mango(request):
    return _analyze_crop(request, "mango")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_banana(request):
    return _analyze_crop(request, "banana")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_grape(request):
    return _analyze_crop(request, "grape")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_guava(request):
    return _analyze_crop(request, "guava")

@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
def analyze_strawberry(request):
    return _analyze_crop(request, "strawberry")


# =============================================================================
# FEEDBACK
# =============================================================================

@api_view(["POST"])
def submit_feedback(request):
    data    = _data(request)
    subject = str(data.get("subject") or "").strip()
    message = str(data.get("message") or "").strip()

    if not subject or not message:
        return Response(
            {"success": False, "message": "Please fill in all required fields."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    feedback_type = str(data.get("feedback_type") or "feedback")[:20]
    email         = str(data.get("email") or "").strip() or None
    name          = str(data.get("name") or "").strip() or None

    if request.user.is_authenticated:
        name  = name or request.user.get_full_name() or request.user.username
        email = email or request.user.email
    if not name or not email:
        return Response(
            {"success": False, "message": "Name and email are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    feedback = Feedback.objects.create(
        feedback_type=feedback_type,
        subject=subject,
        message=message,
        email=email,
        name=name,
    )
    try:
        send_mail(
            f"New {feedback.get_feedback_type_display()}: {subject}",
            (
                f"New {feedback.get_feedback_type_display()} received:\n\n"
                f"Submitted by: {name}\nEmail: {email}\n"
                f"Subject: {subject}\n\nMessage:\n{message}\n\n"
                f"You can view and respond to this in the admin panel."
            ),
            settings.DEFAULT_FROM_EMAIL,
            [settings.ADMIN_EMAIL],
            fail_silently=False,
        )
    except Exception as e:
        logger.error(f"Failed to send feedback email: {e}")

    return Response(
        {"success": True, "message": "Thank you for your feedback! We will review it soon."},
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def get_user_feedback(request):
    if not request.user.is_authenticated:
        return Response(
            {"success": False, "message": "Authentication required."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    feedback_list = Feedback.objects.filter(email=request.user.email).exclude(email="").order_by("-submitted_at")
    return Response({
        "success": True,
        "feedback": [
            {
                "id":            f.id,
                "type":          f.feedback_type,
                "subject":       f.subject,
                "message":       f.message,
                "status":        "resolved" if f.is_resolved else "open",
                "created_at":    f.submitted_at.isoformat(),
                "has_responses": f.responses.exists(),
            }
            for f in feedback_list
        ],
    })


# =============================================================================
# NOTIFICATIONS
# =============================================================================

@api_view(["GET"])
def get_user_notifications(request):
    if not request.user.is_authenticated:
        return Response(
            {"success": False, "message": "Authentication required."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    notifications = (
        UserNotification.objects
        .filter(user_email=request.user.email, is_read=False)
        .exclude(user_email="")
        .order_by("-created_at")
    )
    return Response({
        "success": True,
        "notifications": [
            {
                "id":                  n.id,
                "title":               n.title,
                "message":             n.message,
                "created_at":          n.created_at.isoformat(),
            }
            for n in notifications[:10]
        ],
        "unread_count": notifications.count(),
    })


@api_view(["POST"])
def mark_notification_read(request):
    if not request.user.is_authenticated:
        return Response(
            {"success": False, "message": "Authentication required."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    notification_id = str(_data(request).get("notification_id") or "")
    if not notification_id.isdigit():
        return Response(
            {"success": False, "message": "Notification ID is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        notification = UserNotification.objects.get(id=notification_id, user_email=request.user.email)
    except UserNotification.DoesNotExist:
        return Response(
            {"success": False, "message": "Notification not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    notification.is_read = True
    notification.save()
    return Response({"success": True, "message": "Notification marked as read."})


# =============================================================================
# APP VERSION
# =============================================================================

@api_view(["GET"])
def get_current_version(request):
    current = AppVersion.objects.filter(is_active=True).first()
    version_data = (
        {
            "version_number": current.version_name,
            "release_date":   current.updated_at.isoformat(),
            "release_notes":  current.release_notes,
        }
        if current else None
    )
    return Response({"success": True, "version": version_data})


# =============================================================================
# OTP / AUTH
# =============================================================================

def _otp_cooldown_ok(key_part, seconds=30):
    """Allow one action per key every `seconds` (cache-based)."""
    from django.core.cache import cache
    return cache.add(f"cd_{key_part}", 1, seconds)


def _otp_fail(otp_obj, max_attempts=5):
    """Count wrong guesses; burn the OTP after max_attempts."""
    from django.core.cache import cache
    key = f"otp_fail_{otp_obj.pk}"
    n = (cache.get(key) or 0) + 1
    cache.set(key, n, 600)
    if n >= max_attempts:
        otp_obj.delete()


@api_view(["POST"])
def send_otp(request):
    mobile_number = request.data.get("mobile_number", "").strip()
    if not mobile_number or len(mobile_number) != 10 or not mobile_number.isdigit():
        return Response(
            {"success": False, "message": "Please enter a valid 10-digit mobile number."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not _otp_cooldown_ok(mobile_number):
        return Response(
            {"success": False, "message": "Please wait a moment before requesting another OTP."},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
    otp_code   = f"{secrets.randbelow(900000) + 100000}"
    session_id = secrets.token_urlsafe(32)
    expires_at = timezone.now() + timedelta(minutes=10)

    OTPVerification.objects.filter(mobile_number=mobile_number).delete()
    OTPVerification.objects.create(
        mobile_number=mobile_number,
        otp_code=otp_code,
        session_id=session_id,
        expires_at=expires_at,
    )

    # TODO: integrate SMS provider (Twilio / Fast2SMS / MSG91) here
    logger.info(f"OTP for {mobile_number}: {otp_code}")  # remove in production

    return Response({
        "success":       True,
        "message":       "OTP sent successfully.",
        "session_id":    session_id,
        "mobile_number": mobile_number,
    })


@api_view(["POST"])
def verify_otp(request):
    mobile_number = request.data.get("mobile_number", "").strip()
    otp_code      = request.data.get("otp_code", "").strip()
    session_id    = request.data.get("session_id", "").strip()

    if not all([mobile_number, otp_code, session_id]):
        return Response(
            {"success": False, "message": "Missing required fields."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        otp_obj = OTPVerification.objects.get(mobile_number=mobile_number, session_id=session_id)
    except OTPVerification.DoesNotExist:
        return Response(
            {"success": False, "message": "Invalid OTP session."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if otp_obj.is_expired():
        otp_obj.delete()
        return Response(
            {"success": False, "message": "OTP has expired. Please request a new one."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if otp_obj.is_verified:
        return Response(
            {"success": False, "message": "OTP already verified."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not secrets.compare_digest(otp_obj.otp_code, otp_code):
        _otp_fail(otp_obj)
        return Response(
            {"success": False, "message": "Invalid OTP code."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    otp_obj.is_verified = True
    otp_obj.save()

    profile, created = UserProfile.objects.get_or_create(
        mobile_number=mobile_number,
        defaults={"is_verified": True},
    )
    if not created:
        UserProfile.objects.filter(mobile_number=mobile_number).update(is_verified=True)
    # "existing user" only if they actually completed signup before
    existing = (not created) and bool(profile.email)

    return Response({
        "success":       True,
        "message":       "OTP verified successfully.",
        "session_id":    session_id,
        "mobile_number": mobile_number,
        "user_exists":   existing,
    })


@api_view(["POST"])
def resend_otp(request):
    mobile_number = request.data.get("mobile_number", "").strip()
    if not mobile_number:
        return Response(
            {"success": False, "message": "Mobile number is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if not (mobile_number.isdigit() and len(mobile_number) == 10):
        return Response(
            {"success": False, "message": "Please enter a valid 10-digit mobile number."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if not _otp_cooldown_ok(mobile_number):
        return Response(
            {"success": False, "message": "Please wait a moment before requesting another OTP."},
            status=status.HTTP_429_TOO_MANY_REQUESTS,
        )
    OTPVerification.objects.filter(mobile_number=mobile_number).delete()
    otp_code       = f"{secrets.randbelow(900000) + 100000}"
    new_session_id = secrets.token_urlsafe(32)
    expires_at     = timezone.now() + timedelta(minutes=10)

    OTPVerification.objects.create(
        mobile_number=mobile_number,
        otp_code=otp_code,
        session_id=new_session_id,
        expires_at=expires_at,
    )

    logger.info(f"Resent OTP for {mobile_number}: {otp_code}")  # remove in production

    return Response({
        "success":       True,
        "message":       "OTP resent successfully.",
        "session_id":    new_session_id,
        "mobile_number": mobile_number,
    })


@api_view(["POST"])
def complete_signup(request):
    mobile_number = request.data.get("mobile_number", "").strip()
    session_id    = request.data.get("session_id", "").strip()
    email         = request.data.get("email", "").strip()
    full_name     = request.data.get("full_name", "").strip()

    if not all([mobile_number, session_id, email, full_name]):
        return Response(
            {"success": False, "message": "Missing required fields."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        otp_obj = OTPVerification.objects.get(
            mobile_number=mobile_number,
            session_id=session_id,
            is_verified=True,
        )
    except OTPVerification.DoesNotExist:
        return Response(
            {"success": False, "message": "Invalid or unverified OTP session."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"success": False, "message": "Please enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    profile, _ = UserProfile.objects.update_or_create(
        mobile_number=mobile_number,
        defaults={"email": email, "full_name": full_name, "is_verified": True},
    )
    otp_obj.delete()

    return Response(
        {
            "success": True,
            "message": "Signup completed successfully.",
            "user_profile": {
                "mobile_number": profile.mobile_number,
                "email":         profile.email,
                "full_name":     profile.full_name,
            },
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def check_user_exists(request):
    mobile_number = request.GET.get("mobile_number", "").strip()
    if not mobile_number:
        return Response(
            {"exists": False, "message": "Mobile number is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    exists = UserProfile.objects.filter(mobile_number=mobile_number, is_verified=True).exists()
    return Response({"exists": exists, "mobile_number": mobile_number})


# =============================================================================
# REPORTS
# FIX (partial): save_report now accepts JSON body (Content-Type: application/json)
#                via JSONParser in addition to form data, matching the original
#                Django view which used json.loads(request.body).
#                The filename uuid bug (id used before save) is also fixed here.
# =============================================================================

@api_view(["POST"])
@parser_classes([JSONParser, MultiPartParser, FormParser])
def save_report(request):
    if not request.user.is_authenticated:
        return Response(
            {"success": False, "message": "Authentication required."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    pdf_b64_raw = request.data.get("pdf_base64", "")
    meta        = request.data.get("meta", {})

    if not pdf_b64_raw:
        return Response(
            {"error": "pdf_base64 is required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Strip optional data-URI prefix  (data:application/pdf;base64,<data>)
    if "," in pdf_b64_raw:
        pdf_b64_raw = pdf_b64_raw.split(",", 1)[1]

    try:
        pdf_binary = base64.b64decode(pdf_b64_raw)
    except Exception:
        return Response(
            {"error": "Invalid base64 data."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Build the model instance without saving so we can generate a uuid-based
    # filename (avoids the bug where id is None before the first save())
    report = FruitReport(
        user=request.user,
        total_fruits=meta.get("total_fruits", 0),
        grade_counts=meta.get("grade_counts", {}),
    )
    file_name = f"report_{uuid.uuid4().hex[:8]}_{request.user.username}.pdf"
    report.pdf_file.save(file_name, ContentFile(pdf_binary), save=True)

    return Response(
        {
            "status":       "saved",
            "report_id":    report.id,
            "download_url": report.pdf_file.url,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
def report_history(request):
    if not request.user.is_authenticated:
        return Response(
            {"success": False, "message": "Authentication required."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    reports = FruitReport.objects.filter(user=request.user).values(
        "id", "created_at", "total_fruits", "grade_counts", "pdf_file"
    )
    return Response([
        {
            "id":           r["id"],
            "created_at":   r["created_at"],
            "total_fruits": r["total_fruits"],
            "grade_counts": r["grade_counts"],
            "pdf_url":      request.build_absolute_uri(settings.MEDIA_URL + r["pdf_file"]),
        }
        for r in reports
    ])