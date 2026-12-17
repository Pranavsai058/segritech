# first/models.py
from django.db import models
from django.utils import timezone
from django.contrib.auth.models import User


# =============================================================================
#  CONTACT & INQUIRIES
# =============================================================================
class Contact(models.Model):
    INQUIRY_CHOICES = [
        ('general', 'General Inquiry'),
        ('product', 'Product Information'),
        ('support', 'Technical Support'),
        ('partnership', 'Partnership Opportunity'),
        ('demo', 'Request Demo'),
        ('pricing', 'Pricing Information'),
        ('other', 'Other'),
    ]

    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20, blank=True)
    company = models.CharField(max_length=100, blank=True)
    inquiry_type = models.CharField(max_length=20, choices=INQUIRY_CHOICES, default='general')
    subject = models.CharField(max_length=200)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} - {self.subject}"


class ProductInquiry(models.Model):
    product = models.ForeignKey('Product', on_delete=models.CASCADE, related_name='inquiries')
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    company = models.CharField(max_length=100, blank=True)
    inquiry_type = models.CharField(
        max_length=20,
        choices=[
            ('pricing', 'Pricing Information'),
            ('demo', 'Request Demo'),
            ('specs', 'Technical Specifications'),
            ('customization', 'Customization Options'),
            ('bulk_order', 'Bulk Order Inquiry'),
            ('partnership', 'Partnership Opportunity'),
        ],
    )
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_responded = models.BooleanField(default=False)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Product Inquiry'
        verbose_name_plural = 'Product Inquiries'

    def __str__(self):
        return f"{self.name} - {self.product.name}"


# =============================================================================
#  PRODUCT CATALOG
# =============================================================================
class ProductCategory(models.Model):
    CATEGORY_CHOICES = [
        ('size_graders', 'Size Graders'),
        ('quality_graders', 'Quality Graders'),
        ('weight_graders', 'Weight Graders'),
        ('cleaning_machines', 'Cleaning Machines'),
        ('packing_robots', 'Packing Robots'),
    ]

    name = models.CharField(max_length=100)
    slug = models.SlugField(unique=True)
    category_type = models.CharField(max_length=20, choices=CATEGORY_CHOICES, unique=True)
    description = models.TextField()
    short_description = models.CharField(max_length=200)
    image = models.ImageField(upload_to='categories/', help_text='Category banner image')
    icon = models.CharField(max_length=50, help_text='FontAwesome icon class', default='fas fa-cogs')
    is_active = models.BooleanField(default=True)
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', 'name']
        verbose_name = 'Product Category'
        verbose_name_plural = 'Product Categories'

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(ProductCategory, on_delete=models.CASCADE, related_name='products')
    name = models.CharField(max_length=400)
    slug = models.SlugField(unique=True)
    short_description = models.CharField(max_length=400)
    detailed_description = models.TextField()

    # Technical Specifications
    specifications = models.TextField(help_text='Technical specifications in JSON or structured format')
    dimensions = models.CharField(max_length=100, blank=True, help_text='L x W x H')
    weight = models.CharField(max_length=50, blank=True)
    power_requirements = models.CharField(max_length=100, blank=True)
    capacity = models.CharField(max_length=100, blank=True, help_text='Processing capacity per hour')

    # Media
    main_image = models.ImageField(upload_to='products/', blank=True)
    gallery_images = models.TextField(blank=True, help_text='Comma-separated list of image URLs')
    video_url = models.URLField(blank=True, help_text='YouTube or Vimeo URL')
    brochure = models.FileField(upload_to='brochures/', blank=True)

    # Pricing and Availability
    price_range = models.CharField(max_length=100, blank=True, help_text='e.g., ₹50,000 - ₹75,000')
    is_available = models.BooleanField(default=True)
    lead_time = models.CharField(max_length=50, blank=True, help_text='Manufacturing/delivery time')

    # Features and Benefits
    key_features = models.TextField(help_text='JSON list of key features')
    applications = models.TextField(help_text='Suitable applications and use cases')
    benefits = models.TextField(help_text='Key benefits and advantages')

    # SEO and Meta
    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.CharField(max_length=400, blank=True)

    # Status
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    display_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category', 'display_order', 'name']

    def __str__(self):
        return f"{self.name} ({self.category.name})"


