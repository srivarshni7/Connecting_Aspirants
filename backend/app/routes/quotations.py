"""
Quotation routes — full implementation including:
  - Multi-line-item quotation creation
  - PDF generation (ReportLab)
  - Email delivery with PDF attachment
  - Status workflow: draft → sent → accepted/rejected
  - Project + Invoice auto-creation on acceptance
"""
import os
import io
from datetime import datetime, timezone, date, timedelta

from flask import Blueprint, request, send_file, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt


def _parse_date(val) -> date:
    """Accept a date object or an ISO string 'YYYY-MM-DD' and return a date."""
    if val is None:
        return None
    if isinstance(val, date):
        return val
    # strip time component if present
    return date.fromisoformat(str(val)[:10])

from app.extensions import db
from app.models.quotation import Quotation
from app.models.quotation_line_item import QuotationLineItem
from app.models.project_request import ProjectRequest
from app.models.client import Client
from app.models.invoice import Invoice
from app.models.settings import CompanySetting
from app.utils.responses import success, created, error, not_found, paginated, unprocessable
from app.utils.code_generator import (
    next_quotation_number, next_project_code, next_invoice_number,
)
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required

quotations_bp = Blueprint('quotations', __name__)


# ── Helpers ────────────────────────────────────────────────────────────────

def _get_settings() -> dict:
    rows = CompanySetting.query.all()
    return {r.key: r.value for r in rows}


def _ensure_client(pr: ProjectRequest) -> Client:
    """Find or create a Client record from a ProjectRequest."""
    client = Client.query.filter_by(email=pr.submitter_email).first()
    if not client:
        client = Client(
            full_name=pr.submitter_name,
            company_name=pr.submitter_company,
            email=pr.submitter_email,
            phone=pr.submitter_phone,
        )
        db.session.add(client)
        db.session.flush()
        pr.client_id = client.id
    return client


def _apply_line_items(qt: Quotation, line_items_data: list):
    """
    Replace all line items on the quotation with the provided list.
    Recomputes quotation.amount (subtotal before service charge and tax).
    """
    # Clear existing
    QuotationLineItem.query.filter_by(quotation_id=qt.id).delete()

    for idx, li in enumerate(line_items_data):
        desc  = (li.get('description') or '').strip()
        price = float(li.get('unit_price') or li.get('amount') or 0)
        qty   = int(li.get('quantity') or 1)
        taxable = bool(li.get('is_taxable', True))

        if not desc:
            continue

        item = QuotationLineItem(
            quotation_id=qt.id,
            description=desc,
            unit_price=price,
            quantity=qty,
            is_taxable=taxable,
            display_order=idx,
        )
        db.session.add(item)

    db.session.flush()
    qt.sync_amount()


def _ensure_client_user(client: Client):
    """Create a portal User account for the client if none exists."""
    if client.user_id:
        return
    import secrets, string
    from app.models.user import User
    existing = User.query.filter_by(email=client.email).first()
    if existing:
        client.user_id = existing.id
        return
    temp_pw = ''.join(secrets.choice(string.ascii_letters + string.digits) for _ in range(10))
    user = User(email=client.email, role='client')
    user.set_password(temp_pw)
    db.session.add(user)
    db.session.flush()
    client.user_id = user.id


# ── Routes ─────────────────────────────────────────────────────────────────

