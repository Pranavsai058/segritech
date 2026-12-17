from rest_framework import serializers
from .models import ProductInquiry,ProductCategory,JobPosting
from .models import Product, BlogPost, Testimonial, FAQ,  JobApplication
from .models import Contact
from django.db import models

# ---------------------------------------------------------------------------
# All uploaded files/images are returned as RELATIVE urls ("/media/..."), so they
# resolve on whatever host/scheme the visitor is using (http, https, www, IP) and
# never depend on proxy headers. nginx serves /media/ from the same origin.
# ---------------------------------------------------------------------------
class _RelativeUrlMixin:
    def to_representation(self, value):
        if not value:
            return None
        try:
            return value.url
        except ValueError:
            return None


class RelativeFileField(_RelativeUrlMixin, serializers.FileField):
    pass


class RelativeImageField(_RelativeUrlMixin, serializers.ImageField):
    pass


serializers.ModelSerializer.serializer_field_mapping[models.FileField] = RelativeFileField
serializers.ModelSerializer.serializer_field_mapping[models.ImageField] = RelativeImageField


class ContactSerializer(serializers.ModelSerializer):
    # Blank / missing inquiry type falls back to 'general' instead of a 400
    inquiry_type = serializers.ChoiceField(
        choices=Contact.INQUIRY_CHOICES, required=False, allow_blank=True, default='general'
    )

    def validate_inquiry_type(self, value):
        return value or 'general'

    class Meta:
        model = Contact
        fields = [
            "name",
            "email",
            "phone",
            "company",
            "inquiry_type",
            "subject",
            "message",
        ]
        
class ProductInquirySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductInquiry
        fields = [
            'product',
            'name',
            'email',
            'phone',
            'company',
            'inquiry_type',
            'message',
        ]
        
class ProductMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ['id', 'name', 'slug', 'short_description', 'main_image']

class BlogMiniSerializer(serializers.ModelSerializer):
    class Meta:
        model = BlogPost
        fields = ['id', 'title', 'slug', 'published_at']

class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = ['id', 'name']

class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ['id', 'question', 'answer']

class ProductCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductCategory
        fields = [
            'id', 
            'name', 
            'slug', 
            'category_type',
            'description',      # ✅ Added
            'short_description', # ✅ Added
            'image',            # ✅ Added
            'icon',             # ✅ Added
            'display_order'     # ✅ Added
        ]

# serializers.py
class ProductSerializer(serializers.ModelSerializer):
    main_image = serializers.SerializerMethodField()
    brochure = serializers.SerializerMethodField()
    category = ProductCategorySerializer(read_only=True)
    
    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'category',
            'short_description', 'detailed_description',
            'main_image', 'gallery_images',
            'brochure',
            'is_available',
            'key_features',
            'price_range',
        ]
    
    def get_main_image(self, obj):
        if obj.main_image:
            return obj.main_image.url
        return None

    def get_brochure(self, obj):
        if obj.brochure:
            return obj.brochure.url
        return None
class ProductListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            'id',
            'name',
            'slug',
            'short_description',
            'main_image',
            'price_range'
        ]

class JobPostingSerializer(serializers.ModelSerializer):
    department_display = serializers.CharField(source='get_department_display', read_only=True)
    job_type_display = serializers.CharField(source='get_job_type_display', read_only=True)
    experience_level_display = serializers.CharField(source='get_experience_level_display', read_only=True)
    
    class Meta:
        model = JobPosting
        fields = [
            'id',
            'title',
            'description',  # ✅ Added
            'department',
            'department_display',  # ✅ Added
            'job_type',
            'job_type_display',  # ✅ Added
            'experience_level',
            'experience_level_display',  # ✅ Added
            'remote_allowed',
            'location',
            'salary_range',  # ✅ Added (if you have this field)
            'created_at',  # ✅ Added (if you have this field)
        ]
class JobDetailSerializer(serializers.ModelSerializer):
    department_display = serializers.CharField(source='get_department_display', read_only=True)
    job_type_display = serializers.CharField(source='get_job_type_display', read_only=True)
    experience_level_display = serializers.CharField(source='get_experience_level_display', read_only=True)
    
    class Meta:
        model = JobPosting
        fields = [
            'id',
            'title',
            'description',
            'responsibilities',
            'requirements',
            'nice_to_have',
            'benefits',
            'department',
            'department_display',
            'job_type',
            'job_type_display',
            'experience_level',
            'experience_level_display',
            'location',
            'salary_range',
            'equity_offered',
            'remote_allowed',
            'deadline',
            'created_at',
            'company_logo',  # if you have this field
        ]

from datetime import date

class JobApplicationSerializer(serializers.ModelSerializer):

    class Meta:
        model = JobApplication
        fields = [
            'first_name',
            'last_name',
            'email',
            'phone',
            'current_location',
            'willing_to_relocate',
            'current_company',
            'current_role',
            'years_experience',
            'resume',
            'cover_letter',
            'portfolio_url',
            'expected_salary',
            'earliest_start_date',
            'visa_sponsorship_required',
            'reference1_name',
            'reference1_email',
            'reference1_phone',
            'reference1_relation'
        ]

    def to_internal_value(self, data):
        # Frontend sends years as a free number (e.g. 3, 7, 2.5); model stores buckets.
        data = data.copy() if hasattr(data, 'copy') else dict(data)
        raw = data.get('years_experience')
        if raw not in (None, ''):
            raw = str(raw).strip()
            if raw not in ('0', '1', '2', '3', '4', '5', '6-10', '10+'):
                try:
                    n = max(float(raw), 0)
                    data['years_experience'] = (
                        str(int(n)) if n <= 5 and n == int(n) else
                        '5' if n <= 5 else '6-10' if n <= 10 else '10+'
                    )
                except ValueError:
                    pass
        return super().to_internal_value(data)

    def validate_resume(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Resume file size should not exceed 5MB.")

        allowed_extensions = ['pdf', 'doc', 'docx']
        ext = value.name.split('.')[-1].lower()
        if ext not in allowed_extensions:
            raise serializers.ValidationError("Upload resume in PDF, DOC, or DOCX format.")

        return value

    def validate_earliest_start_date(self, value):
        if value < date.today():
            raise serializers.ValidationError("Start date cannot be in the past.")

        today = date.today()
        try:
            max_future = today.replace(year=today.year + 2)
        except ValueError:  # Feb 29
            max_future = today.replace(year=today.year + 2, day=28)
        if value > max_future:
            raise serializers.ValidationError("Start date cannot be more than 2 years in future.")

        return value