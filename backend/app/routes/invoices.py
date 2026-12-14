from datetime import date as _date
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.invoice import Invoice
from app.models.client import Client
from app.utils.responses import success, error, paginated
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required


def _parse_date(val):
    if val is None: return None
    if isinstance(val, _date): return val
    return _date.fromisoformat(str(val)[:10])


invoices_bp = Blueprint('invoices', __name__)


@invoices_bp.get('')
@jwt_required()
@admin_required
def list_invoices():
    page, per_page = get_pagination_args()
    q = Invoice.query
    status    = request.args.get('payment_status')
    client_id = request.args.get('client_id')
    if status:    q = q.filter(Invoice.payment_status == status)
    if client_id: q = q.filter(Invoice.client_id == int(client_id))
    q = q.order_by(Invoice.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([inv.to_dict() for inv in items], total, page, per_page)


@invoices_bp.get('/my')
@jwt_required()
def my_invoices():
    claims = get_jwt()
    if claims.get('role') != 'client':
        return error('Client access only.', status_code=403)
    client = Client.query.filter_by(user_id=int(get_jwt_identity())).first_or_404()
    invs   = client.invoices.order_by(Invoice.created_at.desc()).all()
    return success([inv.to_dict() for inv in invs])


@invoices_bp.get('/<int:inv_id>')
@jwt_required()
def get_invoice(inv_id):
    inv    = Invoice.query.get_or_404(inv_id)
    claims = get_jwt()
    if claims.get('role') == 'client':
        client = Client.query.filter_by(user_id=int(get_jwt_identity())).first()
        if not client or client.id != inv.client_id:
            return error('Access denied.', status_code=403)
    return success(inv.to_dict())


@invoices_bp.patch('/<int:inv_id>')
@jwt_required()
@admin_required
def update_invoice(inv_id):
    inv  = Invoice.query.get_or_404(inv_id)
    data = request.get_json(silent=True) or {}
    if 'notes'          in data: inv.notes          = data['notes']
    if 'due_date'       in data: inv.due_date        = _parse_date(data['due_date'])
    if 'payment_status' in data:
        valid = ('unpaid', 'partially_paid', 'paid', 'overdue')
        if data['payment_status'] not in valid:
            return error('Invalid payment_status.')
        inv.payment_status = data['payment_status']
    db.session.commit()
    return success(inv.to_dict())