@quotations_bp.get('')
@jwt_required()
@admin_required
def list_quotations():
    page, per_page = get_pagination_args()
    q = Quotation.query
    status    = request.args.get('status')
    client_id = request.args.get('client_id')
    search    = request.args.get('search')
    if status:    q = q.filter(Quotation.status == status)
    if client_id: q = q.filter(Quotation.client_id == int(client_id))
    if search:
        like = f'%{search}%'
        q = q.filter(db.or_(
            Quotation.quotation_number.ilike(like),
            Quotation.project_title.ilike(like),
        ))
    q = q.order_by(Quotation.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([qt.to_dict(include_client=True) for qt in items], total, page, per_page)


@quotations_bp.post('')
@jwt_required()
@admin_required
def create_quotation():
    data = request.get_json(silent=True) or {}

    # Validate request linkage
    req_id = data.get('request_id')
    if not req_id:
        return error('request_id is required.')
    pr = ProjectRequest.query.get(req_id)
    if not pr:
        return not_found('Project request not found.')
    if pr.status != 'approved':
        return unprocessable('Request must be approved before creating a quotation.')

    client = _ensure_client(pr)

    settings = _get_settings()
    default_terms = settings.get('default_quotation_terms') or ''
    default_tax   = float(settings.get('default_tax_rate') or 0)

    qt = Quotation(
        quotation_number     = next_quotation_number(),
        request_id           = req_id,
        client_id            = client.id,
        created_by           = int(get_jwt_identity()),
        project_title        = data.get('project_title')        or pr.project_title,
        project_description  = data.get('project_description')  or pr.project_description,
        scope_of_work        = data.get('scope_of_work'),
        amount               = 0,                                # will be set by _apply_line_items
        service_charge       = float(data.get('service_charge') or 0),
        tax_rate             = float(data.get('tax_rate')        if data.get('tax_rate') is not None else default_tax),
        package_duration     = data.get('package_duration')     or settings.get('default_package_duration') or '1 Month',
        prepared_by_name     = data.get('prepared_by_name')     or settings.get('default_prepared_by')       or '',
        prepared_by_title    = data.get('prepared_by_title')    or settings.get('default_prepared_by_title') or 'Project Co-ordinator',
        terms_and_conditions = data.get('terms_and_conditions') or default_terms,
        payment_terms        = data.get('payment_terms'),
        quotation_date       = _parse_date(data.get('quotation_date') or date.today()),
        validity_date        = _parse_date(data.get('validity_date')  or (date.today() + timedelta(days=30))),
        status               = 'draft',
    )
    db.session.add(qt)
    db.session.flush()   # get qt.id

    # Save line items
    line_items = data.get('line_items') or []
    # Fallback: if no line_items but legacy 'amount' supplied, create one
    if not line_items and data.get('amount'):
        line_items = [{
            'description': qt.project_title,
            'unit_price':  float(data['amount']),
            'quantity':    1,
            'is_taxable':  True,
        }]
    _apply_line_items(qt, line_items)

    db.session.commit()
    return created(qt.to_dict(include_client=True, include_lines=True))


@quotations_bp.get('/my')
@jwt_required()
def my_quotations():
    claims = get_jwt()
    if claims.get('role') != 'client':
        return error('Client access only.', status_code=403)
    from app.models.user import User
    user   = User.query.get_or_404(int(int(get_jwt_identity())))
    client = Client.query.filter_by(user_id=user.id).first_or_404()
    qts    = Quotation.query.filter(
        Quotation.client_id == client.id,
        Quotation.status    != 'draft',
    ).order_by(Quotation.created_at.desc()).all()
    return success([qt.to_dict(include_lines=True) for qt in qts])


@quotations_bp.get('/<int:qt_id>')
@jwt_required()
def get_quotation(qt_id):
    claims = get_jwt()
    qt     = Quotation.query.get_or_404(qt_id)
    if claims.get('role') == 'client':
        from app.models.user import User
        user   = User.query.get(int(int(get_jwt_identity())))
        client = Client.query.filter_by(user_id=user.id).first()
        if not client or client.id != qt.client_id:
            return error('Access denied.', status_code=403)
        if qt.status == 'draft':
            return error('Not found.', status_code=404)
    return success(qt.to_dict(include_client=True, include_lines=True))


@quotations_bp.patch('/<int:qt_id>')
@jwt_required()
@admin_required
def update_quotation(qt_id):
    qt = Quotation.query.get_or_404(qt_id)
    if qt.status != 'draft':
        return unprocessable('Only draft quotations can be edited.')

    data = request.get_json(silent=True) or {}
    scalar_fields = [
        'project_title', 'project_description', 'scope_of_work',
        'service_charge', 'tax_rate', 'package_duration',
        'prepared_by_name', 'prepared_by_title',
        'terms_and_conditions', 'payment_terms',
    ]
    for f in scalar_fields:
        if f in data:
            setattr(qt, f, data[f])

    # Date fields must be parsed to Python date objects
    for date_field in ('quotation_date', 'validity_date'):
        if date_field in data:
            setattr(qt, date_field, _parse_date(data[date_field]))

    if 'line_items' in data:
        _apply_line_items(qt, data['line_items'])

    db.session.commit()
    return success(qt.to_dict(include_client=True, include_lines=True))


@quotations_bp.get('/<int:qt_id>/pdf')
@jwt_required()
def download_pdf(qt_id):
    """Generate (or return cached) quotation PDF and stream it."""
    claims  = get_jwt()
    qt      = Quotation.query.get_or_404(qt_id)

    # Authorization
    if claims.get('role') == 'client':
        from app.models.user import User
        user   = User.query.get(int(int(get_jwt_identity())))
        client = Client.query.filter_by(user_id=user.id).first()
        if not client or client.id != qt.client_id:
            return error('Access denied.', status_code=403)
        if qt.status == 'draft':
            return error('Not found.', status_code=404)

    settings = _get_settings()

    from app.services.pdf_service import generate_quotation_pdf
    try:
        pdf_bytes = generate_quotation_pdf(qt, settings)
    except Exception as exc:
        return error(f'PDF generation failed: {str(exc)}', status_code=500)

    filename = f'Quotation_{qt.quotation_number}.pdf'.replace('/', '-')
    return send_file(
        io.BytesIO(pdf_bytes),
        mimetype='application/pdf',
        as_attachment=True,
        download_name=filename,
    )


@quotations_bp.post('/<int:qt_id>/send')
@jwt_required()
@admin_required
def send_quotation(qt_id):
    """Generate PDF, send via email, update status to 'sent'."""
    qt = Quotation.query.get_or_404(qt_id)
    if qt.status not in ('draft', 'sent'):
        return unprocessable('Cannot send a quotation that is accepted or rejected.')

    if not qt.client or not qt.client.email:
        return error('Client has no email address. Cannot send quotation.')

    settings = _get_settings()

    # 1. Generate PDF
    from app.services.pdf_service import generate_quotation_pdf, save_quotation_pdf
    try:
        pdf_bytes = generate_quotation_pdf(qt, settings)
    except Exception as exc:
        return error(f'PDF generation failed: {str(exc)}', status_code=500)

    # 2. Save PDF to disk (for later downloads)
    pdf_folder = current_app.config.get('PDF_FOLDER', 'instance/pdfs')
    try:
        saved_path = save_quotation_pdf(qt, settings, pdf_folder)
        qt.pdf_path = saved_path
    except Exception as exc:
        # Non-fatal — log and continue
        import logging
        logging.getLogger(__name__).warning('Could not save PDF to disk: %s', exc)

    # 3. Send email
    from app.services.email_service import send_quotation_email
    try:
        result = send_quotation_email(qt, pdf_bytes, sender_user_id=int(get_jwt_identity()))
    except RuntimeError as exc:
        # Email failed in production mode — persist PDF path change and report error
        db.session.commit()
        return error(f'PDF generated but email failed: {str(exc)}', status_code=500)

    # 4. Update status
    qt.status  = 'sent'
    qt.sent_at = datetime.now(timezone.utc)
    db.session.commit()

    mode = result.get('mode', 'sent')
    if mode == 'skipped':
        msg = ('Quotation marked as sent. '
               'DEV_EMAIL_MODE is enabled — email was logged but not delivered. '
               'Set DEV_EMAIL_MODE=false with valid SMTP credentials for real delivery.')
    else:
        msg = f'Quotation sent successfully to {qt.client.email}.'

    return success(qt.to_dict(include_client=True, include_lines=True), msg)


@quotations_bp.post('/<int:qt_id>/response')
@jwt_required()
@admin_required
def record_response(qt_id):
    qt   = Quotation.query.get_or_404(qt_id)
    data = request.get_json(silent=True) or {}
    response = data.get('response')

    if response not in ('accepted', 'rejected'):
        return error('response must be "accepted" or "rejected".')
    if qt.status != 'sent':
        return unprocessable('Can only record response for a sent quotation.')

    qt.status        = response
    qt.response_date = datetime.now(timezone.utc)
    qt.response_notes = data.get('notes')

    if response == 'accepted':
        from app.models.project import Project, ProjectActivityHistory
        existing = Project.query.filter_by(quotation_id=qt.id).first()
        if existing:
            db.session.commit()
            return success(qt.to_dict(include_client=True, include_lines=True),
                           'Response recorded. Project already exists.')

        from app.services.assignment_service import auto_assign_project

        project = Project(
            project_code        = next_project_code(),
            client_id           = qt.client_id,
            request_id          = qt.request_id,
            quotation_id        = qt.id,
            project_title       = qt.project_title,
            project_description = qt.project_description,
            requirements        = qt.request.requirements if qt.request else None,
            service_category    = qt.request.service_category if qt.request else '',
            start_date          = date.today(),
            status              = 'not_started',
        )
        db.session.add(project)
        db.session.flush()

        invoice = Invoice(
            invoice_number  = next_invoice_number(),
            client_id       = qt.client_id,
            project_id      = project.id,
            quotation_id    = qt.id,
            invoice_date    = date.today(),
            due_date        = date.today() + timedelta(days=30),
            amount          = qt.amount,
            tax_rate        = qt.tax_rate,
            tax_amount      = qt.tax_amount,
            total_amount    = qt.total_amount,
            payment_status  = 'unpaid',
            created_by      = int(get_jwt_identity()),
        )
        db.session.add(invoice)
        db.session.flush()

        _ensure_client_user(qt.client)
        db.session.commit()

        auto_assign_project(project.id, int(get_jwt_identity()))
    else:
        db.session.commit()

    return success(qt.to_dict(include_client=True, include_lines=True),
                   f'Quotation marked as {response}')


@quotations_bp.post('/<int:qt_id>/resend')
@jwt_required()
@admin_required
def resend_quotation(qt_id):
    """Resend an already-sent quotation."""
    qt = Quotation.query.get_or_404(qt_id)
    if qt.status not in ('sent',):
        return unprocessable('Only sent quotations can be resent. '
                             'Use /send for drafts.')

    settings  = _get_settings()
    from app.services.pdf_service import generate_quotation_pdf
    from app.services.email_service import send_quotation_email

    try:
        pdf_bytes = generate_quotation_pdf(qt, settings)
    except Exception as exc:
        return error(f'PDF generation failed: {str(exc)}', status_code=500)

    try:
        result = send_quotation_email(qt, pdf_bytes, sender_user_id=int(get_jwt_identity()))
    except RuntimeError as exc:
        return error(f'Email failed: {str(exc)}', status_code=500)

    qt.sent_at = datetime.now(timezone.utc)
    db.session.commit()

    mode = result.get('mode', 'sent')
    msg  = ('Resent (dev mode — not delivered).' if mode == 'skipped'
            else f'Quotation resent to {qt.client.email}.')
    return success(qt.to_dict(include_client=True, include_lines=True), msg)
