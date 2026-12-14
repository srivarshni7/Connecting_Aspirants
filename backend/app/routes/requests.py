import os
from datetime import datetime, timezone
from flask import Blueprint, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from werkzeug.utils import secure_filename
from app.extensions import db
from app.models.project_request import ProjectRequest
from app.models.client import Client
from app.utils.responses import success, created, error, not_found, paginated
from app.utils.code_generator import next_request_code
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required

requests_bp = Blueprint('requests', __name__)

ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'zip'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@requests_bp.post('')
def submit_request():
    """Public endpoint — no auth required."""
    # Support both JSON and multipart/form-data
    if request.content_type and 'multipart' in request.content_type:
        data = request.form
    else:
        data = request.get_json(silent=True) or {}

    # Validate required fields
    required = ['client_name', 'email', 'service_category', 'project_title', 'project_description']
    missing  = [f for f in required if not (data.get(f) or '').strip()]
    if missing:
        return error(f"Missing required fields: {', '.join(missing)}",
                     errors={f: 'Required' for f in missing})

    # Handle file attachment
    attachment_path = None
    if 'attachment' in request.files:
        f = request.files['attachment']
        if f and f.filename and allowed_file(f.filename):
            upload_dir = current_app.config.get('UPLOAD_FOLDER', 'instance/uploads')
            os.makedirs(upload_dir, exist_ok=True)
            filename = secure_filename(f.filename)
            filepath = os.path.join(upload_dir, filename)
            f.save(filepath)
            attachment_path = filepath

    # Check if client already exists
    email = data.get('email', '').strip().lower()
    client = Client.query.filter_by(email=email).first()

    pr = ProjectRequest(
        request_code        = next_request_code(),
        client_id           = client.id if client else None,
        submitter_name      = data.get('client_name', '').strip(),
        submitter_company   = data.get('company_name', '').strip() or None,
        submitter_email     = email,
        submitter_phone     = data.get('phone', '').strip() or None,
        service_category    = data.get('service_category', '').strip(),
        project_title       = data.get('project_title', '').strip(),
        project_description = data.get('project_description', '').strip(),
        requirements        = data.get('requirements', '').strip() or None,
        expected_budget     = data.get('expected_budget') or None,
        expected_timeline   = data.get('expected_timeline', '').strip() or None,
        additional_notes    = data.get('additional_notes', '').strip() or None,
        attachment_path     = attachment_path,
        status              = 'new',
    )
    db.session.add(pr)
    db.session.commit()

    # TODO: Send confirmation email (Phase 8)
    return created({'request_code': pr.request_code, 'id': pr.id},
                   'Request submitted successfully')


@requests_bp.get('')
@jwt_required()
@admin_required
def list_requests():
    page, per_page = get_pagination_args()
    q = ProjectRequest.query

    status   = request.args.get('status')
    service  = request.args.get('service')
    search   = request.args.get('search')
    date_from = request.args.get('date_from')
    date_to   = request.args.get('date_to')

    if status:  q = q.filter(ProjectRequest.status == status)
    if service: q = q.filter(ProjectRequest.service_category == service)
    if search:
        like = f'%{search}%'
        q = q.filter(
            db.or_(
                ProjectRequest.submitter_name.ilike(like),
                ProjectRequest.submitter_email.ilike(like),
                ProjectRequest.project_title.ilike(like),
                ProjectRequest.request_code.ilike(like),
            )
        )
    if date_from: q = q.filter(ProjectRequest.created_at >= date_from)
    if date_to:   q = q.filter(ProjectRequest.created_at <= date_to)

    q = q.order_by(ProjectRequest.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([r.to_dict() for r in items], total, page, per_page)


@requests_bp.get('/<int:req_id>')
@jwt_required()
@admin_required
def get_request(req_id):
    pr = ProjectRequest.query.get_or_404(req_id)
    return success(pr.to_dict())


@requests_bp.patch('/<int:req_id>/status')
@jwt_required()
@admin_required
def update_status(req_id):
    pr   = ProjectRequest.query.get_or_404(req_id)
    data = request.get_json(silent=True) or {}
    new_status = data.get('status')

    valid = ['new', 'under_review', 'approved', 'rejected']
    if new_status not in valid:
        return error(f'Invalid status. Must be one of: {", ".join(valid)}')

    pr.status = new_status
    if new_status == 'rejected':
        pr.rejection_reason = data.get('rejection_reason') or ''
    pr.reviewed_by = int(get_jwt_identity())
    pr.reviewed_at = datetime.now(timezone.utc)
    db.session.commit()
    return success(pr.to_dict())


@requests_bp.patch('/<int:req_id>/notes')
@jwt_required()
@admin_required
def update_notes(req_id):
    pr   = ProjectRequest.query.get_or_404(req_id)
    data = request.get_json(silent=True) or {}
    pr.internal_notes = data.get('internal_notes', pr.internal_notes)
    db.session.commit()
    return success(pr.to_dict())
