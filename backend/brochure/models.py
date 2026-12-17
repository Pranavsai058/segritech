from django.db import models


class BrochureLead(models.Model):
    """
    A brochure-download lead: name + phone entered before OTP verification.
    One row is created per download attempt (even if verification fails),
    so you can see drop-off in the admin. `verified` flips to True once
    the OTP is confirmed.
    """
    name = models.CharField(max_length=150)
    phone = models.CharField(max_length=15, db_index=True)  # 10-digit, no +91

    product_slug = models.CharField(max_length=255, blank=True, null=True)
    product_name = models.CharField(max_length=255, blank=True, null=True)

    verified = models.BooleanField(default=False)
    otp_sent_at = models.DateTimeField(auto_now_add=True)
    verified_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ['-otp_sent_at']
        verbose_name = "Brochure Lead"
        verbose_name_plural = "Brochure Leads"

    def __str__(self):
        status = "Verified" if self.verified else "Pending"
        return f"{self.name} ({self.phone}) — {status}"