# =============================================================================
#  CAREERS
# =============================================================================
class JobPosting(models.Model):
    JOB_TYPE_CHOICES = [
        ('full_time', 'Full Time'), ('part_time', 'Part Time'), ('internship', 'Internship'),
        ('contract', 'Contract'), ('remote', 'Remote'),
    ]
    EXPERIENCE_LEVEL_CHOICES = [
        ('entry', 'Entry Level'), ('junior', 'Junior (1-3 years)'), ('mid', 'Mid Level (3-5 years)'),
        ('senior', 'Senior (5+ years)'), ('lead', 'Lead/Principal'),
    ]
    DEPARTMENT_CHOICES = [
        ('engineering', 'Engineering & Development'), ('ai_ml', 'AI & Machine Learning'),
        ('hardware', 'Hardware & Robotics'), ('product', 'Product Management'),
        ('sales', 'Sales & Marketing'), ('operations', 'Operations'),
        ('finance', 'Finance & Administration'), ('hr', 'Human Resources'),
    ]

    title = models.CharField(max_length=200)
    company_logo = models.ImageField(upload_to='company_logos/', blank=True, null=True)
    department = models.CharField(max_length=20, choices=DEPARTMENT_CHOICES)
    job_type = models.CharField(max_length=20, choices=JOB_TYPE_CHOICES)
    experience_level = models.CharField(max_length=20, choices=EXPERIENCE_LEVEL_CHOICES)
    location = models.CharField(max_length=100, default='Bangalore, India')
    remote_allowed = models.BooleanField(default=False)

    description = models.TextField()
    responsibilities = models.TextField()
    requirements = models.TextField()
    nice_to_have = models.TextField(blank=True)
    benefits = models.TextField(blank=True)

    salary_min = models.IntegerField(blank=True, null=True)
    salary_max = models.IntegerField(blank=True, null=True)
    equity_offered = models.BooleanField(default=False)

    is_active = models.BooleanField(default=True)
    applications_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    deadline = models.DateField(blank=True, null=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.get_job_type_display()}"

    @property
    def salary_range(self):
        if self.salary_min and self.salary_max:
            return f"₹{self.salary_min:,} - ₹{self.salary_max:,} per annum"
        if self.salary_min:
            return f"₹{self.salary_min:,}+ per annum"
        return "Competitive"


class JobApplication(models.Model):
    STATUS_CHOICES = [
        ('submitted', 'Application Submitted'), ('under_review', 'Under Review'),
        ('shortlisted', 'Shortlisted'), ('interview_scheduled', 'Interview Scheduled'),
        ('interview_completed', 'Interview Completed'), ('offer_extended', 'Offer Extended'),
        ('hired', 'Hired'), ('rejected', 'Rejected'), ('withdrawn', 'Withdrawn'),
    ]

    job_posting = models.ForeignKey(JobPosting, on_delete=models.CASCADE, related_name='applications')

    first_name = models.CharField(max_length=50)
    last_name = models.CharField(max_length=50)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    current_location = models.CharField(max_length=100)
    willing_to_relocate = models.BooleanField(default=False)

    current_company = models.CharField(max_length=100, blank=True)
    current_role = models.CharField(max_length=100, blank=True)
    years_experience = models.CharField(
        max_length=20,
        choices=[
            ('0', 'Fresh Graduate'), ('1', '1 Year'), ('2', '2 Years'), ('3', '3 Years'),
            ('4', '4 Years'), ('5', '5 Years'), ('6-10', '6-10 Years'), ('10+', '10+ Years'),
        ],
    )

    resume = models.FileField(upload_to='resumes/', help_text='Upload your resume (PDF format preferred)')
    cover_letter = models.TextField()
    portfolio_url = models.URLField(blank=True)

    expected_salary = models.IntegerField(blank=True, null=True)
    earliest_start_date = models.DateField()
    visa_sponsorship_required = models.BooleanField(default=False)

    reference1_name = models.CharField(max_length=100, blank=True)
    reference1_email = models.EmailField(blank=True)
    reference1_phone = models.CharField(max_length=20, blank=True)
    reference1_relation = models.CharField(max_length=100, blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='submitted')
    notes = models.TextField(blank=True)

    applied_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-applied_at']
        unique_together = ['job_posting', 'email']

    def __str__(self):
        return f"{self.first_name} {self.last_name} - {self.job_posting.title}"

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"


