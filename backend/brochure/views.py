import json
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .models import BrochureLead

# Note: actual OTP sending/verification now happens client-side via the
# MSG91 OTP Widget (see product_detail.jsx). These endpoints just log
# leads for your Django admin — they don't talk to MSG91 at all, so no
# MSG91 auth key is needed here.


def _clean_indian_mobile(raw_phone):
    """Returns a 10-digit string, or None if invalid."""
    digits = "".join(ch for ch in (raw_phone or "") if ch.isdigit())
    if len(digits) != 10:
        return None
    return digits


@csrf_exempt
@require_POST
def log_brochure_lead(request):
    """Called right after MSG91 confirms an OTP was sent, so drop-off
    (people who never finish entering the OTP) is still visible in admin."""
    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"success": False, "error": "Invalid request."}, status=400)

    name = (data.get("name") or "").strip()
    raw_phone = (data.get("phone") or "").strip()
    product_slug = (data.get("product_slug") or "").strip() or None
    product_name = (data.get("product_name") or "").strip() or None

    phone = _clean_indian_mobile(raw_phone)
    if not name or not phone:
        return JsonResponse({"success": False, "error": "Name and valid phone are required."}, status=400)

    BrochureLead.objects.create(
        name=name,
        phone=phone,
        product_slug=product_slug,
        product_name=product_name,
        verified=False,
    )
    return JsonResponse({"success": True})


@csrf_exempt
@require_POST
def mark_brochure_verified(request):
    """Called right after MSG91 confirms OTP verification succeeded."""
    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse({"success": False, "error": "Invalid request."}, status=400)

    raw_phone = (data.get("phone") or "").strip()
    phone = _clean_indian_mobile(raw_phone)
    if not phone:
        return JsonResponse({"success": False, "error": "Valid phone is required."}, status=400)

    lead = BrochureLead.objects.filter(phone=phone, verified=False).order_by('-otp_sent_at').first()
    if lead:
        lead.verified = True
        lead.verified_at = timezone.now()
        lead.save(update_fields=['verified', 'verified_at'])

    return JsonResponse({"success": True})