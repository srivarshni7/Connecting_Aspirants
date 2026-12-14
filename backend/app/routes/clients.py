from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from app.extensions import db
from app.models.client import Client
from app.utils.responses import success, error, paginated
from app.utils.pagination import get_pagination_args, paginate_query
from app.middleware.auth_middleware import admin_required

clients_bp = Blueprint('clients', __name__)

@clients_bp.get('')
@jwt_required()
@admin_required
def list_clients():
    page, per_page = get_pagination_args()
    q = Client.query
    search = request.args.get('search')
    if search:
        like = f'%{search}%'
        q = q.filter(db.or_(Client.full_name.ilike(like), Client.email.ilike(like)))
    q = q.order_by(Client.created_at.desc())
    items, total = paginate_query(q, page, per_page)
    return paginated([c.to_dict() for c in items], total, page, per_page)

@clients_bp.get('/me')
@jwt_required()
def get_my_profile():
    claims = get_jwt()
    if claims.get('role') != 'client':
        return error('Not a client account.', status_code=403)
    user_id = int(get_jwt_identity())
    from app.models.user import User
    user = User.query.get_or_404(user_id)
    client = Client.query.filter_by(user_id=user_id).first_or_404()
    return success(client.to_dict())

@clients_bp.get('/<int:client_id>')
@jwt_required()
@admin_required
def get_client(client_id):
    client = Client.query.get_or_404(client_id)
    return success(client.to_dict())

@clients_bp.patch('/<int:client_id>')
@jwt_required()
@admin_required
def update_client(client_id):
    client = Client.query.get_or_404(client_id)
    data   = request.get_json(silent=True) or {}
    if 'full_name'    in data: client.full_name    = data['full_name']
    if 'company_name' in data: client.company_name = data['company_name']
    if 'phone'        in data: client.phone        = data['phone']
    if 'address'      in data: client.address      = data['address']
    db.session.commit()
    return success(client.to_dict())