# =============================================================================
#  BLOG & TESTIMONIALS
# =============================================================================
class BlogPost(models.Model):
    CATEGORY_CHOICES = [
        ('automation', 'Automation'), ('research', 'Research'), ('case_study', 'Case Study'),
        ('industry_news', 'Industry News'), ('market-analysis', 'Market Analysis'),
        ('technology', 'Technology'), ('sustainability', 'Sustainability'),
    ]

    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    author_name = models.CharField(max_length=100)
    author_title = models.CharField(max_length=100, help_text='e.g., Research Scientist, Product Manager')
    author_image = models.ImageField(upload_to='blog_authors/', blank=True)

    excerpt = models.CharField(max_length=400)
    content = models.TextField()
    featured_image = models.ImageField(upload_to='blog_images/')

    gallery_images = models.TextField(blank=True, help_text='JSON array of additional images')
    video_url = models.URLField(blank=True)

    custom_css = models.TextField(blank=True)
    custom_js = models.TextField(blank=True)
    content_sections = models.TextField(blank=True, help_text='JSON array for structured sections')

    external_url = models.URLField(blank=True)

    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.CharField(max_length=400, blank=True)
    tags = models.CharField(max_length=200, blank=True)

    estimated_read_time = models.IntegerField(default=5)

    is_published = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    views_count = models.IntegerField(default=0)
    comments_count = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ['-published_at', '-created_at']
        verbose_name = 'Blog Post'
        verbose_name_plural = 'Blog Posts'

    def __str__(self):
        return self.title

    def get_category_display_with_icon(self):
        icons = {
            'automation': 'fas fa-cogs', 'research': 'fas fa-microscope',
            'case_study': 'fas fa-chart-line', 'industry_news': 'fas fa-newspaper',
            'market-analysis': 'fas fa-chart-bar', 'technology': 'fas fa-laptop',
            'sustainability': 'fas fa-leaf',
        }
        return {'name': self.get_category_display(), 'icon': icons.get(self.category, 'fas fa-newspaper')}


class TeamMember(models.Model):
    """Shown on the website Team page; fully managed from Django admin."""
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=150)
    image = models.ImageField(upload_to='team/', blank=True)
    display_order = models.PositiveIntegerField(default=0, help_text='Lower numbers appear first')
    is_active = models.BooleanField(default=True, help_text='Untick to hide from the website')

    class Meta:
        ordering = ['display_order', 'id']

    def __str__(self):
        return f"{self.name} - {self.role}"


class Testimonial(models.Model):
    ROLE_CHOICES = [
        ('farmer', 'Farmer'), ('trader', 'Agricultural Trader'), ('cooperative_manager', 'Cooperative Manager'),
        ('extension_officer', 'Extension Officer'), ('ngo_director', 'NGO Director'),
        ('export_manager', 'Export Manager'), ('researcher', 'Research Scientist'),
        ('entrepreneur', 'Agricultural Entrepreneur'), ('consultant', 'Agricultural Consultant'),
    ]

    name = models.CharField(max_length=100)
    role = models.CharField(max_length=50, choices=ROLE_CHOICES)
    company_or_location = models.CharField(max_length=150)
    country = models.CharField(max_length=50)

    quote = models.TextField()
    impact_metric = models.CharField(max_length=100)
    impact_icon = models.CharField(max_length=50, default='fas fa-chart-line')

    photo = models.ImageField(upload_to='testimonials/')
    video_url = models.URLField(blank=True)

    is_active = models.BooleanField(default=True)
    is_featured = models.BooleanField(default=False)
    display_order = models.IntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', '-created_at']

    def __str__(self):
        return f"{self.name} - {self.get_role_display()}"

    def get_role_icon(self):
        icons = {
            'farmer': 'fas fa-tractor', 'trader': 'fas fa-handshake',
            'cooperative_manager': 'fas fa-users-cog', 'extension_officer': 'fas fa-leaf',
            'ngo_director': 'fas fa-hands-helping', 'export_manager': 'fas fa-shipping-fast',
            'researcher': 'fas fa-flask', 'entrepreneur': 'fas fa-seedling',
            'consultant': 'fas fa-user-tie',
        }
        return icons.get(self.role, 'fas fa-user')


# =============================================================================
#  MEDIA COVERAGE
# =============================================================================
class MediaCoverageArticle(models.Model):
    CATEGORY_CHOICES = [
        ('funding', 'Funding News'), ('founder_spotlight', 'Founder Spotlight'), ('demo_day', 'Demo Day'),
        ('accelerator', 'Accelerator'), ('awards', 'Awards & Recognition'), ('technology_impact', 'Technology Impact'),
        ('agritech_coverage', 'AgriTech Coverage'), ('industry_analysis', 'Industry Analysis'),
        ('partnership', 'Partnership'), ('product_launch', 'Product Launch'), ('research', 'Research & Development'),
        ('sustainability', 'Sustainability'),
    ]
    ICON_CHOICES = [
        ('fa-leaf', 'Leaf'), ('fa-newspaper', 'Newspaper'), ('fa-chart-line', 'Chart Line'),
        ('fa-rocket', 'Rocket'), ('fa-industry', 'Industry'), ('fa-seedling', 'Seedling'),
        ('fa-globe', 'Globe'), ('fa-lightbulb', 'Lightbulb'), ('fa-trophy', 'Trophy'),
        ('fa-medal', 'Medal'), ('fa-star', 'Star'), ('fa-award', 'Award'), ('fa-briefcase', 'Briefcase'),
        ('fa-handshake', 'Handshake'), ('fa-users', 'Users'), ('fa-cogs', 'Cogs'),
        ('fa-bullhorn', 'Bullhorn'), ('fa-camera', 'Camera'), ('fa-microphone', 'Microphone'),
        ('fa-tv', 'TV'), ('fa-wifi', 'WiFi'), ('fa-mobile', 'Mobile'), ('fa-laptop', 'Laptop'),
        ('fa-desktop', 'Desktop'),
    ]

    title = models.CharField(max_length=200)
    publication = models.CharField(max_length=100)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='agritech_coverage')
    icon = models.CharField(max_length=20, choices=ICON_CHOICES, default='fa-newspaper')

    description = models.TextField()
    article_url = models.URLField()

    featured_image = models.ImageField(upload_to='media_coverage/', blank=True)

    publication_date = models.DateField()
    is_featured = models.BooleanField(default=False)
    external_publication = models.BooleanField(default=True)

    is_active = models.BooleanField(default=True)
    display_order = models.IntegerField(default=0)

    meta_title = models.CharField(max_length=200, blank=True)
    meta_description = models.CharField(max_length=400, blank=True)

    clicks_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['display_order', '-publication_date']
        verbose_name = 'Media Coverage Article'
        verbose_name_plural = 'Media Coverage Articles'

    def __str__(self):
        return f"{self.title} - {self.publication}"

    def get_short_description(self):
        return self.description[:250] + "..." if len(self.description) > 250 else self.description

    def get_icon_class(self):
        return f"fas {self.icon}"


# =============================================================================
#  MISCELLANEOUS
# =============================================================================
class NewsletterSubscriber(models.Model):
    email = models.EmailField(unique=True)
    subscribed_at = models.DateTimeField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = 'Newsletter Subscriber'
        verbose_name_plural = 'Newsletter Subscribers'

    def __str__(self):
        return self.email


class FAQ(models.Model):
    question = models.CharField(max_length=255)
    answer = models.TextField()
    is_featured = models.BooleanField(default=False, help_text="Show on homepage")
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', 'created_at']
        verbose_name = "FAQ"
        verbose_name_plural = "FAQs"

    def __str__(self):
        return self.question


# =============================================================================
#  USER AUTH / OTP / PROFILE
# =============================================================================
class OTPVerification(models.Model):
    mobile_number = models.CharField(max_length=15)
    otp_code = models.CharField(max_length=6)
    session_id = models.CharField(max_length=100, unique=True)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'OTP Verification'
        verbose_name_plural = 'OTP Verifications'

    def __str__(self):
        return f"{self.mobile_number} - {self.otp_code}"

    def is_expired(self):
        return timezone.now() > self.expires_at


class UserProfile(models.Model):
    mobile_number = models.CharField(max_length=15, unique=True)
    email = models.EmailField(blank=True)
    full_name = models.CharField(max_length=100)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'User Profile'
        verbose_name_plural = 'User Profiles'

    def __str__(self):
        return f"{self.full_name} - {self.mobile_number}"


# =============================================================================
#  FEEDBACK, NOTIFICATIONS, APP VERSION
# =============================================================================
class AppVersion(models.Model):
    version_name = models.CharField(max_length=50, unique=True)
    release_notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "App Version"
        verbose_name_plural = "App Versions"
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.version_name} {'(Active)' if self.is_active else ''}"


class Feedback(models.Model):
    FEEDBACK_TYPE_CHOICES = [
        ('bug', 'Bug Report'), ('feedback', 'General Feedback'), ('feature', 'Feature Request'),
    ]

    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=200, blank=True)
    message = models.TextField()
    feedback_type = models.CharField(max_length=20, choices=FEEDBACK_TYPE_CHOICES, default='feedback')
    app_version = models.ForeignKey(AppVersion, on_delete=models.SET_NULL, null=True, blank=True)
    attachment = models.FileField(upload_to='feedback_attachments/', blank=True, null=True)

    submitted_at = models.DateTimeField(auto_now_add=True)
    is_resolved = models.BooleanField(default=False)

    class Meta:
        verbose_name = "User Feedback"
        verbose_name_plural = "User Feedbacks"
        ordering = ['-submitted_at']

    def __str__(self):
        return f"{self.name} - {self.subject or self.get_feedback_type_display()}"


class AdminResponse(models.Model):
    feedback = models.ForeignKey(Feedback, on_delete=models.CASCADE, related_name='responses')
    admin_name = models.CharField(max_length=100)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Admin Response"
        verbose_name_plural = "Admin Responses"
        ordering = ['-created_at']

    def __str__(self):
        return f"Response to {self.feedback.name} ({self.feedback.feedback_type})"


class UserNotification(models.Model):
    user_email = models.EmailField()
    title = models.CharField(max_length=100)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "User Notification"
        verbose_name_plural = "User Notifications"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.user_email}"


# =============================================================================
#  FRUIT ANALYSIS & REPORTS
# =============================================================================
class FruitAnalysisReport(models.Model):
    """
    Stores a single image-analysis result.
    (Used by the mobile/web fruit-grading feature)
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='fruit_analysis_reports')
    image = models.ImageField(upload_to='analysis_images/')
    result = models.TextField()               # e.g. "Ripe", "Rotten"
    confidence = models.FloatField()          # 0.0 – 1.0
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Fruit Analysis Report'
        verbose_name_plural = 'Fruit Analysis Reports'

    def __str__(self):
        return f"Report for {self.user.username} – {self.created_at.date()}"


class FruitReport(models.Model):
    """
    Consolidated PDF report for a batch of fruits.
    """
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='fruit_reports')
    created_at = models.DateTimeField(default=timezone.now)
    pdf_file = models.FileField(upload_to='reports/%Y/%m/%d/')
    total_fruits = models.PositiveIntegerField(default=0)
    grade_counts = models.JSONField(default=dict)   # {"Grade 1": 5, "Grade 2": 3, ...}

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Fruit Report'
        verbose_name_plural = 'Fruit Reports'

    def __str__(self):
        return f"{self.user.username} – {self.created_at.date()}"


# =============================================================================
#  USER SESSION (the missing model that caused the ImportError)
# =============================================================================
class UserSession(models.Model):
    """
    Tracks an active login session for a Django User.
    Useful for logout-all, session-expiry, analytics, etc.
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='active_session')
    session_key = models.CharField(max_length=40, unique=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_activity = models.DateTimeField(auto_now=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = 'User Session'
        verbose_name_plural = 'User Sessions'
        ordering = ['-last_activity']

    def __str__(self):
        return f"{self.user.username} – {self.session_key[:8]}..."
